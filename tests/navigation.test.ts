import test from 'node:test'
import assert from 'node:assert/strict'
import { bearing, placePin } from '../src/ui/bearing'

test('Off-screen scent markers point along all four bearings as the view rotates', () => {
  const origin = { x: 11, z: 5 }
  for (const [x, z] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ]) {
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 2.4]) {
      const pin = bearing(origin, { x: origin.x + x, z: origin.z + z }, yaw)
      const right = x * Math.cos(yaw) - z * Math.sin(yaw)
      const down = x * Math.sin(yaw) + z * Math.cos(yaw)
      assert.ok(Math.hypot(pin.x - right, pin.y - down) < 1e-6)
      const { rotation: a } = pin
      const u = (Math.cos(a) + Math.sin(a)) / Math.SQRT2
      const v = (Math.sin(a) - Math.cos(a)) / Math.SQRT2
      assert.ok(Math.hypot(u - right, v - down) < 1e-6)
    }
  }
})

test('The basin keeps its label when a seed sits just above it on a small screen', () => {
  const occupied: { x: number; y: number }[] = []
  assert.deepEqual(placePin(occupied, 332, 123, 640, 342, true), { x: 332, y: 123, title: true })
  assert.deepEqual(placePin(occupied, 406, 41, 640, 342, true), undefined)
  assert.deepEqual(placePin(occupied, 449, 95, 640, 342, true), { x: 449, y: 95, title: false })
  assert.deepEqual(placePin(occupied, 620, 31, 640, 342, true), { x: 564, y: 82, title: true })
  assert.equal(occupied.length, 2)
  assert.equal(placePin(occupied, 70, 234, 640, 342, true)?.title, false)
})

test('Unlabelled dots stay near the screen edge and the next named goal stays readable', () => {
  const occupied: { x: number; y: number }[] = []
  assert.deepEqual(placePin(occupied, 1900, 9, 1360, 768, false), { x: 1341, y: 104, title: false })
  assert.deepEqual(placePin(occupied, 1900, 9, 1360, 768, true), { x: 1254, y: 104, title: true })
  assert.deepEqual(placePin(occupied, 8, 320, 320, 568, true), { x: 76, y: 320, title: true })
})
