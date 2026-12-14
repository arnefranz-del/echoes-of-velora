import { clothesline } from './linen'
import { Kit, pi, turn, type Vec } from './kit'
import { iron, brass, ink, trim, teal, cedar, solar, pick, cap, tower, lamp } from './architecture'
import { plantPots } from '../world/planters'
import { flower, ivy, grass, tree, spray, planter, treeBed, railingBox } from './garden'
import type { Block } from '../world/plan'
import { living, has, type Save } from '../core/types'

function produce(k: Kit, x: number, y: number, z: number, r: number, kind: number) {
  const count = 3
  const color = [0xbd3d21, 0xc0ad4a, 0x793d47, 0xdf861c, 0x797d30][kind % 5]
  k.box('plank', 0xc49c73, x, y + 0.05, z, r * 6, 0.141, r * 5)
  for (const i of [-1, 1]) {
    k.box('plank', 0xab7961, x, y + 0.14, z + i * r * 2.52, r * 6, 0.14, 0.026)
    k.box('plank', 0xb9865e, x + r * 3 * i, y + 0.14, z, 0.026, 0.13, r * 5.49)
  }
  for (let i = 0; i < count * count + 3; i++) {
    const X = x + ((i % 3) - 1) * r * 1.846 + k.random() * 0.033
    const Z = z + ((((i / 3) | 0) % 3) - 1) * r * 1.49 + (i > 8 ? r : 0) + k.random() * 0.037
    const Y = y + 0.174 + k.random() * 0.03 + (i > 8 ? r * 1.31 : 0)
    k.blob('plain', k.tint(color, 0.7 + k.random() * 0.64), X, Y, Z, r * 0.93, r, r * 0.94, 6)
    if (i % 3)
      k.rod(
        'leaf',
        0x444c29,
        [X, Y + r * 0.94, Z],
        [X + 0.028, Y + r * 1.27, Z - 0.014],
        0.009,
        0.005,
        4,
        true,
      )
  }
}
export function festoon(k: Kit, a: Vec, b: Vec, sag: number, n: number, future: boolean, pennants = false) {
  k.cable('metal', ink, a, b, sag, 0.013, n)
  for (let i = 1; i < n; i++) {
    const f = i / n,
      x = a[0] + (b[0] - a[0]) * f,
      y = a[1] + (b[1] - a[1]) * f - sag * 4 * f * (1 - f),
      z = a[2] + (b[2] - a[2]) * f
    const dx = (b[0] - a[0]) / (3 * n),
      dz = (b[2] - a[2]) / (3 * n)
    if (pennants && i % 2) {
      const col = pick(
        k,
        future ? [0x73987c, 0xd18e4b, 0x5e9f9e, 0xedd293] : [0xb65436, 0x9f4b39, 0xdcbf89, 0x3c6560],
      )
      k.tri(
        'pennant',
        col,
        [x - dx, y - 0.025, z - dz],
        [x + dx, y - 0.025, z + dz],
        [x - 0.048, y - 0.43 - k.random() * 0.17, z + 0.1],
      )
    } else {
      k.cyl('iron', ink, x, y - 0.091, z, 0.028, 0.182, 0.014, 5)
      k.blob('light', future ? 0xffebb2 : k.tint(0xffcf78, 2.1), x, y - 0.204, z, 0.061, 0.084, 0.061, 6)
    }
  }
}
function stall(k: Kit, b: Block, future: boolean) {
  const { x, y, z, w, d } = b
  const color = x < -2 ? 0xa03424 : x > 0 ? 0x2d6969 : 0xb78a31
  k.box('plank', 0x804d36, x, y + 0.38, z, w - 0.47, 0.74, d - 0.37)
  k.box('plank', 0xc99564, x, y + 0.761, z, w - 0.11, 0.111, d - 0.14)
  for (const sign of [-1, 1]) {
    const X = x + sign * (w * 0.5 - 0.124)
    for (const s of [-1, 1]) {
      k.box('plank', 0x91512e, X, y + 1.27, z + s * d * 0.38, 0.116, 2.54, 0.116)
      k.box('iron', ink, X, y + 0.09, z + s * d * 0.38, 0.14, 0.18, 0.14)
      k.rod(
        'plank',
        cedar,
        [X, y + 1.8, z + s * d * 0.38],
        [X - sign * 0.446, y + 2.18, z + s * d * 0.38],
        0.047,
        0.048,
        5,
      )
    }
    k.box('plank', 0x89512d, x, y + 2.21, z + sign * d * 0.39, w, 0.132, 0.148)
  }
  const peak = y + 2.89
  const awning = (u: number, v: number): Vec => [
    x + u * (w + 0.44),
    peak - 0.514 * v - 0.127 * Math.sin(v * pi),
    z - 0.96 + v * 2.15,
  ]
  k.box('iron', ink, x, peak - 0.019, z - 0.96, w + 0.44, 0.081, 0.069)
  for (let i = 0; i < 13; i++) {
    const l = i / 13 - 0.5,
      r = (i + 1) / 13 - 0.5,
      dx = (w + 0.44) / 13
    const stripe = i % 2 ? 0xffdfae : future ? 0x508078 : color
    for (let j = 0; j < 4; j++) {
      const a = awning(l, j / 4),
        c = awning(r, j / 4),
        d = awning(r, (j + 1) / 4),
        b = awning(l, (j + 1) / 4)
      k.tri('fabric', stripe, a, c, d)
      k.tri('fabric', stripe, a, d, b)
    }
    const [X, Y, Z] = awning((r + l) / 2, 1)
    k.box('fabric', stripe, X, Y - 0.073, Z, dx, 0.152, 0.02)
    k.blob('fabric', stripe, X, Y - 0.149, Z, dx * 0.499, 0.102, 0.018, 8)
  }
  const sign = x > 0 ? 'bakery' : x > -2 ? 'market' : future ? 'glasshouse' : 'groceries'
  k.box('plank', 0x513122, x, y + 1.87, z - 0.53, 2.26, 0.62, 0.066)
  k.panel(sign, 0xffffff, x, y + 1.87, z - 0.488, 2.2, 0.55, 0)
  k.lod(1)
  for (let i = 0; i < 4; i++) {
    const X = x + (i / 3 - 0.5) * (w - 0.98)
    if (!future && x > 0) {
      for (let j = 0; j < 4; j++) {
        const Z = z + 0.24 + (j - 2) * 0.24
        k.blob(
          'plain',
          j % 2 ? 0xd89843 : 0xd9a160,
          X,
          y + 0.92,
          Z,
          0.27,
          0.11,
          0.104,
          10,
          0.045,
          0.02 * j,
          -0.05,
        )
        for (const delta of [-0.118, 0, 0.118])
          k.blob(
            'plain',
            0xf3da97,
            X + delta,
            y + 1.02 - Math.abs(delta) * 0.122,
            Z,
            0.014,
            0.009,
            0.061,
            6,
            0,
            -0.367,
          )
      }
    } else if (!future) produce(k, X, y + 0.83, z + 0.27, 0.101, i + (x < 0 ? 2 : 0))
    else {
      planter(k, X, y + 0.81, z + 0.28, 0.24, i % 3 !== 0)
      if (i % 3 === 0)
        for (let f = 0; f < 6; f++)
          flower(
            k,
            X + k.random() * 0.21 - 0.1,
            y + 1.11,
            z + 0.19 + k.random() * 0.18,
            0.28 + k.random() * 0.34,
            pick(k, [0xffd99b, 0xef9471, 0x9871af]),
          )
    }
  }
  k.shade(x, y, z, w * 1.45, d * 1.67)
  for (let i = 0; i < 8; i++) {
    const X = x - w * 0.39 + w * 0.112 * i
    k.box(
      'plank',
      k.tint(0xb78b5f, 0.92 + k.random() * 0.24),
      X,
      y + 0.37,
      z + d * 0.425,
      w * 0.107,
      0.684,
      0.07,
    )
  }
  if (future) for (const sign of [-1, 1]) ivy(k, x + sign * w * 0.42, y + 2.41, z + 1.18, 1.67)
  k.lod(0)
}

export function bazaar(k: Kit, blocks: Block[], future: boolean) {
  for (const b of blocks.filter((b) => b.tag === 'stall')) stall(k, b, future)
  for (const s of [-1, 1]) {
    const x = s * 5.6
    k.cyl('metal', ink, x, 2.44, -27.42, 0.067, 4.14, 0.046, 8)
    k.blob('gold', brass, x, 4.56, -27.42, 0.11, 0.142, 0.11)
  }
  festoon(k, [-5.6, 4.47, -27.42], [5.6, 4.47, -27.42], 0.834, 20, future, true)
  festoon(k, [-5.6, 4.4, -27.42], [-4.8, 5.08, -30.83], 0.41, 6, future)
  festoon(k, [5.6, 4.38, -27.42], [15.11, 4.85, -34.58], 1.26, 16, future)
  if (future) {
    tree(k, -3.34, 0.36, -33, 5.26, false, true)
    k.lod(1)
    spray(k, 2.91, 0.54, -34.3, 1.4, 64)
    for (let i = 0; i < 3; i++) ivy(k, -4.59 + 0.42 * i, 3.98, -29.86, 2.45 + i * 0.41)
    k.lod(0)
  }
  // Old market entrance leading to the greenhouses.
  for (const x of [15.11, 20.88]) {
    k.cyl('wall', 0xf3dcaa, x, 3.24, -34.58, 0.246, 3.21, 0.223, 12)
    for (const y of [1.73, 2, 4.55, 4.83]) k.cyl('wall', trim, x, y, -34.58, 0.373, 0.21, 0.343, 8)
  }
  k.box('copper', teal, 18, 4.95, -34.58, 6.53, 0.39, 0.87)
  k.box('copper', iron, 18, 5.18, -34.58, 6.85, 0.154, 1.09)
  k.box('copper', 0x916241, 18, 4.62, -34.57, 3.51, 0.94, 0.33)
  for (const sign of [-1, 1])
    k.panel('market', 0xffffff, 18, 4.62, -34.57 + sign * 0.172, 3.42, 0.855, 0, sign < 0 ? pi : 0)
  festoon(k, [15.11, 4.78, -34.47], [20.88, 4.78, -34.47], 1.44, 12, future)
  for (const i of [-1, 1]) {
    k.box('plank', 0x623e27, 20.49 + i * 0.64, 2.033, -30.39, 0.11, 0.788, 3.24)
    k.box('plank', 0x623e27, 20.49, 2.033, -30.39 + i * 1.565, 1.17, 0.788, 0.11)
  }
  k.box('plank', 0x49301c, 20.49, 3.686, -30.39, 1.446, 0.234, 3.247)
  // The desk wraps around the attendant rather than cutting through his belt.
  for (const [from, to] of [
    [-31.995, -31.112],
    [-30.354, -28.785],
  ])
    k.box('plank', 0x8c583d, 20.49, 2.426, (from + to) / 2, 1.485, 0.094, to - from)
  for (const [from, to] of [
    [19.7475, 20.08],
    [20.57, 21.2325],
  ])
    k.box('plank', 0x8c583d, (from + to) / 2, 2.426, -30.733, to - from, 0.094, 0.758)
  // Light passes through the side windows onto an actual booth interior.
  for (const side of [-1, 1]) k.box('plank', 0x513627, 20.49, 3.02, -30.39 + side * 1.516, 1.42, 1.158, 0.23)
  k.lod(1)
  for (const i of [-1, 1]) {
    const m = 20.49 + 0.46 * i
    for (const z of [-29.384, -31.214]) {
      k.rod('bronze', brass, [m, 3.601, z], [m, 3.381, z], 0.014)
      k.cyl('bronze', 0xb77132, m, 3.364, z, 0.121, 0.113, 0.034, 14)
      k.blob('light', k.tint(0xffbf6d, 2.74), m, 3.293, z, 0.061, 0.071, 0.061, 10)
    }
    for (const j of [-1, 0, 1]) {
      k.box('plank', 0x572d19, 20.49 + 0.22 * i, 2.637, -31.573 + j * 0.16, 0.271, 0.302, 0.154)
      k.box('metal', iron, 20.49 + 0.361 * i, 2.655, -31.573 + j * 0.16, 0.021, 0.081, 0.093)
      k.blob('gold', brass, 20.49 + 0.382 * i, 2.657, -31.573 + j * 0.16, 0.014, 0.014, 0.016, 7)
    }
  }
  for (const i of [-1, 1]) {
    k.box('plank', 0x966441, 20.49 + 0.286 * i, 2.515, -30.064, 0.153, 0.102, 0.41)
    k.box('iron', ink, 20.49 + 0.255 * i, 2.526, -30.064, 0.121, 0.114, 0.331)
    k.panel('fare', 0xffffff, 20.49 + 0.311 * i, 2.59, -30.064, 0.39, 0.116, -pi * 0.37, -pi * 0.5 * i)
  }
  k.box('plank', 0x754028, 20.49, 2.79, -29.322, 0.355, 0.67, 0.523)
  for (const i of [-1, 1]) {
    k.panel('dial', 0xffe6c1, 20.49 + 0.185 * i, 2.949, -29.322, 0.304, 0.304, 0, i * pi * 0.5)
    for (const j of [0, 1, 2])
      k.panel('fare', 0xffffff, 20.49 + 0.185 * i, 2.543 + 0.091 * j, -29.322, 0.38, 0.077, 0, i * pi * 0.5)
  }
  k.lod(0)
  for (const i of [-1, 1]) {
    if (i > 0) k.panel('glass', 0x9ebfb3, 21.204, 3.018, -30.39, 2.724, 1.111, 0, pi / 2)
    else {
      // The west sash slides up above the agent's cap. Keep the counter
      // clear for a ticket to pass through, even at the lowest detail.
      for (const [from, to] of [
        [-31.752, -31.13],
        [-30.02, -29.028],
      ]) {
        const mid = (from + to) / 2
        k.panel('glass', 0x9ebfb3, 19.776, 3.018, mid, to - from, 1.111, 0, -pi / 2)
        k.box('plank', 0x844a33, 19.74, 3.33, mid, 0.061, 0.041, to - from)
      }
      k.box('plank', 0x80552f, 19.735, 3.521, -30.575, 0.067, 0.08, 1.11)
      k.box('bronze', brass, 19.687, 3.518, -30.575, 0.035, 0.043, 0.221)
      k.panel('fare', 0xffffff, 19.946, 2.476, -30.885, 0.279, 0.148, -pi / 2, -pi / 2)
    }
    k.box('plank', 0x5b2e17, 20.49 + i * 0.71, 3.019, -31.813, 0.077, 1.143, 0.223)
    k.box('plank', 0x5b2e17, 20.49 + i * 0.71, 3.019, -28.967, 0.077, 1.143, 0.223)
    for (let j = -1; j < 2; j++)
      k.box(
        'plank',
        0x80552f,
        20.49 + i * 0.745,
        3.04,
        i < 0 && !j ? -30.02 : -30.39 + 0.74 * j,
        0.067,
        1.176,
        0.068,
      )
  }
  cap(k, 20.49, 3.82, -30.39, 1.78, 3.71, 0.69, future ? 2 : 1, false)
  k.lod(1)
  for (const i of [-1, 1]) {
    const X = 20.49 + i * 0.75
    k.box('plank', 0x351e15, X, 2.411, -30.39, 0.246, 0.112, 3.12)
    k.box('bronze', brass, X, 2.454, -30.39, 0.251, 0.022, 3.12)
    k.box('iron', ink, X, 1.687, -30.39, 0.11, 0.128, 3.34)
    for (const z of [-31.96, -28.82]) {
      k.box('plank', 0x66381f, X, 2.737, z, 0.126, 2.274, 0.137)
      k.box('bronze', brass, X, 3.64, z, 0.171, 0.098, 0.161)
    }
    for (const y of [1.874, 2.257, 3.33, 3.58])
      if (i > 0 || y !== 3.33) k.box('plank', 0x844a33, X, y, -30.39, 0.061, 0.041, 3.06)
    for (let j = 0; j < 20; j++) k.box('plank', 0x654130, X, 2.076, -31.823 + j * 0.151, 0.036, 0.386, 0.034)
    k.box('bronze', brass, 20.49 + i * 0.774, 2.048, -30.39, 0.025, 0.363, 1.462)
    k.panel('tickets', 0xffffff, 20.49 + i * 0.79, 2.048, -30.39, 1.441, 0.348, 0, (i * pi) / 2)
    k.rod('bronze', brass, [20.49 + i * 0.75, 3.491, -31.184], [20.49 + i * 0.75, 3.491, -31.697], 0.009)
    k.panel('fare', 0xffffff, 20.49 + i * 0.756, 3.397, -31.443, 0.451, 0.125, 0, (i * pi) / 2)
    const Z = -30.39 + i * 1.643
    k.box('plank', 0x3c241b, 20.49, 2.66, Z, 0.982, 2.017, 0.043)
    k.box('window', 0x28484a, 20.49, 3.043, Z + i * 0.038, 0.871, 1.011, 0.033)
    for (let j = -1; j < 2; j++)
      k.box('plank', 0x80552f, 20.49 + j * 0.21, 3.04, Z + i * 0.061, 0.031, 1.017, 0.037)
    k.box('plank', 0x80552f, 20.49, 3.31, Z + i * 0.061, 0.899, 0.027, 0.039)
    k.panel('tickets', 0xffffff, 20.49, 2.19, Z + i * 0.052, 0.832, 0.208, 0, i > 0 ? 0 : pi)
    k.blob('gold', brass, 20.84, 2.429, Z + i * 0.065, 0.046, 0.048, 0.044)
  }
  k.lod(0)
  if (future) {
    for (const x of [15.41, 20.21]) ivy(k, x, 4.97, -34.08, 1.95)
    k.lod(1)
    planter(k, ...plantPots.booth)
  }
}
export function swallowLoft(k: Kit, s: Save) {
  const future = living(s)
  tower(k, -20.55, 1.36, -4.23, 1.03, 4.27)
  const x = -21.51,
    y = 1.36,
    z = -9.41
  k.cyl('brick', 0xfce7d7, x, y + 0.34, z, 0.411, 0.68, 0.358, 10)
  k.cyl('wall', trim, x, y + 0.69, z, 0.481, 0.143, 0.481, 10)
  k.cyl('gold', brass, x, y + 0.91, z, 0.196, 0.48, 0.123, 10)
  k.cyl('metal', iron, x, y + 1.59, z, 0.055, 2.02, 0.04)
  k.ring('copper', brass, x, y + 2.23, z, 0.78, 0.024)
  for (const i of [-1, 1]) {
    k.rod('metal', iron, [x + i * 0.78, y + 2.23, z], [x - i * 0.78, y + 2.23, z], 0.017)
    k.rod('metal', iron, [x, y + 2.23, z + i * 0.78], [x, y + 2.23, z - i * 0.78], 0.017)
  }
  const a = (s.vane * pi) / 2
  const point = (u: number, h: number, lift = 0): Vec => [
    x + Math.sin(a) * u + Math.cos(a) * lift,
    y + h,
    z - Math.cos(a) * u + Math.sin(a) * lift,
  ]
  k.rod('gold', brass, point(-0.95, 2.61), point(0.96, 2.61), 0.043, 0.038)
  k.tri('fabric', 0xe8a43f, point(0.68, 2.86), point(1.13, 2.61), point(0.68, 2.37))
  for (let i = 0; i < 6; i++)
    k.tri(
      'fabric',
      i % 2 ? 0xd2833e : 0xf4c26c,
      point(-0.45, 2.61),
      point(-0.96, 2.29 + 0.111 * i),
      point(-0.96, 2.41 + 0.111 * i),
    )
  k.blob('gold', 0xf4c97b, x, y + 2.72, z, 0.116, 0.147, 0.116)
  for (let i = 0; i < 6; i++) {
    const t = (turn * i) / 6
    k.box('gold', brass, x + Math.cos(t) * 0.32, y + 0.81, z + Math.sin(t) * 0.32, 0.11, 0.085, 0.082, 0, -t)
  }
  k.ring('gold', brass, x, y + 0.094, z, 0.64, 0.035)
  if (has(s, 'vane')) k.ring('light', 0xffcf79, x, y + 0.101, z, 0.62, 0.015)
  if (future) {
    tree(k, -20.61, 1.36, -2.36, 5.65, false, true)
    treeBed(k, [-20.61, 1.36, -2.36], 0.47)
    for (let j = 0; j < 5; j++) ivy(k, -21.54 + k.random() * 2, 4.7, -5.27, 2 + k.random())
  }
  // A number of roosts tucked into the eaves.
  k.lod(1)
  for (let i = 0; i < 3; i++) {
    k.box('plank', 0x623d2a, -21.21 + i * 0.634, 3.15, -5.4, 0.51, 0.51, 0.416)
    k.box('copper', iron, -21.21 + i * 0.634, 3.48, -5.4, 0.62, 0.109, 0.57, 0.14)
    k.rod(
      'plain',
      0x110e0d,
      [-21.21 + i * 0.634, 3.21, -5.56],
      [-21.21 + i * 0.634, 3.21, -5.615],
      0.102,
      0.102,
      10,
    )
  }
  for (let i = 0; i < 5; i++) {
    const X = -23.95 + i * 0.28
    k.rod('iron', iron, [X, 4.19, -2.63], [X - 0.63, 3.69, -2.64], 0.012)
  }
  for (const i of [-1, 1]) {
    k.cyl('metal', ink, -23.53 + i * 0.78, 2.74, -2.61, 0.043, 2.77, 0.043)
    k.rod('iron', ink, [-24.31, 4.11, -2.61], [-22.75, 4.11, -2.61], 0.043)
  }
}
export function laundry(k: Kit, future: boolean) {
  k.cyl('plank', 0xbb8b59, 20.85, 2.12, -3.11, 0.88, 2.38, 0.88, 18)
  for (const y of [1.24, 2.89, 3.31]) k.cyl('iron', iron, 20.85, y, -3.11, 0.918, 0.087, 0.918, 18)
  k.cyl('bronze', future ? 0x55ab9e : 0x9b5631, 20.85, 3.72, -3.11, 1.1, 0.77, 0.15, 28)
  k.shade(20.85, 0.95, -3.11, 3.4, 3.4)
  k.lod(1)
  for (let i = 0; i < 32; i++) {
    const a = (turn * i) / 32
    const at = (d: number, h: number): Vec => [20.85 + Math.sin(a) * d, h, -3.11 + Math.cos(a) * d]
    k.box('plank', i % 3 === 0 ? 0x74503a : 0x614128, ...at(0.883, 2.119), 0.021, 2.37, 0.024, 0, a)
    for (const h of [1.24, 2.89, 3.31]) k.blob('iron', 0x88614c, ...at(0.923, h), 0.019, 0.019, 0.019, 6)
    if (i % 2 === 0) k.rod('bronze', 0xc5854f, at(1.091, 3.344), at(0.133, 4.114), 0.016, 0.009, 5, true)
  }
  for (const h of [1.034, 1.172, 1.966, 2.799, 3.11, 3.33])
    k.cyl('metal', iron, 20.85, h, -3.11, 0.911, 0.031, 0.913, 32)
  k.cyl('metal', iron, 20.85, 4.194, -3.11, 0.131, 0.246, 0.129, 12)
  k.dome('bronze', brass, 20.85, 4.328, -3.11, 0.187, 0.134, 14)
  k.ring('bronze', 0xac7a49, 20.85, 3.329, -3.11, 1.081, 0.04, -pi / 2, 0, 32)
  k.box('bronze', 0xa8864d, 20.85, 2.325, -4.075, 1.16, 0.31, 0.11)
  k.panel('waterworks', 0xbbc3c2, 20.85, 2.325, -4.134, 1.134, 0.277, 0, pi)
  for (const x of [20.39, 21.31]) k.rod('iron', iron, [x, 2.325, -4.076], [x, 2.325, -3.81], 0.024)
  const X = 20.145,
    Z = -3.745
  k.cyl('gold', brass, X, 2.037, Z, 0.044, 1.88, 0.047, 12)
  for (let i = 0; i < 25; i++) {
    const x = X - 0.092,
      z = Z - 0.057
    k.box('plank', 0xffdca2, x, 1.457 + i * 0.053, z, 0.091, 0.012, 0.014, 0, 0.85)
  }
  for (const h of [1.213, 1.39, 1.85, 2.421, 2.818, 2.912]) {
    k.rod('copper', iron, [X, h, Z], [X + 0.241, h, Z + 0.243], 0.051)
    k.cyl('bronze', 0xc29161, X, h, Z, 0.069, 0.061, 0.066, 12)
  }
  k.rod('bronze', 0xa34529, [X, 1.389, Z], [X - 0.152, 1.389, Z - 0.157], 0.058, 0.061)
  k.ring('metal', 0x942514, X - 0.152, 1.389, Z - 0.157, 0.123, 0.016, 0, 0.785)
  for (let i = 0; i < 4; i++) {
    const c = Math.cos((i * pi) / 2) * 0.123,
      s = Math.sin((i * pi) / 2) * 0.123
    k.rod(
      'metal',
      0xb53620,
      [X - 0.152, 1.389, Z - 0.157],
      [X - 0.152 + 0.707 * c, 1.389 + s, Z - 0.157 - 0.707 * c],
      0.011,
    )
  }
  k.lod(0)
  const a: Vec = [15.74, 2.86, -3.78],
    b: Vec = [20.85, 3.12, -3.11]
  k.box('metal', ink, a[0], 2.08, a[2], 0.062, 1.63, 0.068)
  clothesline(k, a, b, 0.293, false)
  k.lod(1)
  if (future) {
    planter(k, ...plantPots.laundry)
    grass(k, 21, 0.961, -3, 1.32, 2.51, 128)
  }
}

// Irregular, flush pieces of old paving, worn back to the moss in places.
function steppingStone(k: Kit, x: number, y: number, z: number, w: number, d: number) {
  const outline: Vec[] = []
  for (const [u, v] of [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ]) {
    const cut = 0.075 + k.random() * 0.104
    const a: Vec = [x + u * (w * 0.5 - cut), y, z + v * d * 0.5],
      b: Vec = [x + u * w * 0.5, y, z + v * (d * 0.5 - cut * 0.74)]
    outline.push(...(u * v > 0 ? [a, b] : [b, a]))
  }
  const tint = k.tint(pick(k, [0xdbe0cb, 0xe5d0b1, 0xcacaba, 0xeddfc1]), 1.03 + k.random() * 0.425)
  const [a] = outline
  for (let i = 1; i < outline.length - 1; i++) {
    const b = outline[i],
      c = outline[i + 1]
    k.tri('stone', tint, a, b, c, [a[0] / 2, a[2] / 2, b[0] / 2, b[2] / 2, c[0] / 2, c[2] / 2])
  }
}

function hangingGarden(k: Kit) {
  const level = k.lodLevel,
    y = 2.92
  for (const X of [-22.25, -15.86]) tree(k, X, y, -52.44, 6.14, X < -20)
  // Set the large clay pot off-axis so it doesn't cover the cat when
  // looking back from the end of the walk.
  planter(k, ...plantPots.pergola)
  k.lod(1)
  for (const side of [-1, 1]) {
    const x = -19 + side * 5.5,
      a = side === 1 ? 0 : pi
    railingBox(k, [x, y, -55.97], a, 2.833, side === 1 ? 1 : 6)
    railingBox(k, [x, y, -49.94], a, 2.58, side === 1 ? 7 : 2)
    railingBox(k, [-19 + side * 3.642, y, -58], -pi / 2, 2.88, side === 1 ? 6 : 1)
  }
  // Leave the ticket's corner and the viaduct landing clear.
  for (let i = 0; i < 14; i++) {
    const z = -48.519 - i * 0.622,
      x = -19 + 0.272 * Math.sin(i * 0.394) + 0.11 * (k.random() - 0.5)
    const w = (i >= 11 ? 1.683 : 1.168) + k.random() * 0.23,
      d = 0.501 + k.random() * 0.066
    const cut = w * (0.437 + 0.134 * k.random())
    if (i % 3 === 0) steppingStone(k, x, y + 0.005, z, w, d)
    else {
      steppingStone(k, x + (cut - w) * 0.5, y + 0.005, z, cut - 0.028, d)
      steppingStone(k, x + cut * 0.5, y + 0.005, z, w - cut - 0.027, d - 0.021)
    }
    if (i < 11 && k.random() > 0.34) {
      k.lod(2)
      const side = k.random() > 0.5 ? 1 : -1
      grass(k, x + side * (w * 0.5 + 0.21), y, z, 0.38, 0.53, 5)
      k.lod(1)
    }
  }
  festoon(k, [-22.25, 6.13, -52.44], [-15.86, 6.21, -52.44], 1.09, 12, true)
  k.lod(level)
}

export function endOfLine(k: Kit, s: Save) {
  const future = living(s),
    saved = has(s, 'brake'),
    out = future && has(s, 'tram')
  const x = -20.1,
    z = -31.66,
    y = 1.8
  for (const sign of [-1, 1]) {
    k.box('iron', ink, -19, y + 0.027, z + sign * 0.676, 12, 0.061, 0.116)
    k.box('copper', 0xcaa174, -19, y + 0.061, z + sign * 0.676, 12, 0.016, 0.063)
  }
  for (let i = 0; i < 20; i++) k.box('plank', 0x92633d, -24.76 + i * 0.6, y + 0.009, z, 0.192, 0.042, 1.96)
  k.cyl('iron', ink, -15.6, 3.8, -30.46, 0.079, 4.03, 0.055)
  k.box('metal', iron, -15.6, 5.75, -31.12, 0.069, 0.083, 2.13)
  k.cable('metal', ink, [-15.6, 5.74, z], [-36.43, 6.14, z], 0.41, 0.016)
  if (!future || saved) {
    // The roofline and greened carriage use the same track gauge and teak body.
    const cream = future ? 0xdec99d : 0xf9dfaa
    const red = future ? 0x376b5d : 0x91251c
    k.box('iron', ink, x, y + 0.31, z, 5.81, 0.32, 1.85)
    for (const a of [-2.1, -1.47, 1.47, 2.1])
      for (const i of [-1, 1]) {
        const X = x + a
        k.rod('iron', 0x242629, [X, y + 0.31, z + 0.64 * i], [X, y + 0.31, z + 0.82 * i], 0.294, 0.294, 16)
        k.ring('metal', iron, X, y + 0.31, z + 0.827 * i, 0.209, 0.029, 0)
        k.rod('copper', brass, [X, y + 0.31, z + 0.79 * i], [X, y + 0.31, z + 0.867 * i], 0.082, 0.071, 11)
      }
    k.box('metal', red, x, y + 0.867, z, 6.28, 0.836, 2.13)
    k.box('wall', cream, x, y + 1.86, z, 6.301, 1.172, 2.142)
    for (const i of [-1, 1]) {
      const Z = z + i * 1.081
      for (const h of [0.59, 1.14, 1.33, 2.35]) {
        k.box(h === 1.33 ? 'copper' : 'gold', brass, x, y + h, Z, 6.36, 0.047, 0.045)
      }
      for (let j = 0; j < 7; j++) {
        const X = x - 2.58 + 0.86 * j
        k.box('plank', 0x744429, X, y + 1.857, Z, 0.737, 0.933, 0.066)
        k.box('window', 0x3a565a, X, y + 1.865, Z + 0.038 * i, 0.643, 0.851, 0.034)
        k.box('plank', 0xa87659, X, y + 2.043, Z + 0.056 * i, 0.677, 0.033, 0.031)
        if (j % 2 === 0) k.box('gold', brass, X, y + 1.434, Z + 0.067 * i, 0.71, 0.023, 0.037)
      }
      k.ring('gold', brass, x, y + 0.872, Z + 0.041 * i, 0.214, 0.022, 0)
      k.panel('terminus', 0xffffff, x + 0.011, y + 0.888, Z + 0.056 * i, 1.18, 0.295, 0, i === 1 ? 0 : pi)
      for (const j of [-1, 0, 1])
        k.box(
          'window',
          0x3a565a,
          x + i * 3.165,
          y + 1.88,
          z + j * 0.633,
          0.048,
          0.826,
          j === 0 ? 0.655 : 0.511,
        )
      k.rod('gold', brass, [x + i * 3.12, y + 0.973, z], [x + i * 3.322, y + 0.973, z], 0.174, 0.187, 14)
      k.blob('light', 0xffda8b, x + i * 3.327, y + 0.974, z, 0.067, 0.135, 0.135)
      k.box('iron', ink, x + i * 3.22, y + 0.542, z, 0.221, 0.153, 2.1)
    }
    k.box('metal', ink, x, y + 2.515, z, 6.58, 0.164, 2.31)
    k.box('metal', 0x939990, x, y + 2.639, z, 6.32, 0.154, 1.95)
    k.box('metal', iron, x, y + 2.76, z, 4.81, 0.17, 1.3)
    for (const j of [-1, 1])
      k.rod('metal', iron, [x + j * 1.19, y + 2.85, z], [x + j * 0.48, y + 3.89, z], 0.034)
    k.rod('copper', brass, [x - 0.56, y + 3.88, z], [x + 0.56, y + 3.88, z], 0.055)
    k.shade(x, y + 0.046, z, 8.35, 3.16)
    if (future) {
      k.lod(1)
      for (let i = 0; i < 16; i++) {
        const X = x + k.random() * 6
        ivy(k, X - 3, y + 2.61, z + (i % 2 ? 1 : -1) * 1.13, 0.46 + k.random() * 2)
      }
      for (let i = 0; i < 5; i++) spray(k, x + (i - 2) * 1.16, y + 2.89, z, 0.646, 48)
      k.lod(0)
    }
  } else {
    k.box('brick', 0x998360, x, y + 0.241, z, 6.29, 0.453, 2.03)
    k.box('wall', trim, x, y + 0.527, z, 6.61, 0.13, 2.27)
    for (let i = 0; i < 9; i++)
      spray(k, x - 2.47 + k.random() * 4.99, y + 0.67, z + k.random() - 0.5, 0.49, 34)
    grass(k, x, y + 0.597, z, 5.76, 1.59, 214)
    k.cyl('metal', iron, -19.1, 2.414, -30.5, 0.053, 1.229, 0.045, 10)
  }
  const X = -19.08,
    Y = y + 0.81,
    Z = -30.46
  if (future) {
    k.cyl('gold', 0xd3a559, X, Y + 0.16, Z, 0.187, 0.246, 0.047)
    k.blob('gold', brass, X, Y + 0.279, Z, 0.072, 0.052, 0.072)
    k.ring('gold', brass, X, Y + 0.066, Z, 0.19, 0.023)
    k.cyl('iron', ink, X, Y, Z, 0.018, 0.21, 0.019)
    k.blob('copper', brass, X, Y - 0.124, Z, 0.044, 0.048, 0.044)
  } else {
    const x = saved ? -18.18 : -19.1,
      z = saved ? -30.834 : -30.281
    k.box('plank', 0xd9a75b, x, 1.941, z, 0.424, 0.252, 0.248, 0, 0, -0.418)
    k.ring('gold', brass, x - 0.258, 1.965, z, 0.115, 0.019, 0)
  }
  if (out) hangingGarden(k)
}
