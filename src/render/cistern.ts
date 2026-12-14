import { Kit, pi, type Vec } from './kit'
import { brass, ink, iron } from './architecture'
import { rainPull } from '../world/plan'

const handle: Vec = [-0.085, -0.47, 0.27]
export const latch: Vec = [rainPull.x - handle[0], rainPull.y + 0.9, rainPull.z - handle[2]]

const lerp = (a: Vec, b: Vec, u: number): Vec => [
  a[0] + u * (b[0] - a[0]),
  a[1] + u * (b[1] - a[1]),
  a[2] + u * (b[2] - a[2]),
]
/** Folded lips, brazed collars and dark interiors keep each channel readable from above. */
export function flume(k: Kit, a: Vec, b: Vec, r: number, water: boolean, old = false) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    len = Math.hypot(dx, dz)
  const hoop = old ? 0x639283 : 0xb17347
  const cross = (u: number, t: number, rad = r): Vec => {
    const p = lerp(a, b, u)
    const angle = (t - 0.5) * pi * 0.94,
      v = rad * Math.sin(angle)
    p[0] += (v * dz) / len
    p[2] -= (v * dx) / len
    p[1] -= rad * Math.cos(angle)
    return p
  }
  const length = 11
  for (let j = 0; j < length; j++) {
    const t = j / length,
      v = (j + 1) / length
    const p = cross(0, t),
      q = cross(0, v),
      s = cross(1, t),
      m = cross(1, v)
    const outer = old ? 0x809d81 : 0xe6a16c
    const aged = old ? 0x745a37 : 0x9d6947
    k.tri('verdigris', outer, p, q, s, [0, t * 0.32, 0, v * 0.32, len * 0.47, t * 0.32])
    k.tri('verdigris', outer, q, m, s, [0, v * 0.32, len * 0.47, v * 0.32, len * 0.47, t * 0.32])
    k.tri('metal', aged, p, s, q)
    k.tri('metal', aged, s, m, q)
  }
  for (const i of [0, 1]) k.rod('copper', hoop, cross(0, i), cross(1, i), 0.017, 0.016, 8)
  const n = Math.max(2, Math.round(len / 1.26))
  for (let i = 0; i <= n; i++) {
    const f = i / n
    for (let j = 0; j < length; j++)
      k.rod(
        'copper',
        i === n ? brass : hoop,
        cross(f, j / length, r + 0.005),
        cross(f, (j + 1) / length, r + 0.005),
        0.014,
        0.014,
        5,
        true,
      )
    for (const t of [0, 1]) {
      const [x, y, z] = cross(f, t)
      k.blob('gold', brass, x, y, z, 0.022, 0.019, 0.022, 6)
    }
  }
  if (water) {
    const A = cross(0, 0.15),
      B = cross(1, 0.15),
      C = cross(1, 0.85),
      D = cross(0, 0.85)
    k.tri('water', 0xc2eeeb, A, C, B)
    k.tri('water', 0xc2eeeb, A, D, C)
  }
}
export function tipping(k: Kit, water: boolean, future: boolean) {
  const end: Vec = [-3.49, -0.085, -0.69]
  flume(k, [0, 0, 0], end, 0.127, water, future)
  k.rod('iron', iron, [-0.07, -0.681, 0.09], lerp([0, -0.13, 0], end, 0.406), 0.038, 0.029)
}
export function catchRing(k: Kit, future: boolean) {
  k.rod('metal', iron, [0, 0, 0], handle, 0.042, 0.053)
  k.ring('gold', brass, ...handle, 0.109, 0.024, 0, 0.24)
  k.ring('metal', future ? 0x92b5ab : 0xb22f1c, ...handle, 0.084, 0.025, 0, 0.24)
}
export function gutter(k: Kit, future: boolean) {
  const paint = future ? 0x4c766b : 0x996547
  k.cyl('water', 0x71928c, 5.38, 1.622, -11.22, 0.536, 0.012)
  flume(k, [5.86, 2.26, -4.57], [5.49, 1.87, -11.18], 0.125, false, future)
  for (const i of [0, 0.45, 0.83]) {
    const x = 5.86 - 0.37 * i,
      z = -4.57 - 6.61 * i,
      y = 2.26 - 0.39 * i
    if (i === 0.45) {
      k.box('plank', 0x8c5a36, x + 0.02, (y + 0.26) / 2, z, 0.135, y - 0.43, 0.139)
      k.box('iron', ink, x + 0.02, 0.44, z, 0.19, 0.16, 0.19)
      k.rod('plank', 0xc5977c, [x, y - 0.78, z], [x + 0.04, y - 0.17, z + 0.86], 0.058, 0.064, 5)
    }
    k.rod('metal', iron, [x - 0.15, y - 0.145, z], [x + 0.16, y - 0.145, z], 0.028)
  }
  // Board on the far edge. The loose catch pivots along the side of the butt.
  k.cyl('copper', paint, 4.866, 1.393, -11.45, 0.077, 0.32, 0.068)
  k.ring('gold', brass, 4.866, 1.56, -11.45, 0.076, 0.019)
  // A separate rotating assembly carries the open channel and brace.
  k.rod('metal', iron, [4.97, 1.472, -11.25], latch, 0.078, 0.045)
  for (const m of [0.15, 0.58, 0.96]) {
    const p = lerp([4.97, 1.472, -11.25], latch, m)
    k.cyl('gold', brass, ...p, 0.073, 0.042, 0.073, 8)
  }
}

export function fallingWater(k: Kit) {
  k.rod('glass', 0xc6f3fa, [0, 0, 0], [-0.03, -0.343, -0.02], 0.05, 0.018, 12)
  for (let i = 0; i < 5; i++) {
    const a = i * pi * 0.4,
      x = 0.033 * Math.cos(a),
      z = 0.033 * Math.sin(a)
    k.rod('dew', 0xb7e5ec, [x, -0.018, z], [-0.03 + x * 0.83, -0.317, -0.02 + z * 0.91], 0.019, 0.008, 7)
  }
  for (let i = 0; i < 32; i++) {
    const h = k.random(),
      a = i * 2.39
    k.blob(
      'dew',
      0x9ac4bb,
      -0.03 + Math.sin(a) * h * 0.16,
      -0.329 + (1 - h) * k.random() * 0.15,
      -0.02 + Math.cos(a) * h * 0.16,
      0.011,
      0.021,
      0.011,
      4,
    )
  }
}
