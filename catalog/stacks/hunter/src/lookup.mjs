const domainPattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i

function validEmail(value) {
  if (typeof value !== 'string' || value.length > 254 || /[\s\x00-\x1f\x7f]/.test(value)) return false
  const parts = value.split('@')
  return parts.length === 2 && parts[0].length > 0 && parts[0].length <= 64 && domainPattern.test(parts[1])
}

function verifierInput(args) {
  if (!args || Object.keys(args).join(',') !== 'email' || !validEmail(args.email)) {
    throw new Error('Verifier requires a work email address.')
  }
  return { email: args.email }
}

function finderInput(args) {
  if (!args || Object.keys(args).sort().join(',') !== 'domain,first_name,last_name') {
    throw new Error('Finder requires domain, first_name and last_name.')
  }
  if (!domainPattern.test(args.domain) || typeof args.domain !== 'string') throw new Error('Invalid company domain.')
  for (const part of [args.first_name, args.last_name]) {
    if (typeof part !== 'string' || !part.trim() || part.length > 100 || /[\u0000-\u001f\u007f]/u.test(part)) {
      throw new Error('Invalid person name.')
    }
  }
  return { domain: args.domain.toLowerCase(), first_name: args.first_name.trim(), last_name: args.last_name.trim() }
}

const origin = 'https://api.hunter.io/v2/'

async function request(endpoint, params, apiKey, fetch) {
  const url = new URL(endpoint, origin)
  url.search = new URLSearchParams(params).toString()
  let response
  try {
    response = await fetch(url, {
      headers: { 'X-API-Key': apiKey, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(12000)
    })
  } catch {
    throw new Error('Hunter request failed or timed out.')
  }
  if (!response.ok) throw new Error('Hunter returned HTTP ' + response.status + '.')
  const body = await response.json().catch(() => null)
  if (!body?.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
    throw new Error('Hunter returned an unexpected response.')
  }
  return body.data
}

const statuses = new Set(['valid', 'invalid', 'accept_all', 'webmail', 'disposable', 'unknown', 'blocked', 'pending', 'smtp_disabled'])
const results = new Set(['deliverable', 'undeliverable', 'risky', 'unknown'])

function providerError() {
  return new Error('Hunter returned an unexpected response.')
}

function normalize(data, finder, params) {
  if (!Object.hasOwn(data, 'email')) throw providerError()
  if (finder && data.email === null) return { email: null, score: null, status: null }
  if (!validEmail(data.email)) throw providerError()
  const score = data.score ?? null
  if (score !== null && (!Number.isInteger(score) || score < 0 || score > 100)) throw providerError()
  const status = (finder ? data.verification?.status : data.status) ?? null
  if (!(finder && status === null) && !statuses.has(status)) throw providerError()
  if (finder) return { email: data.email, score, status }
  if (data.email.toLowerCase() !== params.email.toLowerCase()) throw providerError()
  const result = data.result ?? null
  if (result !== null && !results.has(result)) throw providerError()
  return { email: data.email, score, status, result }
}

export async function lookup(name, args, binding, fetch = globalThis.fetch) {
  if (!binding.account || !binding.apiKey) throw new Error('Hunter client binding is incomplete.')
  const finder = name === 'hunter_email_finder'
  if (!finder && name !== 'hunter_email_verifier') throw new Error('Unknown Hunter tool.')
  const params = finder ? finderInput(args) : verifierInput(args)
  const account = await request('account', {}, binding.apiKey, fetch)
  if (typeof account.email !== 'string' || account.email.toLowerCase() !== binding.account.toLowerCase()) {
    throw new Error('Hunter account mismatch.')
  }
  const data = await request(finder ? 'email-finder' : 'email-verifier', params, binding.apiKey, fetch)
  return normalize(data, finder, params)
}
