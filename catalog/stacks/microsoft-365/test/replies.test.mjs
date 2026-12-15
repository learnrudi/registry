import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { SafeError } from '../src/contracts.js';
import { createToolkit } from '../src/tools.js';
import { AccountStore } from '../src/storage.js';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const content = Buffer.from([0, 255, 128, 3]);
const to = 'sender@example.com';
const from = 'reader@example.com';
const preview = 'outlook_reply_preview';
const send = 'outlook_reply_send';

async function setup(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'm365-reply-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const folder = path.join(root, 'approved');
  await fs.mkdir(folder);
  const file = path.join(folder, 'Report 1.xlsx');
  await fs.writeFile(file, content);
  const input = { account: 'work', message_id: 'A+B==', expected_to: to, text: 'Héllo,\nAttached.', attachment_paths: [file] };
  const original = { id: input.message_id, internetMessageId: '<original@example.com>', conversationId: 'thread',
    isDraft: false, sender: { emailAddress: { address: to } }, from: { emailAddress: { address: to } }, replyTo: [], subject: 'Quarterly report' };
  const config = { replies: { attachmentRoot: folder }, tenantId: 'tenant' };
  const posts = [];
  const graph = {
    get: async (endpoint, params) => {
      assert.equal(endpoint, '/me/messages/A%2BB%3D%3D');
      assert.ok(params.$select.includes('replyTo'));
      return original;
    },
    reply: async (id, body) => {
      posts.push({ id, body });
      return { status: 'accepted', request_id: 'request' };
    },
  };
  const store = new AccountStore(path.join(root, 'private'));
  const toolkit = createToolkit({ store, withAuthorized: async (alias, operation) => {
    assert.equal(alias, input.account);
    return operation(graph, { id: 'user', mail: from }, config);
  } });
  return { input, original, posts, config, graph, file, folder, root, toolkit };
}

test('preview resolves the actual thread and returns an exact private review with hashes, without a send', async t => {
  const { input, toolkit, posts } = await setup(t);
  const review = await toolkit.call(preview, input);
  assert.equal(review.from, from);
  assert.equal(review.to, to);
  assert.equal(review.subject, 'Re: Quarterly report');
  assert.equal(review.message_id, input.message_id);
  assert.equal(review.conversation_id, 'thread');
  assert.equal(review.text, input.text);
  assert.deepEqual(review.attachments, [{ name: 'Report 1.xlsx', bytes: 4, sha256: sha256(content) }]);
  assert.match(review.review_sha256, /^[a-f0-9]{64}$/);
  assert.equal(review.review_sha256, (await toolkit.call(preview, input)).review_sha256);
  assert.equal(posts.length, 0);
});

test('preview refuses misdirected, ambiguous, self, draft and malformed replies before reading files', async t => {
  const { toolkit, input, original, posts } = await setup(t);
  const address = value => ({ emailAddress: { address: value } });
  for (const patch of [{ from: address('wrong@example.com') }, { replyTo: [address('different@example.com')] },
    { replyTo: [address(to), address(to)] }, { replyTo: null }, { isDraft: true }, { id: 'other' },
    { internetMessageId: '<a@example.com>\r\nBcc: another@example.com' }, { conversationId: null },
    { subject: 'Hi\r\nCc: another@example.com' }]) {
    const saved = { ...original };
    Object.assign(original, patch);
    await assert.rejects(toolkit.call(preview, input), { code: 'REPLY_TARGET' });
    Object.assign(original, saved);
  }
  original.sender = original.from = address(from);
  await assert.rejects(toolkit.call(preview, { ...input, expected_to: from }), { code: 'REPLY_TARGET' });
  assert.equal(posts.length, 0);
});

function approved(input, review) {
  return { ...input, review_sha256: review.review_sha256, confirm_send: true };
}

test('approved direct reply submits one MIME message with the reviewed files and original threading headers', async t => {
  const { input, toolkit, posts, folder, original } = await setup(t);
  const pdf = path.join(folder, 'Notes.pdf');
  await fs.writeFile(pdf, 'example');
  input.attachment_paths.push(pdf);
  original.subject = 'RE: Café 📎';
  original.replyTo = [original.from];
  const review = await toolkit.call(preview, input);
  const result = await toolkit.call(send, approved(input, review));
  assert.equal(posts.length, 1);
  assert.equal(posts[0].id, input.message_id);
  const mime = Buffer.from(posts[0].body, 'base64').toString('ascii');
  assert.ok(mime.includes('From: ' + from + '\r\nTo: ' + to + '\r\n'));
  assert.ok(mime.includes('In-Reply-To: <original@example.com>\r\nReferences: <original@example.com>'));
  assert.ok(mime.includes('Subject: =?UTF-8?B?' + Buffer.from(original.subject).toString('base64') + '?='));
  assert.ok(!mime.includes('\r\nCc:') && !mime.includes('\r\nBcc:'));
  const boundary = mime.match(/multipart\/mixed; boundary="([^"]+)"/)[1];
  const parts = mime.split('--' + boundary).slice(1);
  assert.equal(parts.length, 4);
  assert.equal(parts[3], '--\r\n');
  const decode = part => Buffer.from(part.split('\r\n\r\n')[1], 'base64');
  assert.equal(decode(parts[0]).toString(), 'Héllo,\r\nAttached.');
  assert.match(parts[1], /spreadsheetml\.sheet/);
  assert.match(parts[1], /attachment; filename="Report 1.xlsx"/);
  assert.deepEqual(decode(parts[1]), content);
  assert.match(parts[2], /application\/pdf/);
  assert.equal(decode(parts[2]).toString(), 'example');
  assert.equal(result.status, 'accepted');
  assert.equal(result.request_id, 'request');
  assert.equal(result.review_sha256, review.review_sha256);
  assert.equal(result.text, undefined);
});

test('an accepted or uncertain reply cannot be sent twice using the same review', async t => {
  const { toolkit, input, posts, graph } = await setup(t);
  const first = approved(input, await toolkit.call(preview, input));
  const results = await Promise.allSettled([toolkit.call(send, first), toolkit.call(send, first)]);
  assert.equal(results.filter(row => row.status === 'fulfilled').length, 1);
  assert.equal(posts.length, 1);
  await assert.rejects(toolkit.call(send, first), { code: 'REPLY_ATTEMPTED' });
  input.text = 'A different reply';
  const next = approved(input, await toolkit.call(preview, input));
  graph.reply = async () => { throw new Error('Interrupted'); };
  await assert.rejects(toolkit.call(send, next), /Interrupted/);
  await assert.rejects(toolkit.call(send, next), { code: 'REPLY_ATTEMPTED' });
});

test('a definite provider rejection allows a new explicitly confirmed attempt', async t => {
  const { toolkit, input, graph, posts } = await setup(t);
  const request = approved(input, await toolkit.call(preview, input));
  const reply = graph.reply;
  graph.reply = async () => { throw new SafeError('GRAPH_HTTP_403', 'Denied'); };
  await assert.rejects(toolkit.call(send, request), { code: 'GRAPH_HTTP_403' });
  graph.reply = reply;
  await toolkit.call(send, request);
  assert.equal(posts.length, 1);
});

test('sender and From must agree for delegated messages', async t => {
  const { input, original, toolkit } = await setup(t);
  original.sender.emailAddress.address = 'delegate@example.com';
  await assert.rejects(toolkit.call(preview, input), { code: 'REPLY_TARGET' });
});

test('send requires the exact approved body, file bytes, thread and explicit confirmation', async t => {
  const { input, toolkit, posts, original, file } = await setup(t);
  const request = approved(input, await toolkit.call(preview, input));
  await assert.rejects(toolkit.call(send, input), { code: 'INPUT' });
  for (const patch of [{ confirm_send: false }, { confirm_send: 'true' }, { cc: [to] },
    { body: 'override' }, { attachment_paths: [] }, { attachment_paths: [file, file] },
    { attachment_paths: [3] }, { text: ' ' }, { review_sha256: 'invalid' }]) {
    await assert.rejects(toolkit.call(send, { ...request, ...patch }), { code: 'INPUT' });
  }
  await assert.rejects(toolkit.call(send, { ...request, text: 'different' }), { code: 'REVIEW_CHANGED' });
  original.subject = 'Changed subject';
  await assert.rejects(toolkit.call(send, request), { code: 'REVIEW_CHANGED' });
  original.subject = 'Quarterly report';
  await fs.writeFile(file, 'DIFF');
  await assert.rejects(toolkit.call(send, request), { code: 'REVIEW_CHANGED' });
  assert.equal(posts.length, 0);
});

test('read-only accounts cannot use either reply tool', async t => {
  const { config, toolkit, input, graph } = await setup(t);
  delete config.replies;
  graph.get = () => assert.fail('No message access expected');
  await assert.rejects(toolkit.call(preview, input), { code: 'REPLIES_DISABLED' });
  await assert.rejects(toolkit.call(send, approved(input, { review_sha256: 'a'.repeat(64) })), { code: 'REPLIES_DISABLED' });
});

test('files must be nonempty bounded regular files inside the configured directory without links', async t => {
  const { file, root, folder, input, toolkit, posts } = await setup(t);
  const outside = path.join(root, 'outside.pdf');
  const link = path.join(folder, 'link.pdf');
  const duplicate = path.join(folder, 'duplicate.pdf');
  await fs.writeFile(outside, content);
  await fs.symlink(outside, link);
  await fs.link(outside, duplicate);
  for (const item of [outside, link, duplicate, 'relative.pdf', folder + '/../outside.pdf', path.join(folder, 'missing.pdf')]) {
    await assert.rejects(toolkit.call(preview, { ...input, attachment_paths: [item] }), { code: 'ATTACHMENT_PATH' });
  }
  const large = path.join(folder, 'large.pdf');
  await fs.writeFile(large, Buffer.alloc(2 * 1024 * 1024));
  await assert.rejects(toolkit.call(preview, { ...input, attachment_paths: [large, file] }), { code: 'ATTACHMENT_LIMIT' });
  await fs.truncate(file, 0);
  await assert.rejects(toolkit.call(preview, input), { code: 'ATTACHMENT_LIMIT' });
  assert.equal(posts.length, 0);
});

test('even a broad attachment directory cannot expose this stack’s private account state', async t => {
  const { toolkit, root, config, input } = await setup(t);
  config.replies.attachmentRoot = root;
  const privateFile = path.join(root, 'private', 'config.json');
  await fs.mkdir(path.dirname(privateFile), { mode: 0o700 });
  await fs.writeFile(privateFile, '{}', { mode: 0o600 });
  await assert.rejects(toolkit.call(preview, { ...input, attachment_paths: [privateFile] }), { code: 'ATTACHMENT_PATH' });
});
