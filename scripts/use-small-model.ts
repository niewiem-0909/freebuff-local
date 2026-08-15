const OLLAMA = process.env.CODEBUFF_OLLAMA_URL ?? 'http://127.0.0.1:11434'

const args = process.argv.slice(2)
const modelArg =
  args.find((a) => a.startsWith('--model='))?.split('=')[1] ??
  args.find((a) => !a.startsWith('--')) ??
  'qwen3:4b'
const ctxArg = Number(
  args.find((a) => a.startsWith('--ctx='))?.split('=')[1] ?? '8192',
)

async function api(path: string, body: unknown): Promise<any> {
  const res = await fetch(`${OLLAMA}/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new Error(`Ollama ${path} failed: ${res.status} ${await res.text()}`)
  }
  return res.json()
}

function ollamaCli(): string {
  if (process.platform !== 'win32') return 'ollama'
  const candidates = [
    process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}\\Programs\\Ollama\\ollama.exe`,
    `${process.env.USERPROFILE}\\.ollama\\ollama.exe`,
    'C:\\Program Files\\Ollama\\ollama.exe',
  ].filter(Boolean) as string[]
  const { spawnSync } = require('node:child_process')
  for (const cand of candidates) {
    if (spawnSync(cand, ['--version']).status === 0) return cand
  }
  return 'ollama'
}

function runCli(model: string, modelfile: string): void {
  const { spawnSync } = require('node:child_process')
  const tmp = `${process.env.TEMP}\\ollama-mf-${Date.now()}.txt`
  const { writeFileSync, unlinkSync } = require('node:fs')
  writeFileSync(tmp, modelfile)
  const res = spawnSync(ollamaCli(), ['create', model, '--file', tmp], {
    stdio: 'inherit',
  })
  unlinkSync(tmp)
  if (res.status !== 0) {
    throw new Error(`ollama create ${model} failed (exit ${res.status})`)
  }
}

const isQwen3 = modelArg.startsWith('qwen3')
const finalModel = isQwen3 ? `${modelArg}-nothink` : modelArg

console.log(`[1/3] Pulling ${modelArg}...`)
await api('/api/pull', { name: modelArg, stream: false })
console.log('      done')

if (isQwen3) {
  console.log(`[2/3] Creating ${finalModel} (nothink, num_ctx=${ctxArg})...`)
  const modelfile = `FROM ${modelArg}
TEMPLATE """
{{- if or .System .Tools }}<|im_start|>system
{{ if .System }}
{{ .System }}
{{- end }}
{{- if .Tools }}

# Tools

You may call one or more functions to assist with the user query.

You are provided with function signatures within <tools></tools> XML tags:
<tools>
{{- range .Tools }}
{"type": "function", "function": {{ .Function }}}
{{- end }}
</tools>

For each function call, return a json object with function name and arguments within <tool_call></tool_call> XML tags:
<tool_call>
{"name": <function-name>, "arguments": <args-json-object>}
</tool_call>
{{- end -}}
<|im_end|>
{{ end }}
{{- range $i, $_ := .Messages }}
{{- $last := eq (len (slice $.Messages $i)) 1 -}}
{{- if eq .Role "user" }}<|im_start|>user
{{ .Content }}
{{- if $last }} /no_think{{ end }}<|im_end|>
{{ else if eq .Role "assistant" }}<|im_start|>assistant
{{ if .Content }}{{ .Content }}
{{- else if .ToolCalls }}<tool_call>
{{ range .ToolCalls }}{"name": "{{ .Function.Name }}", "arguments": {{ .Function.Arguments }}}
{{ end }}</tool_call>
{{- end }}{{ if not $last }}<|im_end|>
{{ end }}
{{- else if eq .Role "tool" }}<|im_start|>user
<tool_response>
{{ .Content }}
</tool_response><|im_end|>
{{ end }}
{{- if and (ne .Role "assistant") $last }}<|im_start|>assistant
<think>

</think>

{{ end }}
{{- end }}"""
PARAMETER temperature 0.6
PARAMETER top_p 0.95
PARAMETER top_k 20
PARAMETER repeat_penalty 1
PARAMETER stop <|im_start|>
PARAMETER stop <|im_end|>
PARAMETER num_ctx ${ctxArg}
`
  runCli(finalModel, modelfile)
  console.log('      done')
} else {
  console.log(`[2/3] ${modelArg} has no thinking mode — no variant needed`)
}

if (process.platform === 'win32') {
  const { spawnSync } = await import('node:child_process')
  spawnSync('setx', ['CODESUFF_LOCAL_MODEL', finalModel], { stdio: 'inherit' })
} else {
  console.log(`export CODESUFF_LOCAL_MODEL=${finalModel}`)
}

console.log(`[3/3] Default local model set to: ${finalModel}`)
console.log('Now open a NEW cmd window and run: cb')
