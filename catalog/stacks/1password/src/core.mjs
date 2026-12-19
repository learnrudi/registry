import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const APPROVAL_TIMEOUT_MS = 60_000;
const execute = promisify(execFile);
async function runOp(args, timeout = APPROVAL_TIMEOUT_MS) {
  const { stdout } = await execute('op', args, {
    timeout, killSignal: 'SIGKILL', maxBuffer: 4 * 1024 * 1024, windowsHide: true
  });
  return stdout;
}

const id = { type: 'string', pattern: '^[a-zA-Z0-9]{1,64}$' };
const query = { type: 'string', minLength: 1, maxLength: 512 };
function tool(name, description, properties = {}) {
  return { name, description, inputSchema: {
    type: 'object', additionalProperties: false, properties, required: Object.keys(properties)
  } };
}

export const tools = [
  tool('onepassword_status', 'Check CLI access. Desktop approval may be requested. False means access was not verified.'),
  tool('onepassword_vault_list', 'List accessible vault IDs and names.'),
  tool('onepassword_item_search', 'Find up to 50 items by title in one vault by ID.', { vault: id, query }),
  tool('onepassword_item_metadata', 'Look up title and category by vault and item ID.', { vault: id, item: id })
];

function identifier(value) {
  if (typeof value !== 'string' || !new RegExp(id.pattern).test(value)) throw new Error('Invalid ID');
  return value;
}

function label(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 512) throw new Error('Invalid label');
  return value;
}

function project(row) {
  return { id: identifier(row.id), title: label(row.title), category: label(row.category) };
}

async function listVaults(run, timeout) {
  const rows = JSON.parse(await run(['vault', 'list', '--format=json'], timeout));
  return rows.map(row => ({ id: identifier(row.id), name: label(row.name) }));
}

async function checkAccess(run) {
  const deadline = performance.now() + APPROVAL_TIMEOUT_MS;
  try {
    await run(['whoami', '--format=json'], APPROVAL_TIMEOUT_MS);
    return { authenticated: true };
  } catch (error) {
    // A desktop-authorized request can succeed without a standing CLI session.
    if (error?.code === 'ENOENT') return { authenticated: false, reason: 'cli_unavailable' };
    if (error?.killed) return { authenticated: false, reason: 'timeout' };
    if (error?.code !== 1) return { authenticated: false, reason: 'unverified' };
  }

  const remaining = Math.floor(deadline - performance.now());
  if (remaining <= 0) return { authenticated: false, reason: 'timeout' };
  try {
    await listVaults(run, remaining);
    return { authenticated: true };
  } catch (error) {
    return { authenticated: false, reason: error?.killed ? 'timeout' : 'unverified' };
  }
}

export async function discover(name, input, run = runOp) {
  const schema = tools.find(entry => entry.name === name)?.inputSchema;
  if (!schema || !input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).some(key => !schema.required.includes(key))
    || schema.required.some(key => !Object.hasOwn(input, key))) throw new Error('Invalid request');
  if (name === 'onepassword_status') return checkAccess(run);
  if (name === 'onepassword_vault_list') return listVaults(run);
  const vault = identifier(input.vault);
  const item = name === 'onepassword_item_metadata' ? identifier(input.item) : null;
  const search = item ? null : label(input.query).toLowerCase();
  const rows = JSON.parse(await run(['item', 'list', '--vault', vault, '--format=json']));
  if (item) return project(rows.find(row => row.id === item));
  const matches = rows.filter(row => label(row.title).toLowerCase().includes(search));
  const items = matches.slice(0, 50).map(project);
  return { items, truncated: matches.length > items.length };
}
