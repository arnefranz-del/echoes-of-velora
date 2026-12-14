import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { batchModel } from '../src/render/batch'

// Account for the exact surface, not the conservative bounding box of a group.
function points(node: T.Object3D) {
  const out: string[] = []
  node.updateMatrixWorld(true)
  node.traverseVisible((m) => {
    if (!(m instanceof T.Mesh)) return
    const g = m.geometry as T.BufferGeometry
    const w = m.matrixWorld,
      n = new T.Matrix3().getNormalMatrix(w)
    for (let i = 0; i < g.attributes.position.count; ++i) {
      const xyz = new T.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(w)
      const normal = new T.Vector3().fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(n)
      const uv = new T.Vector2(g.attributes.uv.getX(i), g.attributes.uv.getY(i))
      out.push(
        [...xyz.toArray(), ...normal.toArray(), ...uv.toArray()].map((v) => Math.round(v * 1000)).join(' '),
      )
    }
  })
  return out.sort()
}

test('Batch the shared surfaces of the books without changing shape, normals, UVs or the clock glass', () => {
  const root = new T.Group()
  root.position.set(1, 0, 3)
  root.rotation.y = Math.PI * 0.5
  const volumes = new T.Group()
  volumes.scale.set(1.3, 0.37, 0.84)
  volumes.rotation.z = 0.1
  root.add(volumes)
  const cloth = new T.MeshStandardMaterial(),
    paper = new T.MeshStandardMaterial()
  const glass = new T.MeshStandardMaterial({ transparent: true })
  const geo = new T.BoxGeometry(0.1, 0.34, 0.26)
  for (let i = 0; i < 40; ++i) {
    const m = new T.Mesh(geo, i % 2 ? cloth : paper)
    m.position.x = i * 0.12
    m.castShadow = m.receiveShadow = true
    volumes.add(m)
  }
  const dial = new T.Mesh(geo, glass)
  const reflected = new T.Mesh(geo, cloth)
  reflected.scale.x = -1
  root.add(dial, reflected)
  const before = points(root)
  batchModel(root)
  assert.deepEqual(points(root), before)
  assert.equal(dial.parent, root)
  assert.equal(reflected.parent, root)
  const parts: T.Mesh[] = []
  root.traverse((o) => {
    if (o instanceof T.Mesh) parts.push(o)
  })
  assert.equal(parts.length, 4)
  const merged = parts.filter((o) => o !== dial && o !== reflected)
  assert.ok(merged.every((o) => o.castShadow && o.receiveShadow && o.geometry.index?.count === 720))
  assert.deepEqual(new Set(merged.map((o) => o.material)), new Set([cloth, paper]))
})
