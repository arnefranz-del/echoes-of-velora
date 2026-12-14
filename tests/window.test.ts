import test from 'node:test'
import { strict as assert } from 'node:assert'
import {
  Box3,
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Sphere,
  Vector3,
} from 'three'
import { City } from '../src/render/city'
import { airmail } from '../src/render/letters'
import { windChimes } from '../src/render/chimes'
import { spindles } from '../src/render/spools'
import { clockwork } from '../src/render/clockwork'
import type { Palette } from '../src/render/palette'
import { cull, type Chunk } from '../src/render/kit'
import { canalLayer, depthLayer, detailLayer, rainLayer, SunReach } from '../src/render/depth'
import { sunlight } from '../src/render/sun'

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

test('looking away from the city origin keeps the moving toys and wind chimes in the picture', (t) => {
  const material = new MeshStandardMaterial()
  const parent = new Group()
  const city = new City(parent, {
    get: () => material,
    time: { value: 0 },
    strength: { value: 1 },
  } as unknown as Palette)
  t.after(() => {
    city.dispose()
    material.dispose()
  })
  city.begin(1926)
  airmail(city, false)()
  windChimes(city, false)(0.65, 5, true)
  spindles(city)()
  clockwork(city, false)()
  city.done('high')
  const view = new PerspectiveCamera(65, 1.77, 0.024, 141)
  view.layers.enable(detailLayer)
  const missing: string[] = []
  for (const id of ['letter-ink', 'clock-key', 'clock-mouse', 'bobbin-1', 'chime-1']) {
    const group = parent.getObjectByName(id + '/0')
    assert.ok(group, id)
    for (const side of [-0.6, 0, 0.6]) {
      view.position.copy(group.position).multiplyScalar(0.72)
      view.position.y += 0.46
      view.position.x += side
      view.lookAt(group.position)
      city.cull(view.position, 'high', view)
      if (!group.visible || !group.children.some((mesh) => mesh.layers.test(view.layers))) {
        missing.push(id)
        break
      }
    }
  }
  assert.deepEqual(missing, [])
})

test('Keep every sampled occluder between a visible roof and the sun at every turn', () => {
  const view = new PerspectiveCamera(65, 1, 0.1, 180)
  const reach = new SunReach()
  const caster = new Vector3()
  const box = new Box3()
  for (const era of [1926, 2126] as const) {
    const light = sunlight(era, new Vector3()).normalize()
    for (const aspect of [0.59, 1.78, 2.44]) {
      view.aspect = aspect
      view.updateProjectionMatrix()
      for (let i = 0; i < 24; i++) {
        view.position.set(-5 + i, 0.3 + i * 0.4, -6 - i)
        view.rotation.set(0.16 - (i % 6) * 0.17, (i * Math.PI) / 12, 0, 'YXZ')
        reach.update(view, light)
        for (const x of [-0.999, 0, 0.999])
          for (const y of [-0.997, 0, 0.997])
            for (const z of [-0.7, 0.916, 0.995]) {
              const receiver = new Vector3(x, y, z).unproject(view)
              for (const d of [0, 0.5, 7, 22, 57]) {
                caster.copy(receiver).addScaledVector(light, d)
                box.min.copy(caster).subScalar(0.06)
                box.max.copy(caster).addScalar(0.15)
                assert.equal(reach.excludes(box), false)
              }
            }
      }
    }
  }
})

test('Only drop rear casters shining away from the view. Restore the whole layer set for a reflection', () => {
  const view = new PerspectiveCamera(60, 1.4, 0.1, 100)
  view.position.set(0, 2, -11)
  const c = piece(new Vector3(0, 2, -11))
  c.root.clear()
  const meshes = [-17, -2, -1].map((z) => {
    const line = new Mesh(new BoxGeometry(1, 1, 1).translate(0, 2, z))
    line.castShadow = true
    line.geometry.computeBoundingBox()
    c.root.add(line)
    return line
  })
  const [ahead, behind, depth] = meshes
  depth.layers.set(depthLayer)
  behind.layers.enable(rainLayer)
  c.box.setFromObject(c.root)
  c.box.getBoundingSphere(c.bounds)
  const reach = new SunReach().update(view, sunlight(2126, new Vector3()))
  const rear = piece(new Vector3(0, 2, -2))
  cull([c, rear], view.position, 'medium', view, reach)
  assert.equal(rear.root.visible, false)
  assert.ok(ahead.layers.test(view.layers))
  assert.equal(behind.layers.mask, 0)
  assert.equal(depth.layers.mask, 0)
  cull([c, rear], view.position, 'high', view)
  assert.ok(rear.root.visible)
  assert.ok(behind.layers.isEnabled(canalLayer) && behind.layers.isEnabled(rainLayer))
  assert.ok(depth.layers.isEnabled(depthLayer))
  reach.update(view, new Vector3(0, 0, 1))
  cull([c, rear], view.position, 'medium', view, reach)
  assert.ok(rear.root.visible && behind.layers.isEnabled(depthLayer))
  view.rotation.y = Math.PI
  reach.update(view, sunlight(1926, new Vector3()))
  cull([c, rear], view.position, 'medium', view, reach)
  assert.ok(behind.layers.isEnabled(0))
  assert.ok(depth.layers.isEnabled(depthLayer))
  cull([c], view.position, 'medium')
  assert.ok(ahead.layers.isEnabled(0))
  for (const m of meshes) {
    m.geometry.dispose()
    for (const surface of [m.material].flat()) surface.dispose()
  }
})
