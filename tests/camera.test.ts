import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { fresh, flags, at, type Position } from '../src/core/types'
import { makePlan, on, floor, stations } from '../src/world/plan'
import { ChaseCamera } from '../src/render/camera'
import { still } from '../src/core/motion'
import { Follow } from '../src/ui/follow'
import { Session, chaseDistance } from '../src/core/session'

const s = fresh()
s.flags = [...flags]
s.era = 2126
const world = makePlan(s)
const chase = () => new ChaseCamera(new PerspectiveCamera(54, 16 / 9, 0.045, 325))
const draw = (rig: ChaseCamera, p: Position, yaw = 0, pitch = 0.302, speed = 0) => {
  rig.follow(
    {
      p,
      angle: 0,
      yaw,
      pitch,
      dt: 1 / 60,
      zoom: chaseDistance,
      motion: true,
      pose: {
        speed,
        turn: 0,
        vertical: 0,
        grounded: true,
        balance: false,
        sneak: false,
        action: 'idle',
        elapsed: 0,
      },
    },
    world,
  )
  const eye = rig.camera.position
  assert.ok([eye.x, eye.y, eye.z].every(Number.isFinite))
  return rig.aim.distanceTo(eye)
}

test('Basin orbits in both directions keep the camera outside the animal and the room', () => {
  for (const a of stations)
    for (const yaw of Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12)) {
      const rig = chase()
      const gap = draw(rig, a, yaw)
      const eye = rig.camera.position
      assert.ok(gap > 0.85, 'near plane at ' + a.id + ': ' + gap)
      assert.ok(!world.blocks.some((b) => on(b, eye.x, eye.z) && eye.y > b.y && eye.y < b.y + b.h), a.id)
    }
})
test('Pitched glass, lamp and low flower bench do not contain the orbit', () => {
  const p = { x: 4.14, z: -3.707 }
  const glass = at(p.x, floor(world, p.x, p.z).y, p.z)
  for (const pitch of [0.302, 0.82, 1.31]) {
    assert.ok(draw(chase(), at(36, 3.24, -75.31), 0, pitch) > 2.6)
    assert.ok(draw(chase(), glass, 0, pitch) > 2.4)
  }
  const near = at(-1.04, 0.36, -7.8)
  const gap = draw(chase(), near, (195 * Math.PI) / 180)
  assert.ok(gap > 0.84, 'shortened path ' + gap)
})
test('Camera clears both door jambs without snapping on a continuous traverse', () => {
  const game = new Session({ ...s, place: at(36, 3.24, -72.6) }, () => {})
  const rig = chase(),
    last = new Vector3()
  for (let i = 0; i < 232; i++) {
    game.advance(1 / 60, { ...still(), x: -1 }, true)
    const d = draw(rig, game.motion.p, 0, 0.302, game.motion.speed)
    assert.ok(d > 1.3, 'camera too close at ' + game.motion.p.x)
    if (i) assert.ok(last.distanceTo(rig.camera.position) < 0.53, 'camera snap at ' + game.motion.p.x)
    last.copy(rig.camera.position)
  }
  assert.ok(game.motion.p.x < 29)
})

test('A photo facing away from the sun bell clears the casting and keeps the cat in frame', () => {
  const rig = chase(),
    p = at(6.8, 5.54, -112)
  rig.follow(
    {
      p,
      angle: -0.68,
      yaw: 0.176,
      pitch: -0.165,
      dt: 0,
      zoom: 2.51,
      offset: -0.93,
      motion: true,
      photo: true,
      pose: {
        speed: 0,
        turn: 0,
        vertical: 0,
        grounded: true,
        balance: false,
        sneak: false,
        action: 'sit',
        elapsed: 0,
      },
    },
    world,
  )
  const eye = rig.camera.position
  assert.ok(rig.aim.distanceTo(eye) > 0.83, 'the camera entered the cat')
  assert.ok(!world.blocks.some((b) => on(b, eye.x, eye.z) && eye.y > b.y && eye.y < b.y + b.h))
  rig.camera.updateMatrixWorld()
  const centre = rig.aim.clone().project(rig.camera)
  assert.ok(Math.abs(centre.x) < 0.88 && Math.abs(centre.y) < 0.9)
})

test('The portrait lens changes focal length before entering the muzzle and resets on leaving photo mode', () => {
  const rig = chase(),
    p = at(0, 0.36, -3.22)
  let last = 0
  for (let z = 2.3; z >= 0.766; z -= 0.01) {
    rig.follow(
      {
        p,
        angle: 0,
        yaw: Math.PI,
        pitch: 0.038,
        dt: 0,
        zoom: z,
        motion: true,
        photo: true,
        pose: {
          speed: 0,
          turn: 0,
          vertical: 0,
          grounded: true,
          balance: false,
          sneak: false,
          action: 'idle',
          elapsed: 0,
        },
      },
      world,
    )
    assert.ok(rig.aim.distanceTo(rig.camera.position) >= 1.55)
    assert.ok(rig.camera.zoom >= last && rig.camera.zoom <= 3)
    last = rig.camera.zoom
  }
  assert.ok(last > 2.86)
  draw(rig, p)
  assert.equal(rig.camera.zoom, 1)
})

test('The held view steps aside to reveal the dial, then releases for movement or manual inspection', () => {
  const rig = chase(),
    p = at(-2.57, 1.0675, 5.28)
  const frame = {
    p,
    angle: Math.PI / 2,
    yaw: Math.PI / 2,
    pitch: 0.302,
    dt: 1 / 60,
    zoom: chaseDistance,
    motion: true,
    frameAction: true,
    interest: { ...at(-3.36, p.y, 5.28), kind: 'play' },
    pose: {
      speed: 0,
      turn: 0,
      vertical: 0,
      grounded: true,
      balance: false,
      sneak: false,
      action: 'idle' as const,
      elapsed: 0,
    },
  }
  function separation() {
    rig.camera.updateMatrixWorld()
    const cat = new Vector3(p.x, p.y + 0.36, p.z).project(rig.camera)
    const dial = new Vector3(-3.36, p.y + 0.28, 5.28).project(rig.camera)
    assert.ok([cat.x, cat.y, dial.x, dial.y].every((v) => Math.abs(v) < 0.8))
    return Math.abs(cat.x - dial.x)
  }
  rig.follow(frame, world)
  assert.ok(separation() < 0.005)
  for (let i = 0; i < 60; i++) rig.follow(frame, world)
  assert.ok(separation() > 0.138)
  assert.equal(frame.yaw, Math.PI / 2)
  frame.pose.speed = 2
  for (let i = 0; i < 30; i++) rig.follow(frame, world)
  assert.ok(separation() < 0.01)
  frame.pose.speed = 0
  frame.frameAction = false
  for (let i = 0; i < 30; i++) rig.follow(frame, world)
  assert.ok(separation() < 0.005)
  rig.follow({ ...frame, frameAction: true, photo: true }, world)
  assert.ok(separation() < 0.005)
})

test('The camera clears the low workshop door and both veranda steps in either direction', () => {
  for (const inward of [true, false])
    for (const backwards of [true, false])
      for (const run of [false, true])
        for (const reduced of [false, true]) {
          const rig = chase(),
            last = new Vector3()
          const game = new Session(
            { ...s, place: at(inward ? 0.28 : 0, inward ? -0.42 : 0, inward ? 11.71 : 6.1) },
            () => {},
          )
          game.yaw = inward === backwards ? Math.PI : 0
          const follow = new Follow()
          const opts = { follow: true, reduced, assist: true }
          const input = { ...still(), run, forward: backwards ? -1 : 1, yaw: 0, pitch: 0 }
          const step = 1 / 60
          let arrived = false
          for (let i = 0; i < 226; i++) {
            const basis = follow.steer(game, input, step, opts, false)
            game.advance(step, input, true, basis)
            const p = game.motion.p
            const d = draw(rig, p, game.yaw, game.pitch, game.motion.speed)
            const eye = rig.camera.position
            assert.ok(d > 1.82, 'door frame crowded the cat at z=' + p.z)
            if (i) assert.ok(last.distanceTo(eye) < 0.52, 'jump in view at z=' + p.z)
            if (eye.z < 10 && p.z > 10.23) assert.ok(eye.y > 0.18, 'lens below the studio floor')
            last.copy(eye)
            if (inward ? p.z < 6.31 : p.z > 12.48) {
              arrived = true
              break
            }
          }
          assert.ok(arrived)
        }
})

test('The gutter leads the eye to the new leaves when Feli reaches it from the seed', () => {
  for (const [x, z] of [
    [4.33, -10.71],
    [5.7, -10.2],
    [3.1, -11.13],
    [4.66, -9.6],
  ]) {
    const follow = new Follow(),
      rig = chase(),
      opts = { follow: true, reduced: false, assist: true }
    const game = new Session(
      { ...fresh(), flags: ['seed'], yaw: -Math.PI / 2, place: at(x, 0.36, z) },
      (e) => {
        if (e.kind === 'gesture' && e.id === 'water') follow.gutter(game, opts)
      },
    )
    const last = new Vector3()
    const keys = { ...still(), yaw: 0, pitch: 0 },
      dt = 1 / 60
    for (let i = -48; i < 122; i++) {
      if (!i) game.do('interact')
      game.advance(dt, keys, true, follow.steer(game, keys, dt, opts, false))
      const p = game.motion.p
      rig.follow(
        {
          p,
          angle: game.motion.angle,
          yaw: game.yaw,
          pitch: game.pitch,
          dt,
          zoom: game.zoom,
          motion: true,
          frameAction: follow.framing,
          pose: game.pose,
          interest: game.interest,
        },
        game.plan,
      )
      const eye = rig.camera.position
      if (i >= 0) assert.ok(eye.distanceTo(last) < 0.39, 'the camera jumped on the way to the plant')
      last.copy(eye)
      if (i < 78) continue
      rig.camera.updateMatrixWorld()
      for (const point of [
        new Vector3(1.47, 1.32, -12.1),
        new Vector3(4.79, 1.21, -11.33),
        new Vector3(x, 0.77, z),
      ]) {
        point.project(rig.camera)
        assert.ok(Math.abs(point.x) < 0.88 && Math.abs(point.y) < 0.88 && Math.abs(point.z) < 1)
      }
    }
    assert.ok(game.state.flags.includes('water'))
  }
})

test('The standard walking view leaves more roof ahead and survives a manual return to safety', () => {
  const game = new Session(fresh(), () => {})
  const rig = chase()
  assert.ok(game.zoom > 3.2 && game.zoom < 3.6)
  assert.ok(draw(rig, game.motion.p) >= 3.2)
  game.zoom = 1.65
  game.recover()
  assert.equal(game.zoom, chaseDistance)
  game.endScene()
  assert.equal(game.zoom, chaseDistance)
})
