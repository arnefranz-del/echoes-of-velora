import type { Block, Deck, Plan } from '../world/plan'
import type { City } from './city'
import { type Kit, type Vec, pi, turn } from './kit'
import { brass, clock, facade, ink, iron, teal, trim } from './architecture'
import { flower, grass, groundCover, ivy, spray } from './garden'

const cherry = 0xb24732,
  linen = 0xffe6b5

/** Cut each scallop from the same strip as the top. The shallow bow
 * between rods stays within two centimetres of the physical surface. */
function awning(k: Kit, d: Deck, future: boolean) {
  const { x, y, z, w, id } = d
  const front = id.endsWith('valance')
  const nx = front ? 0 : Math.sign(x),
    nz = front ? -1 : 0
  const span = front ? w : d.d,
    depth = front ? d.d : w
  const count = 2 * Math.round(span / 0.83) + 1
  const stripe = span / count
  const dye = front
    ? future
      ? 0x578a6d
      : 0xb46a1f
    : x < 0
      ? future
        ? 0x9a5d53
        : cherry
      : future
        ? 0x428e83
        : teal
  const pt = (u: number, v: number, h: number): Vec => [
    x + nz * u + nx * (v - depth / 2),
    y + h,
    z - nx * u + nz * (v - depth / 2),
  ]
  k.box('plank', 0x633f25, x, y - 0.09, z, w, 0.108, d.d)
  for (let i = 0; i < count; i++) {
    const color = k.tint(i % 2 ? linen : dye, 0.93 + k.random() * 0.13)
    const U = stripe * i - span / 2
    for (let j = 0; j < 4; j++) {
      const t = j / 4,
        u = U + t * stripe,
        v = u + stripe / 4
      const bow = (t: number) => -0.014 * Math.sin(pi * t)
      const a = pt(u, 0, bow(t)),
        b = pt(u, depth, bow(t))
      const c = pt(v, depth, bow(t + 0.25)),
        e = pt(v, 0, bow(t + 0.25))
      k.tri('fabric', color, a, b, c)
      k.tri('fabric', color, a, c, e)
      const end = (t: number, h = 0) =>
        pt(U + t * stripe, depth + 0.02 + h * 0.2, -0.139 - stripe * 0.295 * Math.sin(pi * t) + h)
      const p = end(t),
        q = end(t + 0.25)
      k.tri('fabric', color, b, p, q)
      k.tri('fabric', color, b, q, c)
      k.lod(2)
      const seam = i % 2 ? dye : linen
      k.tri('fabric', seam, p, q, end(t, 0.012))
      k.tri('fabric', seam, q, end(t + 0.25, 0.012), end(t, 0.012))
      k.lod(0)
    }
    if (i % 2 === 0) {
      k.lod(1)
      for (const sign of [-1, 1]) {
        const seam = U + stripe * (0.5 + sign * 0.371)
        k.rod('fabric', 0xffd18c, pt(seam, 0, -0.004), pt(seam, depth, -0.004), 0.006, 0.006, 4, true)
      }
      k.lod(0)
    }
  }
  for (const v of [0.048, depth - 0.058])
    k.rod('metal', iron, pt(-span / 2, v, -0.017), pt(span / 2, v, -0.017), 0.038)
  const ties = Math.ceil(span / 1.94)
  for (let i = 0; i <= ties; i++) {
    const u = (span - 0.123) * (i / ties - 0.5)
    k.rod('metal', ink, pt(u, 0, -1.23), pt(u, depth - 0.13, -0.09), 0.042, 0.055, 6)
    k.rod('metal', iron, pt(u, 0, -0.14), pt(u, depth, -0.14), 0.052, 0.046, 6)
    k.lod(1)
    k.cyl('gold', brass, ...pt(u, depth - 0.058, 0.017), 0.038, 0.023, 0.03, 8)
    if (future && i % 2) ivy(k, ...pt(u, depth + 0.058, -0.035), 0.81 + k.random() * 0.68, nx)
    k.lod(0)
  }
}

function ramp(k: Kit, d: Deck) {
  const { x, y, z, w, riseZ } = d
  const len = Math.hypot(d.d, riseZ),
    angle = -Math.atan2(riseZ, d.d)
  const point = (t: number, u: number, h: number): Vec => [
    x + u,
    y + riseZ * (t - 0.5) + h,
    z + d.d * (t - 0.5),
  ]
  k.box('plank', 0x734728, x, y - 0.16, z, w, 0.14, len, angle)
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9
    k.box(
      'plank',
      k.tint(0xe5bb8b, 0.87 + k.random() * 0.19),
      ...point(t, 0, -0.061),
      w,
      0.11,
      len / 9 - 0.011,
      angle,
    )
    k.lod(2)
    for (const sign of [-1, 1])
      k.cyl('metal', ink, ...point(t, sign * (w / 2 - 0.155), 0.002), 0.021, 0.012, 0.018, 6)
    k.lod(0)
  }
  for (const s of [-1, 1]) {
    k.box('metal', iron, x + s * (w / 2 - 0.045), y - 0.092, z, 0.095, 0.223, len, angle)
    k.rod(
      'gold',
      brass,
      point(0, s * (w / 2 - 0.041), 0.032),
      point(1, s * (w / 2 - 0.041), 0.032),
      0.018,
      0.018,
      6,
    )
  }
}

// A wall-mounted deck has knee braces and a drip rail. The larger roofs
// have a masonry stair tower below them instead of floating above the city.
function balcony(k: Kit, d: Deck, future: boolean) {
  const { x, y, z, w, id, surface } = d
  const metal = surface === 'metal'
  const material = metal
    ? 'verdigris'
    : surface === 'stone'
      ? 'paving'
      : surface === 'leaf'
        ? 'grass'
        : 'plank'
  const tint = metal ? 0xffebce : surface === 'wood' ? 0xd5ad84 : surface === 'leaf' ? 0xb2c67b : 0xf0dcbe
  const tower = [
    'detour-boatyard',
    'detour-lantern',
    'detour-tea',
    'detour-orangery',
    'detour-dial',
    'detour-peal',
  ].includes(id)
  if (tower) facade(k, x, y - 0.17, z, w - 0.18, d.d - 0.18, trim, false, future)
  k.box(material, tint, x, y - 0.086, z, w, 0.172, d.d)
  k.box('metal', iron, x, y - 0.19, z, w - 0.008, 0.067, d.d - 0.008)
  if (id === 'detour-catflap') return
  const edge = surface === 'stone' ? trim : metal ? brass : 0x89562b
  for (const s of [-1, 1]) {
    k.box('metal', edge, x + s * (w / 2 - 0.037), y - 0.054, z, 0.066, 0.129, d.d)
    k.box('metal', edge, x, y - 0.052, z + s * (d.d / 2 - 0.037), w - 0.133, 0.125, 0.066)
  }
  if (metal) {
    const n = Math.round(w / 0.61)
    for (let i = 1; i < n; i++)
      k.box('metal', 0x735f46, x + w * (i / n - 0.5), y + 0.008, z, 0.027, 0.025, d.d - 0.12)
  }
  if (!tower && !id.includes('porch')) {
    const against =
      id === 'detour-study' ||
      id === 'detour-cooper' ||
      id === 'detour-wharf' ||
      id === 'detour-lens' ||
      id === 'detour-counter'
    const side = Math.sign(x) * (against ? 1 : -1)
    const n = Math.ceil(d.d / 2.39)
    for (let i = 0; i <= n; i++) {
      const Z = z + (d.d - 0.243) * (i / n - 0.5)
      k.rod(
        'metal',
        iron,
        [x + side * w * 0.49, y - 1.96, Z],
        [x - side * w * 0.477, y - 0.19, Z],
        0.092,
        0.071,
        5,
      )
      k.box('plank', 0x86552e, x, y - 0.232, Z, w, 0.16, 0.151)
    }
  }
  k.lod(1)
  if (surface === 'leaf') groundCover(k, x, y, z, w, d.d)
  if (future || surface === 'leaf') {
    for (let i = 0; i < 3; i++) {
      const X = x + (w - 0.46) * (i / 2 - 0.5),
        Z = z + (d.d - 0.36) * 0.5
      grass(k, X, y, Z, 0.411, 0.2, 12)
      if (i !== 1 && !id.endsWith('walk')) ivy(k, X, y, Z + 0.21, 0.45 + k.random() * 1.34)
    }
  }
  k.lod(0)
}

function furniture(k: Kit, b: Block, future: boolean) {
  const { x, y, z, w, h, d, tag } = b
  const top = y + h,
    radius = w / 2
  k.shade(x, y, z, w + 0.66, d + 0.66)
  if (tag === 'detour-cask') {
    const oak = future ? 0x93704c : 0xb9793d
    k.cyl('plank', oak, x, y + h * 0.25, z, radius * 0.837, h / 2, radius, 15)
    k.cyl('plank', oak, x, y + h * 0.75, z, radius, h / 2, radius * 0.837, 15)
    for (const f of [0.084, 0.286, 0.73, 0.915]) {
      const r = radius * (1.027 - 0.327 * Math.abs(f - 0.5))
      k.cyl('metal', iron, x, y + f * h, z, r, 0.049, r, 15)
    }
    k.lod(2)
    k.ring('metal', ink, x, top, z, radius * 0.82, 0.017, -pi / 2, 0, 15)
    k.cyl('plank', 0x77411e, x + 0.114, top + 0.003, z, 0.051, 0.028)
    k.lod(0)
  } else if (tag === 'detour-bitts') {
    k.box('metal', iron, x, y + 0.049, z, w, 0.098, d)
    for (const sign of [-1, 1]) {
      const X = x + sign * 0.244
      k.cyl('metal', teal, X, y + 0.253, z, 0.143, 0.393, 0.138, 12)
      k.cyl('metal', brass, X, top - 0.037, z, 0.182, 0.074, 0.183, 12)
      k.lod(1)
      for (let j = 0; j < 3; j++) {
        const Y = y + 0.142 + j * 0.058
        k.ring('fabric', 0xc09158, X, Y, z, 0.164, 0.03, -pi / 2, 0, 12)
        k.rod(
          'fabric',
          linen,
          [X, Y, z + sign * 0.162],
          [x - sign * 0.244, Y + 0.027, z + sign * 0.162],
          0.029,
          0.029,
          6,
        )
      }
      k.lod(0)
    }
  } else if (tag === 'detour-pot') {
    k.blob('metal', teal, x, y + 0.116, z, 0.139, 0.111, 0.126, 12)
    k.cyl('gold', brass, x, top - 0.035, z, 0.083, 0.022, 0.062, 12)
    k.cyl('metal', brass, x, top - 0.014, z, 0.017, 0.028, 0.023, 8)
    k.rod('metal', teal, [x + 0.098, y + 0.104, z], [x + 0.207, y + 0.202, z], 0.052, 0.021)
    k.ring('metal', brass, x - 0.139, y + 0.124, z, 0.064, 0.016, 0, 0, 14)
  } else if (tag === 'detour-desk' || tag === 'detour-table') {
    for (const a of [-1, 1])
      for (const c of [-1, 1])
        k.box('plank', 0x7f4c2b, x + a * (w / 2 - 0.117), y + h / 2, z + c * (d / 2 - 0.09), 0.092, h, 0.086)
    k.box('plank', 0xab6636, x, top - 0.138, z, w - 0.09, 0.18, d - 0.11)
    k.box('plank', 0xc18a55, x, top - 0.037, z, w, 0.074, d)
    k.lod(1)
    if (tag === 'detour-table') {
      k.box('linen', 0xffffff, x, top + 0.005, z, 1.08, 0.012, 0.821)
      for (const sign of [-1, 1]) {
        k.box('linen', 0xffffff, x, top - 0.084, z + sign * 0.412, 1.08, 0.18, 0.011)
        const X = x + 0.231 + sign * 0.064,
          Z = z + sign * 0.182
        k.cyl('metal', linen, X, top + 0.021, Z, 0.098, 0.018, 0.111, 12)
        k.cyl('metal', linen, X, top + 0.081, Z, 0.048, 0.104, 0.073, 12)
        k.cyl('metal', 0x6a3720, X, top + 0.133, Z, 0.063, 0.002, 0.063, 12)
        k.ring('metal', brass, X + 0.069, top + 0.089, Z, 0.032, 0.009, 0, 0, 10)
      }
      k.lod(0)
      return
    }
    k.box('fabric', teal, x, top + 0.008, z, 1.27, 0.015, d - 0.086)
    for (let i = 0; i < 4; i++) {
      const a = i * 0.115 - 0.179
      k.box('wall', k.tint(trim, 2.1), x - 0.21, top + 0.018 + 0.003 * i, z, 0.51, 0.004, 0.39, 0, a)
    }
    k.rod('metal', brass, [x + 0.039, top + 0.045, z + 0.263], [x + 0.434, top + 0.045, z + 0.05], 0.019)
    k.panel('mural', trim, x - 0.217, top + 0.033, z, 0.32, 0.32, -pi / 2, 0.163)
    k.lod(0)
  } else if (tag === 'detour-trough') {
    k.box('wall', 0xba7756, x, y + h / 2, z, w, h, d)
    k.box('wall', trim, x, top - 0.048, z, w + 0.058, 0.079, d + 0.058)
    k.box('plank', 0x443928, x, top - 0.014, z, w - 0.11, 0.043, d - 0.093)
    k.lod(1)
    for (let i = 0; i < 9; i++) {
      const X = x + w * 0.42 * (i / 4 - 1),
        Z = z + (k.random() - 0.5) * d * 0.57
      spray(k, X, top + 0.104, Z, 0.256 + k.random() * 0.12, 18)
      flower(k, X, top, Z, 0.31 + k.random() * 0.267, i % 2 ? 0xffae9d : 0xffde8a)
      if (future && i % 3 === 0) ivy(k, X, top + 0.02, z + d / 2, 1.13)
    }
    k.lod(0)
  }
}

/** Enamel set into the floor, with twelve tapering rays. No standing
 * brass projects above the landing plane. */
function rose(k: Kit, x: number, y: number, z: number, r: number, future: boolean) {
  k.cyl('metal', future ? 0x355553 : 0x344354, x, y + 0.006, z, r, 0.012, r, 48)
  k.ring('gold', brass, x, y + 0.012, z, r, 0.018, -pi / 2, 0, 48)
  k.lod(1)
  for (const s of [0.21, 0.8, 0.95]) k.ring('metal', 0xeaac5f, x, y + 0.013, z, r * s, 0.008, -pi / 2, 0, 48)
  const point = (a: number, s: number, h = 0.016): Vec => [
    x + Math.sin(a) * r * s,
    y + h,
    z + Math.cos(a) * r * s,
  ]
  for (let i = 0; i < 24; i++) {
    const a = (turn * i) / 24
    const base = point(a, 0.103),
      tip = point(a, i % 2 ? 0.492 : i % 6 ? 0.77 : 0.91)
    k.tri('metal', i % 2 ? 0x87a9a0 : 0xf0c083, base, tip, point(a + 0.1, 0.306))
    k.tri('metal', i % 2 ? 0x466469 : 0xbc6c3e, base, point(a - 0.1, 0.306), tip)
    if (i % 6) k.cyl('gold', brass, ...point(a, 0.876), i % 2 ? 0.013 : 0.026, 0.008, undefined, 6)
  }
  k.lod(0)
}

// All axes are local to the outward normal of the opening. The transoms
// are high enough for a low view to look straight down the gallery.
function shutters(k: Kit, x: number, z: number, side: number, future: boolean) {
  const c = Math.cos(side),
    s = Math.sin(side)
  const point = (u: number, h: number, off: number): Vec => [x + u * c + s * off, h, z - u * s + c * off]
  const wood = future ? 0x8aac9c : 0x5f8679
  k.box('plank', 0x513a2a, ...point(0, 2.1, 0.033), 1.71, 2.28, 0.058, 0, side)
  k.panel('window', future ? 0x608890 : 0x684d34, ...point(0, 2.1, 0.07), 1.57, 2.09, 0, side)
  // Lamplight spills through the lower panes. Muntins stay in silhouette.
  if (side === 0 || z === 5) {
    const glow = future ? 0x6daaa3 : 0xf29a4f
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 0.395
      const light = i === 1 || i === 2 ? 0.84 : 0.38
      k.panel('light', k.tint(glow, light), ...point(u, 1.58, 0.076), 0.37, 1, 0, side)
      k.panel('light', k.tint(glow, light * 0.28), ...point(u, 2.351, 0.076), 0.37, 0.48, 0, side)
    }
  }
  for (const sign of [-1, 1]) {
    k.box('wall', trim, ...point(0, 2.1 + sign * 1.1, 0.069), 2.02, 0.135, 0.253, 0, side)
    k.box('plank', wood, ...point(sign * 1.053, 2.1, 0.076), 0.435, 2.051, 0.093, 0, side)
    k.box('plank', 0xcb9e51, ...point(sign * 0.398, 2.1, 0.087), 0.044, 2.06, 0.038, 0, side)
    k.lod(2)
    for (let i = 0; i < 15; i++)
      k.box(
        'plank',
        0x78a193,
        ...point(sign * 1.053, 1.207 + i * 0.126, 0.124),
        0.341,
        0.086,
        0.041,
        0.237,
        side,
      )
    k.lod(0)
  }
  for (let j = -1; j < 2; j++)
    k.box('plank', 0x8c542d, ...point(0, 2.1 + j * 0.528, 0.086), 1.63, 0.057, 0.048, 0, side)
  k.box('plank', 0x8c542d, ...point(0, 2.1, 0.09), 0.066, 2.16, 0.048, 0, side)
  k.lod(1)
  k.box('wall', 0xcd7558, ...point(0, 0.962, 0.123), 1.31, 0.217, 0.29, 0, side)
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 0.229
    spray(k, ...point(u, 1.128, 0.22), 0.244, 18)
    if (i % 2) flower(k, ...point(u, 1.039, 0.212), 0.355 + i * 0.047, i % 3 ? 0xff8c71 : 0xffdd95)
  }
  if (future)
    for (const u of [-1.32, -1.11, 1.21]) ivy(k, ...point(u, 4.52, 0.236), 0.71 + k.random() * 2.58, side)
  k.lod(0)
}

function porch(k: Kit, future: boolean) {
  // The workshop floor is above the first row of windows. Tie the
  // cantilevered walks into that masonry, including the back step.
  facade(k, 0, -0.23, 5, 8.29, 10.22, trim, false, future)
  k.box('wall', trim, 0, -0.195, 5, 8.331, 0.366, 10.321)
  for (let i = -3; i <= 3; i++) {
    k.rod('metal', iron, [i * 1.73, -3.17, 10.11], [i * 1.73, -0.623, 13.43], 0.112, 0.082, 6)
    k.box('plank', 0x744124, i * 1.73, -0.674, 11.86, 0.14, 0.168, 3.54)
  }
  k.box('wall', trim, 0, 4.614, 10.258, 8.32, 0.26, 0.182)
  for (const sign of [-1, 1]) {
    for (const z of [1.73, 5, 8.27]) shutters(k, 4.181 * sign, z, (sign * pi) / 2, future)
    shutters(k, 2.554 * sign, 10.18, 0, future)
    k.box('wall', trim, sign * 3.958, 2.226, 10.212, 0.271, 4.607, 0.183)
    k.box('plank', 0x71472e, sign * 0.753, 0.389, 10.212, 0.155, 1.643, 0.159)
    k.box('metal', brass, sign * 0.686, 0.392, 10.303, 0.024, 1.643, 0.025)
    k.box('wall', trim, sign * 0.785, -0.263, 10.223, 0.195, 0.283, 0.235)
    k.box('metal', teal, sign * 0.774, 1.206, 10.269, 0.19, 0.12, 0.161)
  }
  k.box('plank', 0x724022, 0, 1.272, 10.242, 1.557, 0.129, 0.114)
  const fan = (t: number): Vec => [0.762 * Math.cos(t), 1.298 + 0.536 * Math.sin(t), 10.267]
  const center: Vec = [0, 1.298, 10.267]
  for (let i = 0; i < 12; i++) {
    const a = fan((i * pi) / 12),
      b = fan(((i + 1) * pi) / 12)
    k.tri('window', i % 2 ? 0x4a8689 : 0xecab52, center, a, b)
    k.rod('metal', brass, center, a, 0.013, 0.019, 5, true)
    k.rod('metal', iron, a, b, 0.069)
  }
  clock(k, 0, 2.919, 10.239, 0.735)
  rose(k, 0, -0.42, 12.197, 1.25, future)
  k.lod(1)
  for (const sign of [-1, 1]) {
    // A soft halo of amber glass beside the brass lintel.
    const x = sign * 1.06
    k.rod('metal', ink, [x, 1.603, 10.175], [x, 1.603, 10.557], 0.032)
    k.cyl('metal', teal, x, 1.489, 10.475, 0.172, 0.136, 0.072, 8)
    k.cyl('light', future ? 0xffefb5 : 0xffcb71, x, 1.263, 10.475, 0.093, 0.321, 0.136, 8)
    k.cyl('metal', brass, x, 1.086, 10.475, 0.098, 0.065, 0.114, 8)
    for (let i = 0; i < 4; i++) {
      const c = Math.cos(((i + 0.5) * pi) / 2),
        s = Math.sin(((i + 0.5) * pi) / 2)
      k.rod(
        'metal',
        ink,
        [x + 0.094 * c, 1.108, 10.475 + 0.094 * s],
        [x + 0.141 * c, 1.429, 10.475 + 0.141 * s],
        0.013,
        0.013,
        4,
      )
    }
    k.cyl('metal', brass, x, 1.428, 10.475, 0.147, 0.024, 0.154, 8)
    k.blob('gold', brass, x, 1.032, 10.475, 0.036, 0.052, 0.036)
    for (let i = -1; i <= 1; i++) {
      k.box('metal', iron, sign * 6.86, -0.391, 6.53 + i * 3.22, 0.122, 0.149, 3.26)
      if (future) ivy(k, sign * 6.954, -0.331, 6.17 + i * 3.04, 1.34, 1)
    }
  }
  k.lod(0)
}

function lot(z: number) {
  return z > 0 ? 'porch' : z > -20 ? 'workshop' : z > -53 ? 'market' : z > -95 ? 'garden' : 'spire'
}

export function drawDetours(city: City, plan: Plan, future: boolean) {
  const decks = plan.decks.filter((d) => d.id.startsWith('detour-'))
  const props = plan.blocks.filter((b) => b.tag.startsWith('detour-'))
  for (const group of ['porch', 'workshop', 'market', 'garden', 'spire']) {
    const runs = decks.filter((d) => lot(d.z) === group)
    city.make(
      'detours-' + group,
      (k) => {
        for (const d of runs) {
          // The threshold cuts the physics floor into three rectangles.
          // Lay a single run of paving beneath it, including the compass.
          if (d.id.endsWith('porch')) {
            if (d.id === 'detour-west-porch') balcony(k, { ...d, x: 0, w: d.w - 2 * d.x }, future)
          } else if (d.riseZ) ramp(k, d)
          else if (/(awning|valance|shade|flowers)$/.test(d.id)) awning(k, d, future)
          else balcony(k, d, future)
        }
        for (const b of props) if (lot(b.z) === group) furniture(k, b, future)
        if (group === 'porch') porch(k, future)
        if (group === 'spire') rose(k, -5.14, 5.08, -103.7, 1.44, future)
      },
      runs.map((d) => d.id).join(),
    )
  }
}
