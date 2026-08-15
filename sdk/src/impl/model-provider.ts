/**
 * Builds the language model every request runs on: a local Ollama instance
 * through its OpenAI-compatible endpoint, so no request leaves the machine.
 */

import { isTransientNetworkError } from '@codebuff/common/util/error'
import {
  OpenAICompatibleChatLanguageModel,
  VERSION,
} from '@codebuff/llm-providers/openai-compatible'
import { APICallError } from 'ai'

import type { LanguageModel } from 'ai'

// The bundled `ai` runtime warns that this v2-spec model runs in compatibility
// mode on every streamText call. That's expected and harmless for the local
// Ollama pipeline, so silence it (exactly what the warning text suggests).
;(globalThis as any).AI_SDK_LOG_WARNINGS = false

/**
 * Parameters for requesting a model.
 */
export interface ModelRequestParams {
  /** Codebuff API key for backend authentication */
  apiKey: string
  /** Model ID (OpenRouter format, e.g., "anthropic/claude-sonnet-4") */
  model: string
  /** End user represented by a trusted service-account request. */
  userId?: string
}

// Usage accounting type for OpenRouter/Codebuff backend responses
type OpenRouterUsageAccounting = {
  cost: number | null
  costDetails: {
    upstreamInferenceCost: number | null
  }
}

/**
 * Notification hook for free-mode capacity deferrals. When the backend sheds
 * a free-mode completion under saturation (HTTP 429 with
 * `error: 'free_mode_capacity_deferred'` — see the server's
 * free-mode-priority.ts), the AI SDK's retry loop absorbs the wait silently.
 * Hosts (the CLI) can register here to surface a "high demand" indicator
 * instead of an unexplained pause.
 */
export type FreeModeCapacityDeferral = { retryAfterSeconds: number }

let freeModeCapacityDeferralListener:
  | ((deferral: FreeModeCapacityDeferral) => void)
  | null = null

export function setFreeModeCapacityDeferralListener(
  listener: ((deferral: FreeModeCapacityDeferral) => void) | null,
): void {
  freeModeCapacityDeferralListener = listener
}

function notifyCapacityDeferralFromResponse(response: Response): void {
  if (response.status !== 429 || !freeModeCapacityDeferralListener) return
  // Clone so the AI SDK still reads the original body for its own error
  // handling/retry. Both the parse and the listener are best-effort: a
  // malformed body or throwing listener must never break the request path.
  void response
    .clone()
    .json()
    .then((body: unknown) => {
      const error =
        body && typeof body === 'object' ? (body as any).error : undefined
      if (error !== 'free_mode_capacity_deferred') return
      const retryAfterHeader = Number(response.headers.get('retry-after'))
      freeModeCapacityDeferralListener?.({
        retryAfterSeconds:
          Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
            ? retryAfterHeader
            : 10,
      })
    })
    .catch(() => {})
}

/**
 * Wrap global fetch so transient connection failures (socket closed/reset,
 * connection refused) are rethrown as retryable APICallErrors.
 *
 * Bun's fetch throws these as plain Errors ("The socket connection was closed
 * unexpectedly...", code ECONNRESET/ConnectionClosed), which the AI SDK does
 * not recognize as retryable — it only auto-retries APICallError with
 * isRetryable=true. Marking them retryable lets streamText's built-in
 * exponential backoff (default 2 retries) absorb brief server/network blips
 * instead of failing the whole agent run.
 */
function fetchWithRetryableNetworkErrors(
  ...args: Parameters<typeof globalThis.fetch>
): ReturnType<typeof globalThis.fetch> {
  return globalThis
    .fetch(...args)
    .then((response) => {
      notifyCapacityDeferralFromResponse(response)
      return response
    })
    .catch((error: unknown) => {
      if (isTransientNetworkError(error)) {
        const input = args[0]
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url
        throw new APICallError({
          message: error instanceof Error ? error.message : String(error),
          cause: error,
          url,
          requestBodyValues: {},
          isRetryable: true,
        })
      }
      throw error
    })
}

/**
 * Get the model for a request: a local model served by Ollama. The configured
 * OpenRouter model id in the agent definition is ignored — every request goes
 * to the local endpoint instead.
 */
export function getModelForRequest({
  model: _model,
}: ModelRequestParams): LanguageModel {
  const ollamaUrl =
    process.env.CODEBUFF_OLLAMA_URL ?? 'http://127.0.0.1:11434/v1'
  const ollamaModel = process.env.CODEBUFF_LOCAL_MODEL ?? 'qwen3:14b-nothink'

  return new OpenAICompatibleChatLanguageModel(ollamaModel, {
    provider: 'ollama',
    url: ({ path: endpoint }) =>
      new URL(
        endpoint.replace(/^\/+/, ''),
        ollamaUrl.endsWith('/') ? ollamaUrl : `${ollamaUrl}/`,
      ).toString(),
    headers: () => ({
      'user-agent': `ai-sdk/openai-compatible/${VERSION}/ollama`,
    }),
    // Cast: Bun's fetch type also declares a `preconnect` helper, but the AI
    // SDK only ever invokes fetch as a plain function.
    fetch: fetchWithRetryableNetworkErrors as typeof globalThis.fetch,
    includeUsage: undefined,
    supportsStructuredOutputs: false,
  })
}
