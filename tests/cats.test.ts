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
  test(era + ' tongue stays inside the lower lip when calling', () => {
    const cat = createCat(era)
    try {
      const skin = cat.root.getObjectByName('Coat and pads')
      assert.ok(skin instanceof SkinnedMesh)
      const head = cat.mouth.parent!
      const points = skin.geometry.getAttribute('position')
      const skinIndex = skin.geometry.getAttribute('skinIndex')
      const tongue: number[] = []
      let lip = -1
      // The top centre of the moving chin is the lower lip. Locate it
      // on the rest mesh, independently of vertex order and head pose.
      for (let i = 0; i < points.count; i++) {
        const bone = skin.skeleton.bones[skinIndex.getX(i)]
        if (bone.name === 'Tongue') tongue.push(i)
        if (bone.name === 'Mandible' && Math.abs(points.getX(i)) < 0.001) {
          if (lip < 0 || points.getY(i) > points.getY(lip)) lip = i
        }
      }
      assert.ok(lip >= 0 && tongue.length > 0)
      const local = (i: number) => head.worldToLocal(skin.getVertexPosition(i, new Vector3()))
      let closed = 0
      for (const reply of [0, 0.5, 0.75, 0.9, 1]) {
        cat.settle({ ...rest, action: 'sit', reply })
        cat.root.updateMatrixWorld(true)
        const edge = local(lip)
        if (!reply) closed = edge.y
        const tip = tongue.map(local).reduce((a, b) => (a.z < b.z ? a : b))
        assert.ok(tip.z > edge.z, 'tongue pokes out past the lip')
        if (reply === 1) {
          assert.ok(closed - edge.y > 0.016, 'jaw must still open')
          assert.ok(edge.y < tip.y && tip.y < closed, 'tongue must rest inside the open mouth')
        }
      }
    } finally {
      cat.dispose()
    }
  })

  test(era + ' slow blink closes both eyes and pauses for the portrait camera', () => {
    const cat = createCat(era)
    try {
      const eyes = cat.root.getObjectByName('Irises')
      assert.ok(eyes instanceof SkinnedMesh)
      const uv = eyes.geometry.getAttribute('uv')
      const skin = eyes.geometry.getAttribute('skinIndex')
      const sides = new Set<number>()
      for (let i = 0; i < uv.count; ++i) sides.add(skin.getX(i))
      assert.equal(sides.size, 2)
      const joints = [...sides].map((i) => eyes.skeleton.bones[i])
      // The visible rim is wider than it is tall, with the corner at
      // the ear above the tear duct. Check the actual left and right
      // meshes so a mirrored or circular replacement cannot slip in.
      const positions = eyes.geometry.getAttribute('position')
      for (const side of [-1, 1]) {
        let inner = 0,
          outer = 0,
          high = -Infinity,
          low = Infinity
        let near = Infinity,
          far = 0
        for (let i = 0; i < positions.count; ++i) {
          const x = positions.getX(i) * side
          const y = positions.getY(i)
          if (x <= 0) continue
          if (x < near) {
            near = x
            inner = y
          }
          if (x > far) {
            far = x
            outer = y
          }
          high = Math.max(high, y)
          low = Math.min(low, y)
        }
        assert.ok(outer - inner > 0.004 && outer - inner < 0.009)
        assert.ok(far - near > high - low && far - near < 1.24 * (high - low))
      }
      const height = () => {
        assert.equal(joints[0].scale.y, joints[1].scale.y)
        assert.ok(Math.abs(joints[0].scale.y - (1 - 0.976 * cat.closure.value)) < 1e-6)
        return joints[0].scale.y
      }
      const seated: CatPose = { ...rest, action: 'sit' }
      const photo = { ...seated, portrait: new Vector3(0, 0.49, -1.32) }
      let closing = 0,
        opening = 0,
        closed = 0
      let previous = 1
      for (let frame = 0; frame < 135; ++frame) {
        cat.update(1 / 60, seated)
        const now = height()
        if (now < 0.1) {
          closed++
          // Entering and leaving photo mode must preserve the live blink.
          cat.update(0, photo)
          const still = height()
          assert.ok(still > 0.8 && still < 1)
          assert.ok(cat.look.z > 0.45 && cat.look.z < 0.63)
          cat.update(0, photo)
          assert.equal(height(), still)
          cat.update(0, seated)
          assert.equal(height(), now)
        } else if (now < 0.83) {
          if (now < previous) closing++
          else opening++
        }
        previous = now
      }
      assert.ok(closed > 1 && closing > 5 && opening > closing)
      assert.ok(previous > 0.86)
      // The scripted exchange near the end can override either animal.
      cat.update(0, { ...seated, slowBlink: 1 })
      assert.ok(height() < 0.04)
      cat.update(0, { ...seated, slowBlink: 0 })
      assert.equal(height(), 1)
    } finally {
      cat.dispose()
    }
  })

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
    const whiskers = cat.root.getObjectByName('Whiskers')
    assert.ok(whiskers instanceof Mesh)
    assert.equal(whiskers.parent, cat.mouth.parent)
    const guard = cat.root.getObjectByName('Guard hairs')
    assert.ok(guard instanceof SkinnedMesh)
    for (const layer of [guard, whiskers]) {
      assert.equal(layer.material.transparent, true)
      assert.equal(layer.material.depthWrite, false)
      assert.equal(layer.material.depthTest, true)
    }
    // Both sides of the strip start on its centre line. The vertex shader
    // expands them in target pixels, using the local tangent and radius.
    const strands = whiskers.geometry.getAttribute('position')
    const axes = whiskers.geometry.getAttribute('whiskerAxis')
    const radii = whiskers.geometry.getAttribute('signedRadius')
    assert.ok(strands.count > 0 && strands.count % 2 === 0)
    assert.equal(strands.count, axes.count)
    assert.equal(strands.count, radii.count)
    const strand = new Vector3()
    const neighbour = new Vector3()
    for (let i = 0; i < strands.count; i += 2) {
      assert.ok(strand.fromBufferAttribute(strands, i).equals(neighbour.fromBufferAttribute(strands, i + 1)))
      assert.ok(Math.abs(strand.fromBufferAttribute(axes, i).length() - 1) < 0.00001)
      assert.ok(radii.getX(i) < 0)
      assert.equal(radii.getX(i), -radii.getX(i + 1))
    }
    const shadow = contact.geometry.getAttribute('color')
    const stride = shadow.count / paws.length
    const triangles = [...meshes, contact, whiskers].reduce((sum, mesh) => {
      const { geometry } = mesh
      return sum + (geometry.index?.count ?? geometry.getAttribute('position').count) / 3
    }, 0)
    assert.ok(triangles <= (era === 1926 ? 70610 : 75053))
    const point = new Vector3()
    let released = 0
    contact.geometry.addEventListener('dispose', () => {
      released++
    })
    whiskers.geometry.addEventListener('dispose', () => {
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
        ['furBib', 3],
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
    const tip = skullCentre.clone().add(new Vector3(0, era === 1926 ? -0.0872 : -0.09365, -0.064))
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
      for (let i = 0; i < strands.count; i += 2) {
        const centre = strand.fromBufferAttribute(strands, i).applyMatrix4(whiskers.matrixWorld)
        assert.ok(centre.y > Math.abs(radii.getX(i)), action + ' moved a whisker through the floor')
      }
      for (let i = 0; i < points.count; i++) {
        skin.getVertexPosition(i, point)
        if (!Number.isFinite(point.lengthSq())) assert.fail('Non-finite vertex in ' + action)
        floor = Math.min(floor, point.y)
      }
      assert.ok(Math.abs(floor) < 0.002, action + ' changed sole height to ' + floor)
    }

    // Transitions can overlap. A stretch interrupted by a sniff once drove
    // the breast through the floor. A crouched sit separated head and neck.
    const transition = (action: CatPose['action'], sneak: boolean) => ({
      ...rest,
      action,
      sneak,
      elapsed: 0.275,
    })
    const headJoint = cat.mouth.parent!
    const nape = skin.skeleton.bones[0]
    for (const [from, to, sneak] of [
      ['stretch', 'sniff', false],
      ['stretch', 'slip', true],
      ['idle', 'sit', true],
      ['sit', 'curl', true],
      ['curl', 'groom', false],
      ['sit', 'sniff', false],
    ] as const) {
      for (let n = 0; n < 12; n++) cat.update(0.1, transition(from, sneak))
      for (let n = 0; n < 22; n++) {
        cat.update(0.033, transition(to, sneak))
        scene.updateMatrixWorld(true)
        assert.ok(
          headJoint.position.distanceTo(nape.position) < 0.09,
          'nape disconnected on ' + from + ' to ' + to,
        )
        assert.ok(headJoint.position.y > 0.127, 'head too low on ' + from + ' to ' + to)
        for (let i = 0; i < points.count; i += 19) {
          assert.ok(skin.getVertexPosition(i, point).y > -0.002, 'coat below ground on ' + from + ' to ' + to)
        }
      }
    }

    const paw = paws.find((bone) => bone.name === 'Fore left paw')!
    for (const contactHeight of [0.11, 0.23, 0.285, 0.363]) {
      cat.settle({ ...rest, action: 'nudge', elapsed: 0.21, swat: true, contactHeight })
      scene.updateMatrixWorld(true)
      assert.ok(Math.abs(paw.position.y - contactHeight) < 0.017)
      assert.ok(paw.position.z < -0.417)
      assert.ok(paws.filter((p) => p !== paw).every((p) => p.position.y < 0.033))
    }

    const right = paws.find((bone) => bone.name === 'Fore right paw')!
    cat.settle({ ...rest, action: 'nudge', elapsed: 0.21, swat: true, rightPaw: true })
    assert.ok(right.position.y > 0.34 && right.position.z < -0.417)
    assert.ok(paw.position.y < 0.033)

    // The pupils are animated on the eye mesh, independently of the
    // colour plates, and stay in the same position while taking a photo.
    const gaze = skin.skeleton.bones.find((bone) => bone === cat.mouth.parent)!
    const neutral = { ...rest, indoors: false }
    for (let n = 0; n < 68; n++) cat.update(1 / 60, neutral)
    const noon = cat.look.z
    assert.ok(noon > 0.23 && noon < 0.45)
    // Looking from a high branch to a rolling reel must leave the neck
    // attached, even at the outer limits of the permitted range.
    for (const sign of [-1, 1]) {
      const attention = { angle: sign * 0.88, strength: 1, tilt: sign < 0 ? -0.46 : 0.486 }
      for (let i = 0; i < 32; i++) {
        cat.update(1 / 30, { ...neutral, attention })
        assert.ok(headJoint.position.distanceTo(nape.position) < 0.09)
      }
      assert.ok(gaze.rotation.y * sign > 0.7 && Math.abs(gaze.rotation.y) < 1)
      assert.ok(gaze.rotation.x * sign < -0.36)
    }
    const study = { ...rest, indoors: true, attention: { angle: -0.45, strength: 1, tilt: 0.44 } }
    for (let n = 0; n < 68; n++) cat.update(1 / 60, study)
    assert.ok(gaze.rotation.y < -0.31 && gaze.rotation.x < -0.33)
    assert.ok(cat.look.z > noon + 0.14)
    const held = cat.look.clone()
    cat.update(0, neutral)
    assert.ok(cat.look.distanceTo(held) < 1e-7)
    // The portrait switch aims at a real camera location, and can never
    // accumulate into the live pose while a player moves the camera.
    const headAngle = gaze.quaternion.clone()
    const portrait = { ...neutral, portrait: new Vector3(1, 0.808, -1.2) }
    cat.update(0, portrait)
    assert.ok(gaze.rotation.y < -0.65 && gaze.rotation.x > 0.2)
    const posed = gaze.quaternion.clone()
    for (let i = 0; i < 60; i++) cat.update(0, portrait)
    assert.ok(posed.angleTo(gaze.quaternion) < 1e-6)
    const lens = new Vector3(0, 0.49, -1.32)
    for (const side of [-1, 1]) {
      cat.update(0, { ...neutral, portrait: lens, portraitSide: side })
      assert.ok(Math.abs(gaze.rotation.z) < 0.16, 'keep the tilt subtle')
      if (era === 2126) assert.ok(side * gaze.rotation.y > 0.15, 'tom turns towards the tabby')
      else assert.ok(Math.abs(gaze.rotation.y) < 0.05, 'tabby follows the lens')
    }
    cat.update(0, { ...neutral, portrait: new Vector3(0, 0.485, 1.35) })
    assert.ok(headAngle.angleTo(gaze.quaternion) < 1e-6, 'never twist around to a camera behind the cat')
    cat.update(0, neutral)
    assert.ok(headAngle.angleTo(gaze.quaternion) < 1e-6)
    assert.ok(cat.look.distanceTo(held) < 1e-7)
    for (let n = 0; n < 60; n++) cat.update(1 / 60, { ...rest, action: 'curl', nestle: 1 })
    scene.updateMatrixWorld(true)
    for (const i of chin) {
      const bottom = skin.getVertexPosition(i, point).y
      assert.ok(bottom > 0.024 && bottom < 0.108, 'chin lost contact with resting paws at ' + bottom)
    }

    // The guest may have just been asleep. Place it in one frozen draw,
    // with its tail on the outside of either arrangement and paws grounded.
    for (const side of [-1, 1]) {
      const guest: CatPose = { ...portrait, action: 'sit', portraitSide: side }
      cat.settle(guest)
      scene.updateMatrixWorld(true)
      let ground = Infinity,
        outward = 0,
        inward = 0
      for (let i = 0; i < points.count; i++) {
        skin.getVertexPosition(i, point)
        ground = Math.min(ground, point.y)
        if (point.y > 0.085) continue
        outward = Math.max(outward, side * point.x)
        inward = Math.max(inward, -side * point.x)
      }
      assert.ok(Math.abs(ground) < 0.002)
      assert.ok(outward > inward + 0.024 && inward < 0.16)
      const held = gaze.quaternion.clone()
      cat.settle(guest)
      assert.ok(held.angleTo(gaze.quaternion) < 1e-6)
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
    assert.equal(released, meshes.length + 2)
    assert.equal(scene.children.length, 0)
    assert.equal(await cat.loadCoat(), false)
  })
}
