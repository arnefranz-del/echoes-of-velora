import { TAU, V, rgb, mix, smooth, type Sculpt, type Joint } from './sculpt'
import type { Palette } from './paint'
import { bodyPatch, tailPatch, legPatch, footPatch } from './markings'

// Longitudinal sections: z, axis, rib width, rib height. Neck tapers into
// the head. Haunch and withers have independent heights and articulation.
const sections = [
  [-0.388, 0.415, 0.001, 0.001],
  [-0.357, 0.408, 0.064, 0.086],
  [-0.313, 0.396, 0.075, 0.102],
  [-0.272, 0.364, 0.08, 0.102],
  [-0.244, 0.34, 0.084, 0.107],
  [-0.213, 0.328, 0.085, 0.11],
  [-0.149, 0.318, 0.089, 0.112],
  [-0.081, 0.321, 0.085, 0.113],
  [-0.017, 0.328, 0.08, 0.115],
  [0.045, 0.332, 0.078, 0.117],
  [0.101, 0.34, 0.076, 0.115],
  [0.158, 0.344, 0.086, 0.117],
  [0.219, 0.346, 0.092, 0.114],
  [0.263, 0.345, 0.086, 0.105],
  [0.308, 0.347, 0.071, 0.082],
  [0.336, 0.353, 0.047, 0.061],
  [0.35, 0.354, 0.001, 0.003],
]
const spline = (i: number, u: number, j: number) => {
  const a = sections[Math.max(i - 1, 0)][j],
    b = sections[i][j]
  const c = sections[i + 1][j],
    d = sections[Math.min(i + 2, sections.length - 1)][j]
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}

export function sculptBody(model: Sculpt, col: Palette) {
  const count = (sections.length - 1) * 3
  const spine = Array.from({ length: count + 1 }, (_, j) => {
    const i = Math.min(Math.floor(j / 3), sections.length - 2),
      t = j / 3 - i
    const z = spline(i, t, 0),
      y = spline(i, t, 1) - (col.tabby ? 0 : 0.027 - 0.008 * smooth(0.125, 0.3, z))
    const breadth = col.tabby
      ? 1.071 + 0.041 * smooth(0.0, 0.148, z)
      : 1.146 + 0.092 * smooth(-0.06, -0.29, z)
    return {
      joint: model.joint(V(0, y, z)),
      width: breadth * spline(i, t, 2),
      height: (col.tabby ? 1.072 : 1.108) * spline(i, t, 3),
    }
  })
  model.pelt.grid(40, count, (u, _v, _i, j) => {
    const { joint: bone, width, height } = spine[j]
    const x = Math.cos(TAU * u),
      y = Math.sin(TAU * u),
      z = bone.rest.z
    // Two shoulder blades form a shallow V behind the nape. Their
    // centres travel with the shoulder section as the forepaws alternate.
    const cap =
      Math.exp(-(((z + 0.205 - 0.036 * y) / 0.052) ** 2)) *
      smooth(0.08, 0.57, y) *
      smooth(0.09, 0.47, Math.abs(x))
    const hip =
      Math.exp(-(((z - 0.211) / 0.072) ** 2)) * smooth(0.02, 0.63, y) * smooth(0.11, 0.58, Math.abs(x))
    const p = V(
      x * (width + 0.009 * cap + 0.005 * hip) * (1 - 0.1 * y * y),
      y * height + 0.021 * cap + 0.009 * hip,
      0,
    ).add(bone.rest)
    const c = col.body(z, y, x)
    const wave = Math.sin(z * 28 + 1.9 * y)
    const hair = V(x * 0.005, -0.0065 + 0.0033 * wave, 0.014 + 0.004 * y).multiplyScalar(
      col.tabby ? 0.84 : 1.024 + 0.23 * smooth(-0.1, -0.28, z),
    )
    return {
      p,
      c,
      bone,
      hair,
      patch: bodyPatch(col.tabby, z, y, x, p.y, p.x),
      uv: [
        mix(
          Math.acos(y) * 0.59 - z * 1.04 + 0.044 * Math.sin(z * 26 + 1.3 * y),
          0.566 + p.x * 4.86,
          smooth(0.282, 0.35, z),
        ),
        z * 3.86 + smooth(0.284, 0.35, z) * (0.342 - p.y) * 3.94,
      ],
    }
  })
  // Shorter intervals at the end round off the tip while preserving
  // the rest length of the chain.
  const tail = Array.from({ length: 30 }, (_, j) => {
    const t = (j < 24 ? j : 24 + (j - 24) * 0.4) / 26
    return { t, bone: model.joint(V(0, 0.343, 0.285 + 0.598 * t)) }
  })
  model.pelt.grid(16, tail.length - 1, (u, _v, _i, j) => {
    const { bone, t } = tail[j]
    const x = Math.cos(TAU * u),
      y = Math.sin(TAU * u)
    const diameter =
      (col.tabby ? 0.0286 : 0.0341) *
      (1 - (col.tabby ? 0.278 : 0.206) * t) *
      (0.001 + 0.999 * Math.sqrt(1 - smooth(0.94, 1, t) ** 2))
    const p = V(x * diameter, y * diameter, 0).add(bone.rest)
    const stripe = col.band(t * 48 + 0.46 * x + 0.3 * y)
    const c = col.base
      .clone()
      .lerp(col.cream, smooth(0.1, -0.92, y) * 0.31)
      .lerp(col.dark, Math.max(stripe, smooth(0.84, 0.9, t)) * (col.tabby ? 0.99 : 0.077))
      .multiplyScalar(0.84 + 0.13 * y + 0.1 * model.random())
    return {
      p,
      c,
      bone,
      uv: [Math.acos(y) * 0.164, t * 2.7],
      patch: tailPatch(col.tabby, t, y, stripe),
      hair: V(x * 0.003, y * 0.003, 0.012).multiplyScalar(col.tabby ? 1 : 1.6),
    }
  })
  const legs = [-1, 1].flatMap((side) => [true, false].map((front) => sculptLeg(model, col, side, front)))
  return { spine, tail, legs }
}

// Along the limb from shoulder cap to ankle. t=0 is the ball joint,
// 1 is elbow / knee, 2 is wrist / hock, 3 meets the paw.
const foreleg = [
  [-0.54, 0.004, 0.008],
  [-0.4, 0.032, 0.049],
  [-0.21, 0.043, 0.063],
  [0.04, 0.045, 0.067],
  [0.29, 0.043, 0.064],
  [0.54, 0.039, 0.057],
  [0.79, 0.035, 0.047],
  [1, 0.033, 0.039],
  [1.19, 0.031, 0.038],
  [1.44, 0.029, 0.032],
  [1.67, 0.026, 0.028],
  [1.87, 0.024, 0.027],
  [2, 0.021, 0.025],
  [2.5, 0.022, 0.024],
  [3, 0.022, 0.022],
]
const hindleg = [
  [-0.59, 0.004, 0.012],
  [-0.43, 0.033, 0.062],
  [-0.25, 0.047, 0.091],
  [0.02, 0.052, 0.1],
  [0.26, 0.054, 0.1],
  [0.51, 0.052, 0.091],
  [0.77, 0.047, 0.08],
  [1, 0.041, 0.067],
  [1.2, 0.038, 0.055],
  [1.45, 0.034, 0.05],
  [1.7, 0.0301, 0.04],
  [1.87, 0.025, 0.032],
  [2, 0.0248, 0.031],
  [2.38, 0.0229, 0.027],
  [2.73, 0.0216, 0.025],
  [3, 0.0246, 0.024],
]

export function along(
  t: number,
  origin: Joint['rest'],
  bend: Joint['rest'],
  end: Joint['rest'],
  paw: Joint['rest'],
  out: Joint['rest'],
) {
  if (t < 0) return out.copy(origin).addScaledVector(up, -t * 0.136)
  // Smooth the hinge without shortening the straight sections.
  const pad = 0.34
  if (t < 1 - pad) return out.lerpVectors(origin, bend, t)
  if (t < 1 + pad) return corner(origin, bend, end, (t - 1 + pad) / (2 * pad), pad, out)
  if (t < 2 - pad) return out.lerpVectors(bend, end, t - 1)
  if (t < 2 + pad) return corner(bend, end, paw, (t - 2 + pad) / (2 * pad), pad, out)
  return out.lerpVectors(end, paw, t - 2)
}
function corner(
  a: Joint['rest'],
  b: Joint['rest'],
  c: Joint['rest'],
  t: number,
  size: number,
  out: Joint['rest'],
) {
  const left = size * (1 - t) ** 2,
    right = size * t * t
  return out
    .copy(b)
    .multiplyScalar(1 - left - right)
    .addScaledVector(a, left)
    .addScaledVector(c, right)
}
const up = V(0, 1, 0)
function sculptLeg(model: Sculpt, col: Palette, side: number, front: boolean) {
  const scale = col.tabby ? 1.038 : 1.106,
    groove = rgb(0x584139)
  const x = side * 0.052 * scale
  const origin = V(x, col.tabby ? 0.328 : 0.308, front ? -0.227 : 0.226)
  const bend = V(x, 0.203, front ? -0.183 : 0.184)
  const end = V(x, front ? 0.067 : 0.121, front ? -0.223 : 0.299)
  const paw = model.joint(V(x, 0.024, front ? -0.229 : 0.238))
  paw.name = (front ? 'Fore' : 'Hind') + (side < 0 ? ' left paw' : ' right paw')
  const profile = front ? foreleg : hindleg
  const rings = profile.map(([t, rx, rz]) => {
    const point = along(t, origin, bend, end, paw.rest, V())
    return { t, rx: rx * scale, rz: rz * scale, bone: model.joint(point) }
  })
  model.pelt.grid(18, rings.length - 1, (u, _v, _i, j) => {
    const { rx, rz, bone } = rings[j]
    const dx = Math.cos(TAU * u),
      dz = Math.sin(TAU * u)
    const p = V(rx * dx, 0, dz * rz).add(bone.rest)
    const c = col.leg(p.y, p.z, front, side)
    const sideTone = col.body(p.z, (p.y - 0.282) / 0.116, side)
    c.lerp(sideTone, smooth(0.178, 0.318, p.y) * 0.86)
    c.multiplyScalar(0.72 + 0.28 * smooth(-1, 0.16, dx * side))
    return {
      p,
      c,
      bone,
      patch: legPatch(col.tabby, front, p.y, p.z, dz, dx * side, side, p.x),
      shade: front
        ? {
            direction: V(p.x * 1.04, p.y - 0.32, p.z + 0.193),
            weight: 0.803 * smooth(0.187, 0.32, p.y) * smooth(0.03, -0.35, dz),
          }
        : undefined,
      uv: [Math.acos(dz) * 0.162 + 0.093 * dx + 0.036 * Math.sin(p.y * 32), p.y * 4.3],
      hair: V(0.002 * dx, -0.01, 0.003 * dz),
    }
  })
  // One continuous pad with four toe lobes. The flattened bottom gives
  // a definite contact line instead of a ball that floats above the ground.
  model.pelt.grid(40, 14, (u, v) => {
    const a = TAU * u,
      h = (0.5 - v) * 3.14
    const r = Math.cos(h)
    const dx = Math.cos(a) * r,
      dz = Math.sin(a) * r
    const toes = smooth(-0.25, -0.84, dz) * smooth(0.13, 0.5, v)
    const seam = (0.5 + 0.5 * Math.cos(dx * 12.566)) ** 5
    const p = V(
      dx * 0.0317 * scale * (1 - 0.147 * dz),
      Math.max(-0.024, 0.025 * Math.sin(h) - 0.005 - toes * seam * 0.0046) +
        0.011 * smooth(-0.7, 0.48, dz) * smooth(0.58, 0.14, v),
      (dz * 0.043 - 0.016 + toes * seam * 0.0067) * scale,
    ).add(paw.rest)
    const c = col.boot
      .clone()
      .lerp(groove, 0.47 * toes * seam)
      .multiplyScalar(0.29 + 0.71 * smooth(0.001, 0.029, p.y))
    return {
      p,
      c,
      bone: paw,
      patch: footPatch(
        col.tabby,
        front,
        dx,
        dz,
        p.y,
        side,
        (0.173 + 0.845 * smooth(0.001, 0.026, p.y)) * (1 - 0.495 * toes * seam),
      ),
      uv: [dx * 0.18, dz * 0.25],
      hair: V(dx * 0.001, -0.003, -0.003),
    }
  })
  return { side, front, rings, paw, origin, bend, end, target: paw.rest.clone(), planted: false, lock: V() }
}
export type Limb = ReturnType<typeof sculptLeg>
