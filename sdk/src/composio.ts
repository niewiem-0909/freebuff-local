import type { ComposioMetaToolName } from '@codebuff/common/constants/composio'
import type { ToolResultOutput } from '@codebuff/common/types/messages/content-part'

type ComposioExecuteResponse = {
  output: ToolResultOutput[]
}

export async function executeComposioToolViaServer(params: {
  apiKey: string
  toolName: ComposioMetaToolName
  input: Record<string, unknown>
}): Promise<ToolResultOutput[]> {
  void params
  return [
    {
      type: 'json',
      value: {
        errorMessage: `Composio tools are disabled in local mode`,
      },
    },
  ]
}
