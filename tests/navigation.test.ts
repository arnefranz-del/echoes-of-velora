import test from 'node:test'
import assert from 'node:assert/strict'
import { bearing } from '../src/ui/bearing'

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
