import { CodebuffClient } from '../src'
import type { AgentDefinition } from '@codebuff/common/templates/initial-agents-dir/types/agent-definition'

const agent: AgentDefinition = {
  id: 'local-buff',
  displayName: 'Local Buff',
  model: 'qwen3:14b-nothink',
  outputMode: 'last_message',
  includeMessageHistory: true,
  windowedFileReads: true,
  providerOptions: { ollama: { think: false } } as any,
  toolNames: [
    'read_files',
    'str_replace',
    'write_file',
    'run_terminal_command',
    'code_search',
    'glob',
    'list_directory',
    'write_todos',
  ],
  systemPrompt: `You are a local coding agent. You help users with software engineering tasks: fixing bugs, adding functionality, refactoring, and explaining code.

- Match the project's existing conventions. Verify a library is already used in the project before employing it.
- Prefer editing existing files over creating new ones. Make the fewest changes that address the request.
- Use write_todos to plan and track multi-step tasks.
- Your responses are displayed in a terminal. Keep them short and concise.
- Don't run destructive or hard-to-undo commands unless the user asks for them.`,
}

async function main() {
  const cwd = process.argv[2] ?? process.cwd()
  const prompt = process.argv[3] ?? 'Create a simple calculator class'

  const client = new CodebuffClient({
    apiKey: 'local',
    cwd,
    maxAgentSteps: 8,
  })

  const result = await client.run({
    agent,
    prompt,
    handleEvent: (event) => {
      if (event.type !== 'response-chunk') {
        console.log('EVENT', JSON.stringify(event))
      }
    },
  })

  console.log('\n=== OUTPUT ===')
  console.log(JSON.stringify(result.output, null, 2))
}

main().catch((error) => {
  console.error('RUN FAILED:', error)
  process.exit(1)
})
