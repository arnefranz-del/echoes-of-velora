import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Mesh, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three'
import { flags, fresh } from '../src/core/types'
import { City } from '../src/render/city'
import { CanalExpress, viaduct } from '../src/render/futureTransit'
import { disposeChunks, Kit, type Chunk } from '../src/render/kit'
import type { Palette } from '../src/render/palette'
import { makePlan, stations } from '../src/world/plan'

// Keep the real geometry and transforms. Only the materials are stand-ins,
// so the checks run without a document, canvas or graphics context.
function canal(t: TestContext) {
  const material = new MeshBasicMaterial()
  const flat: Pick<Palette, 'get' | 'time' | 'strength'> = {
    get: () => material,
    time: { value: 0 },
    strength: { value: 1 },
  }
  const palette = flat as Palette
  const track = new Group(),
    chunks: Chunk[] = []
  const k = new Kit(2126).lod(3)
  viaduct(k)
  k.build(palette, track, chunks, 'canal')
  t.after(() => {
    disposeChunks(chunks)
    material.dispose()
  })
  return { track, palette }
}

test('The guideway clears unlocked routes and frames the telescope from the workshop and market', (t) => {
  const { track } = canal(t)
  const bounds = new Box3().setFromObject(track)
  const { decks } = makePlan({ ...fresh(), era: 2126, flags: [...flags] })
  const clearance = decks
    .map(({ x, y, z, w, d, riseX, riseZ, id }) => {
      const slope = (Math.abs(riseX) + Math.abs(riseZ)) / 2
      const box = new Box3(
        new Vector3(x - w / 2 - 0.5, y - slope - 0.25, z - d / 2 - 0.5),
        new Vector3(x + w / 2 + 0.5, y + slope + 7, z + d / 2 + 0.5),
      )
      return { id, box }
    })
    .filter(({ box }) => bounds.intersectsBox(box))
  assert.ok(clearance.some(({ id }) => id.startsWith('lily-')))
  const face = new Triangle()
  track.traverse((part) => {
    if (!(part instanceof Mesh)) return
    const { attributes, index } = part.geometry
    for (let i = 0; i < index.count; i += 3) {
      face.setFromAttributeAndIndices(
        attributes.position,
        index.getX(i),
        index.getX(i + 1),
        index.getX(i + 2),
      )
      face.a.applyMatrix4(part.matrixWorld)
      face.b.applyMatrix4(part.matrixWorld)
      face.c.applyMatrix4(part.matrixWorld)
      for (const { id, box } of clearance) assert.ok(!box.intersectsTriangle(face), id)
    }
  })
  for (const id of ['well', 'market']) {
    const { x, y, z } = stations.find((station) => station.id === id)!
    const eye = new Vector3(x, y + 0.9, z + 2.8)
    // The brass ring on the telescope sits 13.43 m above the oriel deck.
    const aim = new Vector3(7, 9.96 + 13.43, -134).sub(eye)
    const ray = new Raycaster(eye, aim.clone().normalize(), 0, aim.length())
    assert.equal(ray.intersectObject(track).length, 0, id)
  }
})

test('Both express cars follow the rendered rail without a jump and wait at both stations', (t) => {
  const { track, palette } = canal(t)
  const train = new CanalExpress(new Group(), palette)
  t.after(() => train.dispose())
  const [front, back] = train.root.children
  const previous = front.position.clone(),
    tail = back.position.clone()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.7)
  let west = 0,
    east = 0
  for (let frame = 0; frame < 60 * 38; frame++) {
    train.update(frame / 60, true)
    const step = previous.distanceTo(front.position)
    assert.ok(step < 0.2 && tail.distanceTo(back.position) < 0.2)
    const separation = front.position.distanceTo(back.position)
    assert.ok(separation > 7.3 && separation < 7.7)
    if (step < 1e-8 && front.position.x < -31) west++
    if (step < 1e-8 && front.position.x > 50) east++
    previous.copy(front.position)
    tail.copy(back.position)
    if (frame % 12) continue
    for (const car of [front, back]) {
      ray.ray.origin.copy(car.position).y += 0.35
      const hit = ray.intersectObject(track)[0]
      assert.ok(hit && Math.abs(hit.point.y - car.position.y) < 0.14, 'lost the track at frame ' + frame)
    }
  }
  assert.ok(west > 60 && east > 60)
})

test('Crossings, pauses and reduced motion preserve the train pose. The two cars share buffers.', (t) => {
  const { palette } = canal(t)
  const root = new Group(),
    city = new City(root, palette)
  const eye = new Vector3()
  const draw = (time: number, motion = true) => {
    palette.time.value = time
    palette.strength.value = Number(motion)
    city.cull(eye, 'medium')
  }
  city.begin(1926)
  assert.equal(root.getObjectByName('express'), undefined)
  city.begin(2126)
  const train = root.getObjectByName('express')!
  const pose = () => train.children.map((c) => [...c.position.toArray(), ...c.quaternion.toArray()])
  draw(0)
  const start = pose()
  draw(2)
  const stopped = pose()
  assert.notDeepEqual(start, stopped)
  draw(2)
  assert.deepEqual(pose(), stopped)
  draw(0, false)
  assert.deepEqual(pose(), stopped)
  draw(21)
  assert.deepEqual(pose(), stopped)
  city.begin(1926)
  assert.ok(!train.visible)
  draw(43)
  city.begin(2126)
  draw(44)
  assert.ok(train.visible)
  assert.deepEqual(pose(), stopped)
  draw(44.2)
  assert.notDeepEqual(pose(), stopped)
  const [a, b] = train.children
  assert.ok(a.children.length && a.children.length === b.children.length)
  for (const mesh of a.children as Mesh[]) {
    assert.equal(mesh.geometry, (b.getObjectByName(mesh.name) as Mesh).geometry)
    let releases = 0
    mesh.geometry.addEventListener('dispose', () => releases++)
    t.after(() => {
      assert.equal(releases, 1)
    })
  }
  city.dispose()
  assert.equal(root.children.length, 0)
})
