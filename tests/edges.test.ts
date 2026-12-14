import assert from 'node:assert/strict'
import test from 'node:test'
import { Motion, still } from '../src/core/motion'
import { at, dist, flags, fresh } from '../src/core/types'
import { blocked, floor, makePlan, safe, type Plan } from '../src/world/plan'

const dt = 1 / 120
const available = makePlan({ ...fresh(), era: 2126, flags: [...flags] })

test('Running towards a rim brakes in the approach direction, even backwards or diagonally', () => {
  const plan = makePlan(fresh())
  for (const assist of [true, false])
    for (const [x, forward, yaw] of [
      [0, 1, 0],
      [0, -1, Math.PI],
      [-1, 0, -Math.PI / 2],
      [0.5, 1, 0],
      [-1, 1, 0],
      [0, 1, -Math.PI / 6],
    ]) {
      const m = new Motion(at(18, 1.64, -48.1))
      const slope =
        (Math.cos(yaw) * x - Math.sin(yaw) * forward) / (Math.sin(yaw) * x + Math.cos(yaw) * forward)
      let alerts = 0
      for (let i = 0; i < 196; i++) {
        const before = m.p
        m.tick(dt, { ...still(), x, forward, run: true, jump: i >= 89 }, yaw, plan, assist)
        if (m.edge) {
          assert.ok(m.speed <= 0.07, 'wait for the paws to settle before the refusal gesture')
          alerts++
        }
        assert.ok(!m.canExtend && !m.jumped && m.ground && !m.fell)
        assert.ok(m.p.z <= before.z && dist(before, m.p) <= 4.65 * dt + 1e-8)
        assert.ok(Math.abs(m.p.x - 18 + slope * (m.p.z + 48.1)) < 0.003, 'no slide along the rim')
        if (i > 150) assert.equal(m.speed, 0)
      }
      assert.equal(alerts, 1)
      assert.ok(m.p.z < -51.67 && m.p.z >= -51.71)
      const stop = { ...m.p }
      for (let i = 0; i < 42; i++) m.tick(dt, { ...still(), x: -x, forward: -forward }, yaw, plan, assist)
      assert.ok(dist(stop, m.p) > 0.58, 'free to turn away')
    }
})

test('Thin paths and sloping stair edges keep enough support under the paws in either control mode', () => {
  for (const name of [
    'living-wood',
    'viaduct',
    'refraction',
    'orbits',
    'bellwalk1',
    'corona',
    'lens-approach',
  ]) {
    const d = available.decks.find((d) => d.id === name)!
    const narrowX = d.w < d.d
    const direction = narrowX ? 1 : -1
    for (const assist of [true, false])
      for (const press of [true, false]) {
        const m = new Motion(at(d.x, d.y, d.z))
        for (let i = 0; i < 136; i++) {
          m.tick(
            dt,
            {
              ...still(),
              x: narrowX ? direction : 0,
              forward: narrowX ? 0 : -direction,
              run: true,
              jump: press && i === 4,
            },
            0,
            available,
            assist,
          )
          assert.ok(!m.fell && m.ground && !m.jumped, name)
          assert.ok(!blocked(available, m.p))
          assert.ok(Math.abs(m.p.y - d.y) < 0.001)
        }
        const travelled = dist(m.p, d)
        assert.ok(Math.abs(travelled + 0.31 - Math.min(d.w, d.d) / 2) < 0.02, name)
        assert.equal(m.speed, 0)
        assert.equal(safe(available, m.p)?.id, name)
      }
  }
})

test('Changing the stick in midair can steer the cat but never steer past an unsupported lip', () => {
  const plan: Plan = {
    blocks: [],
    decks: [
      { id: 'walk', kind: 'roof', surface: 'stone', x: 0, y: 0, z: 0, w: 8, d: 1.55, riseX: 0, riseZ: 0 },
    ],
  }
  for (const assist of [true, false])
    for (const sign of [-1, 1]) {
      const m = new Motion(at(0, 0, 0))
      let landed = false
      for (let i = 0; i < 155; i++) {
        m.tick(
          dt,
          {
            ...still(),
            x: i < 11 ? 1 : 0,
            forward: i >= 11 ? sign : 0,
            jump: i === 0 || i === 32,
            run: true,
          },
          0,
          plan,
          assist,
        )
        if (!i) assert.ok(m.jumped)
        if (m.landed) landed = true
        assert.ok(!m.fell && !m.extended && m.p.y >= 0)
        assert.ok(Math.abs(m.p.z) < 0.48)
      }
      assert.ok(landed && m.ground && Math.abs(m.p.z) > 0.44)
      assert.equal(safe(plan, m.p)?.id, 'walk')
    }
})

test('A wide shortcut waits safely for a second tap, then keeps its landing if the stick is released', () => {
  for (const assist of [true, false])
    for (const tap of [-1, 12, 51]) {
      const m = new Motion(at(-3, 1.64, -77.67))
      const start = { ...m.p }
      let pushes = 0,
        alerts = 0
      for (let i = 0; i < 190; i++) {
        const before = m.p
        m.tick(dt, { ...still(), forward: i < 5 ? 1 : 0, jump: !i || i === tap }, 0, available, assist)
        if (m.edge) {
          assert.equal(i, 0, 'prompt for the longer reach immediately')
          alerts++
        }
        if (i < 5) assert.ok(m.canExtend && m.ground)
        if (m.extended) pushes++
        assert.ok(!m.fell && !blocked(available, m.p) && dist(before, m.p) < 0.067)
      }
      assert.equal(alerts, 1)
      assert.equal(pushes, tap < 0 ? 0 : 1)
      assert.equal(safe(available, m.p)?.id, tap < 0 ? 'pigeon' : 'detour-lantern')
      if (tap < 0) assert.ok(dist(start, m.p) < 0.025)
      assert.ok(!m.canExtend && m.ground)
    }
})

test('Without jump assistance a running approach still clears each lily gap in both directions', () => {
  const stones = ['quay', 'lily-0', 'lily-1', 'lily-2', 'grove']
  const positions = [-51.56, -54.35, -58, -61.65, -64.7]
  for (const forward of [-1, 1]) {
    for (let n = 0; n < stones.length - 1; n++) {
      const from = forward === 1 ? n : stones.length - 1 - n
      const z = positions[from]
      const m = new Motion(at(18, floor(available, 18, z).y, z))
      m.vz = -forward * 4.65
      for (let i = 0; i < 121; i++) {
        m.tick(
          dt,
          { ...still(), forward: i < 15 ? forward : 0, run: true, jump: i === 0 },
          0,
          available,
          false,
        )
        assert.ok(!m.fell && !m.edge)
        if (i === 0) assert.ok(m.jumped)
        if (m.landed) break
      }
      assert.ok(m.ground)
      assert.equal(safe(available, m.p)?.id, stones[from + forward])
    }
  }
})
