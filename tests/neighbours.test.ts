import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Scene, SkinnedMesh, Vector3 } from 'three'
import { at, fresh } from '../src/core/types'
import { Neighbours } from '../src/render/neighbours'
import { Streets } from '../src/render/folkWalk'

const joints = (mesh: SkinnedMesh) =>
  mesh.skeleton.bones.map((bone) => new Vector3().setFromMatrixPosition(bone.matrixWorld))

test('Both centuries answer a meow, stay still in photos and respect reduced motion', () => {
  const people = new Neighbours()
  const scene = new Scene()
  scene.add(people.root)
  const camera = new PerspectiveCamera(54, 16 / 9, 0.045, 325)
  const state = fresh()
  const visits = [
    ['flowers', at(-2.28, 0.36, -11.83)],
    ['tickets', at(18.96, 1.64, -30.74)],
    ['stars', at(-13.48, 8.94, -124.75)],
  ] as const
  const met = new Set<SkinnedMesh>()
  for (const era of [1926, 2126] as const) {
    state.era = era
    for (const [name, p] of visits) {
      camera.position.set(p.x, p.y + 1.36, p.z + 1)
      const step = (time: number, call = false, motion = true) => {
        people.update(time, motion, state, camera, 'low', p, call)
        scene.updateMatrixWorld(true)
      }
      step(0)
      const visible = people.root.children.filter((m) => m.name === name && m.visible)
      assert.equal(visible.length, 1)
      const actor = visible[0]
      assert.ok(actor instanceof SkinnedMesh)
      met.add(actor)
      const full = actor.geometry.drawRange.count
      const quiet = joints(actor)
      step(0.28, true)
      step(1.08)
      const reply = joints(actor)
      assert.ok(
        reply.some((v, i) => v.distanceTo(quiet[i]) > 0.25),
        name,
      )
      step(1.08)
      assert.deepEqual(joints(actor), reply)
      // A repeated call should not send the observer back to the eyepiece.
      step(2.2)
      const listening = joints(actor)
      step(2.23, true)
      assert.ok(
        joints(actor).every((v, i) => v.distanceTo(listening[i]) < 0.04),
        name,
      )
      step(3, false, false)
      const rest = joints(actor)
      step(30, false, false)
      assert.deepEqual(joints(actor), rest)
      step(31, true, false)
      assert.notDeepEqual(joints(actor), rest)
      camera.position.z += 10
      step(32)
      assert.ok(actor.geometry.drawRange.count < full / 2)
    }
  }
  assert.equal(met.size, visits.length * 2)
  for (const person of met) person.geometry.addEventListener('dispose', () => met.delete(person))
  people.dispose()
  assert.equal(met.size, 0)
  assert.equal(scene.children.length, 0)
})

test('Street walkers share one skin and keep their shoes on the pavement through a stride', () => {
  const streets = new Streets()
  const camera = new PerspectiveCamera(54, 16 / 9, 0.045, 325)
  camera.position.set(4, 1.4, -14)
  camera.lookAt(4, -5, -17)
  const vertex = new Vector3()
  for (const future of [false, true]) {
    for (let i = 0; i < 15; i++) {
      streets.update(i * 0.09, future, camera, 'low')
      streets.root.updateMatrixWorld(true)
      const skins: SkinnedMesh[] = []
      streets.root.traverseVisible((part) => {
        if (part instanceof SkinnedMesh) skins.push(part)
      })
      assert.equal(skins.length, 1)
      const walkers = skins[0]
      const vertices = walkers.geometry.attributes.position
      let lowest = Infinity
      for (let j = 0; j < vertices.count; j++) {
        if (vertices.getY(j) > 0) continue
        walkers.getVertexPosition(j, vertex)
        lowest = Math.min(lowest, vertex.y)
      }
      // Rest coordinates and articulated positions both use millimetres.
      assert.ok(Math.abs(lowest) < 1)
    }
  }
  streets.dispose()
  assert.equal(streets.root.children.length, 0)
})
