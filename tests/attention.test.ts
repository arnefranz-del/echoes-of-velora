import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Session } from '../src/core/session'
import { at, fresh } from '../src/core/types'
import { attention } from '../src/render/attention'

function scene(x: number, y: number, z: number) {
  const s = new Session(fresh(), () => {})
  return {
    p: at(x, y, z),
    angle: 0,
    motion: true,
    pose: s.pose,
    spools: s.spools,
    yarn: s.yarn,
    mouse: s.mouse,
  }
}

test('Glances can follow the seed up and turn towards the leaves without steering', () => {
  const frame = scene(1.38, 0.36, -10.71)
  const before = { ...frame.p }
  const up = attention(frame, { seed: at(1.41, 1.53, -11.64) })
  assert.ok(up && up.tilt < -0.31 && up.tilt >= -0.46)
  assert.deepEqual(frame.p, before)
  assert.equal(frame.angle, 0)
  const barrel = { ...scene(4.29, 0.36, -10.59), angle: -0.61 }
  const turned = attention(barrel, { leaf: at(1.47, 1.62, -12.1) })
  assert.ok(turned && turned.angle > 0.7 && turned.angle <= 0.88 && turned.strength > 0.9)
  assert.equal(barrel.angle, -0.61)
})

test('A sprung mouse, rolling toys and an airborne plane attract the gaze, within reach of the neck', () => {
  const porch = scene(0, -0.42, 13)
  assert.equal(attention(porch, {}), undefined)
  porch.mouse.wind(porch.p)
  assert.ok((attention(porch, {})?.angle ?? 0) > 0)
  const workshop = scene(1.9, 0, 6.9)
  const spool = workshop.spools[1]
  assert.equal(attention(workshop, {}), undefined)
  spool.vx = -2.63
  assert.ok((attention(workshop, {})?.angle ?? 0) < -0.4)
  spool.vx = 0
  workshop.yarn.x = 1.16
  workshop.yarn.z = 6.45
  assert.ok((attention(workshop, { yarn: true })?.angle ?? 0) > 0.45)
  const letter = { plane: at(0.74, 1.56, 4.83) }
  assert.ok((attention(workshop, letter)?.tilt ?? 0) < -0.2)
  assert.equal(attention(workshop, { plane: at(1.9, 0.55, 7.59) }), undefined)
  assert.equal(attention({ ...workshop, motion: false }, letter), undefined)
  workshop.pose.speed = 2
  assert.equal(attention(workshop, letter), undefined)
})
