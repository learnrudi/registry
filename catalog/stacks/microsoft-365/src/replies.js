import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { constants } from 'node:fs';
import { SafeError } from './contracts.js';
import { identifier } from './graph.js';
import { encodeReply } from './reply-mime.js';

const sha256 = data => createHash('sha256').update(data).digest('hex');
const MAX_BYTES = 2 * 1024 * 1024;
const PARENT_FIELDS = 'id,from,sender,replyTo,subject,conversationId,internetMessageId,isDraft';

async function readFile(root, file, remaining) {
  const name = path.basename(file);
  if (!file.startsWith(root + path.sep) || path.resolve(file) !== file ||
      !/^[A-Za-z0-9][A-Za-z0-9._ -]{0,179}$/.test(name) || /[. ]$/.test(name) ||
      await fs.realpath(file) !== file) {
    throw new SafeError('ATTACHMENT_PATH', 'Choose a canonical file under the approved attachment directory with a safe ASCII name.');
  }
  const source = await fs.lstat(file);
  if (!source.isFile() || source.nlink !== 1) throw new SafeError('ATTACHMENT_PATH', 'Attachments must be regular files without links.');
  const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.nlink !== 1 || stat.dev !== source.dev || stat.ino !== source.ino ||
        await fs.realpath(file) !== file) {
      throw new SafeError('ATTACHMENT_PATH', 'Attachments must be regular files without links.');
    }
    if (!stat.size || stat.size > remaining) throw new SafeError('ATTACHMENT_LIMIT', 'Use nonempty files totaling at most 2 MiB.');
    const data = Buffer.alloc(stat.size + 1);
    let offset = 0;
    while (offset < data.length) {
      const { bytesRead } = await handle.read(data, offset, data.length - offset);
      if (!bytesRead) break;
      offset += bytesRead;
    }
    if (offset !== stat.size) throw new SafeError('ATTACHMENT_CHANGED', 'File changed or was only partially read. Review again.');
    const bytes = data.subarray(0, offset);
    return { metadata: { name, bytes: offset, sha256: sha256(bytes) }, bytes };
  } finally { await handle.close(); }
}

async function readFiles(root, paths, stateRoot) {
  const files = [];
  let remaining = MAX_BYTES;
  for (const file of paths) {
    if (file.toLowerCase().startsWith(stateRoot.toLowerCase() + path.sep)) {
      throw new SafeError('ATTACHMENT_PATH', 'Private account state cannot be attached.');
    }
    const item = await readFile(root, file, remaining).catch(error => {
      if (error instanceof SafeError) throw error;
      throw new SafeError('ATTACHMENT_PATH', 'Unable to read an approved local attachment safely.');
    });
    if (files.some(other => other.metadata.name.toLowerCase() === item.metadata.name.toLowerCase())) {
      throw new SafeError('INPUT', 'Use unique attachment names.');
    }
    files.push(item);
    remaining -= item.bytes.length;
  }
  return files;
}

function mailbox(address) {
  return typeof address === 'string' && address.length <= 254 &&
    /^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address);
}

function validateTarget(parent, input, profile) {
  // Graph can derive the MIME recipient from the sender. Refuse any conflicting Reply-To.
  const sender = parent?.from?.emailAddress?.address;
  const actualSender = parent?.sender?.emailAddress?.address;
  const from = profile.mail || profile.userPrincipalName;
  const replies = parent?.replyTo;
  const matchesSender = address => mailbox(address) && address.toLowerCase() === sender.toLowerCase();
  if (!mailbox(sender) || !matchesSender(actualSender) || !mailbox(from) || !matchesSender(input.expected_to) ||
      [from, profile.userPrincipalName].some(matchesSender) ||
      !Array.isArray(replies) || replies.length > 1 ||
      (replies.length && !matchesSender(replies[0]?.emailAddress?.address)) ||
      parent.id !== input.message_id || parent.isDraft !== false ||
      typeof parent.subject !== 'string' || parent.subject.length > 512 || /[\x00-\x1f\x7f]/.test(parent.subject) ||
      typeof parent.conversationId !== 'string' || !/^[A-Za-z0-9+/=_-]{1,2048}$/.test(parent.conversationId) ||
      typeof parent.internetMessageId !== 'string' || !/^<[^<>\s@]+@[^<>\s@]+>$/.test(parent.internetMessageId) ||
      !/^[\x21-\x7e]{3,900}$/.test(parent.internetMessageId)) {
    throw new SafeError('REPLY_TARGET', 'Verify the original received message and single matching sender. Drafts, self and differing Reply-To are unsupported.');
  }
  return { from, to: sender };
}

export async function replyWithAttachments(accounts, input, send) {
  return accounts.withAuthorized(input.account, async (graph, profile, config) => {
    if (!config.replies) throw new SafeError('REPLIES_DISABLED', 'Replies are disabled for this account.');
    const parent = await graph.get('/me/messages/' + identifier(input.message_id), { '$select': PARENT_FIELDS });
    const target = validateTarget(parent, input, profile);
    if (!input.text.trim() || !input.text.isWellFormed() || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(input.text)) {
      throw new SafeError('INPUT', 'Provide a nonempty plain-text reply without control characters.');
    }
    const files = await readFiles(config.replies.attachmentRoot, input.attachment_paths, accounts.store.root);
    const review = {
      account: input.account, ...target,
      message_id: parent.id, conversation_id: parent.conversationId, in_reply_to: parent.internetMessageId,
      subject: /^re:/i.test(parent.subject) ? parent.subject : 'Re: ' + parent.subject,
      text: input.text, attachments: files.map(file => file.metadata),
    };
    const digest = sha256(JSON.stringify([config.tenantId, profile.id, input.attachment_paths, review]));
    if (!send) return { ...review, review_sha256: digest };
    if (input.confirm_send !== true || input.review_sha256 !== digest) {
      throw new SafeError('REVIEW_CHANGED', 'The reply differs from the approved preview. Preview and approve again.');
    }
    const mime = encodeReply(review, files);
    const receipt = await accounts.store.submitReply(input.account, digest, () => graph.reply(parent.id, mime));
    return { ...receipt, account: input.account, message_id: parent.id, conversation_id: parent.conversationId,
      to: review.to, attachments: review.attachments, review_sha256: digest };
  });
}
