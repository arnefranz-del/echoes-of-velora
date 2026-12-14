import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Follow } from '../src/ui/follow'
import { still } from '../src/core/motion'
import { deltaAngle, fresh } from '../src/core/types'
import { Session } from '../src/core/session'

function journey(fps = 60) {
  const game = new Session(fresh(), () => {})
  const camera = new Follow()
  const settings = { follow: true, reduced: false, assist: true }
  game.motion.warp({ x: 0, y: 0.36, z: -6.5 })
  const frame = (x: number, forward: number, yaw = 0, dragging = false) => {
    const input = { ...still(), forward, x, yaw, pitch: 0 }
    game.yaw += yaw
    const old = game.yaw
    const steering = camera.steer(game, input, 1 / fps, settings, dragging)
    assert.ok(Math.abs(deltaAngle(old, game.yaw)) < 2.85 / fps + 1e-6)
    game.advance(1 / fps, input, true, steering)
  }
  const walk = (x: number, forward: number, seconds: number) => {
    for (let i = 0; i < Math.round(seconds * fps); ++i) frame(x, forward)
  }
  return { game, settings, camera, frame, walk }
}

test('Sideways or diagonal travel turns the camera, never the path of a held stick', () => {
  for (const fps of [15, 30, 60, 120])
    for (const [x, forward] of [
      [1, 0],
      [-1, 0],
      [0.65, 0.65],
    ]) {
      const { game, walk } = journey(fps)
      walk(x, forward, 1.43)
      const goal = Math.atan2(-x, forward)
      const { p } = game.motion
      assert.ok(Math.abs(p.x) > 1.65)
      assert.ok(Math.abs((p.z + 6.5) * x + p.x * forward) < 0.02)
      assert.ok(Math.abs(deltaAngle(game.yaw, goal)) < 0.02)
      const { x: x0, z: z0 } = p
      walk(0, 1, 0.41)
      assert.ok(Math.abs((game.motion.p.z - z0) * x + (game.motion.p.x - x0) * forward) < 0.02)
    }
})

test('Brief positioning, obstacles and looking around by hand do not fight the view', () => {
  const { game, settings, frame, walk } = journey()
  walk(1, 0, 0.135)
  walk(0, 0, 0.3)
  walk(0, -1, 0.21)
  walk(0, 0, 0.12)
  assert.equal(game.yaw, 0)
  frame(1, 0, -0.331, true)
  for (let i = 0; i < 48; i++) frame(1, 0, 0, true)
  walk(1, 0, 0.65)
  assert.equal(game.yaw, -0.331)
  settings.follow = false
  walk(-1, 0, 1.1)
  assert.equal(game.yaw, -0.331)
  settings.follow = true
  walk(0, 0, 1.4)
  assert.equal(game.yaw, -0.331)
  game.motion.warp({ x: 2.529, y: 0, z: 4.8 })
  game.yaw = 0
  walk(1, 0, 1.1)
  assert.ok(Math.abs(game.yaw) < 0.01)
})

test('A deliberate return turns just once, and reduced motion eases more slowly', () => {
  const a = journey(),
    b = journey()
  b.settings.reduced = true
  for (const j of [a, b]) j.walk(0, -1, 0.9)
  assert.ok(Math.abs(a.game.yaw) > 0.8 && Math.abs(a.game.yaw) > Math.abs(b.game.yaw))
  const sign = Math.sign(a.game.yaw)
  a.walk(0, -1, 1.05)
  assert.equal(Math.sign(a.game.yaw), sign)
  assert.ok(Math.abs(Math.abs(a.game.yaw) - Math.PI) < 0.04)
  assert.ok(Math.abs(a.game.motion.p.x) < 0.001)
})

test('A gesture survives the wrap at π and neutral input releases the old direction', () => {
  const { game, camera, walk } = journey()
  game.yaw = 3.12
  walk(-1, 0, 1.4)
  assert.ok(Math.abs(deltaAngle(game.yaw, 3.12 + Math.PI / 2)) < 0.035)
  const angle = game.yaw
  walk(0, 0, 0.6)
  assert.equal(game.yaw, angle)
  camera.reset()
  game.yaw = 0
  walk(0, 1, 0.55)
  assert.equal(game.yaw, 0)
})

test('The camera accompanies a tap all the way to the workbench, but never overrides a manual look', () => {
  for (const fps of [15, 30, 60, 120])
    for (const manual of [false, true]) {
      const start = fresh()
      const { game, camera, frame, walk, settings } = journey(fps)
      game.motion.warp(start.place)
      const input = { ...still(), jump: true, x: -1, yaw: 0, pitch: 0 }
      game.advance(1 / fps, input, true, camera.steer(game, input, 1 / fps, settings, false))
      assert.ok(!game.motion.ground)
      if (manual) frame(0, 0, -0.17, true)
      walk(0, 0, 1.08)
      assert.ok(game.motion.ground)
      assert.equal(game.selected?.id, 'alarm')
      if (manual) assert.equal(game.yaw, -0.17)
      else assert.ok(Math.abs(deltaAngle(game.yaw, Math.PI / 2)) < 0.055, `${fps} fps, yaw ${game.yaw}`)
      const yaw = game.yaw
      walk(0, 0, 0.4)
      assert.equal(game.yaw, yaw)
    }
})

test('A turn off the bench settles enough to aim through the casement without touching the camera', () => {
  for (const fps of [15, 30, 60, 120]) {
    const { game, walk } = journey(fps)
    game.motion.warp({ x: -2.57, y: 1.0675, z: 5.68 })
    game.yaw = Math.PI / 2
    walk(0, -1, 1.5)
    walk(0, 0, 0.48)
    assert.ok(Math.abs(deltaAngle(game.yaw, -Math.PI / 2)) < 0.055)
    const line = game.motion.p.x
    walk(-1, 0, 6.1)
    assert.ok(game.motion.p.z < -6)
    assert.ok(Math.abs(game.motion.p.x - line) < 0.02)
    assert.equal(game.selected?.id, 'well')
  }
})

test('Crossing mid-turn preserves the heading at the instant of the paw tap', () => {
  for (const fps of [15, 30, 60, 120]) {
    const { game, walk, frame } = journey(fps)
    game.motion.warp({ x: 1.6, y: 0.36, z: -7.2 })
    walk(-1, 0, 0.76)
    frame(0, 0)
    assert.equal(game.selected?.id, 'well')
    const yaw = game.yaw
    // This is a real turn, close enough that it would normally keep easing.
    assert.ok(yaw > Math.PI / 2 - 0.47 && yaw < Math.PI / 2 - 0.001)
    game.do('interact')
    assert.ok(game.shift > 0)
    for (let i = 0; i < fps * 1.5; i++) {
      frame(0, 0)
      assert.equal(game.yaw, yaw)
    }
    assert.equal(game.shift, 0)
    assert.equal(game.state.era, 2126)
  }
})

test('Manual look, reduced motion and a step away all take priority over following the water', () => {
  for (const option of ['manual', 'reduced', 'fixed', 'walk', 'centre'] as const) {
    const { game, camera, frame, settings } = journey()
    game.motion.warp({ x: 4.33, y: 0.36, z: -10.71 })
    game.yaw = -Math.PI / 2
    if (option === 'manual') frame(0, 0, 0, true)
    settings.follow = option !== 'fixed'
    settings.reduced = option === 'reduced'
    camera.gutter(game, settings)
    if (option === 'centre') camera.reset()
    const yaw = game.yaw
    for (let i = 0; i < 101; i++) frame(0, option === 'walk' && i < 6 ? 1 : 0)
    assert.equal(game.yaw, yaw, option)
  }
})
