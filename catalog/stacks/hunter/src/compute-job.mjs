import { DatabaseSync } from 'node:sqlite'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const permitted = new Set(['hunter_email_finder', 'hunter_email_verifier'])

export function requestForJob(db, service, env) {
  if (service !== env.RUDI_COMPUTE_SERVICE || env.RUDI_COMPUTE_ATTEMPT !== '1' ||
      !/^job_[a-f0-9]{32}$/.test(env.RUDI_COMPUTE_JOB_ID)) throw new Error('Invalid Compute job binding.')
  const row = db.prepare(
    "SELECT payload_json FROM jobs WHERE id=? AND service_name=? AND status='running' " +
    'AND attempt=1 AND max_attempts=1 AND spec_hash=?'
  ).get(env.RUDI_COMPUTE_JOB_ID, service, env.RUDI_COMPUTE_SPEC_HASH)
  if (!row) throw new Error('No matching running Compute lookup job.')
  const payload = JSON.parse(row.payload_json)
  if (!payload || Object.keys(payload).sort().join(',') !== 'arguments,tool' ||
      !permitted.has(payload.tool) || !payload.arguments || typeof payload.arguments !== 'object' ||
      Array.isArray(payload.arguments)) throw new Error('Invalid Hunter job payload.')
  return payload
}

async function callRouter(router, clientHome, request) {
  const transport = new StdioClientTransport({
    command: process.execPath, args: [router],
    env: { HOME: process.env.HOME, PATH: process.env.PATH, RUDI_HOME: clientHome, RUDI_ROUTER_TOOL_NAMES: 'portable' },
    stderr: 'ignore'
  })
  const client = new Client({ name: 'hunter-compute', version: '0.1.0' })
  try {
    await client.connect(transport)
    const name = 'stack_hunter_' + request.tool
    const available = await client.listTools()
    const expected = [...permitted].map(tool => 'stack_hunter_' + tool).sort()
    if (JSON.stringify(available.tools.map(t => t.name).sort()) !== JSON.stringify(expected)) {
      throw new Error('Expected an isolated Hunter router with two tools.')
    }
    const result = await client.callTool({ name, arguments: request.arguments })
    if (result.isError) throw new Error('Hunter lookup failed. Check the client binding and provider status.')
    const data = result.structuredContent
    if (!data || !Object.hasOwn(data, 'email') || !Object.hasOwn(data, 'status')) {
      throw new Error('The lookup did not return a completed finding.')
    }
    return data
  } finally { await client.close() }
}

async function main([service, database, router, clientHome]) {
  if (!service || ![database, router, clientHome].every(p => typeof p === 'string' && isAbsolute(p))) {
    throw new Error('Missing registered service configuration.')
  }
  const db = new DatabaseSync(database, { readOnly: true })
  let request
  try { request = requestForJob(db, service, process.env) } finally { db.close() }
  const id = process.env.RUDI_COMPUTE_JOB_ID
  const dir = join(clientHome, 'results')
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const path = join(dir, id + '.json')
  // A given Compute job may dispatch one provider lookup, even across restarts.
  await writeFile(join(dir, id + '.started'), '', { flag: 'wx', mode: 0o600 })
  const result = await callRouter(router, clientHome, request)
  const temp = path + '.tmp'
  await writeFile(temp, JSON.stringify({ job_id: id, tool: request.tool, result }) + '\n', { flag: 'wx', mode: 0o600 })
  await rename(temp, path)
  process.stdout.write(JSON.stringify({ job_id: id, status: 'completed' }) + '\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => {
    // Fixed messages only. Provider data and input arguments stay out of job logs.
    const messages = new Set(['Invalid Compute job binding.', 'No matching running Compute lookup job.',
      'Invalid Hunter job payload.', 'Expected an isolated Hunter router with two tools.',
      'Hunter lookup failed. Check the client binding and provider status.', 'The lookup did not return a completed finding.'])
    process.stderr.write((messages.has(error.message) ? error.message : 'Hunter job could not complete.') + '\n')
    process.exitCode = 1
  })
}
