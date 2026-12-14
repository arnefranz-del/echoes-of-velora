import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { handover, type CounterVisit } from '../core/counter'
import { clamp, mix } from '../core/types'
import { detailLayer } from './depth'
import { softSpot } from './folkWalk'

const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
const depart = 0.81
const hit = 0.18
const scatterAt = 0.189
const petals = 12
const petalTint = [0xec1639, 0xff5eb9]
const petalAngle = (i: number) => (i * 5 * 2 * PI) / petals
const gloss = (i: number) => 1.2 + 0.24 * sin(i * 4.65)
const paperHeight = 0.01
const roseHeight = 0.04

// Keep the paper and the wrist together through the two taps. These times
// also drive the hand in folkDress, including in paused, reframed photos.
export function slideHand(age: number) {
  return smooth(age, 0.61, depart)
}

function ornament() {
  const parts: T.BufferGeometry[] = []
  return {
    add(g: T.BufferGeometry, color: number, light = 1) {
      const tone = new T.Color(color).multiplyScalar(light)
      const rgb = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < rgb.length; i += 3) tone.toArray(rgb, i)
      g.setAttribute('color', new T.BufferAttribute(rgb, 3))
      parts.push(g)
    },
    get indices() {
      return parts.reduce((total, g) => total + g.index!.count, 0)
    },
    finish() {
      const g = mergeGeometries(parts)!
      for (const part of parts) part.dispose()
      return g
    },
  }
}

/** A punched ticket, with room for one paw instead of a passenger's name. */
function fare(future: boolean) {
  const paper = ornament()
  const ink = future ? 0x174d7d : 0x8c2922
  const stripe = future ? 0x22cdc5 : 0xe94c1e
  function print(g: T.BufferGeometry, tint: number, x: number, z: number, y = 0.001) {
    paper.add(g.rotateX(-PI / 2).translate(x, y, z), tint, 1.16)
    if (y) paper.add(g.clone().translate(0, -2 * y, 0), tint, 1.16)
  }
  print(new T.PlaneGeometry(0.293, 0.154), future ? 0xdcffff : 0xffdd85, 0, 0, 0)
  for (const side of [-1, 1]) {
    print(new T.PlaneGeometry(0.021, 0.154), stripe, side * 0.127, 0)
    print(new T.PlaneGeometry(0.215, 0.005), ink, 0, side * 0.064)
  }
  for (let i = -4; i <= 4; i++) print(new T.CircleGeometry(0.0032, 6), ink, 0.066, 0.013 * i)
  print(new T.RingGeometry(0.013, 0.018, 16), ink, 0.092, 0)
  for (let i = -1; i < 2; i++) print(new T.PlaneGeometry(0.029, 0.005), ink, -0.084, 0.015 * i)
  const first = paper.indices
  print(new T.CircleGeometry(0.029, 14).scale(1, 0.73, 1), ink, -0.007, 0.016)
  for (const i of [-1.5, -0.5, 0.5, 1.5])
    print(
      new T.CircleGeometry(0.011, 10).scale(1, 1.32, 1).rotateZ(-0.31 * i),
      ink,
      -0.007 + 0.024 * i,
      i ** 2 * 0.008 - 0.03,
    )
  const g = paper.finish()
  g.userData.unstamped = first
  return g
}

function petal() {
  const g = new T.SphereGeometry(1, 10, 6).scale(0.046, 0.005, 0.044)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    p.setXYZ(i, x * (1 + z * 7), p.getY(i) + x * x * 7 + z * 0.36, z)
  }
  g.computeVertexNormals()
  return g
}

/** Cup the inner whorl and turn back the outer edges of the rose. */
function rose(future: boolean) {
  const bloom = ornament()
  for (let i = 0; i < 3; i++)
    bloom.add(
      new T.SphereGeometry(1, 8, 4)
        .scale(0.029, 0.006, 0.061)
        .translate(0, -0.011, 0.09)
        .rotateY(2.4 * i),
      0x578942,
    )
  for (let i = 0; i < 7; i++)
    bloom.add(
      petal()
        .rotateX(-0.58)
        .translate(0, 0.035, 0.046)
        .rotateY((i * 2 * PI) / 7),
      future ? 0xffc7ea : 0xff643d,
      gloss(i),
    )
  bloom.add(new T.SphereGeometry(1, 12, 6).scale(0.038, 0.027, 0.038).translate(0, 0.034, 0), 0xffc638, 1.31)
  // The outer petals leave the flower in reverse draw order.
  for (let i = petals - 1; i >= 0; i--)
    bloom.add(
      petal().rotateX(-0.16).translate(0, 0.014, 0.077).rotateY(petalAngle(i)),
      petalTint[+future],
      gloss(i),
    )
  return bloom.finish()
}

// Bank past the cheek nearest the waiting paw, parallel to the counter.
// Use the original pose so walking away can't steer a falling ticket.
function side({ stall, landing, origin }: CounterVisit) {
  if (!origin) return -1
  const heading = Math.atan2(landing.x - origin.x, landing.z - origin.z) - 0.21
  const pastNose =
    stall === 'tickets'
      ? landing.z - origin.z - 0.39 * cos(heading)
      : landing.x - origin.x - 0.39 * sin(heading)
  return pastNose > 0 ? 1 : -1
}

function drop(obj: T.Mesh, visit: CounterVisit, animated: boolean) {
  const { age, landing } = visit
  const ticket = visit.stall === 'tickets'
  const push = slideHand(age)
  const u = animated ? clamp((age - depart) / (handover - depart), 0, 1) : 1
  const lift = sin(PI * u)
  const slide = 1 - (1 - u) ** 1.5
  const flutter = sin(3.2 * PI * u) * lift
  const home = ticket ? -PI / 2 : 0
  const x = ticket ? 19.946 - 0.337 * push : -2.476
  const z = ticket ? -30.885 : -13.13 + 0.216 * push
  // Follow the counter normal until the trailing edge clears the wood.
  const clear = 1 - (1 - u) ** 5
  const edge = ticket ? landing.z : landing.x
  const drift = smooth(u, 0, 0.59) * (1 - smooth(u, 0.819, 1))
  const bank = mix(mix(ticket ? z : x, edge, slide), edge + side(visit) * 0.351, drift) + 0.058 * flutter
  obj.position.set(
    ticket ? mix(x, 19.43, clear) + (landing.x - 19.43) * slide : bank,
    landing.y +
      mix(
        ticket ? 0.842 + 0.085 * push : 0.944 + 0.202 * push,
        ticket ? paperHeight : roseHeight,
        u ** 1.85,
      ) +
      (ticket ? 0.082 : 0.163) * lift,
    ticket ? bank : mix(z, -12.56, clear) + (landing.z + 12.56) * slide,
  )
  obj.rotation.set(
    (ticket ? 0 : 0.168) + 0.812 * lift,
    home + u * (ticket ? 0.37 : 1.94) + 0.32 * flutter,
    0.37 * flutter,
    'YXZ',
  )
}

/** A small gust catches the paper and returns it to the sill. The rose
 * falls into its pot while loose petals rain down beside the cat. */
function toss(obj: T.Object3D, visit: CounterVisit, dt: number) {
  const ticket = visit.stall === 'tickets'
  const p = visit.landing
  const u = clamp(dt / (ticket ? 1.49 : 1.21), 0, 1)
  const lift = sin(PI * u),
    arc = 4 * u * (1 - u)
  const bank = sin(2 * PI * u) * lift
  const across = smooth(u, ticket ? 0.57 : 0.41, 1)
  const drift = side(visit) * 0.546 * smooth(dt, 0, 0.18) * (1 - smooth(u, 0.43, 0.8))
  const home = smooth(u, 0.41, 0.81)
  const throwHeight = ticket ? 1 : 0.92
  obj.position.set(
    ticket ? mix(p.x, 19.946, across) - 0.25 * lift ** 2 : mix(p.x, -3.431, home) + drift,
    mix(p.y + (ticket ? paperHeight : roseHeight), ticket ? 2.482 : 1.562, u) + throwHeight * arc,
    ticket ? mix(p.z, -30.885, home) + drift : mix(p.z, -13.086, across) + 0.12 * lift,
  )
  obj.rotation.set(
    (ticket ? 0 : 0.168) + 0.77 * lift,
    (ticket ? -PI / 2 + 0.37 * (1 - u) : 1.94) + 2 * PI * u,
    0.93 * bank,
    'YXZ',
  )
}

/** Only one stall is ever in reach. No draw calls away from the visit. */
export class Gifts {
  readonly root = new T.Group()
  private readonly slips = [fare(false), fare(true)]
  private readonly blooms = [rose(false), rose(true)]
  private readonly gift: T.Mesh
  private readonly loose: T.InstancedMesh
  private readonly particle = new T.Object3D()
  private readonly burst = new T.Object3D()
  private readonly dye = new T.Color()
  private petalEra?: boolean
  private readonly shadow = new T.Mesh(
    softSpot(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  )

  constructor(material: T.Material) {
    this.gift = new T.Mesh(this.slips[0], material)
    this.gift.name = 'counter gift'
    this.gift.receiveShadow = true
    const g = petal()
    g.setAttribute(
      'color',
      new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
    )
    this.loose = new T.InstancedMesh(g, material, petals)
    this.loose.frustumCulled = false
    this.root.add(this.shadow, this.gift, this.loose)
    for (const part of this.root.children) part.layers.set(detailLayer)
    this.root.visible = false
  }

  private scatter(visit: CounterVisit, dt: number, future: boolean) {
    if (this.petalEra !== future) {
      for (let i = 0; i < petals; i++)
        this.loose.setColorAt(i, this.dye.setHex(petalTint[+future]).multiplyScalar(gloss(i)))
      this.loose.instanceColor!.needsUpdate = true
      this.petalEra = future
    }
    const petal = this.particle
    // Let go in three groups. Recover the exact pose at separation so
    // skipping a frame, pausing or reframing a photo changes no paths.
    this.loose.count = 0
    for (let i = 0; i < petals; i++) {
      const delay = Math.floor(i / 4) * 0.061
      if (dt < delay) break
      if (i % 4 === 0) toss(this.burst, visit, scatterAt + delay)
      const a = petalAngle(i)
      const p = petal.position.set(0.077 * sin(a), 0.014, 0.077 * cos(a))
      p.applyQuaternion(this.burst.quaternion).add(this.burst.position)
      const u = clamp((dt - delay) / (1.318 + 0.21 * sin(i)), 0, 1)
      const wind = 0.147 * sin(a + u * 9.38) * u
      petal.position.set(
        p.x + u * (0.366 + 0.886 * sin(a)) + wind,
        mix(p.y, visit.landing.y + 0.024, u) + (3.17 + 1.08 * sin(a)) * u * (1 - u),
        p.z + u * (0.37 + 0.43 * cos(a)) - wind,
      )
      petal.rotation.set(-0.16 + u * 11.23, a + u * 4.2, 1.57 * cos(a + u * 14) * smooth(u, 0, 0.25), 'YXZ')
      petal.quaternion.premultiply(this.burst.quaternion)
      petal.scale.setScalar(1 - smooth(u, 0.81, 1))
      petal.updateMatrix()
      this.loose.setMatrixAt(i, petal.matrix)
      this.loose.count++
    }
    this.loose.instanceMatrix.needsUpdate = true
  }

  update(visit: CounterVisit | undefined, motion: boolean, future: boolean) {
    this.root.visible = !!visit && (motion || visit.swat === undefined)
    if (!this.root.visible || !visit) return
    const ticket = visit.stall === 'tickets'
    const g = (ticket ? this.slips : this.blooms)[+future]
    this.gift.geometry = g
    const swat = (visit.swat ?? 0) - hit
    if (swat > 0) toss(this.gift, visit, swat)
    else drop(this.gift, visit, motion)
    const point = this.gift.position
    const height = point.y - visit.landing.y
    this.shadow.visible = height < 0.72
    this.shadow.position.set(point.x, visit.landing.y + 0.007, point.z)
    this.shadow.scale.setScalar(0.458 + height * 0.33)
    this.shadow.material.opacity = 0.9 * Math.exp(-height * 4.1)
    this.loose.visible = !ticket && swat > scatterAt
    if (this.loose.visible) this.scatter(visit, swat - scatterAt, future)
    if (ticket) g.setDrawRange(0, motion && visit.age < 0.67 ? g.userData.unstamped : Infinity)
    else {
      const shed = this.loose.visible ? this.loose.count : 0
      g.setDrawRange(0, g.index!.count - shed * this.loose.geometry.index!.count)
    }
    return point
  }
  dispose() {
    for (const g of [...this.slips, ...this.blooms, this.loose.geometry, this.shadow.geometry]) g.dispose()
    this.loose.dispose()
    this.shadow.material.dispose()
    this.root.clear()
  }
}
