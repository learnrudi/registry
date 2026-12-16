import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { requestForJob } from '../src/compute-job.mjs'

test('the worker accepts only its own running first attempt and two lookup operations', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec('CREATE TABLE jobs(id,service_name,status,attempt,spec_hash,max_attempts,payload_json)')
    const insert = db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?,?,?)')
    const id = 'job_' + '1'.repeat(32)
    const spec = 'a'.repeat(64)
    const payload = { tool: 'hunter_email_verifier', arguments: { email: 'alex@example.org' } }
    insert.run(id, 'demo-lookup', 'running', 1, spec, 1, JSON.stringify(payload))
    const env = { RUDI_COMPUTE_JOB_ID: id, RUDI_COMPUTE_SERVICE: 'demo-lookup', RUDI_COMPUTE_SPEC_HASH: spec, RUDI_COMPUTE_ATTEMPT: '1' }
    assert.deepEqual(requestForJob(db, 'demo-lookup', env), payload)
    assert.throws(() => requestForJob(db, 'another-client', env))
    assert.throws(() => requestForJob(db, 'demo-lookup', { ...env, RUDI_COMPUTE_SPEC_HASH: 'b'.repeat(64) }))
    db.prepare('UPDATE jobs SET payload_json=?').run(JSON.stringify({ ...payload, tool: 'other' }))
    assert.throws(() => requestForJob(db, 'demo-lookup', env))
    db.prepare('UPDATE jobs SET payload_json=?,status=?').run(JSON.stringify(payload), 'succeeded')
    assert.throws(() => requestForJob(db, 'demo-lookup', env))
  } finally { db.close() }
})
