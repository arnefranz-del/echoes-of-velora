import { mix, sat, smooth } from './sculpt'
import type { Patch } from './coat'

type Slice = [number, number, number]
/** Pixel guide rails. Each row gives the longitudinal coordinate and the two
 * transverse boundaries of the corresponding patch on the coat study. */
export function sampleRail(rails: Slice[], at: number, transverse: number) {
  let j = 0
  while (j < rails.length - 2 && at > rails[j + 1][0]) j++
  const a = rails[j],
    b = rails[j + 1],
    amount = sat((at - a[0]) / (b[0] - a[0]))
  const upper = mix(a[1], b[1], amount),
    lower = mix(a[2], b[2], amount)
  return mix(upper, lower, 0.5 + transverse * 0.5)
}
const mackerel: Slice[] = [
  [166, 642, 784],
  [212, 638, 852],
  [250, 669, 905],
  [291, 689, 948],
  [342, 689, 977],
  [418, 703, 989],
  [552, 687, 981],
  [677, 677, 978],
  [781, 675, 974],
  [864, 683, 961],
  [921, 697, 930],
  [954, 719, 881],
  [972, 732, 810],
]
const smoke: Slice[] = [
  [170, 662, 862],
  [216, 682, 952],
  [264, 694, 1007],
  [332, 708, 1041],
  [430, 713, 1055],
  [552, 722, 1058],
  [710, 705, 1060],
  [825, 706, 1050],
  [900, 736, 1040],
  [950, 773, 1010],
  [994, 826, 896],
]
const tailStripe: Slice[] = [
  [985, 748, 844],
  [1047, 807, 928],
  [1090, 872, 957],
  [1140, 918, 984],
  [1192, 938, 988],
  [1232, 945, 972],
]
const tailSilver: Slice[] = [
  [985, 824, 976],
  [1030, 867, 976],
  [1077, 898, 991],
  [1140, 918, 1006],
  [1205, 925, 992],
  [1235, 939, 975],
]
const foreStripe: Slice[] = [
  [731, 221, 408],
  [830, 224, 429],
  [914, 251, 413],
  [991, 283, 415],
  [1052, 288, 384],
  [1118, 302, 363],
  [1176, 296, 349],
  [1196, 279, 341],
]
const foreSilver: Slice[] = [
  [760, 227, 430],
  [875, 235, 457],
  [941, 254, 448],
  [1012, 290, 429],
  [1117, 329, 399],
  [1179, 333, 387],
  [1206, 305, 376],
]
const hindStripe: Slice[] = [
  [721, 760, 919],
  [811, 758, 942],
  [892, 765, 938],
  [960, 784, 932],
  [1024, 834, 945],
  [1074, 891, 945],
  [1130, 895, 941],
  [1176, 889, 933],
  [1206, 864, 927],
]
const hindSilver: Slice[] = [
  [732, 760, 867],
  [812, 772, 924],
  [935, 769, 962],
  [990, 827, 979],
  [1050, 893, 1001],
  [1096, 936, 1008],
  [1160, 956, 1002],
  [1186, 947, 996],
  [1206, 929, 983],
]

// A shared projection across the forelegs and breast keeps the narrow
// curved chest bands continuous when the shoulder blades move.
function breast(tabby: boolean, x: number, y: number, z: number, weight: number): [number, number, number] {
  const centre = tabby ? 310 : 922
  const spread = tabby ? 1781 : 1802
  const row = 396 + ((tabby ? 0.371 : 0.353) - y) * 1940 + (z + 0.31) * 384
  return [centre - x * spread, Math.max(374, Math.min(861, row)), weight]
}
export function bodyPatch(
  tabby: boolean,
  z: number,
  up: number,
  side: number,
  yPos?: number,
  xPos = 0,
): Patch {
  const x = Math.max(
    175,
    Math.min(tabby ? 969 : 992, (tabby ? 577 : 596) + z * 1064 + side * (4 + Math.sin(z * 12) * 3)),
  )
  const y = sampleRail(
    tabby ? mackerel : smoke,
    x,
    -0.94 * (0.78 * up + (0.22 * Math.asin(up) * 2) / Math.PI),
  )
  let b: [number, number] = [x, sampleRail(tabby ? mackerel : smoke, x, side * 0.73 - 0.09)]
  const cap = smooth(0.34, 0.89, up)
  let weight = cap
  if (z < -0.154 && yPos !== undefined) {
    const throat = smooth(0.08, -0.83, up) * smooth(1, 0.38, Math.abs(side))
    const v = (tabby ? 290 : 296) + Math.tanh(((tabby ? 0.438 : 0.411) - yPos) * 8.55) * (tabby ? 264 : 272)
    const u = mix((tabby ? 1107 : 1132) + (z + 0.31) * 830, (tabby ? 987 : 1076) - 89 * side, throat)
    b = [Math.min(1191, u), Math.max(v, 195 + 0.71 * Math.max(0, u - 1110))]
    weight = smooth(-0.154, -0.307, z)
  }
  if (z > 0.237) {
    const rump = smooth(0.237, 0.345, z)
    // As the rings close, project across the actual curved croup.
    // Circumference alone would stretch a few texels into a vertical seam.
    const u = (tabby ? 751 : 762) + 1086 * xPos
    const v = (tabby ? 824 : 871) - 1040 * ((yPos ?? 0.33) - (tabby ? 0.345 : 0.325))
    b = [mix(b[0], u, rump), mix(b[1], v, rump)]
    weight = Math.max(rump, cap)
  }
  const dorsal: [number, number] = [542 + 1040 * z, (tabby ? 344 : 909) + xPos * 987]
  const top = smooth(0.25, 0.87, up) * (1 - smooth(0.294, 0.348, z))
  return {
    a: [x, y],
    b,
    weight,
    dorsal,
    bib: breast(
      tabby,
      xPos,
      yPos ?? 0.333,
      z,
      smooth(-0.11, -0.246, z) * smooth(0.28, -0.38, up) * smooth(1.02, 0.755, Math.abs(side)),
    ),
    top,
    gain: (tabby ? 1.05 : 1.07) * (0.98 + 0.052 * up + 0.054 * Math.abs(side)),
  }
}
export function legPatch(
  tabby: boolean,
  fore: boolean,
  y: number,
  z: number,
  around: number,
  outer: number,
  sideSign: number,
  xPos: number,
): Patch {
  const v = Math.min(1204, (tabby ? 1221 : 1231) - y * 1114)
  const rail = tabby ? (fore ? foreStripe : hindStripe) : fore ? foreSilver : hindSilver
  let x = sampleRail(rail, v, around * (0.68 + 0.146 * Math.abs(outer)) + outer * 0.134)
  // Two different forelegs. One is caramel down to the toes, its
  // companion is banded brown with no white cuff.
  const unlit = tabby && fore && sideSign > 0
  if (unlit) x = mix(x, 325 + around * 16 + outer * 5, smooth(1026, 1121, v))
  const skew = 7.8 * outer * Math.sin(y * 24 + 1.3) + around * 3.1
  const side = bodyPatch(tabby, z, Math.max(-1, Math.min(1, (y - (tabby ? 0.33 : 0.304)) / 0.119)), outer)
  const centre = tabby ? (sideSign > 0 ? 232 : 381) : sideSign > 0 ? 830 : 1016
  const [chestX, chestY] = breast(tabby, xPos, y, z, 1)
  const blend = smooth(0.137, 0.319, y)
  const span = (tabby ? 39 : 45) + smooth(0.082, 0.201, y) * 20
  const front = fore ? smooth(0.258, -0.62, around) * smooth(1.015, 0.612, outer) : 0
  return {
    a: [x, v + skew],
    bib: [mix(centre - sideSign * outer * span, chestX, blend), mix(1210 - y * 1852, chestY, blend), front],
    b: side.a,
    weight: smooth(0.202, 0.351, y) * 0.96,
    gain: (0.72 + 0.35 * smooth(-0.86, 0.8, outer)) * (unlit ? 1 - 0.192 * smooth(0.247, 0.103, y) : 1),
  }
}
export function footPatch(
  tabby: boolean,
  fore: boolean,
  dx: number,
  z: number,
  height: number,
  sideSign: number,
  shade: number,
): Patch {
  const caramel = tabby && fore && sideSign < 0
  const x = tabby ? (caramel ? 309 : 903) : fore ? 346 : 969
  const ground = tabby ? (caramel ? 1224 : 1226) : 1231
  return {
    a: [x + z * 31, ground - 6 - height * 732],
    bib: [
      (tabby ? (caramel ? 387 : 232) : sideSign < 0 ? 1017 : 831) - dx * (tabby ? 45 : 56),
      1209 - height * 1050,
      fore ? smooth(0.34, -0.6, z) : 0,
    ],
    b: [x + dx * 31, ground - 7 - height * 740 + 3 * z],
    weight: smooth(-0.23, -0.76, z),
    gain: shade * (caramel ? 1.12 : tabby ? 0.87 : 1),
  }
}
export function tailPatch(tabby: boolean, t: number, y: number, stripe: number): Patch {
  const u = 1 - Math.abs(1 - ((t * 2.42) % 2))
  const x = 1000 + u * 239
  const v = sampleRail(tabby ? tailStripe : tailSilver, x, -y * 0.9)
  const gain = tabby ? (1 - 0.47 * stripe) * (1 - 0.59 * smooth(0.87, 0.971, t)) : 0.931 - 0.027 * stripe
  const dorsal: [number, number] = [
    888 + 341 * t,
    (tabby ? 343 : 907) - (tabby ? 28 : 37) * y * (1 - smooth(0.94, 1, t) * 0.56),
  ]
  return { a: [x, v], gain, dorsal, top: 1 }
}
