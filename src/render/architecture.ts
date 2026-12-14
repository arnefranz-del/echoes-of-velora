import { BoxGeometry, Color, CylinderGeometry, LatheGeometry, Vector2 } from 'three'
import { Kit, pi, turn, type Vec, type Tint } from './kit'
import { grass, groundCover, ivy, spray, tree } from './garden'
import type { Deck, Block } from '../world/plan'
import { scaleOf, type Paint } from './palette'

export const iron = 0x30464a,
  brass = 0xe5a453,
  cedar = 0x7d4227,
  trim = 0xedd4a7,
  ink = 0x172b32,
  teal = 0x266c67
export const rooftops = [0x85482a, 0x6ba08f, 0x63767b, 0x4d686b, 0xb86a38]
const plaster = [0xe9a76e, 0xefe1c9, 0xc88d74, 0xf5c188, 0xc8d4b8, 0xe0d5c1, 0xc88963]
export const pick = <T>(k: Kit, items: T[]) => items[Math.floor(k.random() * items.length)]

// The Kit copies each shape into its material batch. Reuse this cube with
// real-world masonry courses and a consistent texel size on all six faces.
const shell = new BoxGeometry(1, 1, 1)
const { uv, normal } = shell.attributes
const unitUV = uv.clone()
function masonry(
  k: Kit,
  p: Paint,
  c: Tint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tile: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const scale = scaleOf(p) / tile
  for (let i = 0; i < uv.count; i++) {
    const u = unitUV.getX(i) * (normal.getX(i) ? d : w)
    const v = unitUV.getY(i) * (normal.getY(i) ? d : h)
    uv.setXY(i, ((u + x * 0.127 + z * 0.051) * scale) / w, ((v + y * 0.109) * scale) / h)
  }
  k.stamp(shell, p, c, x, y, z, w, h, d, rx, ry, rz)
}

// Each elevation has a horizontal coordinate u and a projection e, measured
// outwards from the finished face. Face +z starts at its left-hand corner.
function elevation(k: Kit, x: number, z: number, nx: number, nz: number) {
  const yaw = Math.atan2(nx, nz)
  const point = (u: number, y: number, e = 0): Vec => [x + u * nz + e * nx, y, z - u * nx + e * nz]
  const block = (
    p: Paint,
    c: Tint,
    u: number,
    y: number,
    e: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) => {
    k.box(p, c, ...point(u, y, e), w, h, d, 0, yaw, tilt)
  }
  const flat = (p: Paint, c: Tint, u: number, y: number, e: number, w: number, h: number, tilt = 0) => {
    k.panel(p, c, ...point(u, y, e), w, h, 0, yaw, tilt)
  }
  // Full-resolution cuts from the plaster, window, frieze and carving atlas.
  // Explicit UVs also let a projecting sill use the same stone as its wall.
  const atlas = (
    c: Tint,
    u: number,
    y: number,
    e: number,
    w: number,
    h: number,
    left: number,
    top: number,
    right: number,
    bottom: number,
  ) => {
    const bl = point(u - w * 0.5, y - h * 0.5, e),
      br = point(u + w * 0.5, y - h * 0.5, e)
    const tl = point(u - w * 0.5, y + h * 0.5, e),
      tr = point(u + w * 0.5, y + h * 0.5, e)
    const l = left / 1254,
      r = right / 1254,
      b = 1 - bottom / 1254,
      t = 1 - top / 1254
    k.tri('palazzo', c, bl, br, tr, [l, b, r, b, r, t])
    k.tri('palazzo', c, bl, tr, tl, [l, b, r, t, l, t])
  }
  const strip = (p: Paint, c: Tint, x0: number, y0: number, x1: number, y1: number, e: number, t: number) => {
    flat(
      p,
      c,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      e,
      Math.hypot(x1 - x0, y1 - y0) + t * 0.3,
      t,
      Math.atan2(y1 - y0, x1 - x0),
    )
  }
  return { point, block, flat, atlas, strip, yaw }
}
type Elevation = ReturnType<typeof elevation>
const normals = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
]

// Atlas rows specify the crest, top and bottom of the glass, then the sill.
// Horizontal stone courses hide the joins between differently aged storeys.
const bays = [
  [3, 74, 292, 319],
  [352, 403, 620, 649],
  [684, 736, 937, 956],
  [990, 1036, 1224, 1252],
]
const columns = [213, 499, 768, 1046]

function door(
  f: Elevation,
  u: number,
  y: number,
  w: number,
  h: number,
  c: Tint,
  finish: 'wall' | 'plank' = 'wall',
) {
  const { flat, block, strip, atlas } = f
  const top = y + h,
    mid = y + h * 0.5
  block('wall', 0xc4ac85, u, y + 0.045, 0.082, w * 1.38, 0.096, 0.265)
  block('wall', c, u, top + 0.033, 0.062, w * 1.38, 0.175, 0.194)
  atlas(0xffefd6, u, top + 0.033, 0.164, w * 1.33, 0.17, 103, 23, 318, 72)
  flat('metal', 0x1d1b19, u, mid, 0.027, w, h)
  block('metal', 0x231e1a, u, top - 0.355, 0.086, w, 0.063, 0.056)
  for (const i of [-1, 1]) {
    const X = u + i * w * 0.236
    block('wall', c, u + i * w * 0.557, mid, 0.057, 0.127 * w, h, 0.173)
    atlas(0xfff6df, u + i * 0.558 * w, mid, 0.148, 0.115 * w, h, 105, 72, 142, 292)
    flat(finish, 0x987256, X, mid - 0.158, 0.053, w * 0.459, h - 0.416)
    for (const s of [-1, 1]) {
      flat(finish, 0xe8c298, X + s * w * 0.184, mid - 0.161, 0.059, 0.046, h - 0.428)
      flat(finish, 0xe4b28f, X, mid - 0.161 + s * (h - 0.482) * 0.47, 0.061, 0.356 * w, 0.056)
    }
    flat(finish, 0xeabf8c, X, mid - 0.16, 0.062, w * 0.366, 0.062)
    block('metal', 0xd3a35d, u + i * w * 0.063, mid - 0.15, 0.098, 0.035, 0.15, 0.046)
  }
  atlas(0xd0d5ce, u, top - 0.174, 0.048, w * 0.952, 0.316, 437, 761, 562, 799)
  for (const s of [-1, 0, 1])
    strip('metal', 0xbd9658, u, top - 0.334, u + s * w * 0.34, top - 0.026, 0.074, 0.022)
}

function balcony(f: Elevation, u: number, y: number, w: number, c: Tint) {
  const { block, flat, strip, atlas } = f
  const h = 0.68,
    r = w * 0.5,
    edge = 0.46
  block('wall', c, u, y - 0.06, 0.222, w + 0.13, 0.116, 0.52)
  atlas(0xffe6c6, u, y - 0.062, 0.486, w + 0.14, 0.119, 106, 291, 322, 314)
  for (const s of [-1, 1]) {
    const X = u + s * r
    block('wall', c, u + s * r * 0.69, y - 0.176, 0.126, 0.112, 0.156, 0.284)
    block('metal', ink, X, y + h, 0.234, 0.041, 0.046, 0.46)
    block('metal', ink, X, y + h * 0.5, edge, 0.039, h, 0.039)
  }
  block('metal', ink, u, y + h, edge, w + 0.074, 0.046, 0.058)
  flat('metal', 0x201f1e, u, y + 0.078, edge, w, 0.036)
  flat('metal', 0x243135, u, y + h - 0.109, edge, w, 0.03)
  for (let i = -3; i <= 3; i++) flat('metal', ink, u + (i * w) / 8, y + h * 0.5, edge, w * 0.012, h)
  // Curled wrought-iron chevrons around a central brass lozenge.
  for (const s of [-1, 1]) {
    strip('metal', 0xbb8b50, u, y + 0.092, u + s * w * 0.105, y + 0.317, edge + 0.014, 0.025)
    strip('metal', 0xbb8b50, u, y + 0.553, u + s * w * 0.105, y + 0.317, edge + 0.014, 0.025)
    for (const j of [1, 2]) {
      const X = u + s * r * (j * 0.25 + 0.123)
      strip('metal', iron, X - s * w * 0.062, y + 0.137, X, y + 0.392, edge + 0.014, 0.021)
      strip('metal', iron, X, y + 0.392, X + s * w * 0.064, y + 0.523, edge + 0.014, 0.021)
    }
  }
}

function shutter(f: Elevation, u: number, y: number, w: number, h: number, c: Tint) {
  f.flat('metal', c, u, y, 0.09, w, h)
  for (const s of [-1, 1]) {
    f.flat('metal', iron, u + s * w * 0.448, y, 0.108, 0.042, h)
    f.flat('metal', ink, u, y + s * h * 0.416, 0.112, w, 0.065)
  }
  for (let j = -2; j <= 2; j++) f.flat('metal', ink, u, y + j * h * 0.134, 0.108, 0.9 * w, 0.022)
}

export function facade(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  c: Tint,
  detail: boolean,
  future: boolean,
  base = -11,
) {
  const level = k.lodLevel,
    h = y - base
  if (h <= 0) return
  const wash = k.tint(c, 0.73).lerp(k.tint(0xfffff9, 1.14), 0.44)
  if (!detail || h < 3.2 || Math.min(w, d) < 2.4) {
    k.box('palazzo', wash, x, base + h * 0.5, z, w, h, d)
    k.box('wall', trim, x, y - 0.133, z, w + 0.19, 0.236, d + 0.19)
    k.box('metal', iron, x, y - 0.044, z, w + 0.3, 0.075, d + 0.3)
    return
  }
  const courses = Math.max(1, Math.round((h - 0.78) / 3.17))
  const floor = (h - 0.83) / courses
  const top = y - 0.583
  const style = Math.floor(Math.abs(x * 1.47 + z * 0.83 + y * 4)) % 4
  const stone = k.tint(wash, 0.86).lerp(k.tint(0xffefd2, 1.46), 0.54)
  // The wall backs the reveals. Individual fronts supply the glass, cracks
  // and carving even on distant buildings where relief details fall away.
  k.box('wall', wash, x, base + h * 0.5, z, w - 0.025, h, d - 0.025)
  k.box('wall', stone, x, y - 0.294, z, w + 0.224, 0.508, d + 0.224)
  k.box('metal', 0x574936, x, y - 0.113, z, w + 0.36, 0.079, d + 0.36)
  k.box('wall', stone, x, y - 0.059, z, w + 0.305, 0.077, d + 0.305)
  k.box('wall', stone, x, base + 0.14, z, w + 0.166, 0.28, d + 0.166)
  for (let j = 1; j < courses; j++) {
    const Y = top - floor * j
    k.box('wall', stone, x, Y + 0.013, z, w + 0.125, 0.157, d + 0.125)
  }
  for (const [side, [a, b]] of normals.entries()) {
    const span = b ? w : d,
      N = Math.max(1, Math.floor(span / 2.63))
    const pitch = span / N,
      f = elevation(k, x + a * w * 0.5, z + b * d * 0.5, a, b)
    const { point, flat, block, atlas } = f
    const baysWide = Math.ceil(span / 10.25)
    const band = span / baysWide
    for (let m = 0; m < baysWide; m++) {
      const X = band * (m + 0.5) - span * 0.5
      atlas(stone, X, y - 0.323, 0.119, band, 0.331, 0, 319, 1254, 353)
      for (let j = 1; j < courses; j++)
        atlas(stone, X, top - floor * j + 0.013, 0.094, band, 0.151, 0, 655, 1254, 681)
    }
    for (let j = 0; j < courses; j++) {
      const Y = top - floor * j,
        mid = Y - floor * 0.5
      const row = (j + style) % 4
      const [t, g, l, s] = bays[row]
      const sill = Y - (floor * (l - t)) / (s - t),
        head = Y - (floor * (g - t)) / (s - t)
      const glass = head - sill
      const casing = pitch * 0.509
      for (let i = 0; i < N; i++) {
        const u = pitch * (i + 0.5) - span * 0.5
        const ix = (i + style + side + (j % 2) * 2) % 4
        const cx = columns[ix]
        const entry = j === courses - 1 && b !== 0 && i === Math.floor(N * 0.5)
        const weather = 1.054 - (0.185 * j) / courses + 0.044 * Math.sin(i * 42 + side + j * 17)
        const color = k.tint(wash, weather)
        atlas(color, u, mid, 0, pitch, floor, cx - 133, t, cx + 133, s)
        // The upper floors are closest to the playable rooftops. Use projected
        // stone trim there and the same silhouette printed into the lower storeys.
        k.lod(Math.max(1, level))
        if (entry) {
          door(f, u, base + 0.042, casing, head - base - 0.075, stone)
        } else if (j < 3 || j % 2) {
          const W = pitch * 0.792
          const rail =
            j < 3 &&
            N >= 2 &&
            (((i + side + style) % 3 === 1 && j === 0) || (i === Math.floor(N * 0.5) && j === 2 && b !== 0))
          const shutters = !rail && j < 2 && style % 2 === 1 && (i + side) % 3 === 0
          if (rail) balcony(f, u, sill, W * 0.835, stone)
          else {
            block('wall', stone, u, sill - 0.047, 0.09, W, 0.112, 0.215)
            atlas(0xfff7e1, u, sill - 0.047, 0.205, W, 0.111, cx - 106, l, cx + 106, l + 15)
          }
          if (j < 2) {
            block('wall', stone, u, head + 0.062, 0.053, W, 0.095, 0.134)
            atlas(stone, u, head + 0.062, 0.128, W, 0.093, cx - 108, g - 11, cx + 108, g)
            if (shutters)
              for (const sign of [-1, 1])
                shutter(
                  f,
                  u + sign * pitch * 0.361,
                  (head + sill) * 0.5,
                  pitch * 0.173,
                  glass,
                  style === 1 ? 0x4a695d : 0x826043,
                )
            if ((i * 3 + j + side + style) % 7 < (future ? 2 : 1)) {
              k.lod(Math.max(2, level))
              const box = pitch * 0.28
              block('wall', 0xaa5935, u, sill + 0.079, 0.151, box, 0.153, 0.201)
              block('wall', 0xeab18a, u, sill + 0.151, 0.158, box + 0.039, 0.042, 0.217)
              spray(k, ...point(u, sill + 0.204, 0.184), 0.245, 14)
            }
          }
        }
        k.lod(level)
      }
    }
    k.lod(Math.max(1, level))
    for (const sign of [-1, 1]) {
      const u = sign * (span * 0.5 - 0.135)
      block('wall', stone, u, base + h * 0.5, 0.019, 0.246, h - 0.067, 0.107)
      for (let j = 0; j < courses; j++) {
        atlas(0xfcebd3, u, top - (j + 0.5) * floor, 0.081, 0.235, floor - 0.137, 108, 75, 136, 283)
      }
    }
    const gutter = span * 0.5 - 0.367
    const bend = point(gutter, y - 0.667, 0.116)
    k.rod('metal', 0x654935, bend, point(gutter, base + 0.144, 0.116), 0.055, 0.058, 7, true)
    k.rod('metal', 0x786146, bend, point(gutter, y - 0.168, 0.195), 0.064, 0.084, 7, true)
    for (let j = 0; j < courses; j++)
      block('metal', 0x423e31, gutter, top - j * floor - 0.38, 0.096, 0.144, 0.064, 0.172)
    k.lod(Math.max(2, level))
    if (future && (side + style) % 2 === 0)
      ivy(k, ...point(-gutter, y - 0.195, 0.182), 2.65 + k.random() * 0.91, a ? 1 : 0)
    const n = Math.floor(span / 0.453)
    for (let i = 0; i < n; i++)
      flat('wall', stone, span * ((i + 0.5) / n - 0.5), y - 0.158, 0.163, 0.098, 0.094)
    k.lod(level)
  }
}

// The workshop's opening is unaltered: the centre stays clear between the
// existing casement jambs and everything attaches to the street side.
export function workshopFront(k: Kit, future: boolean) {
  const level = k.lodLevel
  const f = elevation(k, 0, -0.201, 0, -1)
  const stone = future ? 0xd4e1cf : 0xffe6bc
  const wood = future ? 0x526755 : 0x735640
  const frame = future ? 0x28514a : 0x46362b
  const plaster = future ? 0xb7d2cb : 0xf5c999
  f.block('wall', stone, 0, 4.63, 0.022, 8.344, 0.413, 0.124)
  f.block('metal', frame, 0, 4.79, 0.059, 8.412, 0.076, 0.176)
  f.block('metal', frame, 0, 4.418, 0.043, 8.362, 0.054, 0.127)
  f.atlas(stone, 0, 4.614, 0.091, 8.303, 0.298, 0, 319, 1254, 352)
  f.atlas(plaster, 0, 3.456, 0.01, 2.142, 1.919, 17, 15, 85, 306)
  f.block('wall', stone, 0, 2.586, 0.039, 2.665, 0.193, 0.139)
  f.atlas(0xffefd7, 0, 2.581, 0.115, 2.639, 0.189, 103, 655, 438, 679)
  f.atlas(stone, 0, 2.953, 0.039, 2.447, 0.548, 105, 14, 319, 72)
  for (const s of [-1, 1]) {
    const X = s * 2.589
    f.atlas(plaster, X, 2.396, 0.013, 3.057, 4.061, 4, 22, 92, 301)
    f.atlas(stone, X, 2.218, 0.026, 2.396, 3.232, 367, 349, 631, 648)
    f.block('wall', stone, X, 1.021, 0.049, 1.983, 0.128, 0.156)
    f.atlas(0xfff8e6, X, 1.024, 0.132, 1.942, 0.115, 389, 618, 609, 636)
    // Closed painted wooden shutters with a glazed transom above them.
    for (const a of [-1, 1]) {
      const u = X + 0.312 * a
      f.flat('plank', wood, u, 1.836, 0.046, 0.599, 1.57)
      for (const i of [-1, 1]) {
        f.block('metal', frame, u + i * 0.268, 1.84, 0.054, 0.057, 1.563, 0.04)
        f.block('metal', frame, u, 1.84 + i * 0.731, 0.061, 0.565, 0.071, 0.044)
        f.block('metal', 0x907347, u, 1.84 + i * 0.523, 0.072, 0.583, 0.054, 0.032)
      }
    }
    for (const offset of [1.223, 3.937]) {
      const u = s * offset
      f.block('wall', stone, u, 2.414, 0.021, 0.28, 4.039, 0.094)
      f.atlas(stone, u, 2.406, 0.078, 0.267, 3.951, 105, 67, 144, 295)
      for (const Y of [0.56, 4.316]) f.block('wall', stone, u, Y, 0.069, 0.365, 0.167, 0.112)
    }
    f.atlas(stone, X, 0.684, 0.054, 2.296, 0.229, 108, 653, 517, 680)
    f.block('wall', stone, X, 0.444, 0.029, 2.913, 0.185, 0.126)
    f.block('wall', stone, X, 3.434, 0.048, 1.961, 0.104, 0.126)
    f.atlas(stone, X, 3.435, 0.119, 1.949, 0.101, 391, 398, 604, 412)
    const side = elevation(k, s * 4.17, 5, s, 0)
    for (let j = -1; j < 2; j++) side.atlas(plaster, j * 3.328, 2.343, 0.006, 3.328, 4.658, 97, 352, 355, 647)
    side.block('wall', stone, 0, 4.635, 0.029, 10.14, 0.32, 0.115)
    side.atlas(stone, 0, 4.634, 0.097, 10.127, 0.29, 0, 320, 1254, 352)
  }
  k.lod(Math.max(1, level))
  const Y = 3.817
  const gilt = future ? 0xb7a06a : 0xebb758
  k.rod('metal', frame, f.point(0, Y, 0.011), f.point(0, Y, 0.096), 0.486, 0.467, 36)
  k.ring('metal', gilt, 0, Y, -0.307, 0.425, 0.021, 0, 0, 30)
  for (let i = 0; i < 16; i++) {
    const t = (turn * i) / 16
    const p = (a: number, r: number, e: number) => f.point(Math.cos(a) * r, Y + Math.sin(a) * r, e)
    const tip = p(t, i % 2 ? 0.238 : 0.383, 0.102)
    k.tri('metal', gilt, f.point(0, Y, 0.138), p(t - 0.212, 0.122, 0.103), tip)
    k.tri('metal', 0xad7542, f.point(0, Y, 0.138), tip, p(t + 0.212, 0.122, 0.103))
  }
  k.lod(level)
}

export function clock(k: Kit, x: number, y: number, z: number, r: number, back = false) {
  const dz = back ? -1 : 1
  k.rod('metal', iron, [x, y, z - 0.07 * dz], [x, y, z + 0.03 * dz], r * 1.17, r * 1.17, 28)
  k.ring('gold', brass, x, y, z + dz * 0.045, r * 1.055, r * 0.076, 0, 0, 36)
  // The square face is inscribed inside the dark clock surround.
  k.panel('dial', 0xffffff, x, y, z + dz * 0.065, r * 1.87, r * 1.87, 0, back ? pi : 0)
  k.ring('iron', ink, x, y, z + dz * 0.078, r * 0.88, r * 0.05, 0, 0, 36)
  k.blob('gold', 0xfed484, x, y, z + dz * 0.095, r * 0.076, r * 0.076, r * 0.076, 8)
}

// Bend and taper one continuous sleeve. Matching normals on the closing
// edge keep the sun glint unbroken as the camera passes the lamp.
function lanternArm() {
  const arm = new CylinderGeometry(1, 1, 1, 8, 18, true)
  const { position, normal } = arm.attributes
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) + 0.5
    const c = Math.cos(pi * t),
      s = Math.sin(pi * t)
    const r = 0.018 + 0.014 * c * c
    const x = normal.getX(i),
      z = normal.getZ(i)
    position.setXYZ(
      i,
      0.027 + 0.191 * s ** 1.39 + r * x,
      -0.452 + 0.91 * t,
      -0.046 * Math.sin(turn * t) + r * z,
    )
    const dx = 0.191 * 1.39 * s ** 0.39 * pi * c
    const dz = -0.046 * turn * Math.cos(turn * t)
    const dr = -0.028 * pi * c * s
    normal.setY(i, -(x * dx + z * dz + dr) / 0.91)
  }
  return arm
}
const porcelain = lanternArm()

// The two curved porcelain cheeks carry the solar collector. A bronze
// cradle suspends the warm glass seed between them.
function solarLantern(k: Kit, x: number, y: number, z: number, h: number) {
  const H = y + h + 0.348
  const celadon = 0xc3e7d9
  k.shade(x, y, z, 0.68, 0.68)
  turned(
    k,
    'metal',
    iron,
    x,
    y,
    z,
    1,
    [
      [0.127, 0],
      [0.127, 0.032],
      [0.103, 0.055],
      [0.094, 0.122],
      [0.077, 0.264],
      [0.053, 0.312],
      [0.044, h - 0.034],
      [0.061, h + 0.152],
    ],
    16,
  )
  k.cyl('gold', brass, x, y + 0.064, z, 0.103, 0.018, 0.101, 16)
  k.cyl('gold', brass, x, y + 0.297, z, 0.068, 0.029, 0.064, 16)
  k.cyl('light', 0x7dedda, x, y + 0.323, z, 0.056, 0.015, 0.055, 16)
  k.cyl('gold', brass, x, H - 0.193, z, 0.068, 0.061, 0.085, 16)
  for (const s of [-1, 1]) {
    k.stamp(porcelain, 'metal', celadon, x, H, z, 1, 1, 1, 0, s < 0 ? pi : 0)
    const X = x + s * 0.218
    k.rod('gold', brass, [X, H + 0.003, z - 0.029], [X, H + 0.003, z + 0.029], 0.033, 0.033, 12)
  }
  // The lens is a closed seed, with a second skin reflecting the sky.
  turned(
    k,
    'light',
    k.tint(0xffdf98, 1.74),
    x,
    H,
    z,
    1,
    [
      [0, -0.084],
      [0.041, -0.064],
      [0.069, -0.011],
      [0.078, 0.071],
      [0.069, 0.162],
      [0.041, 0.218],
      [0.032, 0.25],
      [0, 0.25],
    ],
    18,
  )
  k.blob('glass', 0xa3ecd8, x, H + 0.067, z, 0.124, 0.241, 0.124, 20)
  for (const t of [-0.024, 0.12, 0.15]) {
    const r = 0.124 * Math.sqrt(1 - ((t - 0.067) / 0.241) ** 2)
    k.ring('gold', brass, x, H + t, z, r, 0.005, -pi / 2, 0, 20)
  }
  turned(
    k,
    'gold',
    brass,
    x,
    H,
    z,
    1,
    [
      [0.061, 0.238],
      [0.094, 0.266],
      [0.085, 0.281],
      [0.063, 0.292],
      [0.054, 0.386],
    ],
    18,
  )
  turned(
    k,
    'metal',
    teal,
    x,
    H,
    z,
    1,
    [
      [0.052, 0.346],
      [0.089, 0.402],
      [0.188, 0.434],
      [0.216, 0.452],
      [0.222, 0.477],
      [0.195, 0.491],
      [0, 0.497],
    ],
    24,
  )
  k.cyl('window', 0x1d3e50, x, H + 0.498, z, 0.185, 0.006, 0.182, 24)
  k.ring('gold', brass, x, H + 0.484, z, 0.205, 0.009, -pi / 2, 0, 24)
  for (let i = -3; i <= 3; i++)
    k.box(
      'metal',
      iron,
      x + i * 0.047,
      H + 0.502,
      z,
      0.004,
      0.003,
      2 * Math.sqrt(0.182 ** 2 - (i * 0.047) ** 2),
    )
}

export function lamp(k: Kit, x: number, y: number, z: number, h = 1.86, future = false) {
  if (future) return solarLantern(k, x, y, z, h)
  k.cyl('iron', ink, x, y + h * 0.5, z, 0.039, h, 0.027, 7)
  k.cyl('iron', iron, x, y + 0.18, z, 0.103, 0.38, 0.07, 9)
  k.cyl('gold', brass, x, y + h - 0.045, z, 0.127, 0.072, 0.16, 8)
  k.cyl('light', 0xffdd94, x, y + h + 0.123, z, 0.105, 0.29, 0.145, 8)
  k.cyl('metal', iron, x, y + h + 0.312, z, 0.195, 0.134, 0.034, 8)
  k.blob('gold', brass, x, y + h + 0.4, z, 0.043, 0.074, 0.043)
  for (let j = 0; j < 4; j++) {
    const dx = Math.cos((pi * j) / 2) * 0.13,
      dz = Math.sin((pi * j) / 2) * 0.13
    k.rod(
      'iron',
      ink,
      [x + dx * 0.79, y + h, z + dz * 0.79],
      [x + dx * 1.12, y + h + 0.27, z + dz * 1.12],
      0.013,
      0.013,
      5,
    )
  }
}

function turned(
  k: Kit,
  p: Paint,
  c: Tint,
  x: number,
  y: number,
  z: number,
  r: number,
  profile: number[][],
  count: number,
) {
  const g = new LatheGeometry(
    profile.map(([u, v]) => new Vector2(u, v)),
    count,
  )
  k.stamp(g, p, c, x, y, z, r, r, r)
  g.dispose()
}

export function chimney(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tip = true,
) {
  const level = k.lodLevel,
    stone = k.tint(0xfadab6, 1.18)
  const cap = y + h
  masonry(k, 'brick', 0xffece0, x, y + h * 0.47, z, w, h * 0.94, d, 1.47)
  k.box('metal', 0x373738, x, y + 0.064, z, w + 0.112, 0.126, d + 0.112)
  k.box('wall', stone, x, y + 0.185, z, w + 0.065, 0.104, d + 0.065)
  for (const [dy, extra, height] of [
    [-0.328, 0.054, 0.081],
    [-0.213, 0.094, 0.129],
    [-0.084, 0.146, 0.137],
  ]) {
    k.box('wall', stone, x, cap + dy, z, w + extra, height, d + extra)
  }
  k.box('metal', 0x6a5741, x, cap - 0.021, z, w + 0.151, 0.052, d + 0.151)
  k.shade(x, y, z, w * 2.35, d * 2.35)
  if (tip)
    for (const side of [-0.227, 0.227]) {
      const X = x + w * side,
        R = Math.min(w, d) * 0.174
      turned(
        k,
        'wall',
        k.tint(side > 0 ? 0xc47754 : 0xdf8052, 1.84),
        X,
        cap,
        z,
        R,
        [
          [1.12, -0.05],
          [1.13, 0.19],
          [1, 0.26],
          [0.94, 0.37],
          [0.83, 1.88],
          [0.94, 1.98],
          [0.94, 2.1],
          [1.06, 2.18],
          [1.09, 2.47],
          [1.02, 2.54],
          [0.73, 2.54],
          [0.73, 2.18],
        ],
        12,
      )
      k.cyl('black', 0x1d1413, X, cap + R * 2.17, z, 0.759 * R, 0.025, 0.759 * R, 12)
    }
  k.lod(Math.max(1, level))
  for (const [a, b] of normals) {
    const u = b ? w : d
    const f = elevation(k, x + a * (w * 0.5 + 0.076), z + b * (d * 0.5 + 0.076), a, b)
    f.atlas(0xc9a789, 0, cap - 0.095, 0, u + 0.14, 0.094, 340, 324, 677, 347)
    for (const sign of [-1, 1]) f.flat('metal', 0xa88062, sign * u * 0.33, y + 0.066, -0.017, 0.032, 0.105)
  }
  k.lod(level)
}

export function skylight(k: Kit, r: Block, future: boolean) {
  const { x, y, z, w, d, h } = r
  const level = k.lodLevel
  const sill = y + h * 0.456,
    peak = y + h * 0.984
  const a = Math.atan2(peak - sill, w * 0.5),
    len = Math.hypot(w * 0.5, peak - sill)
  const dark = 0x253538,
    metal = future ? 0x4d817b : 0x735241
  masonry(k, 'brick', 0xe8c5a5, x, (y + sill) * 0.5, z, w, sill - y, d, 1.463)
  k.box('metal', dark, x, y + 0.041, z, w + 0.054, 0.079, d + 0.066)
  k.box('metal', metal, x, sill - 0.022, z, w + 0.066, 0.088, d + 0.073)
  k.shade(x, y, z, w * 1.52, d * 1.4)
  for (const sign of [-1, 1]) {
    const X = x + sign * w * 0.25,
      Y = (sill + peak) * 0.5,
      rot = -sign * a
    const Z = z + sign * d * 0.5
    const center: Vec = [x, peak, Z]
    // Glazed triangular ends and fan braces close the light well.
    k.tri('window', 0x54666a, [x - sign * w * 0.5, sill, Z], [x + sign * w * 0.5, sill, Z], center)
    for (const t of [-1, 0, 1])
      k.rod('metal', dark, [x + t * 0.304 * w, sill, Z], center, 0.018, 0.016, 5, true)
    const n = Math.max(3, Math.round(d / 0.55))
    for (let i = 0; i < n; i++) {
      const tone = future ? 0x4d6c75 : 0x809394
      const c = k.tint(tone, 0.81 + 0.18 * Math.cos(23.16 * i + sign))
      k.panel('window', c, X, Y, z + d * ((i + 0.5) / n - 0.5), d / n, len, -pi * 0.5 + a, sign * pi * 0.5)
    }
    for (let i = 0; i <= n; i++) {
      const edge = i === 0 || i === n
      k.box(
        'metal',
        edge ? metal : dark,
        X,
        Y + 0.016,
        z + d * (i / n - 0.5),
        len + 0.013,
        0.055,
        edge ? 0.064 : 0.038,
        0,
        0,
        rot,
      )
    }
    k.box('metal', dark, x + sign * w * 0.495, sill + 0.015, z, 0.057, 0.086, d + 0.032)
    k.lod(Math.max(2, level))
    k.box('metal', metal, X, Y + 0.027, z, 0.039, 0.037, d, 0, 0, rot)
    for (let i = 1; i < n; i++) {
      const Z = z + d * (i / n - 0.5)
      k.box('metal', 0x95816a, X, Y + 0.049, Z, len - 0.081, 0.013, 0.012, 0, 0, rot)
      k.box('metal', 0x8d7055, x + sign * w * 0.449, sill + 0.091, Z, 0.039, 0.037, 0.042, 0, 0, rot)
    }
    k.lod(level)
  }
  k.rod('metal', metal, [x, peak, z - d * 0.5 - 0.048], [x, peak, z + d * 0.5 + 0.048], 0.052, 0.052, 9)
}

export function solar(k: Kit, x: number, y: number, z: number, w: number, d: number) {
  const theta = 0.24,
    s = Math.sin(theta),
    c = Math.cos(theta)
  const level = k.lodLevel
  const Y = y + 0.58
  k.box('metal', ink, x, Y - 0.051, z, w + 0.052, 0.09, d + 0.049, -theta)
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1]) {
      const h = 0.53 + d * 0.382 * s * sign
      k.box('metal', iron, x + side * w * 0.374, y + h * 0.5, z + sign * d * 0.382 * c, 0.053, h, 0.073)
    }
    k.box('metal', iron, x + w * 0.374 * side, Y - 0.122, z, 0.06, 0.076, d * 0.86, -theta)
  }
  const n = Math.ceil(w / 0.49),
    rows = Math.ceil(d / 0.42)
  for (let i = 0; i < n; i++) {
    const X = x + w * ((i + 0.5) / n - 0.5)
    k.panel('window', i % 3 === 0 ? 0x1d3e56 : 0x213f56, X, Y, z, w / n, d, -pi * 0.5 - theta)
  }
  for (let i = 0; i <= n; i++)
    k.box('metal', 0x758986, x + w * (i / n - 0.5), Y + 0.013, z, 0.023, 0.042, d + 0.025, -theta)
  for (let j = 0; j <= rows; j++) {
    const dz = d * (j / rows - 0.5)
    k.box('metal', 0x87989b, x, Y + 0.013 + dz * s, z + dz * c, w, 0.029, 0.021, -theta)
  }
  k.lod(Math.max(2, level))
  for (let i = 0; i < n; i++)
    for (const f of [0.33, 0.67]) {
      k.box('metal', 0x485a6f, x + w * ((i + f) / n - 0.5), Y + 0.009, z, 0.008, 0.009, d, -theta)
    }
  k.lod(level)
  k.shade(x, y, z, w * 1.4, d * 1.53)
}

function dormer(k: Kit, x: number, y: number, z: number, side: number, slope: number, kind: number) {
  const f = elevation(k, x, z, 0, side)
  const c = k.tint(0xe4c89e, 1.3)
  const width = 1.28,
    rise = 0.39,
    top = y + 1.195
  const back = Math.min(3.43, 1.3 / Math.tan(slope))
  const frame = kind === 2 ? 0x345751 : 0x544439
  // The box extends down into the tiles. The paired pitches cover the
  // dormer's glazed front back to their intersection with the main slope.
  k.box('wall', c, x, y + 0.51, z - side * back * 0.5, width, 1.36, back)
  k.tri(
    'wall',
    c,
    f.point(-width * 0.5, top - 0.041),
    f.point(width * 0.5, top - 0.041),
    f.point(0, top + rise),
  )
  const len = Math.hypot(width * 0.5, rise)
  const tilt = Math.atan2(rise, width * 0.5)
  for (const i of [-1, 1]) {
    const X = x + i * width * 0.25,
      Y = top + rise * 0.5,
      Z = z - side * back * 0.5
    k.box('metal', frame, X, Y, Z, len + 0.181, 0.092, back + 0.273, 0, 0, -tilt * i)
    k.box('wall', c, X, Y - 0.026, z + side * 0.142, len + 0.168, 0.095, 0.086, 0, 0, -tilt * i)
    f.block('metal', frame, i * 0.5, y + 0.615, 0.041, 0.067, 1.14, 0.079)
  }
  f.atlas(0xfff7dc, 0, y + 0.608, 0.013, 0.954, 1.064, 432, 405, 567, 560)
  f.block('wall', c, 0, y + 0.08, 0.086, 1.174, 0.104, 0.179)
  f.block('metal', frame, 0, y + 0.614, 0.048, 0.045, 1.077, 0.052)
  f.block('metal', frame, 0, y + 0.674, 0.047, 0.955, 0.04, 0.055)
  f.atlas(0xfff4db, 0, top + 0.033, 0.019, 0.843, 0.135, 386, 657, 607, 681)
}

export function cap(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  kind: number,
  details: boolean,
) {
  const level = k.lodLevel
  const mat: Paint = kind === 0 ? 'clay' : kind === 1 ? 'slate' : 'verdigris'
  const color = kind < 2 ? 0xffefe3 : kind === 2 ? k.tint(0x82ddfd, 2.1) : k.tint(0xff9358, 2.41)
  const ridge = kind === 2 ? 0x4c766b : kind === 0 ? 0x85482a : 0x5a4a43
  const a = Math.atan2(h, d * 0.5),
    len = Math.hypot(d * 0.5, h)
  const gable = k.tint(0xf6d8b8, 1.25)
  for (const i of [-1, 1]) {
    const X = x + i * w * 0.5
    masonry(
      k,
      mat,
      color,
      x,
      y + h * 0.5,
      z + i * d * 0.25,
      w + 0.3,
      0.143,
      len + 0.26,
      kind === 0 ? 3.29 : 2.74,
      a * i,
    )
    k.box('metal', iron, x, y - 0.044, z + i * (d * 0.5 + 0.14), w + 0.44, 0.119, 0.133)
    k.tri(
      'wall',
      gable,
      [X, y, z + i * d * 0.5],
      [X, y, z - i * d * 0.5],
      [X, y + h, z],
      [0, 0, d * 0.25, 0, d * 0.125, h * 0.25],
    )
    if (!details) continue
    k.lod(Math.max(1, level))
    const f = elevation(k, X, z, i, 0)
    for (const s of [-1, 1]) {
      k.box('wall', gable, X + i * 0.148, y + h * 0.5, z + s * d * 0.25, 0.09, 0.121, len + 0.239, a * s)
      k.box(
        'metal',
        ridge,
        X + i * 0.166,
        y + h * 0.5 + 0.078,
        z + s * d * 0.25,
        0.101,
        0.063,
        len + 0.298,
        a * s,
      )
    }
    if (h > 1.14) {
      const H = Math.min(1.59, h * 0.548)
      f.atlas(0xfff5e3, 0, y + H * 0.595, 0.021, H * 0.788, H, 393, 356, 607, 646)
      f.block('wall', gable, 0, y + H * 0.169, 0.047, H * 0.687, 0.078, 0.164)
      f.block('metal', iron, 0, y + H * 0.533, 0.04, 0.037, H * 0.706, 0.061)
    }
    if (kind >= 2) {
      const n = Math.max(2, Math.round(w / 0.652))
      for (let j = 1; j < n; j++) {
        k.box(
          'metal',
          ridge,
          x + w * (j / n - 0.5),
          y + h * 0.5 + 0.087,
          z + i * d * 0.25,
          0.036,
          0.048,
          len + 0.226,
          a * i,
        )
      }
    }
    const n = Math.max(1, Math.floor(w / 4.29))
    for (let j = 0; j < n; j++) {
      const X = x + w * ((j + 0.5) / n - 0.5)
      // Reserve one roof bay for the chimney.
      if (i < 0 && Math.abs(X - x - w * 0.3) < 1.17) continue
      const Z = z + i * d * 0.399
      dormer(k, X, y + h * 0.202 + 0.061, Z, i, a, kind)
    }
    k.lod(Math.max(2, level))
    const joints = Math.floor(w / 1.29)
    for (let j = 0; j < joints; j++)
      k.box(
        'metal',
        0x907451,
        x + w * ((j + 0.5) / joints - 0.5),
        y - 0.046,
        z + i * (d * 0.5 + 0.14),
        0.033,
        0.135,
        0.157,
      )
    k.lod(level)
  }
  k.rod(
    'metal',
    ridge,
    [x - w * 0.5 - 0.183, y + h + 0.067, z],
    [x + w * 0.5 + 0.183, y + h + 0.067, z],
    0.111,
    0.111,
    8,
  )
}

export function tenement(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  future: boolean,
  detail = true,
) {
  facade(k, x, y, z, w, d, pick(k, plaster), detail, future)
  if (future && k.random() > 0.51) {
    k.box('grass', 0x9eda75, x, y, z, w + 0.1, 0.17, d + 0.1)
    if (detail) solar(k, x - w * 0.21, y, z + 0.72, 3.8, 2.3)
    tree(k, x + w * 0.24, y, z - 0.48, 3 + k.random() * 5, false, true)
    if (detail) {
      const level = k.lodLevel
      k.lod(Math.max(1, level))
      grass(k, x, y + 0.078, z + d * 0.46, w, 0.7, 180)
      ivy(k, x, y, z + d * 0.51, 4.76)
      k.lod(level)
    }
  } else {
    const h = d * (0.205 + 0.16 * k.random())
    cap(k, x, y, z, w, d, h, Math.floor(k.random() * 4), detail)
    if (detail) chimney(k, x + w * 0.3, y + h * 0.54, z - d * 0.22, 1.11, h * 0.61 + 1.6, 0.89)
  }
}

export function tower(k: Kit, x: number, y: number, z: number, r: number, h: number, clockface = false) {
  const level = k.lodLevel,
    top = y + h,
    ledge = top - r * 2.17
  const dressed = k.tint(0xf8ddbb, 1.31)
  const copper = clockface ? k.tint(0x5c988c, 1.04) : x < 0 ? 0x557868 : 0x675447
  masonry(k, 'brick', 0xffe6c6, x, y + h * 0.5, z, r * 2, h, r * 2, clockface ? 1.57 : 3.26)
  k.box('wall', dressed, x, top - r, z, r * 2.08, r * 2.08, r * 2.08)
  for (const Y of [y + 0.138, ledge, top]) k.box('wall', dressed, x, Y, z, r * 2.29, 0.214 * r, r * 2.29)
  for (const X of [-1, 1])
    for (const Z of [-1, 1]) {
      k.box('wall', dressed, x + X * r * 0.93, y + h * 0.5, z + Z * r * 0.93, r * 0.24, h, r * 0.24)
    }
  if (clockface) {
    const face = top - 1.024 * r
    clock(k, x, face, z + r * 1.059, r * 0.77)
    clock(k, x, face, z - r * 1.059, r * 0.77, true)
    k.box('metal', iron, x, top + 0.128, z, r * 2.395, 0.092, r * 2.395)
    k.box('metal', 0x604e3a, x, ledge + 0.119, z, r * 2.32, 0.058, r * 2.32)
    k.lod(Math.max(1, level))
    for (const [a, b] of normals) {
      const f = elevation(k, x + a * r, z + b * r, a, b)
      f.atlas(0xffefd7, 0, top, 0.154 * r, 2.25 * r, 0.19 * r, 265, 321, 801, 351)
      f.atlas(0xffeed9, 0, ledge, 0.154 * r, 2.25 * r, 0.191 * r, 505, 654, 1039, 681)
      for (const s of [-1, 1]) {
        f.atlas(0xfff9e3, s * 0.914 * r, face, 0.071 * r, 0.207 * r, r * 1.91, 108, 66, 147, 291)
        f.atlas(
          0xfff5df,
          s * 0.908 * r,
          (ledge + y) * 0.5,
          0.059 * r,
          0.235 * r,
          ledge - y - 0.227,
          108,
          68,
          146,
          295,
        )
        f.block('metal', 0xaf894f, s * 0.911 * r, face - 0.801 * r, 0.087 * r, 0.226 * r, 0.071 * r, 0.07 * r)
      }
      if (a) {
        f.atlas(0xffddbe, 0, face, 0.05 * r, 1.582 * r, 1.814 * r, 103, 4, 320, 319)
        shutter(f, 0, face - 0.104 * r, 1.019 * r, 1.26 * r, teal)
        f.atlas(0xfdebca, 0, (y + ledge) * 0.5, 0.023 * r, 1.31 * r, r * 1.61, 390, 681, 609, 955)
        f.block('wall', dressed, 0, y + 0.444, 0.068 * r, r * 1.311, 0.088, 0.193 * r)
      } else door(f, 0, y + 0.01, r * 1.012, ledge - y - 0.242, dressed, 'plank')
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const X = x + a * r,
          Z = z + b * r
        turned(
          k,
          'metal',
          0x52827b,
          X,
          top,
          Z,
          r,
          [
            [0.13, 0.14],
            [0.13, 0.25],
            [0.088, 0.28],
            [0.076, 0.64],
            [0.106, 0.71],
            [0.003, 1.067],
          ],
          7,
        )
        k.blob('gold', brass, X, top + 0.742 * r, Z, 0.071 * r, 0.093 * r, 0.071 * r, 6)
      }
    k.lod(level)
  }
  if (!clockface)
    for (const [a, b] of normals) {
      const f = elevation(k, x + a * r, z + b * r, a, b)
      f.atlas(0xffefd6, 0, top - r, 0.076 * r, r * 1.437, r * 1.81, 103, 4, 321, 312)
      f.atlas(0xf9dec4, 0, top, 0.154 * r, 2.25 * r, 0.176 * r, 240, 318, 823, 352)
      f.flat('metal', ink, 0, top - r * 0.98, 0.086 * r, r * 0.714, r * 1.29)
      for (let j = -2; j <= 2; j++)
        f.flat('metal', iron, 0, top - r * (0.98 + j * 0.207), 0.109 * r, r * 0.716, r * 0.064)
    }
  // Concave copper skirt, octagonal lantern and an ogee cupola.
  const skirt = [
    [1.053, 0.091],
    [1.186, 0.093],
    [1.186, 0.142],
    [1.186, 0.214],
    [1.01, 0.316],
    [0.807, 0.567],
    [0.648, 0.936],
    [0.571, 1.307],
    [0.543, 1.415],
    [0.61, 1.463],
  ]
  const cap = [
    [0.462, 1.931],
    [0.633, 1.949],
    [0.66, 2.012],
    [0.637, 2.09],
    [0.514, 2.21],
    [0.276, 2.384],
    [0.169, 2.556],
    [0.132, 2.78],
    [0.174, 2.816],
    [0.026, 2.89],
  ]
  // Give distant bell towers distinct silhouettes from the market clock.
  if (!clockface && x < 0) {
    turned(
      k,
      'copper',
      copper,
      x,
      top,
      z,
      r,
      [
        [1.037, 0.09],
        [1.206, 0.1],
        [1.216, 0.198],
        [0.956, 0.358],
        [0.231, 2.38],
        [0.036, 2.81],
      ],
      8,
    )
  } else {
    const sides = clockface ? 24 : 12
    turned(k, 'copper', copper, x, top, z, r, skirt, sides)
    const crown = clockface
      ? cap
      : [
          [0.459, 1.933],
          [0.727, 1.938],
          [0.776, 2.018],
          [0.733, 2.27],
          [0.602, 2.495],
          [0.39, 2.687],
          [0.147, 2.798],
          [0.027, 2.832],
        ]
    turned(k, 'copper', copper, x, top, z, r, crown, sides)
    k.cyl('metal', ink, x, top + r * 1.704, z, r * 0.564, r * 0.601, r * 0.543, 8)
  }
  if (clockface) {
    k.lod(Math.max(1, level))
    for (let i = 0; i < 8; i++) {
      const a = (turn * i) / 8,
        C = Math.cos(a),
        S = Math.sin(a)
      const pos = ([radius, height]: number[]): Vec => [
        x + radius * r * C,
        top + height * r,
        z + radius * r * S,
      ]
      k.rod('metal', 0xd1a066, pos([0.552, 1.402]), pos([0.552, 2.014]), 0.036, 0.039, 6, true)
      for (const profile of [skirt, cap]) {
        for (let j = 1; j < profile.length; j++) {
          k.rod('metal', 0x597c6a, pos(profile[j - 1]), pos(profile[j]), 0.022, 0.021, 4, true)
        }
      }
    }
    k.lod(level)
  }
  k.cyl('gold', brass, x, top + 3.095 * r, z, 0.076 * r, 0.714 * r, 0.044 * r, 7)
  k.blob('gold', brass, x, top + 3.211 * r, z, 0.144 * r, 0.157 * r, 0.144 * r, 8)
  k.cyl('gold', brass, x, top + 3.559 * r, z, 0.057 * r, 0.32 * r, 0, 7)
}

// A loose fan bounds the fragments that can hold water. Its UVs give a
// continuous radial distance. The actual outline is cut by the wet shader
// across the mortar, without a raised rim or individual polygons for drops.
function puddle(k: Kit, x: number, y: number, z: number, r: number, chart: Color) {
  const phase = k.random() * turn,
    a = k.random() * turn,
    c = Math.cos(a),
    s = Math.sin(a)
  const width = r * (0.36 + k.random() * 0.314)
  const center: Vec = [x, y + 0.0024, z]
  k.rain.push({ x, y, z, c, s, r, width })
  const lobes = Array.from({ length: 6 }, () => (k.random() - 0.5) * 0.26)
  const rim = Array.from({ length: 31 }, (_, i) => {
    const t = (turn * i) / 31
    const lobe = (i * lobes.length) / 31
    const j = Math.floor(lobe)
    const radius =
      0.91 +
      0.096 * Math.sin(t * 5 + phase) +
      0.098 * Math.sin(3 * t - phase) +
      lobes[j] * (1 - lobe + j) +
      lobes[(j + 1) % lobes.length] * (lobe - j) +
      0.066 * k.random()
    const radial = [1.32 * Math.cos(t), 1.32 * Math.sin(t)]
    const u = radial[0] * r * radius,
      v = radial[1] * width * radius
    const p: Vec = [x + c * u - s * v, center[1], z + s * u + c * v]
    return { p, radial }
  })
  for (let i = 0; i < rim.length; i++) {
    const next = rim[(i + 1) % rim.length]
    k.tri('wet', chart, center, next.p, rim[i].p, [0, 0, ...next.radial, ...rim[i].radial])
  }
}

function coping(k: Kit, f: Elevation, span: number, y: number, future: boolean) {
  const { point, block } = f
  const level = k.lodLevel
  block('wall', future ? 0xacc5c8 : 0xc9ae8c, 0, y - 0.084, -0.082, span, 0.197, 0.224)
  block('metal', iron, 0, y - 0.019, -0.216, span, 0.046, 0.054)
  k.lod(Math.max(1, level))
  const n = Math.max(2, Math.round(span / 0.886))
  const du = span / n
  for (let i = 0; i < n; i++) {
    const u = du * (i + 0.5) - span * 0.5
    const p = u - du * 0.5 + 0.005,
      q = u + du * 0.5 - 0.005
    const a = point(p, y + 0.018, 0.025),
      b = point(q, y + 0.018, 0.025),
      c = point(q, y + 0.018, -0.192),
      d = point(p, y + 0.018, -0.192)
    const tint = k.tint(future ? 0xb7d8d5 : 0xb6a489, 0.89 + 0.107 * Math.sin(i * 7) + k.random() * 0.131)
    const v = (i % 3) * 0.045 + 0.012
    k.tri('palazzo', tint, a, b, c, [0.004, v, 0.004, v + 0.126, 0.062, v + 0.126])
    k.tri('palazzo', tint, a, c, d, [0.004, v, 0.062, v + 0.126, 0.062, v])
  }
  const X = span * 0.5 - 1.026
  // A flush cast-iron drain sits below the drip line.
  k.panel('metal', ink, ...point(X, y + 0.008, -0.356), 0.451, 0.205, -pi * 0.5, f.yaw)
  for (let i = -4; i <= 4; i++)
    k.panel('metal', 0x887863, ...point(X + i * 0.046, y + 0.013, -0.356), 0.021, 0.197, -pi * 0.5, f.yaw)
  k.lod(level)
}

export function roof(k: Kit, r: Deck, future: boolean) {
  const { x, y, z, w, d } = r
  const level = k.lodLevel
  facade(k, x, y - 0.095, z, w, d, pick(k, plaster), true, future)
  const mat: Paint =
    r.surface === 'wood'
      ? 'plank'
      : r.surface === 'leaf'
        ? 'grass'
        : r.surface === 'metal'
          ? 'verdigris'
          : 'stone'
  const market = r.id === 'market'
  // In 2126 broad, cool slate-coloured slabs replace the old warm pavers.
  // Keep the stone relief and use its exact scale for the film of rain.
  const slate = future && mat === 'stone'
  const tint = slate
    ? k.tint(market ? 0xa6d0f0 : 0x99ccf5, 1.39)
    : market
      ? k.tint(0xd0dce1, 1.34)
      : mat === 'grass'
        ? 0x94c77d
        : 0xf8eade
  const tile = slate ? 3.48 : market ? 3.29 : scaleOf(mat)
  masonry(k, mat, tint, x, y - 0.112, z, w, 0.224, d, tile)
  for (const [a, b] of normals) {
    const f = elevation(k, x + a * w * 0.5, z + b * d * 0.5, a, b)
    const span = b ? w : d - 0.493
    if (span > 0.61) coping(k, f, span, y, future)
    if (market) {
      const width = b ? w - 0.492 : d - 1.94
      f.block('paving', future ? 0x8db7bd : 0xf3d9b6, 0, y - 0.011, -0.608, width, 0.028, 0.723)
      f.block('metal', 0xab8753, 0, y - 0.009, -0.98, width, 0.026, 0.027)
      if (future) {
        f.block('metal', 0x246767, 0, y - 0.22, 0.117, span, 0.189, 0.089)
        f.block('metal', brass, 0, y - 0.299, 0.151, span, 0.025, 0.052)
        const bays = 7
        for (let i = 0; i < bays; i++) {
          const u = ((i + 0.5) / bays - 0.5) * span
          f.flat('light', 0x8cfff3, u, y - 0.205, 0.164, span / bays - 0.18, 0.024)
          f.block('metal', brass, u - (span / bays) * 0.5, y - 0.21, 0.153, 0.056, 0.135, 0.034)
        }
      }
    }
  }
  k.lod(Math.max(2, level))
  const margin = market ? 1.15 : 0.43
  const room = Math.min(w, d) * 0.5 - margin
  if (room > 0.41 && mat !== 'grass') {
    // Match masonry()'s +Y face. Store its UV offset and signed tile size
    // in the otherwise unused tint. Only stone has a positive relief map.
    const chart = new Color(
      (w * 0.5 - x + x * 0.127 + z * 0.051) / tile,
      (d * 0.5 + z + (y - 0.112) * 0.109) / tile,
      mat === 'stone' ? tile : -tile,
    )
    const count = Math.max(1, Math.min(5, Math.round((w * d) / 36)))
    for (let i = 0; i < count; i++) {
      const radius = Math.min(0.58 + k.random() * 0.595, room * 0.416)
      const pad = margin + radius * 1.52
      const X = x + (k.random() - 0.5) * (w - 2 * pad),
        Z = z + (k.random() - 0.5) * (d - 2 * pad)
      puddle(k, X, y, Z, radius, chart)
    }
  }
  if (mat === 'grass') groundCover(k, x, y, z, w, d)
  else if (future)
    for (let i = 0; i < 11; i++) {
      const edge = i % 4,
        sign = edge < 2 ? 1 : -1
      const position = i % (mat === 'stone' ? 3 : 2)
      const X = x + (position === 0 ? sign * (w * 0.5 - 0.41) : (k.random() - 0.5) * (w - 0.65))
      const Z = z + (position === 1 ? sign * (d * 0.5 - 0.43) : (k.random() - 0.5) * (d - 0.65))
      grass(k, X, y, Z, 0.481, 0.376, 13)
    }
  k.lod(level)
}
