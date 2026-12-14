import assert from 'node:assert/strict'
import test from 'node:test'
import { InstancedMesh, Mesh, MeshStandardMaterial, PerspectiveCamera, SkinnedMesh, Vector3 } from 'three'
import { handover, offer } from '../src/core/counter'
import { interactions } from '../src/core/story'
import { at, dist, fresh } from '../src/core/types'
import { Gifts } from '../src/render/folkGifts'
import { Neighbours } from '../src/render/neighbours'
import { makePlan } from '../src/world/plan'

const stalls = [
  ['tickets', at(18.95, 1.64, -30.74), at(19.42, 1.64, -30.738)],
  ['flowers', at(-2.28, 0.36, -11.86), at(-2.615, 0.36, -12.56)],
] as const

test('Both attendants reach the gift on the two taps and react again to the paw, even on Low', (t) => {
  const people = new Neighbours()
  t.after(() => people.dispose())
  const camera = new PerspectiveCamera()
  const gift = people.root.getObjectByName('counter gift')
  assert.ok(gift instanceof Mesh)
  const group = gift.parent!
  const petals = group.children.find((part) => part instanceof InstancedMesh)
  assert.ok(petals)
  const snapshot = () => [...gift.matrixWorld.elements, ...petals.instanceMatrix.array]
  const state = fresh()
  state.flags.push('seed', 'water', 'gap')
  for (const era of [1926, 2126] as const) {
    state.era = era
    for (const [stall, p] of stalls) {
      const site = interactions(state).find((s) => s.id === stall)!
      const visit = offer(makePlan(state), site, p)!
      camera.position.set(p.x - 1, p.y + 1.4, p.z + 2.4)
      const draw = (age: number, motion = true) => {
        visit.age = age
        visit.swat = age < 2 ? undefined : age - 2
        const point = people.update(age, motion, state, camera, 'low', p, age < 0.74, visit)
        people.root.updateMatrixWorld(true)
        return point
      }
      draw(0.42)
      assert.ok(group.visible && !petals.visible)
      const actor = people.root.children.find((m) => m.name === stall && m.visible)
      assert.ok(actor instanceof SkinnedMesh)
      const hand = actor.skeleton.bones.findIndex((b) => b.name === 'Right wrist')
      const skin = actor.geometry.attributes.skinIndex
      const q = new Vector3()
      const initialIndices: number = gift.geometry.drawRange.count
      for (const tap of [0.67, 0.81]) {
        draw(tap)
        let closest = Infinity
        for (let i = 0; i < skin.count; i++) {
          if (skin.getX(i) !== hand) continue
          actor.getVertexPosition(i, q).applyMatrix4(actor.matrixWorld)
          closest = Math.min(closest, q.distanceTo(gift.position))
        }
        assert.ok(closest < 0.05, stall + ' lost contact at ' + tap)
        if (stall === 'tickets') assert.ok(gift.geometry.drawRange.count > initialIndices)
      }
      const point = draw(handover)!
      assert.ok(dist(point, visit.landing) < 0.001 && point.y - p.y < 0.05)
      draw(2)
      const arm = actor.skeleton.bones.find((b) => b.name === 'Left wrist')!
      const rest = arm.getWorldPosition(new Vector3())
      assert.ok(draw(2.72)!.y > p.y + 1)
      assert.ok(arm.getWorldPosition(q).distanceTo(rest) > 0.4)
      assert.equal(petals.visible, stall === 'flowers')
      if (petals.visible) {
        assert.ok(petals.count > 1)
        // Every petal in flight has left the original flower.
        assert.equal(
          gift.geometry.drawRange.count + petals.geometry.index!.count * petals.count,
          initialIndices,
        )
      }
      const frozen = snapshot()
      draw(2.72)
      assert.deepEqual(snapshot(), frozen)
      // Reduced motion still shows the object the player can touch.
      assert.ok(dist(draw(0.25, false)!, visit.landing) < 0.001)
      assert.ok(group.visible && !petals.visible)
      assert.equal(draw(2.4, false), undefined)
      assert.ok(!group.visible)
      draw(0.9)
      assert.equal(people.update(1, true, state, camera, 'low', p, false), undefined)
      assert.ok(!group.visible)
    }
  }
})

test('The ticket fits the open sash and both gifts clear the counter lip and pavement in both directions', (t) => {
  const material = new MeshStandardMaterial()
  const gifts = new Gifts(material)
  t.after(() => {
    gifts.dispose()
    material.dispose()
  })
  const mesh = gifts.root.getObjectByName('counter gift')
  assert.ok(mesh instanceof Mesh)
  const state = fresh()
  state.flags.push('seed', 'water', 'gap')
  const plan = makePlan(state)
  const vertex = new Vector3()
  for (const [stall, ...approaches] of stalls) {
    const site = interactions(state).find((s) => s.id === stall)!
    for (const p of approaches) {
      const visit = offer(plan, site, p)!
      let minimum = Infinity
      for (let i = 0; i < 120; i++) {
        visit.age = i / 30
        if (visit.age >= 2) visit.swat = visit.age - 2
        gifts.update(visit, true, false)
        mesh.updateMatrix()
        const attr = mesh.geometry.attributes.position
        for (let j = 0; j < attr.count; j++) {
          const { x, y, z } = vertex.fromBufferAttribute(attr, j).applyMatrix4(mesh.matrix)
          const desk = stall === 'tickets' ? Math.max(19.615 - x, y - 2.473) : Math.max(z + 12.849, y - 1.232)
          minimum = Math.min(minimum, y - p.y, desk)
          if (stall === 'tickets' && Math.abs(x - 19.745) <= 0.034)
            minimum = Math.min(minimum, z + 31.096, -30.054 - z, 3.481 - y)
        }
      }
      assert.ok(minimum > 0, stall + ' clipped the scenery by ' + -minimum)
    }
  }
})
