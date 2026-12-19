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

test('desktop approval can establish access when whoami has no CLI session', async () => {
  const calls = [];
  const result = await discover('onepassword_status', {}, async args => {
    calls.push(args);
    if (args[0] === 'whoami') throw Object.assign(new Error('not signed in'), { code: 1 });
    return '[{"id":"abc","name":"Private vault"}]';
  });
  assert.deepEqual(result, { authenticated: true });
  assert.deepEqual(calls, [['whoami', '--format=json'], ['vault', 'list', '--format=json']]);
});

test('an approval timeout is inconclusive and never includes command diagnostics', async () => {
  const result = await discover('onepassword_status', {}, async args => {
    if (args[0] === 'whoami') throw Object.assign(new Error('not signed in'), { code: 1 });
    throw Object.assign(new Error('private diagnostic'), { killed: true, signal: 'SIGKILL' });
  });
  assert.deepEqual(result, { authenticated: false, reason: 'timeout' });
});

test('status rejects malformed vault replies and does not retry a missing CLI', async () => {
  for (const reply of ['not json', '{}', '[{"id":"abc"}]']) {
    const result = await discover('onepassword_status', {}, async args => {
      if (args[0] === 'whoami') throw Object.assign(new Error(), { code: 1 });
      return reply;
    });
    assert.deepEqual(result, { authenticated: false, reason: 'unverified' });
  }
  let calls = 0;
  const result = await discover('onepassword_status', {}, async () => {
    calls++;
    throw Object.assign(new Error(), { code: 'ENOENT' });
  });
  assert.deepEqual(result, { authenticated: false, reason: 'cli_unavailable' });
  assert.equal(calls, 1);
});

test('status shares one 60-second approval window across identity and vault access', async t => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const budgets = [];
  await discover('onepassword_status', {}, async ([command], timeout) => {
    budgets.push(timeout);
    now += 14000;
    if (command === 'whoami') throw Object.assign(new Error(), { code: 1 });
    return '[]';
  });
  assert.equal(budgets[0], 60000);
  assert.equal(budgets[1], 46000);
});
