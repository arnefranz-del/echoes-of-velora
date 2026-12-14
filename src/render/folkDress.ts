import { MathUtils, Quaternion, type Material } from 'three'
import { portrait, type Costume, type Trade } from './folkFace'
import { Pattern, v, type Joint } from './folkSculpt'
import { mix } from '../core/types'
import type { CounterVisit } from '../core/counter'
import { slideHand } from './folkGifts'

const gold = 0xffc984,
  dark = 0x26303a,
  linen = 0xffe6c6
const uniforms: Record<Trade, [number[], number[]]> = {
  flowers: [
    [0xf5b88d, 0x643422, 0x1d6260, 0x81342f, 0xf2ba62],
    [0xc47a53, 0x362129, 0x3e598c, 0x78ece2, 0xf5bd75],
  ],
  tickets: [
    [0xc78558, 0x3c2b21, 0x285173, 0xc37840, 0xb6422e],
    [0xe3aa83, 0x605349, 0x2d687b, 0x8be9ef, 0xf7f1de],
  ],
  stars: [
    [0xe3ad82, 0x998576, 0x553f38, 0xc08956, 0x9b4838],
    [0xb77b5c, 0x323441, 0x22475c, 0xf0b95c, 0x72bfce],
  ],
}
const down = v(0, -1, 0)
const { sin, sqrt } = Math

function sleeve(p: Pattern, torso: Joint, side: number, s: Costume) {
  const x = 181 * side
  const shoulder = p.joint(torso, x, 1368, 0),
    elbow = p.joint(torso, x, 1075, 0),
    wrist = p.joint(torso, x, 817, 0)
  wrist.name = side < 0 ? 'Right wrist' : 'Left wrist'
  const rolled = s.trade === 'flowers' && !s.future
  const coat = rolled ? linen : s.fabric
  p.cut(
    shoulder,
    coat,
    [
      [1044, 27, 34, 0, x, 0.65],
      [1069, 52, 55, 0, x, 0.69],
      [1094, 56, 59, 0, x],
      [1121, 54, 59, 1, x, 0.82],
      [1134, 58, 66, 2, x],
      [1142, 53, 61, 2, x, 0.8],
      [1185, 54, 66, 2, x],
      [1274, 68, 74, 0, x, 0.97],
      [1329, 79, 85, 0, x],
      [1368, 75, 84, 0, x],
      [1401, 58, 74, 0, x - side * 14],
      [1424, 34, 45, 0, x - side * 32],
      [1433, 3, 6, 0, x - side * 40],
    ],
    14,
    2.4,
    { joint: elbow, share: (j) => [0.92, 0.5, 0.13][j] ?? 0 },
  )
  p.cut(
    elbow,
    rolled ? s.skin : coat,
    [
      [803, 24, 28, 0, x],
      [820, 26, 32, 0, x],
      [892, 34, 41, 0, x],
      [994, 46, 48, 0, x, 0.88],
      [1037, 46, 51, 0, x],
      [1075, 51, 54, 0, x, 0.73],
      [1112, 31, 34, 0, x, 0.8],
    ],
    12,
    rolled ? 0 : 1.75,
    { joint: shoulder, share: (j) => (j === 6 ? 0.98 : j === 5 ? 0.47 : 0) },
  )
  p.oval(elbow, rolled ? s.skin : coat, x, 1075, 0, 50, 53, 51, 10)
  if (rolled) {
    p.cut(
      elbow,
      linen,
      [
        [972, 41, 46, 0, x, 0.59],
        [982, 57, 58, 0, x],
        [1003, 58, 63, 0, x],
        [1008, 57, 61, 0, x, 0.67],
        [1031, 58, 62, 0, x],
        [1059, 49, 54, 0, x],
      ],
      14,
      1.66,
    )
  } else {
    if (s.future)
      p.cut(
        shoulder,
        s.trim,
        [
          [1264, 71, 78, 0, x],
          [1284, 73, 81, 0, x],
        ],
        14,
        2,
      )
    p.cut(
      elbow,
      s.contrast,
      [
        [813, 29, 33, 0, x, 0.67],
        [819, 35, 38, 0, x],
        [866, 38, 42, 0, x],
        [871, 33, 34, 0, x],
      ],
      12,
    )
  }
  const rim = rolled ? 28 : 36
  p.cut(
    elbow,
    s.future ? s.trim : gold,
    [
      [832, rim - 3, rim, 0, x],
      [834, rim, rim + 5, 0, x],
      [843, rim, rim + 5, 0, x],
      [845, rim - 3, rim, 0, x],
    ],
    12,
  )
  if (s.trade === 'tickets') {
    p.oval(shoulder, s.trim, x, 1402, 0, 66, 23, 56, 10, -side * 0.322)
    p.oval(shoulder, gold, x, 1424, 0, 13, 7, 13, 8, -side * 0.322)
  }
  // Metacarpals into the four knuckles, then a short, opposed thumb.
  p.cut(
    wrist,
    s.skin,
    [
      [709, 25, 11, 0, x],
      [721, 39, 16, 0, x],
      [761, 41, 19, 0, x],
      [781, 36, 22, 0, x],
      [810, 24, 23, 0, x],
      [834, 23, 23, 0, x],
    ],
    10,
  )
  for (let i = 0; i < 4; i++) {
    const X = x + (i - 1.5) * 18 * side,
      offset = (i - 1.68) * 11 * side
    const base = 719 + [16, 5, 0, 6][i]
    p.cut(
      wrist,
      s.skin,
      [
        [base - 76, 2, 2, -13, X + offset],
        [base - 71, 7, 7, -13, X + offset],
        [base - 50, 7.8, 8, -9, X + offset * 0.74],
        [base - 35, 8.5, 8.7, -3, X + offset * 0.5],
        [base - 26, 8.3, 8.7, -1, X + offset * 0.36],
        [base + 12, 9.3, 8.8, 0, X],
      ],
      6,
    )
  }
  p.cut(
    wrist,
    s.skin,
    [
      [710, 4, 6, -29, x + side * 64],
      [717, 10, 9, -29, x + side * 62],
      [743, 11, 13, -24, x + side * 54],
      [760, 14, 15, -18, x + side * 45],
      [778, 15, 12, -9, x + side * 30],
      [793, 11, 9, -5, x + side * 21],
    ],
    7,
  )

  const a = shoulder.position,
    d = v(),
    b = v(),
    c = v(),
    pole = v()
  /** Two-link solve, in the shirt's frame. Bias elbows both out and
   * back, so the wrist can lift all the way from the table to a wave. */
  return (
    X: number,
    Y: number,
    Z: number,
    pitch: number,
    roll: number,
    twist: number,
    inverse: Quaternion,
  ) => {
    c.set(X, Y - torso.rest.y, Z)
    d.subVectors(c, a)
    const length = Math.min(550, d.length())
    d.normalize()
    const along = (length * length + 293 * 293 - 258 * 258) / (2 * length)
    pole.set(side * 0.62, -1, -0.56)
    pole.addScaledVector(d, -pole.dot(d)).normalize()
    b.copy(a)
      .addScaledVector(d, along)
      .addScaledVector(pole, sqrt(Math.max(0, 293 * 293 - along * along)))
    c.copy(a).addScaledVector(d, length)
    elbow.position.copy(b)
    wrist.position.copy(c)
    shoulder.quaternion.setFromUnitVectors(down, d.subVectors(b, a).normalize())
    elbow.quaternion.setFromUnitVectors(down, d.subVectors(c, b).normalize())
    wrist.rotation.set(pitch, twist, roll, 'ZYX')
    wrist.quaternion.premultiply(inverse)
  }
}

function tailor(p: Pattern, root: Joint, torso: Joint, s: Costume) {
  const { future, trade, fabric, contrast, skin, trim } = s
  const dress = trade === 'flowers' && !future
  for (const sign of [-1, 1]) {
    const x = sign * 94
    p.cut(
      root,
      dark,
      [
        [42, 47, 45, 0, x],
        [110, 63, 66, 0, x],
        [422, 74, 84, 4, x],
        [731, 82, 94, 0, x],
        [833, 76, 87, 0, x],
        [948, 58, 68, 0, x],
      ],
      9,
    )
    p.cut(
      root,
      0x392827,
      [
        [0, 58, 135, 49, x],
        [32, 61, 141, 49, x],
        [66, 55, 124, 44, x],
        [109, 48, 72, 1, x],
        [132, 39, 42, 0, x],
      ],
      9,
    )
  }
  if (dress)
    p.cut(
      root,
      fabric,
      [
        [342, 284, 213],
        [368, 287, 209],
        [665, 244, 171],
        [833, 222, 152],
        [968, 177, 128],
      ],
      24,
      9,
    )
  const waistOverlap = { joint: root, share: (j: number) => [1, 0.85, 0.5, 0.08][j] ?? 0 }
  p.cut(
    torso,
    fabric,
    [
      [767, 213, 147, 0, 0, 0.73],
      [841, 205, 142],
      [917, 195, 137],
      [960, 179, 128],
      [1040, 159, 112, -4],
      [1116, 153, 102, -7],
      [1164, 166, 116],
      [1249, 180, 139, 14],
      [1315, 188, 128, 10],
      [1371, 208, 109],
      [1406, 181, 96, -4],
      [1431, 119, 78],
      [1440, 63, 61],
    ],
    20,
    2.6,
    waistOverlap,
  )
  p.cut(
    torso,
    dress ? trim : dark,
    [
      [979, 180, 130],
      [985, 184, 134],
      [1033, 172, 124, -4],
      [1043, 167, 119, -4],
    ],
    18,
  )
  p.oval(torso, gold, 0, 1011, 130, 38, 24, 7, 10)
  // Shirt front, lapels and the separate folded points under the collar.
  const placket = (u: number, t: number, offset = 0): [number, number, number] => {
    const x = u * (37 + t * 54)
    return [x, 1152 + t * 273, 123 + 39 * sin(t * 4.06) - x * x * 0.00129 + offset]
  }
  p.surface(torso, dress ? linen : contrast, 10, 8, (u, t) => placket(u * 2 - 1, t), false)
  for (const s of [-1, 1]) {
    p.seam(torso, trim, 10, 5.7, (t) => placket(s, t, 4), 0.21)
    p.surface(
      torso,
      future ? trim : linen,
      5,
      6,
      (u, t) => {
        const x = -s * (43 + 48 * t) + 36 * (2 * u - 1) * t
        return [x, 1321 + 114 * t, 91 + 42 * (1 - t) - x * x * 0.00112 + 12, 0.85 + t * 0.153]
      },
      false,
    )
  }
  for (let j = 0; j < 4; j++) p.oval(torso, gold, ...placket(0, j * 0.17 + 0.12, 2), 7, 8, 7, 6)
  // The cut of the uniforms echoes across time. A buttonhole flower
  // or a stitched pocket and brass pin distinguishes each occupation.
  const breast = (x: number, y: number) => {
    const h = y - 1249,
      extent = Math.abs(h)
    return 20 - 0.113 * extent + (139 - 0.29 * extent) * sqrt(1 - (x / (180 + 0.157 * h)) ** 2)
  }
  if (trade === 'flowers') {
    p.seam(torso, 0x85a76f, 6, 3, (t) => [108 + 9 * t, 1231 + t * 64, 122 - 4 * t])
    p.oval(torso, 0x8cb673, 121, 1258, 123, 9, 24, 5, 8, -0.65)
    p.oval(torso, 0x6da461, 101, 1256, 131, 8, 19, 4, 8, 0.82)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      p.oval(
        torso,
        future ? 0x99ecff : 0xf99d62,
        116 + 16 * sin(a),
        1294 + 16 * Math.cos(a),
        125 - 9 * sin(a),
        10,
        16,
        6,
        7,
        -a,
      )
    }
    p.oval(torso, gold, 116, 1294, 130, 11, 11, 7)
  } else {
    p.surface(
      torso,
      fabric,
      6,
      4,
      (u, t) => {
        const x = 74 + 77 * u,
          y = 1207 + 76 * t - 16 * sin(u * Math.PI) * (1 - t)
        return [x, y, breast(x, y), 0.66 + t * 0.37]
      },
      false,
    )
    p.seam(torso, trim, 6, 5.1, (t) => {
      const x = 74 + 77 * t
      return [x, 1283, breast(x, 1283)]
    })
    p.oval(torso, gold, 108, 1262, breast(108, 1262) + 4, 9, 9, 7)
  }
  p.cut(
    torso,
    skin,
    [
      [1384, 68, 69, 5],
      [1457, 51, 54, 15],
      [1506, 47, 53, 14],
      [1547, 52, 52, 13],
    ],
    13,
  )
  p.cut(
    torso,
    future ? contrast : linen,
    [
      [1409, 99, 92],
      [1424, 91, 83],
      [1456, 72, 72, 6],
      [1464, 65, 68, 6],
    ],
    16,
  )
  p.cut(
    torso,
    trim,
    [
      [1410, 109, 91],
      [1433, 102, 94],
      [1445, 88, 84],
    ],
    16,
    2.1,
  )
  if (trade === 'tickets') {
    for (const j of [-1, 1]) p.oval(torso, dark, j * 31, 1407, 99, 34, 21, 17, 9, j * 0.22)
    p.oval(torso, trim, 0, 1407, 113, 17, 17, 12, 10)
  } else {
    p.oval(torso, trim, 0, 1388, 124, 34, 37, 14, 11)
    p.oval(torso, gold, 0, 1386, 137, 19, 19, 7, 10)
    p.oval(torso, future ? 0x78ffc8 : 0x39817a, 0, 1386, 141, 11, 12, 6, 8)
  }
}

export function neighbour(trade: Trade, future: boolean, material: Material) {
  const [skin, hair, fabric, trim, contrast] = uniforms[trade][Number(future)]
  const costume = { trade, future, skin, hair, fabric, trim, contrast }
  const p = new Pattern(true)
  const root = p.joint(null),
    torso = p.joint(root, 0, 960, 0)
  tailor(p, root, torso, costume)
  const left = sleeve(p, torso, 1, costume),
    right = sleeve(p, torso, -1, costume)
  const { head, blink, smile } = portrait(p, torso, costume)
  const mesh = p.bind(material)
  const fine = mesh.geometry.drawRange.count
  const coarse = mesh.geometry.index!.count - fine
  mesh.name = trade
  mesh.castShadow = mesh.receiveShadow = true
  const inverse = new Quaternion(),
    hand = v()
  const phase = trade === 'flowers' ? 0 : trade === 'tickets' ? 3.57 : 6.11
  function aim(arm: typeof left, x: number, y: number, z: number, bend: number, roll: number, twist: number) {
    hand.set(x, y, z).sub(torso.position).applyQuaternion(inverse)
    arm(hand.x, hand.y + 960, hand.z, bend, roll, twist, inverse)
  }
  return {
    mesh,
    detail(close: boolean) {
      mesh.geometry.setDrawRange(close ? 0 : fine, close ? fine : coarse)
    },
    pose(
      t: number,
      yaw: number,
      pitch: number,
      greet: number,
      wave: number,
      attention: number,
      tap: number,
      visit?: CounterVisit,
    ) {
      const beat = t + phase
      const breath = sin(beat * 1.78),
        idle = sin(beat * 0.92)
      const study = trade === 'stars'
      const age = visit?.age ?? -1
      const reach = MathUtils.smoothstep(age, 0.06, 0.37) * (1 - MathUtils.smoothstep(age, 0.83, 1.302))
      const slide = slideHand(age)
      const lean = study
        ? mix(0.742, 0.127, attention)
        : mix(0.106 + 0.035 * idle + 0.074 * attention - 0.122 * greet, 0.187 + slide * 0.226, reach)
      torso.rotation.set(lean, 0.26 * yaw, 0.016 * idle - 0.026 * greet, 'YXZ')
      torso.position.y = 960 + 3.46 * breath
      head.rotation.set(pitch - lean, 0.74 * yaw, -0.053 * idle + 0.102 * greet, 'YXZ')
      const blinkAt = (beat + 0.211 * sin(beat * 0.72)) % 3.87
      blink.scale.y = 1 - 0.971 * Math.max(0, 1 - Math.abs(blinkAt - 0.231) / 0.092)
      smile.scale.x = 1 + 0.108 * greet
      smile.scale.y = 1 + 0.216 * greet
      const work = 0.5 + 0.5 * sin(beat * 1.891)
      // Desk, eyepiece and the free hand are in the stationary frame.
      // Undo the lean first so that breathing never lifts a resting palm.
      inverse.copy(torso.quaternion).invert()
      if (study) {
        aim(
          right,
          -157,
          mix(1271, 913, attention),
          mix(565, 66, attention),
          mix(-2.187, -0.256, attention),
          0.105,
          -1.364,
        )
        aim(
          left,
          mix(154, 204, attention),
          mix(1244, 1079, attention),
          mix(536, 236, attention),
          mix(-2.264, -1.755, attention),
          -0.16,
          1.314,
        )
      } else if (trade === 'tickets') {
        // Two punches on the ticket, then ease it across the sill.
        aim(
          right,
          mix(-215 + work * 94, -139, reach),
          mix(867 + work * 11, 892 + 72 * slide, reach) + tap * 30,
          mix(208 + work * 31, 233 + 296 * slide, reach),
          mix(-1.521, -1.283 - 0.056 * slide, reach) - tap * 0.064,
          0.071 * (1 - reach),
          mix(-0.42, -0.043, reach),
        )
        aim(
          left,
          mix(231, 218, greet),
          mix(885, 1473, greet),
          mix(218, 231 + 236 * reach * slide, greet),
          -1.486 - 1.485 * greet,
          greet * 0.584,
          0.21 - 0.64 * greet,
        )
      } else {
        // The florist rests both palms on the open ledger above the wood.
        aim(
          right,
          mix(-218 - 77 * work, -198, reach),
          mix(954 + work * 12, 971 + 98 * slide, reach) + tap * 19,
          mix(266 + work * 24, 335 + 195 * slide, reach),
          mix(-1.553, -1.518 - 0.51 * slide, reach) - tap * 0.064,
          0.094,
          mix(-0.274, 0.02, reach),
        )
        aim(
          left,
          mix(156 + idle * 31, 339 + wave * 63, greet),
          mix(945, 1513 + 23 * wave, greet),
          mix(263, 214 + 42 * wave, greet),
          -1.555 - greet * 1.407,
          greet * (-0.195 - wave * 0.47),
          0.23 - greet * 0.33,
        )
      }
    },
  }
}
