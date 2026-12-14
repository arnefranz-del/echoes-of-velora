import { brass, ink } from './architecture'
import { flower, ivy, planter } from './garden'
import { pi, turn, type Kit, type Vec } from './kit'

/** Enamel medallion. Both generations of the shop kept the same mark. */
function counterSign(k: Kit, x: number, y: number, z: number) {
  const cat = 0xffdd94
  k.rod('metal', brass, [x, y, z - 0.045], [x, y, z], 0.248, 0.242, 32)
  k.rod('plain', 0x184044, [x, y, z], [x, y, z + 0.004], 0.226, 0.226, 32)
  k.ring('metal', brass, x, y, z + 0.006, 0.208, 0.005, 0)
  const at = (u: number, v: number): Vec => [x + u, y + v, z + 0.009]
  const dot = (u: number, v: number, a: number, b: number, angle = 0) =>
    k.blob('plain', cat, ...at(u, v), a, b, 0.004, 12, 0, 0, angle)
  dot(-0.02, -0.045, 0.053, 0.096, -0.32)
  dot(-0.053, -0.088, 0.061, 0.05)
  dot(0.013, 0.062, 0.063, 0.057)
  dot(0.073, 0.046, 0.024, 0.016)
  dot(0.031, -0.116, 0.03, 0.014)
  for (const i of [-1, 1]) {
    const u = 0.012 + i * 0.035
    k.tri('plain', cat, at(u - 0.022, 0.085), at(u + 0.023, 0.085), at(u + 0.026 * i, 0.15))
  }
  for (let j = 0; j < 12; j++) {
    const p = (t: number) => at(-0.095 - 0.055 * Math.sin(t * pi), -0.108 + t * 0.163)
    k.rod('plain', cat, p(j / 12), p((j + 1) / 12), 0.014, 0.014, 6, true)
  }
  dot(-0.095, 0.055, 0.014, 0.014)
  k.blob('plain', ink, x + 0.049, y + 0.071, z + 0.014, 0.007, 0.009, 0.003)
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++)
      k.blob('metal', brass, x + side * (0.287 + 0.061 * i), y, z - 0.018, 0.017, i ? 0.016 : 0.044, 0.014)
}

/** A florist's bay fixed to the north parapet of the workshop. The
 * projecting floor and brackets are visible from the other bank. */
export function gallery(k: Kit, future: boolean) {
  const x = -2.6,
    z = -13.49
  const enamel = future ? 0x41898a : 0x3f756e
  const wood = future ? 0xd3ba91 : 0xe9a46e
  const trim = future ? 0xe9c48e : 0xd9a25f
  const frame = future ? 0x215658 : 0x66422c
  k.box('plank', wood, x, 0.29, z, 2.46, 0.14, 1.26)
  k.box('metal', frame, x, 0.233, z - 0.629, 2.5, 0.151, 0.047)
  for (const sign of [-1, 1]) {
    const X = x + sign * 1.138
    k.rod('metal', frame, [X, -0.92, -12.98], [X, 0.228, -14.061], 0.057)
    k.box('metal', frame, X, 0.168, z, 0.104, 0.105, 1.31)
    k.box('metal', frame, X, -0.361, -13.048, 0.131, 1.211, 0.118)
    k.box('plain', enamel, X, 0.79, z, 0.066, 0.88, 1.16)
    k.box('metal', trim, X, 1.229, z, 0.089, 0.031, 1.18)
    for (const side of [-1, 1]) {
      const Z = z + 0.554 * side
      k.cyl('metal', frame, X, 1.4, Z, 0.04, 2.09, 0.031, 8)
      for (const h of [1.249, 2.246, 2.37]) k.cyl('metal', trim, X, h, Z, 0.048, 0.033, 0.047, 8)
      k.rod('metal', frame, [X, 2.042, Z], [X - sign * 0.326, 2.39, Z], 0.025, 0.019)
    }
  }
  // An opaque wall in the lower half of the back rail and open transoms
  // above let the north light in without hiding the building behind it.
  k.box('plain', enamel, x, 0.927, z - 0.573, 2.27, 1.14, 0.067)
  k.box('metal', trim, x, 1.49, z - 0.575, 2.27, 0.027, 0.091)
  k.box('plank', wood, x, 1.41, z - 0.475, 2.26, 0.044, 0.174)
  for (let j = -2; j <= 2; j++) k.box('metal', frame, x + j * 0.457, 1.972, z - 0.574, 0.021, 0.966, 0.026)
  k.box('plank', frame, x, 0.765, -13.046, 2.28, 0.808, 0.297)
  k.box('plain', enamel, x, 0.782, -12.904, 2.264, 0.732, 0.027)
  k.box('plank', wood, x, 1.193, -13.068, 2.38, 0.078, 0.437)
  for (const h of [0.42, 0.503, 1.106, 1.168]) k.box('metal', trim, x, h, -12.877, 2.298, 0.023, 0.028)
  for (const u of [-1.1, -0.395, 1.104]) k.box('plank', frame, x + u, 0.791, -12.874, 0.048, 0.707, 0.049)
  k.shade(x, 0.36, -12.872, 3.28, 0.92)
  counterSign(k, -2.26, 0.809, -12.836)
  // A pair of cut-leaf inlays and a tulip on the narrow cupboard door.
  const door = -3.347
  for (const sign of [-1, 1]) {
    const leaf = future ? 0x8abea8 : 0x9ca470
    for (let i = 0; i < 2; i++) {
      const X = door + 0.071 * sign,
        Y = 0.683 + i * 0.102
      k.blob('plain', leaf, X, Y, -12.881, 0.025, 0.095, 0.006, 8, 0, 0, -0.925 * sign)
    }
    k.blob('plain', trim, door + sign * 0.037, 0.934, -12.878, 0.029, 0.066, 0.008, 8, 0, 0, -sign * 0.568)
    k.box('metal', trim, door + sign * 0.26, 0.806, -12.882, 0.012, 0.458, 0.012)
    for (const i of [-1, 1])
      k.box('metal', trim, door + sign * 0.229, 0.806 + i * 0.231, -12.882, 0.064, 0.01, 0.012)
  }
  k.box('plain', trim, door, 0.743, -12.88, 0.012, 0.323, 0.012)
  k.blob('plain', trim, door, 0.948, -12.878, 0.031, 0.071, 0.007)
  // The curved canvas is replaced by a light-transmitting canopy. Warm
  // ribs and the edges of the two little panes survive both renovations.
  for (const side of [-1, 1]) k.box('metal', frame, x, 2.395, z + 0.594 * side, 2.483, 0.051, 0.073)
  const roof = (u: number, t: number): Vec => [
    x + 2.61 * (u - 0.5),
    2.43 + 0.216 * Math.sin(pi * t),
    z + 1.42 * (t - 0.5),
  ]
  for (let i = 0; i < 11; i++) {
    const l = i / 11,
      r = (i + 1) / 11
    const stripe = future ? 0x60bcc0 : i % 2 ? 0xffdfae : 0x924531
    for (let j = 0; j < 7; j++) {
      const a = roof(l, j / 7),
        b = roof(r, j / 7),
        c = roof(r, (j + 1) / 7),
        d = roof(l, (j + 1) / 7)
      k.tri(future ? 'glass' : 'fabric', stripe, a, d, b)
      k.tri(future ? 'glass' : 'fabric', stripe, b, d, c)
      if (!i || (future && i % 2 === 0)) k.rod('metal', trim, a, d, 0.017, 0.017, 5, true)
      if (i === 10) k.rod('metal', trim, b, c, 0.017, 0.017, 5, true)
    }
    const [X, Y, Z] = roof((l + r) / 2, 1)
    if (!future) {
      k.box('plain', stripe, X, Y - 0.044, Z, 2.61 / 11, 0.089, 0.012)
      k.blob('plain', stripe, X, Y - 0.086, Z, 2.61 / 22, 0.059, 0.007, 12)
    } else {
      k.box('metal', enamel, X, Y - 0.031, Z, 2.61 / 11, 0.066, 0.058)
      k.box('light', 0x7dffec, X, Y - 0.044, Z + 0.032, 0.219, 0.012, 0.008)
    }
  }
  k.lod(1)
  for (const i of [-1, 1]) {
    const X = x + i * 0.896
    k.rod('metal', brass, [X, 2.56, -13.33], [X, 2.208, -13.33], 0.008)
    k.cyl('metal', trim, X, 2.21, -13.33, 0.092, 0.059, 0.028, 12)
    k.blob('light', future ? 0xb5fff1 : 0xffdd93, X, 2.143, -13.33, 0.049, 0.06, 0.049, 10)
    if (future || i < 0) ivy(k, X + i * 0.189, 2.386, -12.807, i < 0 ? 1.86 : 0.76)
  }
  const plants = future ? [0xffaf55, 0xa2efff, 0xf3c3ff] : [0xffcd3c, 0xff9a78, 0xffe6c6]
  for (const [j, [X, Z, r]] of [
    [-3.432, -13.086, 0.182],
    [-3.046, -13.063, 0.126],
    [-1.705, -13.068, 0.109],
  ].entries()) {
    planter(k, X, 1.232, Z, r, false, future ? 0x288b90 : 0xa94722)
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4
      flower(
        k,
        X + r * Math.cos(a) * 0.637,
        1.232 + 1.284 * r,
        Z + r * Math.sin(a) * 0.637,
        r * (1.187 + k.random() * 1.398),
        plants[(i + j) % 3],
      )
    }
  }
  // The florist sorts seeds on an illustrated ledger. Its illuminated
  // successor keeps the same spread and the same place for a resting hand.
  const sheet = future ? 'light' : 'plain'
  k.box('plain', enamel, -2.332, 1.241, -13.159, 0.591, 0.018, 0.288)
  for (const s of [-1, 1]) {
    const X = -2.332 + s * 0.14
    k.box(sheet, future ? 0x9ed6cd : 0xffe6c6, X, 1.254, -13.16, 0.273, 0.009, 0.265)
    for (let j = 0; j < 6; j++) {
      const length = j === 5 ? 0.056 : 0.091 + 0.026 * Math.sin(j * 2.7 + s)
      k.box('plain', frame, X - 0.104 + length / 2, 1.26, -13.237 + j * 0.026, length, 0.002, 0.0021)
    }
    k.box('plain', enamel, X + 0.054, 1.26, -13.14, 0.002, 0.002, 0.093, 0, -0.28)
    k.blob('plain', enamel, X + 0.064, 1.261, -13.141, 0.006, 0.002, 0.019, 6, 0, -0.706)
    k.blob('plain', enamel, X + 0.034, 1.261, -13.135, 0.006, 0.002, 0.021, 6, 0, 0.955)
    for (let j = 0; j < 5; j++) {
      const t = (j * turn) / 5
      k.blob(
        'plain',
        s === 1 ? enamel : 0xa94436,
        X + 0.067 + 0.019 * Math.sin(t),
        1.265,
        -13.182 + 0.019 * Math.cos(t),
        0.009,
        0.004,
        0.018,
        6,
        0,
        t,
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    const X = -2.69 - i * 0.045
    k.box(
      'plain',
      i % 2 ? 0xa66937 : 0xdb9355,
      X,
      1.24 + i * 0.003,
      -13.17,
      0.116,
      0.014,
      0.166,
      0,
      -0.23 + i * 0.19,
    )
  }
  // A row of seed envelopes and a bouquet on the far shelf.
  for (let i = 0; i < 9; i++) {
    const X = x - 0.91 + 0.119 * i
    k.box('plank', i % 2 ? 0xd1a36f : 0xddc595, X, 1.515, -13.984, 0.113, 0.169, 0.031, -0.218)
    k.blob('plain', plants[i % 3], X, 1.534, -13.967, 0.031, 0.033, 0.008, 7)
  }
  for (let i = 0; i < 7; i++) {
    const angle = (turn * i) / 7
    flower(
      k,
      -3.417 + Math.sin(angle) * 0.063,
      1.473,
      -13.905 + Math.cos(angle) * 0.062,
      0.37 + k.random() * 0.215,
      plants[i % 3],
    )
  }
  k.lod(0)
}

/** Side ledge at the existing ocular, within the observer's footprint. */
export function observationStep(k: Kit, future: boolean) {
  const x = -15.082,
    z = -124.875
  const metal = future ? 0x417c7d : ink
  k.box('plank', 0x975434, x, 8.879, z, 0.582, 0.165, 1.05)
  for (const Z of [z - 0.492, z + 0.492]) {
    k.rod('metal', metal, [-15.33, 8.797, Z], [-15.03, 8.352, Z], 0.039)
    k.cyl('metal', metal, -15.34, 9.365, Z, 0.029, 0.956, 0.024)
    k.blob('metal', brass, -15.34, 9.856, Z, 0.044, 0.044, 0.044)
  }
  for (let j = 0; j < 5; j++) k.box('metal', metal, -15.34, 9.38, z + (j - 2) * 0.178, 0.021, 0.833, 0.021)
  for (const h of [9.12, 9.789]) k.box('metal', brass, -15.34, h, z, 0.051, 0.038, 1.03)
  k.shade(-15.077, 8.961, -124.951, 0.567, 0.809)
}
