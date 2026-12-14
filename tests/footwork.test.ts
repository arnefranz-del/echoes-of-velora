import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { Box3, Group, Mesh, MeshBasicMaterial, SkinnedMesh, Triangle, Vector3 } from 'three'
import { createCat, type CatPose } from '../src/cats'
import { Motion, still } from '../src/core/motion'
import { fresh, type Position } from '../src/core/types'
import { disposeChunks, Kit, type Chunk } from '../src/render/kit'
import type { Palette } from '../src/render/palette'
import { link } from '../src/render/paths'
import { makePlan, type Deck } from '../src/world/plan'

const idle: CatPose = {
  action: 'idle',
  speed: 0,
  turn: 0,
  grounded: true,
  balance: false,
  vertical: 0,
  elapsed: 0,
  sneak: false,
}

// Read the horizontal faces from the renderer, independently of the
// animation sampler. The stones are rectangular and aligned with Z.
function stones(t: TestContext, d: Deck, era: 1926 | 2126) {
  const k = new Kit(era),
    group = new Group(),
    chunks: Chunk[] = [],
    material = new MeshBasicMaterial()
  link(k, d, era === 2126)
  const surfaces: Pick<Palette, 'get'> = { get: () => material }
  k.build(surfaces as Palette, group, chunks, 'stairs')
  t.after(() => {
    disposeChunks(chunks)
    material.dispose()
  })
  group.updateMatrixWorld(true)
  const faces: Box3[] = [],
    face = new Triangle(),
    normal = new Vector3()
  group.traverse((part) => {
    if (!(part instanceof Mesh) || part.name !== 'stone') return
    const { index, attributes } = part.geometry
    for (let i = 0; i < index.count; i += 3) {
      face.setFromAttributeAndIndices(
        attributes.position,
        index.getX(i),
        index.getX(i + 1),
        index.getX(i + 2),
      )
      if (face.getNormal(normal).y > 0.99)
        faces.push(new Box3().setFromPoints([face.a, face.b, face.c]).applyMatrix4(part.matrixWorld))
    }
  })
  assert.ok(faces.length >= 10)
  return (z: number) => faces.find((b) => z >= b.min.z && z <= b.max.z)?.max.y
}

// Measure skinned vertices, including one at the toe and one at the heel.
// A locked ankle alone would still let the sole twist against the stone.
function pads(skin: SkinnedMesh) {
  const temp = new Vector3()
  const pos = skin.geometry.getAttribute('position'),
    ids = skin.geometry.getAttribute('skinIndex')
  const feet = skin.skeleton.bones.filter((b) => b.name.endsWith(' paw'))
  assert.equal(feet.length, 4)
  return feet.map((bone) => {
    const home = bone.position.clone()
    const foot = skin.skeleton.bones.indexOf(bone)
    const points = [
      [0, 0],
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ].map(([x, z]) => {
      let j = -1,
        low = Infinity
      for (let i = 0; i < pos.count; i++)
        if (ids.getX(i) === foot) {
          const h = pos.getY(i) + x * pos.getX(i) + z * pos.getZ(i)
          if (h < low) {
            low = h
            j = i
          }
        }
      assert.ok(j >= 0)
      return { j, p: new Vector3() }
    })
    return {
      name: bone.name,
      reach: () => bone.position.distanceTo(home),
      points,
      locked: 0,
      sample() {
        let delta = 0
        for (const { j, p } of points) {
          const q = skin.getVertexPosition(j, temp).applyMatrix4(skin.matrixWorld)
          delta = Math.max(delta, p.distanceTo(q))
          p.copy(q)
        }
        return delta
      },
    }
  })
}

for (const era of [1926, 2126] as const)
  test(`${era} holds each pad on bends and steps onto the visible stones`, async (t) => {
    const plan = makePlan({ ...fresh(), era, flags: ['chord'] })
    const cat = createCat(era)
    t.after(() => cat.dispose())
    const skin = cat.root.getObjectByName('Coat and pads')
    assert.ok(skin instanceof SkinnedMesh)
    const feet = pads(skin)
    function draw(dt: number, p: Position, angle: number, pose: CatPose) {
      cat.root.position.set(p.x, p.y + 0.002, p.z)
      cat.root.rotation.set(0, angle, 0, 'YXZ')
      cat.update(dt, pose, plan)
      cat.root.updateMatrixWorld(true)
    }
    for (const speed of [0, 0.16, 0.76, 2.15, 4.65])
      await t.test(`bend, freeze and halt at ${speed} m/s`, () => {
        cat.settle(idle)
        const deck = plan.decks.find((d) => d.id === 'canopy')!
        for (const f of feet) f.locked = 0
        const radius = speed ? 0.85 : 0
        for (let i = 0; i < 150; i++) {
          const move = i < 120,
            turn = radius ? speed / radius : Math.PI,
            angle = (Math.min(i, 119) * turn) / 60
          const pose: CatPose = {
            ...idle,
            turn: move ? turn : 0,
            speed: move ? speed : 0,
            sneak: speed < 1,
            action: move ? 'idle' : 'sniff',
          }
          const p = { x: deck.x + radius * Math.cos(angle), z: deck.z - radius * Math.sin(angle), y: deck.y }
          draw(1 / 60, p, angle, pose)
          for (const f of feet) {
            const delta = f.sample()
            const gap = f.points[0].p.y - deck.y
            if (move && i >= 10 && delta < 0.00001 && gap < 0.004) f.locked++
            if (!move) assert.ok(delta < 0.084, `${f.name} moved ${delta} m on stopping`)
            if (i > 143) assert.ok(delta < 0.00001 && Math.abs(gap) < 0.004)
          }
          if (i % 11 === 7) {
            draw(0, p, angle, pose)
            for (const f of feet) assert.ok(f.sample() < 1e-7, `${f.name} moved in a paused frame`)
          }
        }
        for (const f of feet)
          assert.ok(f.locked >= (speed > 3 ? 13 : 32), `${f.name} held for ${f.locked} frames`)
      })

    for (const d of plan.decks.filter((d) => d.kind === 'steps')) {
      const top = stones(t, d, era)
      if (d.id === 'orbits')
        await t.test('Slalom and running reversal halfway up the dome stairs', () => {
          cat.settle(idle)
          const m = new Motion({ x: d.x, y: d.y + d.riseZ * 0.5, z: d.z + d.d / 2 + 0.8 })
          const stick = { ...still(), run: true, forward: 1 }
          let crest = m.p.y
          for (let i = 0; i < 70; i++) {
            for (let j = 0; j < 4; j++) {
              const elapsed = (4 * i + j) / 120
              const yaw = elapsed < 1.21 ? 0.455 * Math.sin(elapsed * 13.11) : Math.PI
              m.tick(1 / 120, stick, yaw, plan)
            }
            crest = Math.max(crest, m.p.y)
            draw(1 / 30, m.p, m.angle, { ...idle, speed: m.speed, turn: m.turn, balance: m.balance })
            for (const f of feet) {
              assert.ok(f.reach() < 0.475, `${f.name} reached ${f.reach()} m away from rest`)
              f.sample()
              for (const { p } of f.points) assert.ok(p.y >= (top(p.z) ?? -Infinity) - 0.001)
            }
          }
          assert.ok(crest - m.p.y > 1)
        })
      for (const sign of [-1, 1])
        for (const speed of d.id === 'ladder' ? [0.76, 4.65] : [2.15]) {
          await t.test(`${d.id} ${sign > 0 ? 'down' : 'up'} at ${speed} m/s`, () => {
            cat.settle(idle)
            const m = new Motion({ x: d.x, y: d.y - sign * d.riseZ * 0.5, z: d.z - sign * (d.d / 2 + 0.64) })
            m.angle = sign > 0 ? Math.PI : 0
            const stick = { ...still(), run: speed > 3, sneak: speed < 1, forward: 1 }
            for (const f of feet) f.locked = 0
            for (let i = 0; i < 300 && sign * (m.p.z - d.z) < d.d / 2 + 0.48; i++) {
              for (let j = 0; j < 4; j++) m.tick(1 / 120, stick, sign > 0 ? Math.PI : 0, plan)
              assert.ok(m.ground)
              draw(1 / 30, m.p, m.angle, { ...idle, speed: m.speed, sneak: m.sneak, balance: m.balance })
              for (const f of feet) {
                const still = f.sample() < 0.00001
                for (const { p } of f.points) {
                  const y = top(p.z)
                  if (y !== undefined)
                    assert.ok(p.y >= y - 0.001, `${f.name} under stone by ${y - p.y} m at ${p.z}`)
                }
                const sole = f.points[0].p,
                  y = top(sole.z)
                // Exclude the overlap with the upper landing of the rotunda.
                if (still && y !== undefined && sole.z > d.z - d.d / 2 + 0.4) {
                  assert.ok(Math.abs(sole.y - y) < 0.004, `${f.name} held ${sole.y - y} m over the stone`)
                  f.locked++
                }
              }
            }
            assert.ok(sign * (m.p.z - d.z) > d.d / 2)
            for (const f of feet) assert.ok(f.locked > 4, `${f.name} held for ${f.locked} frames`)
          })
        }
    }
  })
