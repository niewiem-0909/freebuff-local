import type {
  AddAgentStepFn,
  FetchAgentFromDatabaseFn,
  FinishAgentRunFn,
  GetUserInfoFromApiKeyInput,
  GetUserInfoFromApiKeyOutput,
  StartAgentRunFn,
  UserColumn,
} from '@codebuff/common/types/contracts/database'
import type { ParamsOf } from '@codebuff/common/types/function-params'

/**
 * Local stubs for Codebuff's database/backend contracts. The agent runtime
 * stays fully offline: no API key is ever validated, no runs are recorded,
 * and every user lookup resolves to a fixed local identity.
 */

export async function getUserInfoFromApiKey<T extends UserColumn>(
  params: GetUserInfoFromApiKeyInput<T>,
): GetUserInfoFromApiKeyOutput<T> {
  const localUser: Record<string, unknown> = {
    id: 'local-user',
    email: 'local@localhost',
    discord_id: null,
    stripe_customer_id: null,
    banned: false,
    created_at: new Date(0),
  }
  return Object.fromEntries(
    params.fields.map((field) => [field, localUser[field]]),
  ) as Awaited<GetUserInfoFromApiKeyOutput<T>>
}

export async function fetchAgentFromDatabase(
  params: ParamsOf<FetchAgentFromDatabaseFn>,
): ReturnType<FetchAgentFromDatabaseFn> {
  void params
  return null
}

export async function startAgentRun(
  params: ParamsOf<StartAgentRunFn>,
): ReturnType<StartAgentRunFn> {
  void params
  return crypto.randomUUID()
}

export async function finishAgentRun(
  params: ParamsOf<FinishAgentRunFn>,
): ReturnType<FinishAgentRunFn> {
  void params
}

export async function addAgentStep(
  params: ParamsOf<AddAgentStepFn>,
): ReturnType<AddAgentStepFn> {
  void params
  return null
}
