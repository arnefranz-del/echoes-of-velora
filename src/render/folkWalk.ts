import * as T from 'three'
import { clamp, type Quality } from '../core/types'
import { Pattern, v, type Joint } from './folkSculpt'
import { detailLayer } from './depth'
import { pi, turn } from './kit'

const { sin, cos, atan2, acos, hypot } = Math
const coats = [0x345065, 0xb25435, 0x535235, 0xb99150, 0x49555a, 0x833e37, 0x234d59, 0x724f38]
const shells = [0x277080, 0xb0543a, 0x4c7862, 0xdfaa59, 0x8877a9, 0x4874a4, 0x30544b, 0xbc705d]
const hair = [0x402521, 0x7d4835, 0x322c34, 0x4b3938, 0x996c3c, 0x684d40, 0x3e322f, 0x94846f]
const skin = [0xc98d68, 0xe6a16d, 0xaf684b, 0xdfa780, 0xd18d66, 0xe8a976, 0xa45c40, 0xf5c298]
const ink = 0x29303c

function limb(p: Pattern, hip: Joint, chest: Joint, side: number, suit: number, tone: number, shoe: number) {
  const x = 89 * side
  const thigh = p.joint(hip, x, 920, 0),
    shin = p.joint(thigh, x, 503, 0),
    foot = p.joint(shin, x, 86, 0)
  p.cut(
    thigh,
    ink,
    [
      [471, 61, 65, 0, x],
      [525, 74, 78, 0, x],
      [801, 91, 96, 0, x],
      [959, 83, 98, 0, x],
    ],
    7,
  )
  p.cut(
    shin,
    ink,
    [
      [87, 53, 61, 0, x],
      [205, 54, 57, 0, x],
      [356, 74, 81, -11, x],
      [535, 69, 71, 0, x],
    ],
    7,
  )
  p.cut(
    foot,
    shoe,
    [
      [0, 51, 124, 57, x],
      [41, 59, 135, 58, x],
      [94, 48, 59, 2, x],
      [127, 39, 46, 3, x],
    ],
    7,
  )
  const X = side * 203,
    arm = p.joint(chest, X, 1342, 0),
    elbow = p.joint(arm, X, 1063, 0)
  p.cut(
    arm,
    suit,
    [
      [1032, 52, 55, 0, X],
      [1272, 68, 74, 0, X],
      [1361, 62, 81, 1, X - 11 * side],
      [1410, 17, 29, 0, X - 47 * side],
    ],
    7,
  )
  p.cut(
    elbow,
    suit,
    [
      [806, 39, 42, 0, X],
      [959, 58, 56, 0, X],
      [1091, 52, 53, 0, X],
    ],
    6,
  )
  p.oval(elbow, tone, X, 765, 11, 34, 72, 49, 6)
  return (g: number, stride: number, sway: number) => {
    // At ground contact the foot travels back at the body's forward
    // speed. Lift the heel before the toe and let the shin fold through.
    const duty = 0.546,
      phase = (g + (side === 1 ? 0 : 0.5)) % 1
    const swing = clamp((phase - duty) / (1 - duty), 0, 1)
    const lift = sin(swing * pi)
    const z = stride * (0.5 * duty - phase + swing * swing * (3 - 2 * swing))
    const toe = lift * (0.185 + 0.65 * cos(swing * pi))
    const roll = 86 * cos(toe) + Math.max(181 * sin(toe), -67 * sin(toe))
    const y = Math.max(roll, 86 + lift * lift * (102 + 42 * cos(swing * pi)))
    const h = hip.position.y - y
    const forward = atan2(z, h),
      bend = acos(Math.min(1, hypot(z, h) / 834))
    thigh.rotation.x = -forward - bend
    shin.rotation.x = 2 * bend
    foot.rotation.x = forward - bend + toe
    arm.rotation.x = 0.09 + 0.411 * side * sway
    arm.rotation.z = side * 0.08
    elbow.rotation.x = -0.366 + side * 0.131 * sway
  }
}

/** Lightly cut silhouettes for the paving far below the playable roofs. */
function walker(p: Pattern, variant: number, future: boolean) {
  const i = variant % 8
  const suit = (future ? shells : coats)[i],
    trim = future ? 0xb7f8e7 : i % 2 ? 0xffdda3 : 0xdc8038
  const root = p.joint(null),
    hip = p.joint(root, 0, 920, 0),
    chest = p.joint(hip, 0, 1020, 0),
    head = p.joint(chest, 0, 1453, 11)
  const legs = [-1, 1].map((side) => limb(p, hip, chest, side, suit, skin[i], future ? 0xe8ede3 : 0x402d27))
  const wide = i % 2 === 1,
    scale = 0.949 + 0.09 * sin(4.21 * i)
  p.cut(
    chest,
    suit,
    [
      [wide ? 751 : 837, 215, 146, 0, 0, 0.65],
      [963, 191, 139],
      [1119, 168, 113],
      [1314, 212, 134, 9],
      [1388, 223, 105],
      [1444, 86, 74],
    ],
    9,
    3,
  )
  p.cut(
    chest,
    trim,
    [
      [1409, 128, 95],
      [1453, 94, 86],
      [1486, 78, 76],
    ],
    8,
  )
  p.cut(
    head,
    skin[i],
    [
      [1451, 32, 46, 19],
      [1521, 76, 92, 17],
      [1604, 86, 109],
      [1665, 73, 71],
    ],
    9,
  )
  p.oval(head, hair[i], 0, 1631, -18, 99, 87, 111, 8)
  if (!future) {
    const radius = wide ? 149 : 117,
      color = wide ? 0xbc8b59 : 0x422f28
    p.cut(
      head,
      color,
      [
        [1622, radius, radius + 14, 12],
        [1632, radius, radius + 21, 13],
        [1644, 98, 119],
        [1724, 90, 104],
        [1734, 0.5, 0.5],
      ],
      10,
    )
    p.cut(
      head,
      wide ? suit : trim,
      [
        [1647, 102, 124],
        [1664, 98, 121],
      ],
      10,
    )
  } else if (wide) {
    p.oval(head, hair[i], 0, 1684, -88, 74, 66, 79, 7)
    p.oval(head, trim, 0, 1625, 5, 106, 13, 121, 9)
  } else {
    p.oval(chest, trim, 0, 1408, -47, 171, 94, 132, 9)
    p.oval(head, ink, 0, 1587, 87, 89, 27, 45, 7)
  }
  if (i % 3 !== 0) {
    p.oval(chest, wide ? 0x673d28 : ink, 0, 1166, -144, 135, 184, 81, 8)
    p.oval(chest, trim, 0, 1232, -205, 101, 21, 21, 6)
  }
  return (distance: number, x: number, z: number, yaw: number, turning: number) => {
    root.position.set(x * 1000, 0, z * 1000)
    root.rotation.y = yaw
    root.scale.setScalar(scale)
    const stride = 1.216 + 0.066 * sin(variant * 5)
    const phase = (distance / (stride * scale) + i * 0.237) % 1
    const sway = cos(phase * turn - 0.108)
    hip.position.y = 873 - 24 * cos(phase * turn * 2)
    hip.position.x = 21 * sin(phase * turn)
    chest.rotation.set(0.048, 0.127 * sway, -0.05 * sin(phase * turn), 'YXZ')
    head.rotation.set(
      0.048 + 0.025 * sin(phase * turn * 2),
      0.237 * sin(distance * 0.85) - 0.115 * sway + 0.27 * turning,
      0,
    )
    for (const leg of legs) leg(phase, stride * 1000, sway)
  }
}

// The tram pavement widens around the parked car in 1926. Two centuries
// later walkers stroll between the disused rails, clear of the trees. Progress
// along every loop is measured in metres, including on the bends.
type Street = {
  x: number
  y: number
  z: number
  half: number
  radius: number
  plantedRadius?: number
  count: number
  offset: number
  north?: boolean
}
const streets: Street[] = [
  { x: 0, y: -5.245, z: -17.015, half: 25.48, radius: 1.513, plantedRadius: 0.378, count: 9, offset: 0 },
  { x: 30.81, y: -11.035, z: -42.481, half: 6.42, radius: 0.916, count: 3, offset: 2, north: true },
  { x: 9.89, y: -11.035, z: -79.48, half: 14.94, radius: 0.526, count: 5, offset: 5 },
  { x: 8.33, y: -11.035, z: -117.974, half: 21.3, radius: 0.766, count: 7, offset: 1 },
]

function crowd(
  route: Street,
  future: boolean,
  material: T.Material,
  patch: T.BufferGeometry,
  shade: T.Material,
) {
  const { x, y, z, half, count, offset, north } = route
  const radius = future ? (route.plantedRadius ?? route.radius) : route.radius
  const p = new Pattern()
  const people = Array.from({ length: count }, (_, i) => walker(p, i + offset, future))
  const mesh = p.bind(material)
  mesh.layers.set(detailLayer)
  mesh.receiveShadow = true
  const shadows = new T.InstancedMesh(patch, shade, count)
  shadows.layers.set(detailLayer)
  // Cull the entire street once, using its fixed world-space bounds.
  shadows.frustumCulled = mesh.frustumCulled = false
  const root = new T.Group()
  root.position.set(x, y, z)
  root.rotation.y = north ? pi / 2 : 0
  root.add(mesh, shadows)
  const point = new T.Matrix4()
  const run = 2 * half,
    length = run + pi * radius
  let last = -Infinity
  return {
    root,
    update(t: number) {
      if (last === t) return
      last = t
      for (let i = 0; i < count; i++) {
        const d =
          (1.143 + offset * 0.058) * t +
          ((i + 0.193 + sin(i * 4.15 + offset) * 0.154) * length * 2) / count +
          0.412 * sin(t * 0.488 + i)
        const side = d % (length * 2) < length ? 1 : -1
        const part = d % length
        const a = Math.max(0, (part - run) / radius)
        const X = side * (-half + Math.min(run, part) + radius * sin(a)),
          Z = side * radius * cos(a)
        people[i](d, X, Z, (side * pi) / 2 + a, sin(a))
        shadows.setMatrixAt(i, point.makeTranslation(X, 0.013, Z))
      }
      shadows.instanceMatrix.needsUpdate = true
    },
    dispose() {
      root.removeFromParent()
      mesh.geometry.dispose()
      mesh.skeleton.dispose()
      shadows.dispose()
    },
  }
}

export function softSpot() {
  const g = new T.CircleGeometry(0.539, 9).rotateX(-pi / 2)
  const color = new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)
  for (let i = 0; i < color.count; i++) color.setXYZW(i, 0.038, 0.017, 0.024, i ? 0 : 0.71)
  g.setAttribute('color', color)
  return g
}

export class Streets {
  readonly root = new T.Group()
  private readonly patch = softSpot()
  private readonly shade = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  private readonly suit = new T.MeshStandardMaterial({ roughness: 0.88, vertexColors: true })
  private readonly projection = new T.Matrix4()
  private readonly frustum = new T.Frustum()
  private readonly runs = streets.map((route) => {
    const { x, y, z, half, radius, north } = route
    const w = half + radius + 0.64,
      d = radius + 0.47
    return {
      route,
      bounds: new T.Box3().setFromCenterAndSize(
        v(x, y + 0.913, z),
        v(north ? 2 * d : 2 * w, 2, north ? 2 * w : 2 * d),
      ),
      batch: [] as ReturnType<typeof crowd>[],
    }
  })
  update(t: number, future: boolean, camera: T.PerspectiveCamera, quality: Quality) {
    this.projection
      .compose(camera.position, camera.quaternion, camera.scale)
      .invert()
      .premultiply(camera.projectionMatrix)
    this.frustum.setFromProjectionMatrix(this.projection)
    for (const { route, bounds, batch } of this.runs) {
      batch[+!future]?.root.removeFromParent()
      const visible =
        bounds.distanceToPoint(camera.position) < (quality === 'low' ? 22 : 32) &&
        this.frustum.intersectsBox(bounds)
      if (!visible) {
        batch[+future]?.root.removeFromParent()
        continue
      }
      const street = (batch[+future] ??= crowd(route, future, this.suit, this.patch, this.shade))
      if (!street.root.parent) this.root.add(street.root)
      street.update(t)
    }
  }
  dispose() {
    for (const { batch } of this.runs) for (const street of batch) street?.dispose()
    this.patch.dispose()
    this.shade.dispose()
    this.suit.dispose()
  }
}
