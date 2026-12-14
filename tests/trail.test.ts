import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { still } from '../src/core/motion'
import { Session } from '../src/core/session'
import { interactions, target } from '../src/core/story'
import { findTrail, ScentGuide } from '../src/core/trail'
import { at, dist, flags, fresh, start, type Position, type Save } from '../src/core/types'
import { GuideLights } from '../src/render/guidelights'
import { blocked, floor, makePlan, worktop, type Plan } from '../src/world/plan'

const game = (era: Save['era'], progress: number): Save => ({
  ...fresh(),
  era,
  flags: flags.slice(0, progress),
})
function goal(s: Save, id: string) {
  const item = interactions(s).find((q) => q.id === id)
  assert.ok(item, id)
  return item
}
function supported(plan: Plan, points: Position[], reason: string) {
  assert.ok(points.length, reason)
  for (const q of points) {
    const { deck, y } = floor(plan, q.x, q.z, q.y + 0.02, 0)
    assert.ok(deck && deck.kind !== 'perch' && Math.abs(y - q.y) < 0.001, reason)
    assert.ok(!blocked(plan, q), reason)
  }
}

test('A sniff leads around walls and through the opening, including from the workbench', () => {
  const s = fresh(),
    plan = makePlan(s),
    basin = goal(s, 'well')
  for (const p of [start, at(-2.51, worktop, 5.07), at(0, -0.42, 12.31)]) {
    const path = findTrail(plan, p, basin)
    supported(plan, path, 'workshop')
    assert.ok(path.some((a) => !a.z && Math.abs(a.x) < 0.85))
    if (p.z > 10) assert.ok(path.some((a) => a.z === 10 && Math.abs(a.x) < 0.43))
  }
  assert.deepEqual(findTrail(plan, start, goal(s, 'market')), [])
})

test('Unbuilt bridges and a dry canal stay dark. After the sluice opens every pad is marked.', () => {
  const state = game(2126, 3)
  const p = at(18, 1.64, -47)
  const end = goal(state, 'glasshouse')
  assert.deepEqual(findTrail(makePlan(state), p, end), [])
  assert.deepEqual(findTrail(makePlan(game(1926, 5)), p, end), [])
  const plan = makePlan(game(2126, 5)),
    path = findTrail(plan, p, end)
  supported(plan, path, 'canal')
  const seen = new Set(path.map((q) => floor(plan, q.x, q.z, q.y + 0.02, 0).deck!.id))
  for (let i = 0; i < 3; i++) assert.ok(seen.has('lily-' + i))
  assert.equal(path.filter((q, i) => i && dist(q, path[i - 1]) > 1).length, 4)
})

test('A booth is a detour, not a required item. Directions change at the eastern walkway.', () => {
  const s = game(2126, 3),
    plan = makePlan(s)
  const p = at(0, 0.36, -26),
    booth = at(18.9, 1.64, -30.74)
  assert.match(target(s, p)[1][0], /Marktständen/)
  const [id, hint] = target(s, booth)
  assert.equal(id, 'cistern')
  assert.match(hint[1], /arch/)
  const path = findTrail(plan, p, goal(s, id))
  supported(plan, path, 'market')
  assert.ok(path.some((a) => a.x === 11 && Math.abs(a.z + 31) < 1.07))
  assert.ok(path.some((a) => a.z === -37 && Math.abs(a.x - 18) < 1.6))
})

test('Return routes exist from lower roofs, side quests and stairs in six stages of play', () => {
  for (const [year, n] of [
    [1926, 0],
    [2126, 3],
    [2126, 5],
    [1926, 6],
    [2126, 9],
    [2126, 11],
  ] as const) {
    const state = game(year, n),
      plan = makePlan(state)
    for (const deck of plan.decks) {
      const p = at(deck.x, deck.y, deck.z)
      if (deck.kind === 'perch' || blocked(plan, p)) continue
      if ((n < 3 && p.z < -16) || (n < 5 && p.z < -52) || (n < 9 && p.z < -90) || (n < 11 && p.z < -116))
        continue
      const [id] = target(state, p)
      const item = goal(state, id)
      if (dist(p, item) <= item.range) continue
      const route = findTrail(plan, p, item)
      supported(plan, route, `${n} ${year} ${deck.id} to ${id}`)
      assert.ok(dist(route.at(-1)!, item) <= item.range)
    }
  }
})

test('The visible route stays on the floor, is reused in place and clears on arrival or expiry', () => {
  const path = new ScentGuide(),
    s = fresh(),
    plan = makePlan(s),
    end = goal(s, 'well')
  const points = path.read(plan, start, end, 1)
  assert.ok(points?.length)
  assert.equal(points, path.read(plan, start, end, 2))
  const short = path.read(plan, points[10], end, 3)
  assert.equal(points[10], short?.[0])
  assert.equal(path.read(plan, end, end, 4), undefined)
  const guide = new GuideLights(),
    camera = new PerspectiveCamera()
  guide.draw(points, start, camera, 1926, 0, 3)
  assert.ok(guide.root.visible && guide.root.count > 3 && guide.root.count <= 25)
  guide.draw(undefined, start, camera, 1926, 1, 0)
  assert.ok(!guide.root.visible)
  guide.dispose()

  const session = new Session(s, () => {})
  assert.equal(Boolean(session.path), false)
  session.do('sniff')
  assert.ok(session.path?.length)
  for (let i = 0; i < 61; i++) session.advance(0.1, still(), true)
  assert.equal(session.path, undefined)
  assert.deepEqual(session.motion.p, start)
})
