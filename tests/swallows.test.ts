import assert from 'node:assert/strict'
import test from 'node:test'
import { InstancedMesh, Matrix4, Scene, Vector3 } from 'three'
import { fresh } from '../src/core/types'
import { Swallows } from '../src/render/swallows'
import { blocked, makePlan } from '../src/world/plan'

const groups = (birds: Swallows) =>
  birds.root.children.filter((node): node is InstancedMesh => node instanceof InstancedMesh)

test('Swallows wait for the flock event at the west roost, respect motion and release shared resources', () => {
  const birds = new Swallows()
  const scene = new Scene()
  scene.add(birds.root)
  const state = fresh()
  const eye = new Vector3(-16.38, 2, -6.8)
  const all = groups(birds)
  const west = all.filter((mesh) => mesh.name === 'West balcony' || mesh.name === 'Nest boxes')
  assert.equal(west.length, 2)
  assert.ok(all.length <= 10)
  const triangles = all.reduce(
    (total, m) => total + (m.instanceMatrix.count * m.geometry.index!.count) / 3,
    0,
  )
  assert.ok(triangles <= 10000)
  birds.update(0, true, state, eye, 'low')
  assert.ok(all.some((mesh) => mesh.visible))
  assert.ok(west.every((mesh) => !mesh.visible))
  state.flags.push('vane', 'flock')
  birds.update(0.1, true, state, eye, 'low')
  birds.update(1, true, state, eye, 'low')
  assert.ok(west.every((mesh) => mesh.visible && mesh.count > 0 && mesh.count < mesh.instanceMatrix.count))
  birds.update(4, true, state, eye, 'high')
  // InstancedMesh allocates its morph texture lazily. Low detail at startup
  // must still reserve a row for every bird visible after a quality change.
  assert.ok(
    west.every(
      (mesh) => mesh.count === mesh.instanceMatrix.count && mesh.morphTexture?.image.height === mesh.count,
    ),
  )
  const snapshot = () =>
    west.map((mesh) => [
      mesh.instanceMatrix.array.slice(),
      (mesh.morphTexture!.image.data as Float32Array).slice(),
    ])
  const initial = snapshot()
  birds.update(0, false, state, eye, 'high')
  birds.update(80, false, state, eye, 'high')
  assert.deepEqual(snapshot(), initial)
  birds.update(81, true, state, eye, 'high')
  assert.deepEqual(snapshot(), initial)
  birds.update(81.05, true, state, eye, 'high')
  const moving = snapshot()
  assert.notDeepEqual(moving[0][0], initial[0][0])
  assert.notDeepEqual(moving[0][1], initial[0][1])
  birds.update(82, true, fresh(), eye, 'high')
  assert.ok(west.every((mesh) => !mesh.visible))
  birds.update(82.1, true, state, eye, 'high')
  birds.update(0, false, state, eye, 'high')
  assert.ok(west.every((mesh) => mesh.visible && mesh.count === mesh.instanceMatrix.count))
  birds.update(83, true, state, new Vector3(1000, 0, 0), 'high')
  assert.ok(all.every((mesh) => !mesh.visible))
  const textures = all.flatMap((m) => (m.morphTexture ? [m.morphTexture] : []))
  const owned = new Set([all[0].geometry, ...[all[0].material].flat(), ...textures])
  for (const item of owned)
    item.addEventListener('dispose', () => {
      owned.delete(item)
    })
  birds.dispose()
  assert.equal(owned.size, 0)
  assert.equal(scene.children.length, 0)
  assert.equal(birds.root.children.length, 0)
})

test('All swallow circuits clear the roofs, bank in flight and sweep past the balcony and nest boxes', () => {
  const state = fresh()
  state.era = 2126
  state.flags.push('vane', 'flock', 'brake', 'tram', 'seed', 'water', 'sluice', 'chord', 'light')
  const city = makePlan(state)
  const birds = new Swallows()
  const all = groups(birds)
  const seen = new Set()
  const matrix = new Matrix4()
  const point = new Vector3()
  const nest = new Vector3(-20.55, 3.21, -5.62)
  let box = Infinity,
    balcony = false,
    bank = false
  for (let n = 0; n < 480; n++) {
    const eye = n < 240 ? new Vector3(0, 2, -7) : new Vector3(7, 6, -75)
    birds.update(n / 12, true, state, eye, 'high')
    for (const mesh of all) {
      if (!mesh.visible) continue
      assert.ok(mesh.frustumCulled && mesh.boundingSphere)
      seen.add(mesh)
      const weights = mesh.morphTexture!.image.data as Float32Array
      const stride = mesh.morphTexture!.image.width
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        point.setFromMatrixPosition(matrix)
        assert.ok(matrix.determinant() > 0 && mesh.boundingSphere.containsPoint(point))
        assert.ok(
          !blocked(city, { x: point.x, y: point.y - 0.23, z: point.z }, 0.23, 0.46),
          mesh.name + ' crossed a roof',
        )
        if (mesh.name === 'Nest boxes') box = Math.min(box, point.distanceTo(nest))
        if (mesh.name === 'West balcony' && point.x < -26 && Math.abs(point.z + 6.8) < 2.5) balcony = true
        if (Math.abs(matrix.elements[1]) > 0.4) bank = true
        let total = 0
        for (let j = 0; j < stride; j++) total += weights[i * stride + j]
        assert.ok(Math.abs(total - 1) < 0.00001)
      }
    }
  }
  assert.equal(seen.size, all.length)
  assert.ok(box < 0.65 && balcony && bank)
  birds.dispose()
})
