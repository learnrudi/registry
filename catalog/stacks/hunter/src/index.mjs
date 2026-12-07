import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import { lookup } from './lookup.mjs'

const nameField = { type: 'string', minLength: 1, maxLength: 100 }
const tools = [
  {
    name: 'hunter_email_finder',
    description: 'Find one professional email address using a person’s name and company domain.',
    inputSchema: { type: 'object', additionalProperties: false,
      required: ['first_name', 'last_name', 'domain'],
      properties: { first_name: nameField, last_name: nameField, domain: { type: 'string', maxLength: 253 } } }
  },
  {
    name: 'hunter_email_verifier',
    description: 'Check deliverability for one professional email address.',
    inputSchema: { type: 'object', additionalProperties: false,
      required: ['email'], properties: { email: { type: 'string', maxLength: 254 } } }
  }
]

const server = new Server({ name: 'rudi-hunter', version: '0.1.0' }, { capabilities: { tools: {} } })
const binding = { account: process.env.HUNTER_ACCOUNT_EMAIL, apiKey: process.env.HUNTER_API_KEY }

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }))
server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  try {
    const result = await lookup(params.name, params.arguments, binding)
    return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result }
  } catch (error) {
    return { isError: true, content: [{ type: 'text', text: error.message }] }
  }
})

await server.connect(new StdioServerTransport())
