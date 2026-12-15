import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { SafeError } from './contracts.js';

const TYPES = {
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.pdf': 'application/pdf', '.csv': 'text/csv', '.txt': 'text/plain',
  '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
};

// Fold encoded words on Unicode character boundaries. Never interpolate a raw subject.
function subjectHeader(subject) {
  const chunks = [];
  let chunk = '';
  for (const char of subject) {
    if (Buffer.byteLength(chunk + char) > 42) {
      chunks.push(chunk);
      chunk = '';
    }
    chunk += char;
  }
  chunks.push(chunk);
  return chunks.map(value => '=?UTF-8?B?' + Buffer.from(value).toString('base64') + '?=').join('\r\n ');
}

function payload(bytes) {
  return bytes.toString('base64').match(/.{1,76}/g).join('\r\n');
}

// All headers come from the validated review or fixed constants. The boundary
// contains a hyphen, which cannot occur in the base64-encoded parts.
export function encodeReply(review, files) {
  const boundary = 'rudi-' + randomUUID();
  const lines = [
    'From: ' + review.from, 'To: ' + review.to, 'Date: ' + new Date().toUTCString(),
    'Subject: ' + subjectHeader(review.subject),
    'In-Reply-To: ' + review.in_reply_to, 'References: ' + review.in_reply_to,
    'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + boundary + '"', '',
    '--' + boundary, 'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64', '', payload(Buffer.from(review.text.replace(/\r\n?|\n/g, '\r\n'))),
  ];
  for (const { metadata: { name }, bytes } of files) {
    const type = TYPES[path.extname(name).toLowerCase()] ?? 'application/octet-stream';
    lines.push('--' + boundary, 'Content-Type: ' + type, 'Content-Transfer-Encoding: base64',
      'Content-Disposition: attachment; filename="' + name + '"', '', payload(bytes));
  }
  lines.push('--' + boundary + '--', '');
  const message = Buffer.from(lines.join('\r\n')).toString('base64');
  if (message.length > 4000000) throw new SafeError('ATTACHMENT_LIMIT', 'Encoded reply exceeds 4 MB.');
  return message;
}
