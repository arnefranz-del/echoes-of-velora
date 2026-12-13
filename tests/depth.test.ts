import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, PerspectiveCamera } from 'three'
import { combineDepth, detailLayer, depthLayer } from '../src/render/depth'

test('Shadow batches preserve every vertex and triangle but exclude transparent and alpha-cut surfaces', () => {
  const group = new Group(),
    material = new MeshBasicMaterial()
  const eligible = [
    new Mesh(new BoxGeometry(), material),
    new Mesh(new PlaneGeometry().translate(-4, 1, 2), material),
    new Mesh(new BoxGeometry().translate(3, 4, 5), material),
  ]
  const excluded = [
    new Mesh(new PlaneGeometry(), new MeshBasicMaterial({ alphaTest: 0.7 })),
    new Mesh(new PlaneGeometry(), new MeshBasicMaterial({ transparent: true })),
  ]
  for (const part of [...eligible, ...excluded]) {
    part.castShadow = true
    group.add(part)
  }
  combineDepth(group, material)
  assert.equal(group.children.length, 6)
  const shadow = group.children[5] as Mesh
  assert.equal(shadow.name, 'opaque shadow')
  assert.ok(shadow.castShadow)
  assert.ok(eligible.every((m) => !m.castShadow))
  assert.ok(excluded.every((m) => m.castShadow))
  const camera = new PerspectiveCamera()
  camera.layers.enable(detailLayer)
  assert.equal(camera.layers.test(shadow.layers), false)
  camera.layers.enable(depthLayer)
  assert.equal(camera.layers.test(shadow.layers), true)
  const expected = eligible.flatMap((m) => Array.from(m.geometry.attributes.position.array))
  assert.deepEqual(Array.from(shadow.geometry.attributes.position.array), expected)
  let index = 0,
    offset = 0
  for (const part of eligible) {
    for (const n of part.geometry.index!.array) assert.equal(shadow.geometry.index!.getX(index++), n + offset)
    offset += part.geometry.attributes.position.count
  }
  assert.equal(index, shadow.geometry.index!.count)
  for (const obj of [...eligible, ...excluded, shadow]) obj.geometry.dispose()
  material.dispose()
  excluded.forEach((m) => m.material.dispose())
})
