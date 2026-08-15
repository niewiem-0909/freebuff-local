import { CodebuffClient } from '../src'
import readline from 'node:readline'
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

function renderOutput(output: unknown): string {
  if (typeof output === 'string') return output
  if (Array.isArray(output)) {
    return output
      .map((block: any) => {
        const content = Array.isArray(block?.content)
          ? block.content
              .map((part: any) =>
                part?.type === 'text' ? part.text : '',
              )
              .filter(Boolean)
              .join('\n')
          : ''
        return content
      })
      .filter(Boolean)
      .join('\n')
  }
  return JSON.stringify(output, null, 2)
}

async function main() {
  const cwd = process.argv[2] ?? process.cwd()

  console.log('Local Buff (qwen3:14b-nothink)')
  console.log(`cwd: ${cwd}`)
  console.log('Type a task and press Enter. "exit" or "quit" to leave.')
  console.log('')

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  let closed = false
  rl.on('close', () => {
    closed = true
  })

  const promptLoop = () => {
    if (closed) return
    rl.question('> ', async (input) => {
      const prompt = input.trim()
      if (prompt === 'exit' || prompt === 'quit') {
        closed = true
        rl.close()
        return
      }
      if (!prompt) {
        promptLoop()
        return
      }

      try {
        const client = new CodebuffClient({
          apiKey: 'local',
          cwd,
          maxAgentSteps: 200,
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
        if (result.output?.type === 'error') {
          console.log(`ERROR: ${result.output.message}`)
        } else {
          console.log(renderOutput(result.output))
        }
        console.log('')
      } catch (error) {
        console.error('RUN FAILED:', error)
      }

      promptLoop()
    })
  }

  promptLoop()
}

main().catch((error) => {
  console.error('FATAL:', error)
  process.exit(1)
})
