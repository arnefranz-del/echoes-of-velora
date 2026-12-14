import { flags, fresh, rng } from '../core/types'
import { makePlan, type Rect } from '../world/plan'
import { type Kit, type Tint, type Vec, pi, turn } from './kit'
import type { Paint } from './palette'
import { viaduct } from './futureTransit'
import { gardenPlan, gardenTower, skywalks } from './futureGardens'

type Site = Pick<Rect, 'x' | 'z' | 'w' | 'd'>
type Lot = Site & { eave: number; clearance: number; seed: number; tower: boolean }
const ground = -11.035
const stone = [0xeed3b2, 0xf8e8d2, 0xe3c1b2, 0xd5cfba, 0xe0aa8d, 0xcacdd0, 0xf9e4c9, 0xc0cbbb, 0xe2c69f]
const tiles = [0xdec0ad, 0xe0c2b9, 0xf9d1af, 0xeeba96, 0xeddfce, 0xc9d2cd]
const greens = [0xb0cb69, 0x86b473, 0x8fb964, 0x88af50, 0x9bc764, 0x9cba96, 0x6f9587]
const pick = (rand: () => number, colors: number[]) => colors[Math.floor(rand() * colors.length)]
const gap = (a: Site, b: Site) =>
  Math.hypot(
    Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) * 0.5),
    Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) * 0.5),
  )

// Preserve every route, including the ones that only appear after a puzzle.
// Parcel positions and floor heights are shared by both centuries.
function streetPlan() {
  const walkable = makePlan({ ...fresh(), era: 2126, flags: [...flags] }).decks
  const tram = { x: 0, z: -17, w: 109, d: 6.11 }
  const canal = { x: 11.5, z: -58, w: 113, d: 12.5 }
  const channel = { x: -10, z: -28, w: 6.24, d: 99 }
  const lots: Lot[] = []
  const rand = rng(278944)
  const place = (x: number, z: number, w: number, d: number, height?: number, tower = false) => {
    const site = { x, z, w, d }
    if (gap(site, tram) < 0.77 || gap(site, canal) < 0.76 || gap(site, channel) < 0.59) return
    // Looking north from the workshop, leave the telescope against the sky.
    const sight = (7 * (-z - 3)) / 131
    if (z < 0 && Math.abs(x - sight) < w * 0.5 + 6.6 + d * 0.03 && z > -194) return
    let clearance = Infinity
    for (const deck of walkable) clearance = Math.min(clearance, gap(site, deck))
    if (clearance < 5.24 || lots.some((l) => gap(l, site) < 0.81)) return
    const upland = Math.max(0, -z - 43) * 0.052 + Math.max(0, clearance - 28) * 0.037
    const ridge = Math.sin(0.067 * x + 0.027 * z) * 2.12 + Math.cos(0.053 * z - 0.041 * x) * 1.76
    const eave = height ?? upland + ridge + rand() * 6.81 - 2.43
    lots.push({ ...site, eave, clearance, seed: Math.floor(rand() * 1e8), tower })
  }
  // Near street corners are placed individually to frame the low camera.
  for (const [x, z, w, d, y, spire] of [
    [-19.8, 10.21, 11.2, 10.21, 1.56],
    [15.2, 10.36, 10.22, 10.14, 2.52],
    [1.84, 21.42, 14.4, 11.12, 3.54],
    [34, -6.23, 11.35, 12.41, 2.11],
    [-42.55, -6.47, 11.43, 11.83, 0.41],
    [30.74, -26.91, 6.42, 10.76, -0.85],
    [42.69, -27.78, 14.4, 12.52, 4.71],
    [55.67, -27.59, 9.21, 12.27, 5.36],
    [-38.22, -28, 13.37, 12.43, 2.13],
    [-53.63, -24.99, 13.72, 7.36, 3.74],
    [-35.55, -45.42, 10.24, 10.1, 4.23],
    [51.86, -45.34, 8.66, 10.52, 4.42],
    [-53.71, -57.8, 9.42, 12.74, 5.51, 1],
    [-32.32, -72.78, 11.36, 14.2, 4.78],
    [55.59, -74.26, 14.46, 15.2, 2.51],
    [35.55, -92.41, 11.33, 10.37, 4.31],
    [-11.56, -91.98, 10.2, 10.29, 3.01],
    [-23.15, -92.36, 10.54, 10.34, 4.23],
    [-30.9, -108.53, 15.2, 14.62, 6.1],
    [-26.92, -125.31, 11.7, 12.32, 6.22],
    [50.86, -109.27, 12.92, 12.24, 7.28],
    [27.73, -132, 12.4, 15.86, 7.43],
    [-12.44, -140.11, 11.83, 13.36, 5.4],
    [-44.9, -125.24, 10.44, 11.19, 7.61, 1],
    [68.43, -89.51, 11.85, 13.06, 5.71, 1],
    [51.85, 23.65, 11.6, 13.38, 4, 1],
    [-58.69, 8.97, 10.52, 13.86, 4.8, 1],
    [67.84, -148.27, 14.18, 13.1, 10.14, 1],
    [-73.05, -170.56, 13.18, 15.52, 8.87, 1],
    [73, -19, 12, 14, 5.1, 1],
  ])
    place(x, z, w, d, y, !!spire)

  // Vary the street widths, party walls and heights independently. Nothing
  // is dropped blindly into another shell or the path of a bridge.
  let row = 0
  for (let north = -237; north < 107; row++) {
    const depth = 10.4 + rand() * 5.6
    let column = 0
    for (let west = -148 + rand() * 11; west < 153; column++) {
      const w = 9.4 + rand() * 8.61,
        d = depth - rand() * 1.47
      const x = west + w * 0.5,
        z = north + d * 0.5
      const tower = Math.abs(x) > 77 && rand() < 0.023
      place(x, z, w, d, undefined, tower)
      west += w + (column % 3 === 2 ? 3.8 + rand() * 2.97 : 0.921 + rand() * 0.612)
    }
    north += depth + (row % 2 ? 3.92 + rand() * 2.1 : 1.13)
  }
  return lots.sort((a, b) => a.clearance - b.clearance)
}
const streets = streetPlan()

const highrises = gardenPlan(streets)

// The eaves at each corner are in counter-clockwise order from above.
// Reusing these vertices for every pitch closes all four sides of the roof.
function course(x: number, y: number, z: number, w: number, d: number): Vec[] {
  return [
    [x - w / 2, y, z + d / 2],
    [x + w / 2, y, z + d / 2],
    [x + w / 2, y, z - d / 2],
    [x - w / 2, y, z - d / 2],
  ]
}
function slope(k: Kit, p: Paint, c: Tint, a: Vec, b: Vec, q: Vec, r?: Vec) {
  const width = Math.hypot(b[0] - a[0], b[2] - a[2])
  const along = (v: Vec) => ((v[0] - a[0]) * (b[0] - a[0]) + (v[2] - a[2]) * (b[2] - a[2])) / width
  const u = along(q)
  const v = Math.sqrt(Math.max(0, (q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2 + (q[2] - a[2]) ** 2 - u * u))
  const n = p === 'clay' ? 3.19 : 2.86
  k.tri(p, c, a, b, q, [0, 0, width / n, 0, u / n, v / n])
  if (r) k.tri(p, c, a, q, r, [0, 0, u / n, v / n, along(r) / n, v / n])
}
function belt(k: Kit, p: Paint, c: Tint, low: Vec[], high: Vec[]) {
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    slope(k, p, c, low[i], low[j], high[j], high[i])
  }
}

function face(k: Kit, tint: Tint, center: Vec, yaw: number, w: number, h: number) {
  const [x, y, z] = center
  const X = Math.cos(yaw) * w * 0.5,
    Z = -Math.sin(yaw) * w * 0.5
  const a: Vec = [x - X, y - h * 0.5, z - Z],
    b: Vec = [x + X, y - h * 0.5, z + Z]
  const c: Vec = [x + X, y + h * 0.5, z + Z],
    d: Vec = [x - X, y + h * 0.5, z - Z]
  k.tri('palazzo', tint, a, b, c, [0.085, 0.754, 0.257, 0.754, 0.257, 0.996])
  k.tri('palazzo', tint, a, c, d, [0.085, 0.754, 0.257, 0.996, 0.085, 0.996])
}

function pitched(k: Kit, lot: Lot, rand: () => number) {
  const { x, z, w, d, eave: y, clearance } = lot
  const near = clearance < 32
  const mansard = rand() < 0.29
  const hip = mansard || rand() < 0.52
  const side = w > d ? rand() < 0.24 : rand() < 0.72
  const span = side ? d : w,
    depth = side ? w : d
  const h = Math.min(depth, 14.3) * (0.182 + rand() * 0.189)
  const p: Paint = rand() < 0.49 ? 'clay' : rand() < 0.84 ? 'slate' : 'verdigris'
  const tint = p === 'verdigris' ? k.tint(0x9ddced, 4.97) : pick(rand, tiles)
  let rim = course(x, y, z, w + 0.29, d + 0.29)
  let cut = 0
  if (mansard) {
    cut = 1.09
    const knee = course(x, y + h * 0.59, z, w - 2 * cut, d - 2 * cut)
    belt(k, p, tint, rim, knee)
    rim = knee
  }
  const half = span * 0.5 + 0.145
  const run = half - (hip ? Math.min(span * 0.29, depth * 0.238) : 0) - cut
  const a: Vec = [side ? x : x - run, y + h, side ? z + run : z]
  const b: Vec = [side ? x : x + run, y + h, side ? z - run : z]
  const ridge = side ? [a, a, b, b] : [a, b, b, a]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    if (ridge[i] === ridge[j]) slope(k, hip ? p : 'wall', hip ? tint : 0xffe6c6, rim[i], rim[j], ridge[i])
    else slope(k, p, tint, rim[i], rim[j], ridge[j], ridge[i])
  }
  if (near) {
    if (!hip)
      for (const sign of [-1, 1]) {
        const H = Math.min(1.48, h * 0.53)
        const X = x + (side ? 0 : sign * (half + 0.023)),
          Z = z + (side ? sign * (half + 0.023) : 0)
        face(k, 0xe3caa5, [X, y + H * 0.66, Z], side ? (sign > 0 ? 0 : pi) : (sign * pi) / 2, H * 0.735, H)
      }
    k.box(
      'far',
      p === 'clay' ? 0x774231 : 0x364743,
      x,
      y + h + 0.021,
      z,
      side ? 0.175 : run * 2 + 0.074,
      0.152,
      side ? run * 2 + 0.074 : 0.175,
    )
    const sign = (side ? x < 4 : z < -62) ? 1 : -1
    const n = Math.max(1, Math.floor(span / 4.55))
    for (let j = 0; j < n; j++) {
      const u = span * ((j + 0.5) / n - 0.5)
      const v = sign * (depth * 0.5 - (mansard ? 0.243 : 0.718))
      const X = x + (side ? v : u),
        Z = z + (side ? u : v)
      const Y = y + (mansard ? h * 0.243 : h * 0.127) + 0.43
      k.box(
        'wall',
        0xeddbc0,
        X - (side ? sign : 0),
        Y,
        Z - (side ? 0 : sign),
        side ? 2 : 1.28,
        1.496,
        side ? 1.28 : 2,
      )
      face(
        k,
        0xf3e7d2,
        [X + (side ? sign * 0.014 : 0), Y + 0.121, Z + (side ? 0 : sign * 0.014)],
        side ? (sign * pi) / 2 : sign > 0 ? 0 : pi,
        1.214,
        1.34,
      )
      k.box(
        'far',
        0x444946,
        X - (side ? sign : 0),
        Y + 0.743,
        Z - (side ? 0 : sign),
        side ? 2.16 : 1.51,
        0.131,
        side ? 1.51 : 2.16,
      )
    }
  }
  if (near || rand() < 0.48) {
    const u = run * (rand() - 0.5) * 1.58
    const X = x + (side ? 0.57 : u),
      Z = z + (side ? u : 0.57)
    const height = h * (near ? 0.67 : 0.63) + 0.614 + rand() * 0.938
    const Y = y + h * 0.49
    k.box('brick', 0xeccebb, X, Y + height * 0.5, Z, 0.817, height, 0.713)
    if (near) {
      k.box('far', 0x9e8d78, X, Y + height, Z, 0.978, 0.183, 0.861)
      for (const s of [-1, 1]) {
        const H = 0.285 + rand() * 0.291
        k.rod(
          'clay',
          0xeccebb,
          [X + s * 0.209, Y + height + 0.064, Z],
          [X + s * 0.209, Y + height + H, Z],
          0.153,
          0.171,
          7,
          true,
        )
      }
    }
  }
}

// Root each branch at the terrace rather than crossing two full billboard
// rectangles through it. Some grow upward, others trail over the parapet.
function shoot(k: Kit, base: Vec, a: number, len: number, up: number, span: number, rand: () => number) {
  const X = Math.cos(a),
    Z = Math.sin(a),
    slope = span * (rand() - 0.5) * 1.49
  const top: Vec = [base[0] + X * len, base[1] + up, base[2] + Z * len]
  const reach = (p: Vec, t: number): Vec => [p[0] + Z * span * t, p[1] + slope * t, p[2] - X * span * t]
  const l = reach(base, -0.95),
    r = reach(base, 0.95),
    u = reach(top, 1),
    v = reach(top, -1)
  const tint = k.tint(pick(rand, greens), 0.76 + rand() * 0.79)
  k.tri('foliage', tint, l, r, u, [0, 0.06, 1, 0.06, 1, 1])
  k.tri('foliage', tint, l, u, v, [0, 0.06, 1, 1, 0, 1])
}
function shrub(k: Kit, x: number, y: number, z: number, h: number, rand: () => number, count = 5) {
  const a = turn * rand()
  for (let i = 0; i < count; i++) {
    const t = a + i * 2.39
    shoot(
      k,
      [x, y, z],
      t,
      h * (0.31 + rand() * 0.41),
      h * (0.36 + 0.61 * rand()),
      h * (0.43 + rand() * 0.29),
      rand,
    )
  }
}

// A mixture of sky reflections and glimpses through the glazing. Reuse
// just the interiors from the stone facade, leaving the old carved frames out.
const reflections = [
  [0.566, 0.79, 0.662, 0.935, 0xc0e2e8],
  [0.35, 0.51, 0.447, 0.667, 0xb7d2ca],
  [0.119, 0.547, 0.22, 0.676, 0xb8dbdf],
  [0.563, 0.55, 0.661, 0.67, 0xdbcab5],
]
function pane(k: Kit, a: Vec, b: Vec, c: Vec, d: Vec, glass: Tint, t: number) {
  const [u, v, U, V, tint] = reflections[Math.floor(t * reflections.length)]
  const shade = t < 0.36 ? k.tint(glass, 3.54 + t * 2.7) : tint
  k.tri('palazzo', shade, a, b, c, [u, v, U, v, U, V])
  k.tri('palazzo', shade, a, c, d, [u, v, U, V, u, V])
}

function terrace(k: Kit, lot: Lot, rand: () => number) {
  const { x, z, w, d, eave: y, clearance } = lot
  const levels = rand() < 0.39 ? 2 : 1
  const frame = pick(rand, [0xbfc4b7, 0x998365, 0x66908b, 0x8a9e97])
  const glass = pick(rand, [0x31535a, 0x4e6871, 0x587a70])
  let W = w,
    D = d,
    Y = y,
    X = x,
    Z = z
  for (let i = 0; i <= levels; i++) {
    k.box('grass', 0x94b574, X, Y + 0.094, Z, W, 0.193, D)
    const n = i === levels ? 3 : clearance < 29 ? 10 : 5
    for (let j = 0; j < n; j++) {
      const a = (turn * (j + rand() * 0.167)) / n
      const c = Math.cos(a),
        s = Math.sin(a),
        scale = 1 / Math.max(Math.abs(c), Math.abs(s))
      const A = X + c * scale * (W * 0.5 - 0.736)
      const B = Z + s * scale * (D * 0.5 - 0.721)
      shrub(k, A, Y + 0.168, B, 0.82 + rand() * (i === levels ? 1.65 : 1.04), rand)
      if (i < levels && j % 2 === 0) shoot(k, [A, Y + 0.28, B], a, 1.34, -rand() * 1.33, 0.68, rand)
      if (clearance < 27 && i < levels) {
        const root: Vec = [A + 0.52 * c, Y + 0.208, B + 0.52 * s]
        shoot(k, root, a, 0.71, -0.34 - (j % 3) * 0.51, 0.64, rand)
        shoot(k, root, a + 0.49, 0.58, -0.19 - (j % 3) * 0.36, 0.41, rand)
      }
    }
    if (i === levels) break
    X += W * (rand() - 0.5) * 0.11
    Z += D * (rand() - 0.5) * 0.11
    W *= 0.68
    D *= 0.645
    const h = 2.58 + rand() * 0.667
    k.box('far', frame, X, Y + h, Z, W + 0.72, 0.259, D + 0.72)
    const ring = course(X, Y, Z, W, D)
    for (let side = 0; side < 4; side++) {
      const yaw = side * pi * 0.5
      const a = ring[side],
        b = ring[(side + 1) % 4]
      const n = clearance < 42 ? Math.max(3, Math.round((side % 2 ? D : W) / 1.53)) : 3
      const point = (t: number, H: number, p = 0): Vec => [
        a[0] + (b[0] - a[0]) * t + Math.sin(yaw) * p,
        Y + H,
        a[2] + (b[2] - a[2]) * t + Math.cos(yaw) * p,
      ]
      for (let j = 0; j < n; j++) {
        const l = j / n,
          r = (j + 1) / n
        pane(k, point(l, 0.08), point(r, 0.08), point(r, h), point(l, h), glass, rand())
        k.panel('far', frame, ...point(l, h * 0.5, 0.024), 0.108, h, 0, yaw)
      }
      if (clearance < 42)
        k.panel('far', frame, ...point(0.5, h - 0.713, 0.028), side % 2 ? D : W, 0.078, 0, yaw)
    }
    Y += h + 0.121
  }
}

// Lanterns stay dark and slender so the observatory remains the only bright
// point high on the skyline. Their supporting belfries rise from full plots.
function spire(k: Kit, lot: Lot, future: boolean, rand: () => number) {
  const { x, z, w, d, eave: y } = lot
  const style = lot.seed % 3
  const span = Math.min(w, d) * 0.465
  const h = 5.28 + rand() * 4.22
  const a = y + h
  const stone = pick(rand, [0xe2c69f, 0xdbcfb9, 0xc0ad99])
  k.box('slate', 0xd8d1c5, x, y + 0.137, z, w + 0.27, 0.29, d + 0.27)
  k.box('brick', 0xc8bcac, x, y + h * 0.49, z, span, h, span)
  k.box('far', stone, x, a - 1.42, z, span + 1.12, 3.39, span + 1.12)
  k.box('far', 0x837565, x, a - 3.102, z, span + 1.27, 0.214, span + 1.27)
  for (let i = 0; i < 4; i++) {
    const t = i * pi * 0.5,
      X = Math.sin(t),
      Z = Math.cos(t)
    const pos = (u: number, Y: number, v: number): Vec => [
      x + X * (span * 0.5 + v) + Z * u,
      Y,
      z + Z * (span * 0.5 + v) - X * u,
    ]
    for (const sign of [-1, 1]) {
      const offset = 0.212 * span * sign
      face(k, 0xffedde, pos(offset, a - 1.431, 0.61), t, span * 0.364, 3.035)
      k.panel('far', 0x273b3b, ...pos(offset, a - 1.552, 0.68), span * 0.254, 2.104, 0, t)
      k.panel('far', stone, ...pos(offset, a - 1.552, 0.71), 0.102, 2.16, 0, t)
    }
    k.box('far', stone, ...pos(span * 0.5 + 0.42, a - 1.425, 0.42), 0.52, 3.24, 0.52)
  }
  k.box('far', 0xb3a47e, x, a + 0.21, z, span + 1.46, 0.403, span + 1.46)
  const height = [3.78, 8.36, 5.92][style] + rand() * [1.82, 3.42, 3.18][style]
  const foot = course(x, a + 0.401, z, span + 1.115, span + 1.115)
  let neck = foot
  const p: Paint = style === 0 ? 'clay' : style === 1 || !future ? 'slate' : 'verdigris'
  const tint = style === 0 ? 0xf9ccc1 : p === 'slate' ? 0xc7d2d3 : k.tint(0x95eadf, 2.97)
  if (style > 0) {
    neck = course(x, a + height * 0.235, z, span * 0.62, span * 0.62)
    belt(k, p, tint, foot, neck)
    if (style === 2) {
      k.box('far', 0x534d47, x, a + height * 0.234 + 0.552, z, span * 0.617, 1.14, span * 0.617)
      for (const [X, , Z] of neck) k.box('far', stone, X, a + height * 0.234 + 0.55, Z, 0.196, 1.14, 0.196)
      k.box('far', stone, x, a + height * 0.234 + 1.1, z, span * 0.755, 0.276, span * 0.755)
      neck = course(x, a + height * 0.234 + 1.211, z, span * 0.718, span * 0.718)
    }
  }
  const tip: Vec = [x, a + height, z]
  for (let i = 0; i < 4; i++) slope(k, p, tint, neck[i], neck[(i + 1) % 4], tip)
  k.cyl('far', 0xb29b67, x, a + height, z, 0.071, 1.61, 0.028, 5)
  if (future)
    for (let i = 0; i < 9; i++) {
      const t = (i * turn) / 9
      shrub(
        k,
        x + Math.sin(t) * span * 0.755,
        y + 0.279,
        z + Math.cos(t) * span * 0.755,
        2 + rand() * 1.41,
        rand,
      )
    }
}

function frontage(k: Kit, lot: Lot, rand: () => number) {
  const { x, z, w, d, eave: y } = lot
  const bands = Math.max(1, Math.round((y - ground) / 12.8))
  for (let i = 0; i < bands; i++) {
    const Y = y - ((y - ground) * (i + 0.509)) / bands
    k.box('far', 0xb99d7d, x, Y, z, w + 0.113, 0.148, d + 0.113)
  }
  for (const i of [-1, 1]) {
    const X = x + i * (w * 0.5 + 0.071)
    k.rod(
      'far',
      0x5d4939,
      [X, ground, z + i * (d * 0.5 - 0.32)],
      [X, y, z + i * (d * 0.5 - 0.32)],
      0.073,
      0.065,
      5,
      true,
    )
  }
  const length = 3 + rand() * 2
  k.shade(x, ground, z, w + length, d + length)
  if (lot.clearance > 20) return
  // The window centres and sill heights use the same metre repeats as Kit.
  const row = (y - ground + 0.018) / bands
  const yaw = z > 0 ? pi : z < -133 ? 0 : x > 3 ? -pi * 0.5 : pi * 0.5
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  const width = Math.abs(dx) > 0.5 ? d : w
  const depth = Math.abs(dx) > 0.5 ? w : d
  const tile = width / Math.max(1, Math.round(width / 10.5))
  const wall = (u: number, Y: number, v: number): Vec => [
    x + dz * u + dx * (depth * 0.5 + v),
    Y,
    z - dx * u + dz * (depth * 0.5 + v),
  ]
  const sill = y + 0.009 - row * (lot.seed % 2 ? 0.236 : 0.499)
  const ink = 0x323539
  for (const side of [0.17, 0.614]) {
    const offset = tile * side - width * 0.5
    const length = 0.159 * tile
    k.box('far', 0xb29b83, ...wall(offset, sill, 0.144), length + 0.184, 0.137, 0.346, 0, yaw)
    k.box('far', ink, ...wall(offset, sill + 0.838, 0.285), length, 0.068, 0.084, 0, yaw)
    for (const s of [-1, 1])
      k.panel(
        'far',
        ink,
        ...wall(offset + s * length * 0.5, sill + 0.841, 0.142),
        0.291,
        0.074,
        0,
        yaw + s * pi * 0.5,
      )
    for (let i = 0; i < 8; i++) {
      const u = offset + length * (i / 7 - 0.5)
      k.panel('far', ink, ...wall(u, sill + 0.422, 0.291), 0.052, 0.84, 0, yaw)
    }
  }
  k.box('far', 0xbca584, ...wall(0, y - row * 0.261, 0.061), width + 0.141, 0.117, 0.18, 0, yaw)
}

// Low abutments under the two channels and the tram viaduct. All of these
// surfaces sit below the city streets and preserve the opening under the rails.
function embankments(k: Kit) {
  for (const [a, b] of [
    [-52.448, -13.14],
    [-6.86, 52.448],
  ]) {
    k.box('brick', 0x776b5a, (a + b) * 0.5, -10.427, -17, b - a, 1.29, 5.117)
  }
  k.box('brick', 0x645d4b, -10, -10.55, -28, 5.96, 1.048, 98.96)
  k.box('brick', 0x645d4b, 11.5, -10.107, -58, 112.93, 1.76, 11.96)
  for (const sign of [-1, 1]) {
    const z = -58 + sign * 6.156
    k.box('brick', 0x877b68, 11.5, -9.984, z, 113, 2.23, 0.422)
    k.box('wall', 0xb8b190, 11.5, -8.836, z, 113, 0.152, 0.482)
    const x = -10 + sign * 3.13
    for (const [a, b] of [
      [-77.5, -64.23],
      [-51.77, 21.5],
    ]) {
      k.box('brick', 0x80776a, x, -10.359, (a + b) * 0.5, 0.362, 1.44, b - a)
      k.box('wall', 0xb5ac85, x, -9.57, (a + b) * 0.5, 0.393, 0.171, b - a)
    }
  }
}

export function horizon(k: Kit, future: boolean) {
  const level = k.lodLevel
  k.lod(3)
  k.panel('paving', future ? 0x7f8178 : 0x876f64, 0, ground, -64, 408, 411)
  embankments(k)
  if (future) {
    viaduct(k)
    skywalks(k, highrises)
  }
  for (const lot of streets) {
    const { x, z, w, d, eave: y, clearance } = lot
    const rand = rng(lot.seed)
    const lime = pick(rand, stone)
    k.box('palazzo', k.tint(lime, 0.873 + 0.193 * rand()), x, (y + ground) * 0.5, z, w, y - ground + 0.018, d)
    k.box('far', 0x695b4c, x, y - 0.102, z, w + 0.31, 0.233, d + 0.31)
    if (clearance < 27) frontage(k, lot, rand)
    const garden = rand() < (clearance < 44 ? 0.352 : 0.226)
    const tower = future && highrises.get(lot)
    if (lot.tower) spire(k, lot, future, rand)
    else if (tower) gardenTower(k, tower, rand)
    else if (future && garden && clearance < 47) terrace(k, lot, rand)
    else pitched(k, lot, rand)
  }
  k.lod(level)
}
