import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Motion, perchAhead, still, type Stick } from '../src/core/motion'
import { parseSave } from '../src/core/storage'
import { at, dist, fresh } from '../src/core/types'
import { blocked, floor, makePlan, safe, worktop } from '../src/world/plan'

const plan = makePlan(fresh())
const left = Math.PI / 2
function move(m: Motion, ticks: number, input: Partial<Stick>, assist = true) {
  for (let i = 0; i < ticks; i++) {
    const before = m.p
    m.tick(1 / 120, { ...still(), ...input, jump: i === 0 && !!input.jump }, 0, plan, assist)
    assert.ok(!m.fell && !blocked(plan, m.p))
    assert.ok(dist(before, m.p) < 0.06 && Math.abs(before.y - m.p.y) < 0.08)
  }
}

test('A tap from the rug, a running jump and a leap against the workbench all reach the felt', () => {
  for (const [x, z] of [
    [0, 6.1],
    [-1.3, 6.1],
    [-2.00999, 6.1],
    [-1.31, 1.04],
    [-1.19, 2.4],
    [-1.86, 3.72],
    [-1.57, 4.18],
    [-1.57, 5.28],
  ]) {
    const m = new Motion(at(x, 0, z))
    assert.equal(perchAhead(plan, m.p, left), 'bench')
    move(m, 1, { x: -1, run: true, jump: true })
    assert.ok(m.jumped && !m.ground)
    move(m, 110, x === 0 ? {} : { x: -1, run: true })
    assert.ok(m.ground && m.p.y === worktop && m.p.x < -2.5 && m.p.x > -2.69)
    assert.ok(m.p.z >= 1.39 && m.p.z <= 5.69)
    assert.equal(safe(plan, m.p), undefined)
    assert.deepEqual(parseSave(JSON.stringify({ ...fresh(), place: m.safeSpot })).place, at(x, 0, z))
    move(m, 133, { x: 1, jump: true })
    assert.ok(m.ground && safe(plan, m.p))
    assert.equal(m.p.y, 0)
  }
})

test('A cat at rest can jump along the workbench from either end and walk back down', () => {
  for (const [z, angle] of [
    [6.84, 0],
    [0.71, Math.PI],
  ]) {
    const m = new Motion(at(-2.54, 0, z))
    m.angle = angle
    assert.equal(perchAhead(plan, m.p, angle), 'bench')
    move(m, 104, { jump: true })
    assert.ok(m.ground && m.p.y === worktop)
    move(m, 180, { forward: Math.cos(angle) })
    assert.ok(m.ground && m.p.y === worktop)
    move(m, 120, { x: 1 })
    assert.ok(m.ground && safe(plan, m.p))
    assert.equal(m.p.y, 0)
  }
})

test('Turning off assistance preserves manual control up to the bench and back', () => {
  const m = new Motion(at(-1.3, 0, 4.21))
  m.angle = left
  move(m, 120, { jump: true }, false)
  assert.deepEqual(m.p, at(-1.3, 0, 4.21))
  move(m, 108, { x: -1, jump: true }, false)
  assert.ok(m.ground && m.p.y === worktop)
  move(m, 110, { x: 1 }, false)
  assert.ok(m.ground)
  assert.equal(m.p.y, 0)
})

test('The suitcase, both crates and the pitched skylight support a landing and a step down', () => {
  for (const [tag, p, sign] of [
    ['rugbox', at(2.2, 0, 7.12), -1],
    ['box', at(4.72, 0.36, -5.62), 1],
    ['box', at(5.32, 0.36, -8.95), -1],
    ['skylight', at(3.21, 0.36, -1.84), 1],
  ] as const) {
    const m = new Motion(p)
    assert.equal(perchAhead(plan, p, sign === 1 ? 0 : Math.PI), tag)
    move(m, 90, { forward: sign, jump: true })
    move(m, 26, {})
    assert.ok(m.ground && m.p.y > p.y + 0.3)
    assert.equal(floor(plan, m.p.x, m.p.z, m.p.y + 0.1).y, m.p.y)
    move(m, 135, { forward: -sign })
    assert.ok(m.ground && safe(plan, m.p))
  }
})

test('No assisted pull along the bench, through a corner or across the locked gap', () => {
  assert.equal(perchAhead(plan, at(-1.72, 0, 4), 0), undefined)
  assert.equal(perchAhead(plan, at(0, 0.36, -11.9), 0), undefined)
  // This slant clips the post beside the two crates between coarse arc samples.
  assert.equal(perchAhead(plan, at(6.112, 0.36, -8.976), 2.803), undefined)
  const m = new Motion(at(-1.72, 0, 4))
  move(m, 112, { forward: 1, jump: true })
  assert.equal(m.p.x, -1.72)
  assert.equal(m.p.y, 0)
})
