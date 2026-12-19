import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { discover, tools } from './core.mjs';

const server = new Server({ name: 'rudi-1password', version: '1.0.0' }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));
server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  try {
    const data = await discover(params.name, params.arguments ?? {});
    return { content: [{ type: 'text', text: JSON.stringify(data) }] };
  } catch {
    return { isError: true, content: [{ type: 'text', text: 'Check arguments, op sign-in and vault access.' }] };
  }
});
await server.connect(new StdioServerTransport());
