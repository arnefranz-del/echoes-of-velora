import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Box3, Group, Object3D, Sphere, Vector3 } from 'three'
import { cull, type Chunk } from '../src/render/kit'
import { depthLayer, detailLayer, rainLayer } from '../src/render/depth'

function piece(center: Vector3): Chunk {
  const box = new Box3().setFromCenterAndSize(center, new Vector3(0.1, 0.1, 0.1))
  const root = new Group()
  const front = new Object3D(),
    detail = new Object3D(),
    shadow = new Object3D()
  front.layers.enable(rainLayer)
  detail.layers.set(detailLayer)
  shadow.layers.set(depthLayer)
  root.add(front, detail, shadow)
  return { root, box, bounds: box.getBoundingSphere(new Sphere()), level: 0, distance: 0 }
}

test('A wall hides a side street in the main view only. Returning outside restores every layer.', () => {
  const c = piece(new Vector3(12, 2, -11)),
    original = c.root.children.map((m) => m.layers.mask)
  cull([c], new Vector3(0, 1.3, 6), 'medium')
  assert.ok(c.root.visible)
  assert.ok(c.clipped)
  for (const node of c.root.children) {
    assert.ok(node.layers.isEnabled(depthLayer))
    assert.ok(!node.layers.isEnabled(0))
    assert.ok(!node.layers.isEnabled(detailLayer))
  }
  assert.ok(c.root.children[0].layers.isEnabled(rainLayer))
  cull([c], new Vector3(132, 1, -10), 'low')
  assert.ok(!c.root.visible)
  cull([c], new Vector3(0, 1, -2), 'high')
  assert.ok(c.root.visible)
  assert.deepEqual(
    c.root.children.map((m) => m.layers.mask),
    original,
  )
})

test('All sightlines through the window stay open at every edge and on the way out', () => {
  for (const x of [-3.6, 0, 3.6])
    for (const y of [0.5, 1.23, 3.8])
      for (const z of [0.58, 3.2, 9.7]) {
        const eye = new Vector3(x, y, z)
        for (const a of [-1.04, 0, 1.04])
          for (const b of [0.25, 2.48])
            for (const depth of [1, 6, 40]) {
              const aim = new Vector3(a, b, 0)
              const point = eye.clone().lerp(aim, 1 + depth / z)
              const c = piece(point)
              c.root.name = 'star/0'
              cull([c], eye, 'medium')
              assert.ok(c.root.visible && !c.clipped)
            }
      }
})
