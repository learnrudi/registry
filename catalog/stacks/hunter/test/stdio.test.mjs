import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

test('the MCP entry point advertises only lookup tools and requires a worker binding', async () => {
  const client = new Client({ name: 'hunter-test', version: '1' })
  const entry = fileURLToPath(new URL('../src/index.mjs', import.meta.url))
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], env: {} }))
    const { tools } = await client.listTools()
    assert.deepEqual(tools.map(t => t.name).sort(), ['hunter_email_finder', 'hunter_email_verifier'])
    for (const tool of tools) assert.equal(tool.inputSchema.additionalProperties, false)
    const result = await client.callTool({ name: 'hunter_email_verifier', arguments: { email: 'alex@example.org' } })
    assert.equal(result.isError, true)
    assert.match(result.content[0].text, /binding is incomplete/i)
  } finally { await client.close() }
})
