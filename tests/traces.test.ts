import test from 'node:test'
import assert from 'node:assert/strict'
import { at, fresh } from '../src/core/types'
import { makePlan } from '../src/world/plan'
import { Trails } from '../src/render/traces'

test('Sniffing reveals only previous real steps on surfaces that still exist in the other year', () => {
  const t = new Trails(),
    s = fresh(),
    p = at(0, 0.36, -6)
  t.step(1926, p, 0)
  t.step(1926, at(0, 0.36, -7.2), 0)
  t.step(2126, at(0, 0.36, -17), 0)
  const old = makePlan(s)
  assert.equal(t.across(1926, old, p).length, 0)
  s.era = 2126
  const now = makePlan(s)
  assert.equal(t.across(2126, now, p).length, 1)
  for (let i = 0; i < 100; i++) t.step(1926, p, 0)
  assert.equal(t.across(2126, now, p).length, 38)
  t.clear()
  assert.deepEqual(t.across(2126, now, p), [])
})
