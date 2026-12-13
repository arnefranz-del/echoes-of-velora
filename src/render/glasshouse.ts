import { has, living, type Save } from '../core/types'
import { Kit, pi, turn, type Vec } from './kit'
import { brass, ink, iron, teal, trim, cap, solar, lamp } from './architecture'
import { flower, grass, ivy, planter, spray, tree } from './garden'
import type { Block } from '../world/plan'
import { festoon } from './market'

function arch(
  k: Kit,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  len: number,
  div: number,
  ribs: number,
  closed: boolean,
  future: boolean,
) {
  const paint = future ? 0x30675c : 0x374940
  const arc = (i: number, j: number): Vec => [
    x - r * Math.cos((pi * i) / div),
    y + h * Math.sin((pi * i) / div),
    z - len * 0.5 + (len * j) / ribs,
  ]
  for (let i = 0; i < div; i++) {
    const p = arc(i, 0),
      q = arc(i + 1, 0),
      a = arc(i + 1, ribs),
      b = arc(i, ribs)
    const tint = i % 2 ? 0xa2c8ce : 0xb8e0d8
    if (!future || i % 5 !== 1) {
      k.tri('glass', tint, p, q, a)
      k.tri('glass', tint, p, a, b)
    }
    k.rod('metal', paint, p, b, 0.037, 0.037, 5, true)
    for (let j = 0; j <= ribs; j++) {
      const gauge = j === 0 || j === ribs || j % 3 === 0 ? 0.077 : 0.042
      k.rod('metal', paint, arc(i, j), arc(i + 1, j), gauge, gauge, 6, true)
    }
    if (closed)
      for (const j of [0, ribs]) {
        const A = arc(i, j),
          B = arc(i + 1, j)
        k.tri('glass', tint, A, B, [x, y, A[2]])
        if (i % 2 === 0) k.rod('metal', paint, A, [x, y, A[2]], 0.036, 0.036, 5)
      }
  }
  if (closed) {
    k.lod(1)
    for (const sign of [-1, 1]) {
      const Z = z + sign * len * 0.5
      k.ring('copper', brass, x, y + 0.77, Z + sign * 0.058, 0.83, 0.052, 0)
      k.ring('metal', ink, x, y + 0.77, Z + sign * 0.061, 0.664, 0.033, 0)
      const mount: Vec = [x, y + 0.77, Z + sign * 0.065]
      for (let i = 0; i < 16; i++) {
        const a = (pi * i) / 8
        k.rod(
          'metal',
          i % 2 ? brass : ink,
          mount,
          [x + 0.65 * Math.sin(a), y + 0.77 + 0.65 * Math.cos(a), mount[2]],
          0.017,
          0.017,
          5,
          true,
        )
      }
    }
    k.lod(0)
  }
}
function beds(k: Kit, b: Block, future: boolean) {
  const { x, y, z, w, d } = b
  const alongX = w > d
  const L = Math.max(w, d)
  const foot = y + 0.656
  k.box('brick', 0x946951, x, y + 0.315, z, w, 0.638, d)
  k.box('wall', 0xe8c99a, x, y + 0.615, z, w + 0.095, 0.123, d + 0.087)
  k.box('plank', 0x34281a, x, y + 0.678, z, w - 0.19, 0.06, d - 0.19)
  const count = Math.floor(L / 0.516)
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count - 0.5
    const X = x + (alongX ? f * w : (k.random() - 0.5) * 0.81),
      Z = z + (alongX ? 0 : f * d)
    spray(k, X, foot + 0.26, Z, (alongX ? 0.386 : 0.564) + k.random() * 0.088, 20)
    k.lod(2)
    const species = (i + (z < -75 ? 1 : 0)) % 4
    const tone = [0xf1a064, 0xffeded, 0xffacb7, 0xda9acf][species]
    for (let j = 0; j < 4; j++)
      flower(
        k,
        X + (k.random() - 0.5) * 0.34,
        foot + 0.134,
        Z + (k.random() - 0.5) * 0.347,
        0.436 + k.random() * 0.58,
        tone,
      )
    if (i % 4 === 0) {
      const X0 = X + 0.278,
        Z0 = Z + 0.227
      k.rod('plank', 0x955734, [X0, foot, Z0], [X0, foot + 0.63, Z0], 0.016, 0.016, 4)
      k.box('wall', trim, X0, foot + 0.61, Z0, 0.206, 0.122, 0.014, -0.286)
    }
    k.lod(0)
  }
  if (future && !alongX) {
    tree(k, x, foot, z - 0.09 * L, 3.051 + k.random() * 1.416, false, true)
    k.lod(1)
    ivy(k, x + (x > 36 ? -1 : 1) * 0.84, foot + 0.17, z + 0.2, 0.93, x > 36 ? 1 : 0)
    k.lod(0)
  }
}
function shell(k: Kit, future: boolean, blocks: Block[]) {
  const y = 3.24,
    h = 3.39,
    H = y + h
  const frame = future ? 0x30675c : 0x374940
  arch(k, 36, H, -74, 5.977, 3.78, 14.93, 18, 10, true, future)
  for (const i of [-1, 1]) {
    const X = 36 + i * 5.96,
      Z = -74 + i * 7.451
    k.box('metal', frame, X, H, -74, 0.16, 0.28, 15.163)
    k.box('metal', frame, 36, H, Z, 12.25, 0.27, 0.15)
    k.box('wall', 0xe8c494, 36, y + 0.387, Z, 12.04, 0.768, 0.213)
    k.box('glass', 0xadcfc6, 36, y + 2.013, Z, 11.89, 2.61, 0.043)
    for (let j = 0; j <= 10; j++) {
      const x = 30.06 + j * 1.188,
        z = -81.45 + j * 1.49
      const door = i < 0 && j >= 5 && j < 7
      k.box('metal', frame, x, y + h * 0.5, Z, 0.075, h, 0.111)
      if (i > 0 || j !== 6) {
        k.box('metal', frame, X, y + h * 0.5, z, 0.126, h, 0.082)
        if (j % 2 === 0) k.cyl('copper', 0x436458, X, y + 0.31, z, 0.14, 0.62, 0.107, 9)
      }
      if (j === 10 || door) continue
      k.box('wall', 0xc6a778, X, y + 0.38, z + 0.745, 0.231, 0.78, 1.493)
      k.box('glass', 0x98bfbf, X, y + 2.024, z + 0.745, 0.038, 2.64, 1.49)
    }
    for (const j of [-1, 1])
      k.rod('metal', frame, [36 + 5.8 * j, H - 0.03, Z], [36 + 4.57 * j, H - 1.11, Z], 0.058)
    if (i > 0) {
      k.box('wall', trim, X, y + 0.73, -74, 0.267, 0.151, 15.166)
      k.box('metal', frame, X, y + 2.28, -74, 0.091, 0.052, 14.91)
    }
    if (future) {
      for (let j = 0; j < 7; j++) {
        const z = -81.13 + j * 2.35
        ivy(k, X - i * 0.16, H, z, 0.684 + k.random() * 2.68)
        spray(k, X, H, z, 0.45, 21)
      }
    }
  }
  k.rod('copper', teal, [36, H + 3.81, -81.52], [36, H + 3.81, -66.48], 0.098, 0.1, 8)
  for (const z of [-81.5, -66.5]) {
    k.cyl('gold', brass, 36, H + 4.13, z, 0.131, 0.72, 0.034, 7)
    k.blob('gold', brass, 36, H + 4.57, z, 0.108, 0.146, 0.114, 8)
  }
  k.box('metal', ink, 30.01, 6.53, -72.6, 0.096, 0.771, 3.01)
  for (const i of [-1, 1])
    k.panel('glasshouse', 0xffffff, 30.01 + i * 0.054, 6.53, -72.6, 2.96, 0.74, 0, pi * 0.5 * i)
  for (const b of blocks) if (b.tag === 'beds' || b.tag === 'pots') beds(k, b, future)
  // The chute leaves a cat-sized opening underneath. There is no puzzle prompt here.
  k.box('plank', 0x896348, 36, 3.868, -75.31, 1.19, 0.115, 0.764)
  k.box('metal', teal, 36, 4.031, -75.31, 1.17, 0.239, 0.624)
  for (const x of [35.512, 36.488]) k.box('plank', 0xd1a677, x, 3.53, -75.31, 0.085, 0.58, 0.762)
  for (const x of [35.61, 35.88, 36.184, 36.396])
    flower(k, x, 4.124, -75.21, 0.354 + k.random() * 0.27, 0xeb917f)
  for (const x of [33.92, 38.08]) {
    k.rod('metal', ink, [x, 6.72, -81.44], [x, 6.72, -66.56], 0.03)
    for (let j = 0; j < 6; j++) {
      const z = -80.37 + j * 2.39,
        y = 5.32 + k.random() * 0.69
      for (const a of [-1, 1]) k.rod('iron', ink, [x, 6.72, z], [x + 0.233 * a, y, z], 0.007, 0.007, 4, true)
      k.cyl('plain', 0x884022, x, y - 0.11, z, 0.154, 0.247, 0.249, 10)
      spray(k, x, y + 0.109, z, 0.383, 22)
      if (j % 2 === 0) ivy(k, x, y, z + 0.23, 0.87)
    }
  }
  festoon(k, [30.19, 6.61, -78.86], [41.81, 6.57, -78.86], 1.29, 17, future)
  // A copper rail in the floor leads through the scented opening to the prism.
  for (const x of [35.52, 36.48]) k.box('copper', brass, x, 3.252, -74.18, 0.043, 0.018, 7.84)
  for (const x of [31.96, 34.41, 37.66, 40.11]) {
    k.box('metal', frame, x, H, -74, 0.07, 0.07, 15.09)
  }
}
export function crystal(k: Kit, x: number, y: number, z: number, size: number) {
  const a: Vec = [x, y + size * 1.56, z],
    b: Vec = [x, y - size * 0.89, z]
  for (let i = 0; i < 6; i++) {
    const angle = (i * pi) / 3
    const p = (u: number): Vec => [x + Math.cos(u) * size, y, z + Math.sin(u) * size]
    const col = [0x86cce1, 0xffdf98, 0xb0f9f2, 0x699cbc, 0xfc9989, 0xc0adf1][i]
    k.tri('frost', col, p(angle), a, p(angle + pi / 3))
    k.tri('frost', col, p(angle), p(angle + pi / 3), b)
    k.rod('light', 0xccffff, p(angle), a, 0.009, 0.002, 4, true)
  }
}
export function glasshouse(k: Kit, s: Save, blocks: Block[]) {
  const future = living(s)
  shell(k, future, blocks)
  k.cyl('wall', trim, 36, 3.418, -78.02, 0.715, 0.36, 0.611, 19)
  k.cyl('verdigris', 0xf3ddcc, 36, 3.795, -78.02, 0.466, 0.555, 0.267, 15)
  k.cyl('metal', iron, 36, 4.14, -78.02, 0.361, 0.196, 0.69, 22)
  k.ring('gold', brass, 36, 4.243, -78.02, 0.663, 0.049)
  k.panel('mural', 0xf3dba7, 36, 4.245, -78.02, 0.833, 0.833)
  k.ring('gold', brass, 36, 4.453, -78.17, 0.51, 0.027, pi * 0.22, 0.37)
  k.shade(36, 3.24, -78.02, 2.69, 2.69)
}
export function grove(k: Kit, future: boolean) {
  // Pergola above the first water crossing. The raised west return is a second way out.
  arch(k, 18, 4.72, -73.72, 5.09, 3.19, 7.63, 12, 6, false, future)
  for (const i of [-1, 1]) {
    const X = 18 + i * 5
    for (const z of [-77.54, -69.93]) {
      k.cyl('metal', iron, X, 3.16, z, 0.126, 3.09, 0.091, 10)
      for (const y of [1.804, 4.415, 4.704]) k.cyl('copper', brass, X, y, z, 0.189, 0.27, 0.178, 8)
    }
    k.box('metal', iron, X, 4.73, -73.72, 0.218, 0.204, 7.92)
    if (future) {
      for (let i = 0; i < 8; i++) {
        const Z = -77.21 + k.random() * 7.07
        spray(k, X, 4.83, Z, 0.67, 51)
        ivy(k, X - i * 0.01, 4.83, Z, 0.592 + k.random() * 1.47)
      }
    }
  }
  if (future)
    for (let i = 0; i < 8; i++) {
      const x = 14.534 + i * 1.01
      const y = 4.72 + 3.19 * Math.sqrt(1 - ((x - 18) / 5.09) ** 2)
      ivy(k, x, y, -69.916, 0.756 + k.random() * 1.18)
    }
  // Dovecote.
  const x = -4.32,
    z = -74.7,
    y = 1.64
  k.cyl('brick', 0xf4d597, x, y + 0.621, z, 0.731, 1.248, 0.642, 12)
  k.box('plank', 0x633825, x, y + 1.79, z, 1.31, 1.26, 1.16)
  for (const sign of [-1, 1])
    for (const j of [0, 1]) {
      k.box('plank', 0xbd8749, x, y + 1.187 + j * 0.61, z + sign * 0.49, 1.47, 0.07, 0.91)
      for (const i of [-1, 1]) {
        const X = x + i * 0.31
        k.rod(
          'plain',
          0x140e0d,
          [X, y + 1.489 + j * 0.61, z + sign * 0.562],
          [X, y + 1.488 + j * 0.61, z + sign * 0.601],
          0.143,
          0.142,
          12,
        )
      }
    }
  cap(k, x, y + 2.392, z, 1.44, 1.4, 0.74, 2, false)
  for (let i = 0; i < 8; i++)
    k.ring(
      'plank',
      0xce9161,
      x,
      y + 0.76 + i * 0.032,
      z + 0.663,
      0.231 + 0.147 * k.random(),
      0.033,
      -pi / 2 - 0.117,
      k.random() * 0.82,
      12,
    )
  if (future) for (const i of [-1, 1]) ivy(k, x + i * 0.629, y + 2.371, z + 0.592, 1.497)
  k.shade(x, y, z, 2.532, 2.7)
  tree(k, -5.87, 1.64, -68.37, 5.43, false, !future)
  tree(k, -18.67, 3.28, -72.82, 6.54, !future)
  for (const X of [-19.94, -14.13]) {
    for (const Z of [-75.2, -79.79]) {
      k.cyl('plank', 0xb4875b, X, 4.954, Z, 0.105, 3.42, 0.091, 8)
    }
    k.box('plank', 0x967649, X, 6.64, -77.51, 0.21, 0.21, 5.55)
  }
  for (let i = 0; i < 10; i++) {
    const Z = -79.96 + i * 0.545
    k.box('plank', 0xad7d55, -17, 6.757, Z, 6.48, 0.168, 0.143)
    if (future) {
      spray(k, -17.07 + k.random() * 4 - 2, 6.804, Z, 0.744, 44)
      ivy(k, -19.94, 6.83, Z, 2.27)
    }
  }
}

export function optical(k: Kit, s: Save) {
  const future = living(s),
    active = has(s, 'light') && future
  if (!future && !has(s, 'prism')) crystal(k, 36, 4.413, -78.02, 0.148)
  if (has(s, 'cached') && (!future || !has(s, 'retrieved'))) crystal(k, -4.32, 2.638, -74.037, 0.134)
  // The collector is mounted in a real fork, with a triangular socket for the stone.
  const x = 4.61,
    z = -86.34,
    y = 3.54
  k.cyl('brick', 0xefd5b3, x, y + 0.347, z, 0.546, 0.701, 0.432, 14)
  k.cyl('metal', iron, x, y + 0.743, z, 0.552, 0.179, 0.517, 18)
  k.cyl('copper', brass, x, y + 0.88, z, 0.422, 0.098, 0.422, 18)
  k.cyl('metal', teal, x, y + 0.945, z, 0.342, 0.065, 0.336, 14)
  for (const i of [-1, 1]) {
    const X = x + 0.796 * i
    k.rod('metal', iron, [x + i * 0.267, y + 0.79, z], [X, y + 1.273, z], 0.085, 0.054)
    k.rod('metal', iron, [X, y + 1.273, z], [X, y + 1.86, z], 0.054, 0.051)
    k.blob('gold', brass, X, y + 1.86, z, 0.123, 0.123, 0.123)
  }
  const Y = y + 1.86
  k.ring('copper', brass, x, Y, z, 0.719, 0.072, 0, 0, 46)
  k.ring('metal', iron, x, Y, z, 0.646, 0.028, 0, 0, 46)
  k.ring('copper', brass, x, Y, z, 0.62, 0.034, 0.256, 0.451, 34)
  k.blob('glass', 0xa2e6ef, x, Y, z, 0.654, 0.647, 0.18, 22)
  k.ring('gold', brass, x, Y, z + 0.194, 0.178, 0.028, 0, 0, 3)
  if (active) {
    crystal(k, x, Y, z + 0.189, 0.169)
    k.ring('light', 0xffdea1, x, Y, z, 0.724, 0.022, 0)
    for (const i of [-1, 0, 1]) {
      const tint = [0xa09dff, 0x93f1c8, 0xffcb76][i + 1]
      k.rod('glow', tint, [x, Y, z], [7 + i * 0.624, y + 0.084, -88.9], 0.009, 0.044, 6, true)
    }
  }
  k.shade(x, y, z, 2.08, 2)
  k.cyl('iron', ink, 10.43, 5.245, -86.69, 0.176, 3.54, 0.114)
  k.blob('copper', brass, 10.43, 7.034, -86.69, 0.194, 0.239, 0.194)
  festoon(k, [10.43, 6.874, -86.69], [4.61, 6.13, -86.34], 0.68, 12, future)
  if (future && !active)
    for (let i = 0; i < 10; i++) {
      const sign = i % 2 ? 1 : -1
      const X = 7 + sign * (1.09 + 0.36 * Math.sin(i)),
        Y = 3.328 + 0.18 * i,
        Z = -89.5 - i * 0.762
      k.box('frost', 0x426884, X, Y, Z, 1.52, 0.164, 0.692, 0.1, 0.036, sign * 1.19)
      k.box('copper', brass, X, Y, Z, 1.64, 0.204, 0.059, 0.1, 0.036, sign * 1.19)
    }
  if (future)
    for (let i = 0; i < 6; i++) ivy(k, 10.43 + Math.cos(i) * 0.27, 6.81 - i * 0.22, -86.72 + 0.1 * i, 0.73)
}
