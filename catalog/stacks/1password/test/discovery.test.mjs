import test from 'node:test';
import assert from 'node:assert/strict';
import { discover } from '../src/core.mjs';

test('search projects matching metadata and never requests item contents', async () => {
  const item = { id: 'abc', title: 'Music', category: 'LOGIN' };
  const result = await discover('onepassword_item_search', { vault: 'vault123', query: 'mus' }, async args => {
    assert.deepEqual(args, ['item', 'list', '--vault', 'vault123', '--format=json']);
    return JSON.stringify([{ ...item, notesPlain: 'private', fields: [{ value: 'private' }] }, { ...item, title: 'Mail' }]);
  });
  assert.deepEqual(result, { items: [item], truncated: false });
});

test('discovery permits only status, vault names and selected item metadata', async () => {
  const run = async args => {
    if (args[0] === 'whoami') return 'private';
    if (args[0] === 'vault') return '[{"id":"v","name":"Work","private":true}]';
    return '[{"id":"a","title":"App","category":"LOGIN","private":true}]';
  };
  assert.deepEqual(await discover('onepassword_status', {}, run), { authenticated: true });
  assert.deepEqual(await discover('onepassword_vault_list', {}, run), [{ id: 'v', name: 'Work' }]);
  assert.deepEqual(await discover('onepassword_item_metadata', { vault: 'v', item: 'a' }, run),
    { id: 'a', title: 'App', category: 'LOGIN' });
  for (const input of [{ vault: '--help', query: 'x' }, { vault: 'v', query: 'x', command: 'read' }]) {
    await assert.rejects(discover('onepassword_item_search', input, run));
  }
  await assert.rejects(discover('onepassword_run', { vault: 'v', query: 'x' }, run));
});
