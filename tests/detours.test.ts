import test from 'node:test'
import assert from 'node:assert/strict'
import { Motion, still } from '../src/core/motion'
import { at, dist, flags, fresh, type Era, type Position, type Save } from '../src/core/types'
import { makePlan, safe, blocked, type Plan } from '../src/world/plan'
import { parseSave } from '../src/core/storage'

const dt = 1 / 120
const years = [1926, 2126] as const
const journey = (era: Era, complete = false): Save => ({
  ...fresh(),
  era,
  visited: ['well'],
  ...(complete && { flags: [...flags], west: 1, east: 3, vane: 3, bells: 3 }),
})
const resume = (s: Save, place: Position) => parseSave(JSON.stringify({ ...s, place }))

function walk(m: Motion, plan: Plan, axis: 'x' | 'z', goal: number, assist = true) {
  const sign = Math.sign(goal - m.p[axis])
  let ticks = 0
  while ((goal - m.p[axis]) * sign > 0.075 && ++ticks < 1000) {
    m.tick(dt, { ...still(), x: axis === 'x' ? sign : 0, forward: axis === 'z' ? -sign : 0 }, 0, plan, assist)
    assert.ok(!m.fell)
  }
  for (let i = 0; i < 50; i++) {
    m.tick(dt, still(), 0, plan, assist)
    assert.ok(!m.fell)
  }
  assert.ok(m.ground && Math.abs(m.p[axis] - goal) < 0.15, JSON.stringify({ p: m.p, axis, goal }))
  assert.ok(!blocked(plan, m.p))
  return safe(plan, m.p)?.id
}

function hop(m: Motion, plan: Plan, x: number, forward: number, tap = -1, assist = true) {
  const start = { ...m.p }
  // With no short landing the cat may still be approaching the rim
  // between presses. Measure the leap from the last point on the roof.
  let takeoff: Position | undefined
  let pushes = 0
  for (let i = 0; i < 160; i++) {
    const before = m.p,
      vy = m.vy
    m.tick(dt, { ...still(), x, forward, jump: i === 0 || i === tap }, 0, plan, assist)
    assert.ok(!m.fell && !blocked(plan, m.p), JSON.stringify({ start, x, forward, tap, p: m.p }))
    if (m.jumped && !takeoff) takeoff = before
    if (m.extended) {
      pushes++
      assert.ok(m.jumped && m.stretching)
    } else if (m.stretching && !m.ground) assert.ok(m.vy < vy)
    assert.ok(dist(before, m.p) < 0.069, 'no horizontal teleport')
    if (m.landed) break
  }
  assert.equal(pushes, Number(tap >= 0))
  if (pushes) assert.ok(takeoff && dist(takeoff, m.p) <= 4.8 + 1e-8)
  assert.ok(m.ground && !m.stretching)
  return safe(plan, m.p)?.id
}

test('Both roof edges lead down onto cloth, around the workshop and back through the low door', () => {
  for (const era of years) {
    const save = journey(era),
      plan = makePlan(save)
    for (const side of [-1, 1]) {
      const m = new Motion(at(side * 6.57, 0.36, -1.19))
      const face = side < 0 ? 'west' : 'east'
      assert.equal(walk(m, plan, 'x', side * 8.15), 'detour-' + face + '-shade')
      assert.equal(m.p.y, -0.42)
      assert.equal(walk(m, plan, 'z', 1.22), 'detour-' + face + '-corner')
      walk(m, plan, 'x', side * 5.61)
      assert.equal(walk(m, plan, 'z', 12.22), 'detour-' + face + '-porch')
      walk(m, plan, 'x', 0)
      assert.equal(walk(m, plan, 'z', 10.38), 'detour-catflap')
      assert.equal(m.p.y, -0.21)
      const reloaded = new Motion(resume(save, m.safeSpot).place)
      assert.equal(walk(reloaded, plan, 'z', 8.4), 'studio')
      assert.equal(walk(reloaded, plan, 'z', 12.14), 'detour-sunporch')
    }
  }
})

test('The awnings climb to the existing beams and a single hop gets back up from either lip', () => {
  for (const era of years) {
    const plan = makePlan(journey(era))
    for (const side of [-1, 1]) {
      const m = new Motion(at(side * 8.26, -0.42, -12.1))
      const face = side < 0 ? 'west' : 'east'
      const crossing = side < 0 ? -6.8 : -8.84
      assert.equal(walk(m, plan, 'z', crossing), side < 0 ? 'spar' : 'wash')
      assert.equal(walk(m, plan, 'z', -1.37), 'detour-' + face + '-shade')
      assert.equal(walk(m, plan, 'z', -12.1), 'detour-' + face + '-awning')
      walk(m, plan, 'z', -1.37)
      assert.equal(hop(m, plan, -side, 0), 'atelier')
      // Releasing as the front paws leave the upper roof must never pin
      // the cat against the facade of that same roof.
      m.warp(at(side * 7.077, -0.42, -1.37))
      walk(m, plan, 'x', side * 7.88)
      assert.equal(hop(m, plan, -side, 0), 'atelier')
    }
    const front = new Motion(at(0, 0.36, -11.8))
    assert.equal(walk(front, plan, 'z', -13.84), 'detour-valance')
    assert.equal(hop(front, plan, 0, -1), 'atelier')
  }
})

test('A second push reaches the two neighbouring roofs. Short jumps using the awnings also work.', () => {
  for (const era of years) {
    const plan = makePlan(journey(era))
    for (const side of [-1, 1]) {
      const z = side < 0 ? -10.05 : -2.62
      const start = at(side * 6.6, 0.36, z)
      const roof = side < 0 ? 'detour-cooper' : 'detour-study'
      const cloth = side < 0 ? 'detour-west-awning' : 'detour-east-shade'
      const single = new Motion(start)
      assert.equal(hop(single, plan, side, 0), cloth)
      assert.equal(hop(single, plan, side, 0), roof)
      for (const assist of [true, false]) {
        for (const second of [9, 26, 38]) {
          const m = new Motion(start)
          assert.equal(hop(m, plan, side, 0, second, assist), roof)
          assert.ok(dist(start, m.p) > 4.27 && dist(start, m.p) < 4.88)
          assert.equal(hop(m, plan, -side, 0, 22, assist), 'atelier')
        }
      }
    }
  }
})

test('A quick second tap can cross the workshop gap at either end of the input window', () => {
  for (const era of years) {
    const plan = makePlan(journey(era))
    for (const side of [-1, 1]) {
      const z = side < 0 ? -10.05 : -2.61
      const start = at(side * 6.525, 0.36, z)
      for (const tap of [2, 19, 28, 38, 48, 55]) {
        const m = new Motion(start)
        const roof = side < 0 ? 'detour-cooper' : 'detour-study'
        assert.equal(hop(m, plan, side, 0, tap), roof, 'outbound tap ' + tap)
        assert.equal(hop(m, plan, -side, 0, tap), 'atelier', 'return tap ' + tap)
      }
    }
  }
})

test('Holding, a third press, walking off an eave and a late tap cannot create repeated pushes', () => {
  const plan = makePlan(fresh())
  for (const presses of ['held', 'third', 'late', 'drop']) {
    const m = new Motion(presses === 'drop' ? at(6.88, 0.36, -2.61) : at(0, 0.36, -2.39))
    let extensions = 0,
      launches = 0
    for (let i = 0; i < 148; i++) {
      const jump =
        presses === 'held' ||
        (presses === 'drop' ? i === 29 : i === 0 || (presses === 'third' ? i === 19 || i === 41 : i === 61))
      m.tick(
        dt,
        { ...still(), jump, forward: presses === 'drop' ? 0 : 1, x: presses === 'drop' ? 1 : 0 },
        0,
        plan,
      )
      if (m.extended) extensions++
      if (m.jumped) launches++
      assert.ok(!m.fell)
    }
    assert.equal(extensions, presses === 'third' ? 1 : 0)
    assert.equal(launches, presses === 'drop' ? 0 : 1 + extensions)
    assert.ok(m.ground)
  }
})

test('A long leap from the pigeon loft opens a shortcut to the lantern and back', () => {
  for (const era of years) {
    const plan = makePlan(journey(era, true))
    for (const assist of [true, false]) {
      const m = new Motion(at(-3, 1.64, -77.71))
      assert.equal(hop(m, plan, 0, 1, 20, assist), 'detour-lantern')
      assert.equal(walk(m, plan, 'z', -82.32, assist), 'detour-lantern')
      assert.equal(hop(m, plan, 0, -1, 20, assist), 'pigeon')
    }
  }
})

test('Later lower roofs have a way back in either year', () => {
  for (const era of years) {
    const plan = makePlan(journey(era, true))
    for (const [x, y, z, sign, roof] of [
      [-8.45, -0.4, -29, 1, 'market'],
      [8.44, -0.4, -22.58, -1, 'market'],
      [11.36, 0.02, -27.28, 1, 'detour-counter'],
      [13.23, 0.84, -27.28, 1, 'arcade'],
      [6.76, 0.87, -46, 1, 'quay'],
      [5.74, 0.88, -67.12, -1, 'pigeon'],
      [9.29, 0.88, -69.25, 1, 'grove'],
      [-2.27, 2.11, -84, 1, 'detour-lens'],
      [0.83, 2.76, -84, 1, 'lightwell'],
      [-4.12, 5.08, -103.7, 1, 'detour-west-chime'],
      [-2, 4.76, -103.7, 1, 'spire'],
      [16.4, 4.76, -105, 1, 'detour-peal'],
      [18.37, 5.54, -105, 1, 'detour-keys'],
      [20.14, 6.42, -105, 1, 'starbell'],
    ] as const) {
      const m = new Motion(at(x, y, z))
      assert.equal(hop(m, plan, sign, 0), roof)
    }
  }
})

test('Every detour supports save and reload within its own chapter only', () => {
  for (const era of years) {
    const save = journey(era, true),
      plan = makePlan(save)
    for (const d of plan.decks.filter((d) => d.id.startsWith('detour-'))) {
      const p = at(d.x, d.y, d.z)
      assert.equal(safe(plan, p)?.id, d.id)
      assert.deepEqual(resume(save, p).place, p)
      if (d.z < -20) assert.throws(() => resume(journey(era), p))
    }
    const first = journey(era)
    assert.deepEqual(resume(first, at(0, -0.42, -13.8)).place, at(0, -0.42, -13.8))
  }
})

test('A running double tap at a locked crossing halts at the rim without taking off or returning', () => {
  for (const era of years) {
    const plan = makePlan(journey(era))
    for (const initial of [
      at(0, -0.42, -14.5),
      at(18, 1.64, -51.61),
      at(7, 3.54, -88.6),
      at(7, 5.54, -114.6),
    ]) {
      for (const assist of [true, false]) {
        const m = new Motion(initial)
        m.vz = -4.65
        let alerts = 0
        for (let i = 0; i < 169; i++) {
          const before = m.p
          m.tick(dt, { ...still(), forward: 1, run: true, jump: i === 0 || i === 24 }, 0, plan, assist)
          if (m.edge) alerts++
          assert.ok(!m.fell && !m.jumped && !m.canExtend && m.ground)
          assert.ok(m.p.z <= before.z && dist(before, m.p) <= dt * 4.65 + 1e-8)
          assert.equal(m.p.y, initial.y)
        }
        assert.equal(alerts, 1)
        assert.equal(m.speed, 0)
        assert.ok(safe(plan, m.p))
        assert.ok(initial.z - m.p.z < 0.13)
      }
    }
  }
})

for (const era of years) {
  const cases = [
    [at(13.18, 0.84, -27.62), 'tea'],
    [at(20.15, 6.42, -105.435), 'east-chime'],
  ] as const
  const drops: (readonly [Position, string])[] = [...cases]
  if (era === 2126) drops.push([at(3.4, 0.36, -11.7), 'east-valance'])
  for (const [from, to] of drops)
    test('A diagonal sprint down to ' + to + ' stays on the lower roof in ' + era, () => {
      const world = makePlan(journey(era, true))
      const m = new Motion(from)
      let landed = false
      for (let i = 0; i < 240; i++) {
        m.tick(dt, { ...still(), run: true, x: -1, forward: 1 }, 0, world, true)
        assert.ok(!m.fell, 'lost the edge at ' + i + ' ' + JSON.stringify(m.p))
        if (m.landed) landed = true
      }
      assert.ok(landed && m.ground)
      assert.ok(m.p.y < from.y)
      assert.ok(!blocked(world, m.p))
    })
}
test('A late tap during a step down cannot turn the descent into a blind jump', () => {
  const plan = makePlan(journey(2126, true))
  // Isolate a gap with no assisting branch in range.
  plan.decks = plan.decks.filter((d) => d.id !== 'living-wood')
  for (const assist of [true, false]) {
    const m = new Motion(at(3.4, 0.36, -11.7))
    const run = { ...still(), run: true, x: -1, forward: 1 }
    for (let i = 0; i < 59; i++) m.tick(dt, run, 0, plan, assist)
    assert.ok(!m.ground)
    m.tick(dt, { ...run, jump: true }, 0, plan, assist)
    assert.ok(!m.jumped && m.vy < 0)
    for (let i = 0; i < 120; i++) {
      m.tick(dt, run, 0, plan, assist)
      assert.ok(!m.fell && m.p.z >= -14.5 && m.p.x >= 1.65)
    }
    assert.equal(safe(plan, m.p)?.id, 'detour-east-valance')
  }
})
