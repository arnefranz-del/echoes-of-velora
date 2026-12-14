import { pi, turn } from './kit'
import { type Joint, type Pattern } from './folkSculpt'
import { mix } from '../core/types'

export type Trade = 'flowers' | 'tickets' | 'stars'
export type Costume = {
  trade: Trade
  future: boolean
  skin: number
  hair: number
  fabric: number
  trim: number
  contrast: number
}

const { abs, sin, cos, exp, sqrt } = Math
const gold = 0xffc56c,
  ink = 0x211c23,
  lip = 0x933e40
const spot = (x: number, y: number) => exp(-x * x - y * y)
const eyeY = 1585

/** Front and back profiles of the skull from chin to crown. The face is
 * convex across the brows but flatter at the cheek and upper lip. */
const skull = [
  [-123, 2, 68, 60],
  [-118, 24, 85, 31],
  [-110, 36, 93, 4],
  [-98, 51, 95, -30],
  [-88, 58, 93, -49],
  [-76, 63, 94, -68],
  [-65, 67, 94, -77],
  [-52, 71, 93, -87],
  [-46, 73, 93, -89],
  [-40, 75, 92, -91],
  [-35, 76, 92, -93],
  [-28, 77, 93, -95],
  [-19, 79, 94, -97],
  [-11, 80, 93, -99],
  [0, 81, 91, -101],
  [11, 82, 92, -102],
  [21, 83, 95, -103],
  [31, 83, 96, -102],
  [54, 83, 93, -99],
  [74, 79, 87, -93],
  [96, 68, 72, -80],
  [114, 52, 55, -63],
  [128, 30, 31, -40],
  [134, 1, -1, -4],
]

export function portrait(p: Pattern, torso: Joint, style: Costume) {
  const { trade, future, skin, hair, trim, contrast } = style
  const florist = trade === 'flowers',
    clerk = trade === 'tickets'
  const head = p.joint(torso, 0, 1476, 19),
    blink = p.joint(head, 0, eyeY, 0)
  const width = (j: number) => skull[j][1] * (florist ? 1 : 1.04 + Math.max(0, 8 - j) * 0.011)
  const row = (y: number) => {
    let n = 1
    while (n < skull.length - 1 && skull[n][0] < y) n++
    return n
  }
  function skinDepth(x: number, y: number) {
    const n = row(y)
    const l = skull[n - 1],
      r = skull[n]
    const t = (y - l[0]) / (r[0] - l[0])
    const front = mix(l[2], r[2], t),
      back = mix(l[3], r[3], t)
    const radius = mix(width(n - 1), width(n), t)
    const curve = sqrt(Math.max(0, 1 - (x / radius) ** 2))
    const cheek = abs(x)
    const relief =
      5.1 * spot((cheek - 45) / 28, (y + 31) / 20) -
      5.53 * spot((cheek - 34) / 23, (y - 2) / 14) +
      4.4 * spot((cheek - 28) / 34, (y - 20) / 9) +
      5.2 * spot(x / 29, (y + 67) / 17) +
      12.5 * spot(x / 11.28, (y + 18) / 34) +
      (florist ? 15 : 19) * spot(x / 13, (y + 37) / 9) +
      8.6 * spot((cheek - 11) / 6.7, (y + 42) / 6) -
      3.1 * spot(x / 17, (y + 84) / 5)
    return 17 + (front + back) / 2 + (front - back) * 0.5 * curve ** 0.72 + relief
  }
  const front = (x: number, y: number, d = 0): [number, number, number] => [x, eyeY + y, skinDepth(x, y) + d]
  p.surface(head, skin, 56, skull.length - 1, (a, _, j) => {
    const [y, , nose, back] = skull[j],
      x = width(j) * sin(a)
    const cheek = abs(x)
    const light =
      1.04 + 0.24 * cos(a) - 0.21 * spot((cheek - 34) / 20, y / 12) - 0.23 * spot(x / 22, (y + 47) / 5)
    const z = cos(a) > 0 ? skinDepth(x, y) : 17 + (nose + back + (nose - back) * cos(a)) / 2
    return [x, eyeY + y, z, light]
  })
  for (const sign of [-1, 1]) {
    const X = sign * 79
    p.oval(head, skin, X, eyeY - 16, 15, 12, 30, 15, 10, -sign * 0.153, 0.12)
    p.oval(head, florist ? 0xad5643 : 0x874432, sign * 87, eyeY - 14, 21, 5, 16, 6)
    p.oval(head, 0x542a22, ...front(sign * 10, -46, 1), 3.7, 1.9, 1.8, 7)
    // The tiny almond, iris, lash and catchlight share one blink joint.
    const arc = (u: number) => Math.max(0, 1 - u * u)
    const eye = (u: number, h: number, lift = 0): [number, number, number] =>
      front(sign * 34 + u * 18.6, sign * u * 0.55 + h, 1.7 + 4.1 * arc(u) + lift)
    p.surface(
      blink,
      0xffe6ce,
      14,
      4,
      (t, s) => {
        const u = t * 2 - 1
        return [...eye(u, (s * 14.96 - 6.4) * arc(u)), 1 - 0.44 * s * s]
      },
      false,
    )
    for (const [r, d, hue] of [
      [7.94, 0.76, ink],
      [6.71, 1.46, clerk ? 0x76513b : future ? 0xa86635 : 0x35615d],
      [4.47, 2, 0x23151b],
    ]) {
      p.surface(blink, hue, 14, 2, (a, t) => {
        const u = (cos(a) * r * t - sign * 1.1) / 18.6
        return [...eye(u, 0.59 - sin(a) * r * t, d), 1.08 + 0.51 * sin(a) * t]
      })
    }
    p.oval(blink, 0xfffdec, ...eye(-0.174, 3.8, 2.52), 2.21, 2.27, 0.86, 6)
    p.seam(
      blink,
      ink,
      12,
      1.93,
      (t) => {
        const u = sign * (1.051 - 2.014 * t)
        return eye(u, 8.35 * arc(u) + 0.4, 1.7)
      },
      0.52,
    )
    p.seam(
      head,
      hair,
      11,
      florist ? 3.03 : 4.21,
      (t) => front(sign * (15 + 44 * t), 25 + 5.4 * sin(3.54 * t) - t * 6.7, 1.97),
      0.78,
    )
    if (florist) {
      p.oval(head, gold, X, eyeY - 43, 26, 4, 6, 5)
      p.oval(head, future ? 0x96fff0 : 0xffecd4, X, eyeY - 53, 26, 5, 8, 5)
    }
  }
  const mouth = p.joint(head, 0, eyeY - 68, 116)
  const smile = (u: number) => -68 + 6.32 * u * u + 0.844 * u
  for (const s of [-1, 1]) {
    p.surface(
      mouth,
      s > 0 ? lip : 0xc36a61,
      18,
      3,
      (t, k) => {
        const u = t * 2 - 1
        const w = (s > 0 ? 5.25 + 1.63 * sin(abs(u) * 6.7) : 6.41) * (1 - u * u)
        const h = smile(u) + w * (s > 0 ? k : k - 1)
        return [...front(u * 25, h, 1.48 + sin(k * pi) * 1.711), 0.74 + k * 0.41]
      },
      false,
    )
  }
  p.seam(mouth, 0x5a2827, 14, 1.42, (t) => front((t * 2 - 1) * 25, smile(t * 2 - 1), 2.52))
  if (!florist && !future) {
    for (const s of [-1, 1]) {
      p.seam(
        head,
        hair,
        12,
        7.36,
        (t) => front(s * (1.21 + 34 * t), -57 - 10 * t + 2.7 * sin(t * 7), 4),
        0.81,
      )
      if (!clerk)
        p.seam(head, hair, 15, 18, (t) => front(s * (58 - 57 * t), -54 - 56 * t + 6 * cos(4.5 * t), 3), -0.2)
    }
  }
  // Sweep up from the nape, preserving a receding temple and a curved
  // front hairline. Varying the part breaks the symmetry of the silhouette.
  p.surface(head, hair, 40, 16, (a, t) => {
    const line = -19 + 91 * cos(a) - 11 * sin(a) ** 2 + 5.7 * sin(a * 5)
    const y = mix(line, 134, t),
      n = row(y)
    const f = (y - skull[n - 1][0]) / (skull[n][0] - skull[n - 1][0])
    const x = mix(width(n - 1), width(n), f) * sin(a)
    const back = (j: number) => 17 + (skull[j][2] * (1 + cos(a)) + skull[j][3] * (1 - cos(a))) * 0.5
    const z = cos(a) > 0 ? skinDepth(x, y) : mix(back(n - 1), back(n), f)
    const wave = sin(a * 14 + sin(t * 3)) + 0.55 * sin(a * 9 + t * 2)
    const volume = (florist && !future ? 12 : 8) + 2.2 * wave
    const radius = volume * (1 - t * t) * (t === 0 ? 0.12 : 1)
    return [x + sin(a) * radius, eyeY + y + volume * t, z + cos(a) * radius, 0.88 + 0.128 * wave + 0.14 * t]
  })
  if (florist && future) {
    // Curls, two copper combs and a ceramic receiver.
    p.oval(head, hair, 13, 1732, -30, 85, 79, 76, 14)
    for (let i = 0; i < 32; i++) {
      const a = i * 2.39996,
        h = (i + 0.5) / 32,
        r = 75 * sqrt(1 - h * h)
      p.oval(head, i % 3 ? hair : 0x462c29, 13 + cos(a) * r, 1717 + 84 * h, -30 + sin(a) * r, 23, 24, 22, 6)
    }
    for (const sign of [-1, 1]) {
      p.seam(head, gold, 8, 3.63, (t) => [sign * (89 - 21 * t), 1607 + t * 71, 37 - 72 * t], 0.26)
      p.oval(head, contrast, sign * 87, 1578, 19, 15, 25, 24, 12)
      p.oval(head, 0x94ffee, sign * 98, 1578, 17, 7, 17, 16, 10)
    }
  } else if (florist) {
    p.oval(head, hair, 0, 1565, -47, 105, 73, 71, 16)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const a = s * (1.136 + j * 0.399)
        p.oval(
          head,
          hair,
          86 * sin(a),
          1565 - j * 3,
          11 + 105 * cos(a),
          26,
          50,
          31,
          11,
          -s * (0.288 - j * 0.067),
        )
      }
    }
    // Turned-down cloche brim. Tilt it away from one eye, add a ribbon
    // and a little stitched flower on the raised side.
    const rise = (a: number) => 32 * cos(a) + 10 * sin(a)
    p.surface(head, contrast, 32, 5, (a, t) => {
      const r = sin((t * pi) / 2)
      return [
        (110 + 52 * r) * sin(a),
        1628 + rise(a) - 10 * t + 6 * sin(2 * a) * t,
        9 + (132 + 42 * r) * cos(a),
        1.05 - 0.24 * t,
      ]
    })
    p.surface(head, contrast, 32, 8, (a, t) => {
      const h = (t * pi) / 2
      return [
        110 * sin(a) * cos(h),
        1628 + rise(a) * (1 - t) + 128 * sin(h),
        9 + 132 * cos(a) * cos(h),
        0.79 + t * 0.42,
      ]
    })
    p.surface(head, trim, 32, 2, (a, t) => [
      112 * sin(a),
      1632 + rise(a) + 19 * t,
      9 + 134 * cos(a),
      0.88 + t * 0.18,
    ])
    for (let j = 0; j < 7; j++) {
      const a = (turn * j) / 7
      p.oval(head, j % 2 ? 0xe37c44 : 0xffae63, 91 + sin(a) * 14, 1675 + cos(a) * 14, 96, 7, 12, 6, 7, -a)
    }
    p.oval(head, gold, 91, 1675, 103, 10, 10, 6)
  } else if (clerk) {
    p.cut(
      head,
      style.fabric,
      [
        [1622, 104, 121, 11],
        [1657, 112, 132, 16],
        [1689, 128, 146, 21],
        [1721, 112, 137, 19],
        [1734, 67, 85, 21],
        [1738, 1, 1, 21],
      ],
      24,
    )
    p.cut(
      head,
      trim,
      [
        [1633, 107, 126, 12],
        [1655, 115, 133, 14],
      ],
      24,
    )
    p.oval(head, ink, 0, 1627, 107, 103, 8, 76, 20, 0, -0.059)
    p.oval(head, gold, 0, 1675, 168, 18, 20, 4, 12)
    p.oval(head, contrast, 0, 1675, 171, 10, 12, 3, 10)
  } else {
    for (const sign of [-1, 1]) {
      // Wire spectacles, following the skull even in a deep bow.
      p.surface(head, future ? 0x77dfef : gold, 18, 5, (a, t) => {
        const r = 25 + 2 * cos(t * turn)
        return [sign * 35 + cos(a) * r, eyeY + sin(a) * r, 126 + 2 * sin(t * turn) - sign * cos(a) * 6]
      })
      p.seam(head, trim, 6, 1.91, (t) => [sign * (60 + 25 * t), eyeY + 2 + 13 * sin(t * pi), 121 - 103 * t])
    }
    p.seam(head, trim, 6, 2.11, (t) => [22 * t - 11, eyeY + 4 + 4 * sin(pi * t), 133])
  }
  return { head, blink, smile: mouth }
}
