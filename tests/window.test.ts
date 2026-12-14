import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Box3, BoxGeometry, Group, Mesh, Object3D, PerspectiveCamera, Sphere, Vector3 } from 'three'
import { cull, type Chunk } from '../src/render/kit'
import { canalLayer, depthLayer, detailLayer, rainLayer } from '../src/render/depth'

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

test('Turning on a narrow roof culls individual stamps but preserves their sun, puddle and canal passes', () => {
  const view = new PerspectiveCamera(65, 16 / 9, 0.1, 150)
  view.position.set(0, 2, -11)
  const c = piece(new Vector3(0, 2, -11))
  c.root.clear()
  const stamp = (z: number) => {
    const mesh = new Mesh(new BoxGeometry(1, 1, 1).translate(0, 2, z))
    mesh.geometry.computeBoundingBox()
    mesh.layers.enable(rainLayer)
    c.root.add(mesh)
    return mesh
  }
  const front = stamp(-18),
    rear = stamp(-4),
    detail = stamp(-3)
  detail.layers.set(detailLayer)
  c.box.setFromObject(c.root)
  c.box.getBoundingSphere(c.bounds)
  const masks = c.root.children.map((m) => m.layers.mask)
  cull([c], view.position, 'high', view)
  assert.equal(front.layers.mask, masks[0])
  assert.equal(rear.layers.mask, (1 << rainLayer) | (1 << depthLayer) | (1 << canalLayer))
  assert.equal(detail.layers.mask, 1 << depthLayer)
  view.rotation.y = Math.PI
  cull([c], view.position, 'high', view)
  assert.equal(rear.layers.mask, masks[1])
  assert.equal(detail.layers.mask, masks[2])
  assert.ok(!front.layers.isEnabled(0))
  cull([c], view.position, 'high')
  assert.deepEqual(
    c.root.children.map((m) => m.layers.mask),
    masks,
  )
  // Moving rigs are authored in local space, with their own world mount.
  c.moving = true
  cull([c], view.position, 'high', view)
  assert.deepEqual(
    c.root.children.map((m) => m.layers.mask),
    masks,
  )
})
