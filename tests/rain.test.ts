import test from 'node:test'
import assert from 'node:assert/strict'
import { at } from '../src/core/types'
import { damp, PawWater, type RainPatch } from '../src/render/rain'

test('A rotating puddle wets only paws inside its body on the same roof', () => {
  const a: RainPatch = { ...at(2, 0.36, -6), r: 1, width: 0.32, c: 1, s: 0 }
  assert.equal(damp(at(2.6, 0.36, -6), a), true)
  assert.equal(damp(at(2.6, 0.54, -6), a), false)
  assert.equal(damp(at(2, 0.36, -5.7), a), false)
  const b = { ...a, c: 0, s: 1 }
  assert.equal(damp(at(2.6, 0.36, -6), b), false)
  assert.equal(damp(at(2, 0.36, -5.4), b), true)
})
test('Stepping out leaves fading, short-lived prints. A crossing clears the wet trail', () => {
  const water = new PawWater(),
    p = at(2, 0.36, -6)
  water.step(p, 0, 0, false)
  water.step(p, 0, 0.1, true)
  assert.equal(water.prints.length, 0)
  for (let i = 0; i < 30; i++) water.step(p, 1, 0.2 + i * 0.14, false)
  const n = water.prints.length
  assert.ok(n >= 5 && n < 11)
  assert.ok(water.prints.slice(1).every((a, i) => a.amount < water.prints[i].amount))
  water.step(p, 1, 6, true)
  water.step(p, 1, 12, false)
  assert.equal(water.prints.length, n)
  for (let i = 0; i < 500; i++) water.step(p, 0, 14 + i * 0.2, i % 5 === 0)
  assert.equal(water.prints.length, 32)
  water.clear()
  water.step(p, 0, 118, false)
  assert.equal(water.prints.length, 0)
})
