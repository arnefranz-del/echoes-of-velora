import test from 'node:test'
import assert from 'node:assert/strict'
import { Motion, still, type Stick } from '../src/core/motion'
import { fresh, at, dist, has, flags } from '../src/core/types'
import { Session } from '../src/core/session'
import { makePlan, safe, blocked } from '../src/world/plan'
import { parseSave } from '../src/core/storage'

test('Fixed steps preserve ground travel and jump buffering at changing frame rates', () => {
  const samples = (frames: number[]) => {
    const g = new Session(fresh(), () => {})
    let time = 0,
      count = 0
    while (time < 3.41) {
      const dt = Math.min(frames[count++ % frames.length], 3.41 - time)
      g.advance(dt, { ...still(), forward: 1, jump: time === 0 }, true)
      time += dt
    }
    return g.motion.p
  }
  const reference = samples([1 / 120])
  for (const frames of [[1 / 24], [1 / 60], [1 / 144], [0.043, 0.07, 0.017, 0.008]])
    assert.ok(dist(reference, samples(frames)) < 0.021)
})
test('Workshop collisions and an attempted running leap past the awning keep the paws on the roof', () => {
  const s = fresh(),
    g = new Session(s, () => {})
  const run = (n: number, v: Partial<Stick>) => {
    for (let i = 0; i < n; ++i) g.advance(1 / 60, { ...still(), ...v }, true)
  }
  run(60, { x: 1, run: true })
  assert.ok(g.motion.p.x < 2.54)
  run(125, { forward: 1 })
  assert.ok(g.motion.p.z > 0.25)
  for (const assist of [true, false]) {
    const m = new Motion(at(0, 0.36, -12.4)),
      world = makePlan(s)
    m.vz = -4.65
    let warnings = 0
    for (let i = 0; i < 190; ++i) {
      const before = m.p
      m.tick(1 / 120, { ...still(), forward: 1, run: true, jump: true }, 0, world, assist)
      if (m.edge) warnings++
      assert.ok(!m.fell && !m.jumped && !m.canExtend && m.ground)
      assert.ok(m.p.z <= before.z && dist(before, m.p) <= 4.65 / 120 + 1e-8)
      assert.equal(safe(world, m.p)?.id, 'atelier')
    }
    assert.equal(warnings, 1)
    assert.ok(m.p.z > -12.72 && m.p.z < -12.64 && m.speed === 0)
    // Release the attempted leap. A deliberate step down remains possible.
    m.tick(1 / 120, still(), 0, world, assist)
    for (let i = 0; i < 90; ++i) m.tick(1 / 120, { ...still(), forward: 1 }, 0, world, assist)
    assert.equal(safe(world, m.p)?.id, 'detour-valance')
  }
})
test('A complete fixed-step route reaches both banks, restores a carried item and explores after the reunion', () => {
  let steps = 0,
    slipped = false,
    finish = false,
    game: Session
  function create(s = fresh()): Session {
    return new Session(s, (e) => {
      if (e.kind === 'save') {
        parseSave(JSON.stringify(s))
        steps++
      }
      if (e.kind === 'finish') finish = true
    })
  }
  game = create()
  function advance(n: number, control: Partial<Stick> = {}) {
    for (let i = 0; i < n; i++) {
      game.advance(1 / 60, { ...still(), ...control, jump: i === 0 && !!control.jump }, true)
      assert.equal(game.fall, 0, 'Unintended recovery at ' + JSON.stringify(game.motion.p))
      if (game.motion.p.z < -74 && game.action === 'slip') slipped = true
    }
  }
  function move(axis: 'x' | 'z', n: number, jump = false) {
    const pos = () => game.motion.p
    const gap = n - pos()[axis]
    if (Math.abs(gap) < 0.12) return
    const sign = Math.sign(gap)
    const input = { x: axis === 'x' ? sign : 0, forward: axis === 'z' ? -sign : 0, run: false }
    let count = 0
    while ((n - pos()[axis]) * sign > 0.081 && ++count < 1200) {
      advance(1, { ...input, jump: jump && count === 1 })
    }
    advance(22)
    assert.ok(
      Math.abs(pos()[axis] - n) < 0.17,
      `Cannot reach ${axis}=${n}, stopped at ${JSON.stringify(pos())}`,
    )
    assert.ok(!blocked(game.plan, pos()))
  }
  const x = (n: number, jump = false) => move('x', n, jump)
  const z = (n: number, jump = false) => move('z', n, jump)
  const use = (id: string) => {
    assert.equal(game.selected?.id, id, `Expected ${id} at ${JSON.stringify(game.motion.p)}`)
    game.do('interact')
    advance(63)
  }
  const reload = () => {
    game.persist()
    game = create(parseSave(JSON.stringify(game.state)))
    advance(3)
  }
  z(4.2)
  x(-1.32)
  use('watch')
  x(0)
  z(-6.34)
  use('well')
  z(-10.74)
  use('gap')
  z(-7.12)
  use('well')
  z(-10.72)
  x(1.48)
  use('seed')
  x(4.42)
  use('water')
  x(0)
  z(-7.2)
  use('well')
  z(-26)
  z(-30.95)
  x(18)
  z(-47.5)
  use('mark')
  z(-44.5)
  use('cistern')
  z(-46.96)
  x(10.24)
  use('west')
  use('west')
  x(25.71)
  use('east')
  use('east')
  x(18)
  z(-44.5)
  use('cistern')
  x(20.35)
  z(-51.5)
  x(18)
  for (const n of [-54.35, -58, -61.65, -65.1]) z(n, true)
  z(-70)
  use('glasshouse')
  z(-72.6)
  x(36)
  z(-76.91)
  use('prism')
  reload()
  z(-72.6)
  x(-4.3)
  z(-73.51)
  use('cached')
  x(-1.33)
  z(-69.8)
  use('nest')
  z(-72.6)
  x(-4.33)
  z(-73.49)
  use('retrieved')
  z(-72.6)
  x(7)
  z(-85.08)
  x(4.71)
  use('light')
  x(7)
  z(-103.43)
  use('summit')
  x(5.18)
  use('score')
  x(7)
  use('summit')
  z(-108.88)
  x(26)
  z(-109.85)
  use('starbell')
  z(-108.88)
  x(-12)
  z(-109.85)
  use('moonbell')
  z(-108.88)
  x(7)
  z(-109.82)
  use('sunbell')
  x(9)
  z(-113.72)
  x(7)
  z(-134)
  use('together')
  advance(743)
  assert.ok(finish)
  game.endScene()
  z(-129.4)
  use('oriel')
  assert.equal(game.state.era, 1926)
  z(-121.8)
  assert.ok(has(game.state, 'together'))
  assert.ok(slipped)
  assert.ok(steps > 24)
})
test('All puzzle stations remain walkable and the assisted route works both ways', () => {
  const s = fresh()
  s.flags = [...flags]
  s.era = 2126
  const plan = makePlan(s)
  for (const [x, z, axis, direction] of [
    [18, -64.7, 'z', 1],
    [18, -61.62, 'z', 1],
    [18, -58, 'z', 1],
    [18, -54.4, 'z', 1],
    [-24.05, -7.2, 'x', -1],
    [-26.5, -7.2, 'x', 1],
    [30.64, -109, 'x', 1],
    [33.1, -109, 'x', -1],
  ] as const) {
    const p = plan.decks.find((d) => Math.abs(d.x - x) < d.w * 0.5 && Math.abs(d.z - z) < d.d * 0.5)!
    const m = new Motion(at(x, p.y, z))
    for (let i = 0; i < 120; i++) {
      m.tick(
        1 / 120,
        {
          ...still(),
          x: axis === 'x' ? direction : 0,
          forward: axis === 'z' ? -direction : 0,
          jump: i === 0,
        },
        0,
        plan,
        true,
      )
    }
    assert.ok(
      m.ground && safe(plan, m.p) && dist(m.p, { x, z }) > 1.55,
      JSON.stringify({ x, z, landing: m.p }),
    )
  }
})

test('Jumping at short props and glazing permits a stable landing and an exit', () => {
  const plan = makePlan(fresh())
  for (const [x, y, z, sign] of [
    [4.72, 0.36, -5.62, 1],
    [2.2, 0, 7.12, -1],
    [3.21, 0.36, -1.84, 1],
    [1.48, 0.36, -10.07, 1],
    [1.48, 0.36, -10.52, 1],
  ]) {
    const m = new Motion(at(x, y, z))
    for (let i = 0; i < 124; i++) {
      m.tick(1 / 120, { ...still(), forward: i < 88 ? sign : 0, jump: i === 0 }, 0, plan, true)
      assert.ok(!m.fell && !blocked(plan, m.p), JSON.stringify(m.p))
    }
    assert.ok(m.ground && (z === -10.07 || m.p.y > y), JSON.stringify(m.p))
    assert.ok(safe(plan, m.safeSpot))
    const start = { ...m.p }
    for (let i = 0; i < 123; i++) m.tick(1 / 120, { ...still(), forward: -sign }, 0, plan, true)
    assert.ok(!blocked(plan, m.p) && dist(start, m.p) > 1)
  }
})
test('Manual rescue before the first basin always returns to the workshop', () => {
  for (const place of [at(-27.17, 1.89, -7.19), at(20.25, 0.95, -8.84)]) {
    const game = new Session(parseSave(JSON.stringify({ ...fresh(), place })), () => {})
    game.advance(0.05, still(), true)
    game.do('reset')
    assert.deepEqual(game.motion.p, fresh().place)
    assert.deepEqual(game.state.place, fresh().place)
    assert.equal(game.motion.ground, true)
  }
})
test('Interior seams of the observatory floor allow safe saves on both sides', () => {
  const plan = makePlan({ ...fresh(), flags: [...flags] })
  for (let z = -140.74; z <= -127; z += 0.07) assert.ok(safe(plan, at(7, 9.96, z)), String(z))
  assert.ok(!safe(plan, at(7, 9.96, -140.9))) // last column
  assert.ok(!safe(plan, at(7, 9.96, -142)))
})
test('Crossing either analogue stick ring on a branch never decreases speed', () => {
  const plan = makePlan({ ...fresh(), era: 2126, flags: [...flags] })
  let previous = 0
  for (const [magnitude, run, sneak] of [
    [0.98, false, true],
    [0.76 / 2.15, false, false],
    [1, false, false],
    [2.15 / 4.65, true, false],
    [1, true, false],
  ] as const) {
    const m = new Motion(at(0, 0.36, -16.3))
    for (let i = 0; i < 60; i++)
      m.tick(1 / 120, { ...still(), forward: magnitude, run, sneak }, 0, plan, true)
    assert.ok(m.balance)
    assert.ok(m.speed >= previous - 0.001 && m.speed <= 2)
    previous = m.speed
  }
})
