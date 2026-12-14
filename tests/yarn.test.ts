import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session, tick } from '../src/core/session'
import { dist, fresh } from '../src/core/types'
import { still } from '../src/core/motion'
import { blocked } from '../src/world/plan'
import { radius } from '../src/core/yarn'

test('A swat is timed to the paw, bounces off the shelves and never changes either story', () => {
  for (const era of [1926, 2126] as const) {
    const heard: string[] = []
    const s = new Session({ ...fresh(), era }, (e) => {
      if (e.kind === 'sound') heard.push(e.cue)
    })
    const progress = structuredClone(s.state)
    const b = s.yarn
    const before = b.x
    s.motion.warp({ x: b.x - 0.57, y: 0, z: b.z })
    assert.equal(s.selected?.id, 'yarn')
    s.do('interact')
    s.do('interact')
    s.advance(0.15, still(), true)
    assert.equal(b.x, before)
    s.advance(0.1, still(), true)
    assert.ok(b.x > before)
    assert.deepEqual(heard, ['wool'])
    assert.equal(s.action, 'nudge')
    let bounced = false
    for (let i = 0; i < 240; i++) {
      s.advance(tick, still(), true)
      if (b.vx < 0) bounced = true
      assert.ok(!blocked(s.plan, b, radius, 0.1))
    }
    assert.ok(bounced)
    assert.deepEqual(s.state, progress)
    assert.equal(s.motion.p.x, before - 0.57)
    for (let i = 0; i < 3; i++) s.advance(0.2, still(), true)
    assert.equal(b.vx, 0)
    assert.equal(b.vz, 0)
    // Each time has a separate, unsaved toy.
    s.state.era = era === 1926 ? 2126 : 1926
    assert.notEqual(s.yarn, b)
    assert.equal(s.yarn.x, before)
  }
})

test('Running into the ball moves it without blocking the cat. The watch wins if both are close.', () => {
  const s = new Session(fresh(), () => {})
  const b = s.yarn
  const p = { ...b }
  s.motion.warp({ x: 0, y: 0, z: b.z })
  for (let i = 0; i < 48; i++) s.advance(tick, { ...still(), x: 1, run: true }, true)
  assert.ok(dist(b, p) > 0.24)
  assert.ok(s.motion.p.x > 1.45)
  const watch = s.items.find((a) => a.id === 'watch')!
  s.motion.warp({ x: watch.x + 0.28, y: 0, z: watch.z })
  Object.assign(b, { x: watch.x + 0.64, z: watch.z, vx: 0, vz: 0 })
  assert.equal(s.selected?.id, 'watch')
  s.do('interact')
  assert.ok(s.state.found.includes('watch'))
  assert.equal(s.selected?.id, 'yarn')
  s.motion.warp({ x: b.x, y: 1.07, z: b.z })
  assert.notEqual(s.selected?.id, 'yarn')
})
