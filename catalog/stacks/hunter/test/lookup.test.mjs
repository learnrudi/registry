import test from 'node:test'
import assert from 'node:assert/strict'
import { lookup } from '../src/lookup.mjs'

const binding = { account: 'operator@example.org', apiKey: 'sample-key' }
const person = { domain: 'example.org', first_name: 'Alex', last_name: 'Example' }

test('a worker with a mismatched key stops before sending contact information', async () => {
  const urls = []
  const fetch = async url => {
    urls.push(new URL(url).pathname)
    return Response.json({ data: { email: 'different@example.org' } })
  }
  await assert.rejects(lookup('hunter_email_finder', person, binding, fetch), /account mismatch/i)
  assert.deepEqual(urls, ['/v2/account'])
})

test('Finder sends a validated name and domain only to Hunter under the bound account', async () => {
  const calls = []
  const fetch = async (url, options) => {
    calls.push({ url: new URL(url), options })
    return Response.json({ data: calls.length === 1 ? { email: binding.account } :
      { email: 'alex@example.org', score: 92, verification: { status: 'accept_all' } } })
  }
  const result = await lookup('hunter_email_finder', person, binding, fetch)
  assert.deepEqual(result, { email: 'alex@example.org', score: 92, status: 'accept_all' })
  assert.equal(calls[1].url.origin, 'https://api.hunter.io')
  assert.equal(calls[1].url.pathname, '/v2/email-finder')
  assert.deepEqual(Object.fromEntries(calls[1].url.searchParams), person)
  assert.equal(calls[1].options.headers['X-API-Key'], binding.apiKey)
  assert.equal(calls[1].options.redirect, 'error')
})

test('Verifier checks only the requested address and preserves an inconclusive result', async () => {
  const email = 'alex@example.org'
  const fetch = async url => {
    if (url.pathname === '/v2/account') return Response.json({ data: { email: binding.account } })
    assert.equal(url.pathname, '/v2/email-verifier')
    assert.deepEqual(Object.fromEntries(url.searchParams), { email })
    return Response.json({ data: { email, score: 72, status: 'accept_all', result: 'risky' } })
  }
  assert.deepEqual(await lookup('hunter_email_verifier', { email }, binding, fetch),
    { email, score: 72, status: 'accept_all', result: 'risky' })
})

test('malformed provider data and unrelated verification addresses never become findings', async () => {
  for (const [tool, args, bad] of [
    ['hunter_email_finder', person, { email: { bad: true } }],
    ['hunter_email_finder', person, { unrelated: 'body' }],
    ['hunter_email_verifier', { email: 'alex@example.org' }, { email: 'wrong@example.org', status: 'valid' }],
    ['hunter_email_verifier', { email: 'alex@example.org' }, { email: 'alex@example.org', status: '<invalid>' }]
  ]) {
    const fetch = async url => Response.json({ data: url.pathname.endsWith('/account') ? { email: binding.account } : bad })
    await assert.rejects(lookup(tool, args, binding, fetch), /Hunter returned/)
  }
})

test('input cannot choose a different client, provider URL or tool', async () => {
  let calls = 0
  const fetch = () => { calls++; throw new Error('unexpected call') }
  await assert.rejects(lookup('hunter_email_finder', { ...person, client: 'another' }, binding, fetch))
  await assert.rejects(lookup('hunter_email_finder', { ...person, domain: 'https://bad.test/a' }, binding, fetch))
  await assert.rejects(lookup('hunter_email_verifier', { email: 'broken' }, binding, fetch))
  await assert.rejects(lookup('other', {}, binding, fetch))
  await assert.rejects(lookup('hunter_email_finder', person, {}, fetch))
  assert.equal(calls, 0)
})
