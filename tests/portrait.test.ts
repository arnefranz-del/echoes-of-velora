import test from 'node:test'
import assert from 'node:assert/strict'
import { at, dist, fresh, flags, start } from '../src/core/types'
import { floor, makePlan, stations, type Plan } from '../src/world/plan'
import { portraitSeat } from '../src/world/portrait'

test('two-cat portraits belong to the epilogue and leave the save untouched', () => {
  const s = fresh()
  const plan = makePlan(s)
  assert.equal(portraitSeat(plan, s, start, 0), undefined)
  s.flags = [...flags]
  for (const era of [1926, 2126] as const) {
    s.era = era
    const before = structuredClone(s)
    const world = makePlan(s)
    for (const place of [at(7, 9.96, -131.77), start, at(0, 0.36, -4.3), at(18, 1.64, -73.4)]) {
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12
        const guest = portraitSeat(world, s, place, a)
        assert.ok(guest, JSON.stringify({ era, place, a }))
        const q = guest.seat
        assert.ok(Math.abs(dist(q, place) - 0.407) < 1e-6)
        assert.equal(q.y, place.y)
        const right = (q.x - place.x) * Math.cos(a) - (q.z - place.z) * Math.sin(a)
        assert.equal(Math.sign(right), era === 1926 ? 1 : -1)
        assert.ok((guest.angle - a) * right > 0)
        assert.equal(floor(world, q.x, q.z, q.y + 0.001).y, q.y)
      }
    }
    assert.deepEqual(s, before)
  }
})

test('the second cat changes sides near an obstacle and stays out of tight spaces', () => {
  const s = fresh()
  s.flags = [...flags]
  const world = makePlan(s)
  const studio = world.decks.find((d) => d.id === 'studio')!
  const wall = { tag: 'wall', x: 0.87, z: start.z, w: 0.23, d: 2, y: 0, h: 1 }
  const plan: Plan = { decks: [studio], blocks: [wall] }
  const swap = portraitSeat(plan, s, start, 0)
  assert.ok(swap && swap.seat.x < 0)
  plan.blocks.push({ ...wall, x: -wall.x })
  assert.equal(portraitSeat(plan, s, start, 0), undefined)
  plan.blocks = []
  for (const geometry of [{ w: 1.55 }, { riseX: 0.03 }, { kind: 'beam' as const }]) {
    plan.decks = [{ ...studio, ...geometry }]
    assert.equal(portraitSeat(plan, s, start, 0), undefined)
  }
  for (const place of [...stations, at(-5, 0.36, -3), at(0, 0.36, -12.9), at(0, 0.6, -4.3)]) {
    assert.equal(portraitSeat(world, s, place, 0), undefined)
  }
})
