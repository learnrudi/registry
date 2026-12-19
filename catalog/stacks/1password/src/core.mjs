import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
async function runOp(args) {
  const { stdout } = await execute('op', args, {
    timeout: 20000, killSignal: 'SIGKILL', maxBuffer: 4 * 1024 * 1024, windowsHide: true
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
  tool('onepassword_status', 'Check CLI authentication without showing account details.'),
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

export async function discover(name, input, run = runOp) {
  const schema = tools.find(entry => entry.name === name)?.inputSchema;
  if (!schema || !input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).some(key => !schema.required.includes(key))
    || schema.required.some(key => !Object.hasOwn(input, key))) throw new Error('Invalid request');
  if (name === 'onepassword_status') {
    try {
      await run(['whoami', '--format=json']);
      return { authenticated: true };
    } catch {
      return { authenticated: false };
    }
  }
  if (name === 'onepassword_vault_list') {
    const rows = JSON.parse(await run(['vault', 'list', '--format=json']));
    return rows.map(row => ({ id: identifier(row.id), name: label(row.name) }));
  }
  const vault = identifier(input.vault);
  const item = name === 'onepassword_item_metadata' ? identifier(input.item) : null;
  const search = item ? null : label(input.query).toLowerCase();
  const rows = JSON.parse(await run(['item', 'list', '--vault', vault, '--format=json']));
  if (item) return project(rows.find(row => row.id === item));
  const matches = rows.filter(row => label(row.title).toLowerCase().includes(search));
  const items = matches.slice(0, 50).map(project);
  return { items, truncated: matches.length > items.length };
}
