import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Quaternion, Scene, SkinnedMesh, Vector3 } from 'three'
import { createCat, type CatPose } from '../src/cats/index'
import { skullCentre } from '../src/cats/head'

const rest: CatPose = {
  action: 'idle',
  elapsed: 0,
  speed: 0,
  turn: 0,
  grounded: true,
  vertical: 0,
  balance: false,
  sneak: false,
}

for (const era of [1926, 2126] as const) {
  test(era + ' cat rests on its paws, locks planted steps and releases its resources', async () => {
    const cat = createCat(era)
    // A renderer or network connection is optional for the procedural coat.
    assert.equal(await cat.loadCoat(), false)
    const scene = new Scene()
    scene.add(cat.root)
    const meshes = cat.root.children.filter((obj): obj is SkinnedMesh => obj instanceof SkinnedMesh)
    const skin = meshes.find((mesh) => mesh.castShadow)
    assert.ok(skin)
    const paws = skin.skeleton.bones.filter((bone) => bone.name.endsWith(' paw'))
    assert.equal(paws.length, 4)
    const contact = cat.root.getObjectByName('Paw contact')
    assert.ok(contact instanceof Mesh)
    assert.ok(contact.visible)
    const shadow = contact.geometry.getAttribute('color')
    const stride = shadow.count / paws.length
    const triangles = [...meshes, contact].reduce((sum, mesh) => {
      const { geometry } = mesh
      return sum + (geometry.index?.count ?? geometry.getAttribute('position').count) / 3
    }, 0)
    assert.ok(triangles <= (era === 1926 ? 70610 : 75053))
    const point = new Vector3()
    let released = 0
    contact.geometry.addEventListener('dispose', () => {
      released++
    })
    for (const mesh of meshes) {
      mesh.geometry.addEventListener('dispose', () => {
        released++
      })
      const weights = mesh.geometry.getAttribute('skinWeight')
      const indices = mesh.geometry.getAttribute('skinIndex')
      for (const [name, size] of [
        ['furPatch', 4],
        ['furBack', 2],
        ['furMix', 4],
      ] as const) {
        const attr = mesh.geometry.getAttribute(name)
        assert.equal(attr.itemSize, size)
        assert.equal(attr.count, weights.count)
        assert.ok(attr.normalized)
        if (mesh === skin)
          assert.ok(
            attr.array.some((value) => value !== attr.array[0]),
            name + ' has no variation',
          )
      }
      for (let i = 0; i < weights.count; i++) {
        const total = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i)
        if (Math.abs(total - 1) > 0.00001 || !Number.isFinite(total)) assert.fail('Unbound vertex ' + i)
        const max = Math.max(indices.getX(i), indices.getY(i), indices.getZ(i), indices.getW(i))
        if (max >= mesh.skeleton.bones.length) assert.fail('Missing bone for vertex ' + i)
      }
    }
    cat.setDetail('low')
    assert.ok(meshes.some((mesh) => !mesh.visible))
    assert.ok(skin.visible)
    cat.setDetail('high')
    assert.ok(meshes.every((mesh) => mesh.visible))

    // The two sides of the last head section should stay together even
    // when the jaw opens. A split here used to make the chin pointed.
    const tip = skullCentre.clone().add(new Vector3(0, -0.086, -0.064))
    const points = skin.geometry.getAttribute('position')
    const chin: number[] = []
    for (let i = 0; i < points.count; i++) {
      if (point.fromBufferAttribute(points, i).distanceTo(tip) < 0.0025) chin.push(i)
    }
    assert.ok(chin.length > 2)

    // Inspect the deformed vertices rather than the static geometry bounds.
    for (const action of [
      'idle',
      'sit',
      'curl',
      'stretch',
      'groom',
      'sniff',
      'meow',
      'nudge',
      'carry',
      'slip',
    ] as const) {
      const pose = { ...rest, action, elapsed: 0.275 }
      for (let n = 0; n < 40; n++) cat.update(0.05, pose)
      scene.updateMatrixWorld(true)
      let floor = Infinity
      const anchor = skin.getVertexPosition(chin[0], new Vector3())
      for (const i of chin) assert.ok(skin.getVertexPosition(i, point).distanceTo(anchor) < 0.003, action)
      for (let i = 0; i < points.count; i++) {
        skin.getVertexPosition(i, point)
        if (!Number.isFinite(point.lengthSq())) assert.fail('Non-finite vertex in ' + action)
        floor = Math.min(floor, point.y)
      }
      assert.ok(Math.abs(floor) < 0.002, action + ' changed sole height to ' + floor)
    }

    // Test a yaw outside the default Euler decomposition range. A planted
    // paw should remain still in world space while the body moves above it.
    const facing = 2.41
    for (const slope of [0, 0.19, -0.19]) {
      cat.root.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), facing)
      cat.root.quaternion.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.atan(slope)))
      const step = new Vector3(0, 0, -1).applyQuaternion(cat.root.quaternion).multiplyScalar(2.15 / 60)
      const last = paws.map(() => new Vector3())
      const locked = paws.map(() => 0)
      for (let n = 0; n < 96; n++) {
        cat.root.position.add(step)
        cat.update(1 / 60, { ...rest, speed: 2.15 })
        scene.updateMatrixWorld(true)
        for (const [j, paw] of paws.entries()) {
          const opacity = shadow.getW(j * stride)
          if (paw.position.y < 0.0245) assert.ok(opacity > 0.95)
          if (paw.position.y > 0.069) assert.ok(opacity < 0.05)
          point.setFromMatrixPosition(paw.matrixWorld)
          if (n > 24 && point.distanceTo(last[j]) < 0.00001) locked[j]++
          last[j].copy(point)
        }
      }
      assert.ok(
        locked.every((n) => n > 16),
        'Insufficient locked frames per paw at slope ' + slope + ' ' + locked.join(', '),
      )
    }
    for (let n = 0; n < 24; n++) cat.update(1 / 60, { ...rest, grounded: false, vertical: 3, speed: 2.15 })
    assert.ok(paws.every((paw) => paw.position.y > 0.064))
    assert.ok(!contact.visible)
    assert.ok(Number.isFinite(cat.mouth.getWorldPosition(point).lengthSq()))
    cat.dispose()
    assert.equal(released, meshes.length + 1)
    assert.equal(scene.children.length, 0)
    assert.equal(await cat.loadCoat(), false)
  })
}
