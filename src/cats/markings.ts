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
  [171, 646, 753],
  [212, 637, 824],
  [250, 660, 878],
  [292, 680, 917],
  [352, 688, 950],
  [418, 703, 959],
  [552, 681, 950],
  [677, 671, 944],
  [781, 665, 941],
  [874, 665, 936],
  [931, 679, 911],
  [979, 696, 855],
  [1019, 720, 815],
]
const smoke: Slice[] = [
  [170, 668, 815],
  [216, 673, 932],
  [264, 690, 982],
  [332, 714, 1021],
  [430, 727, 1026],
  [552, 733, 1028],
  [710, 717, 1037],
  [825, 706, 1050],
  [902, 721, 1031],
  [970, 757, 1007],
  [1017, 792, 882],
]
const tailStripe: Slice[] = [
  [1000, 725, 839],
  [1047, 771, 858],
  [1090, 830, 898],
  [1140, 874, 927],
  [1192, 900, 949],
  [1243, 915, 960],
]
const tailSilver: Slice[] = [
  [986, 783, 913],
  [1030, 823, 946],
  [1077, 854, 963],
  [1140, 898, 981],
  [1205, 924, 993],
  [1243, 936, 1001],
]
const foreStripe: Slice[] = [
  [731, 268, 432],
  [830, 260, 453],
  [914, 295, 437],
  [998, 330, 416],
  [1076, 325, 398],
  [1133, 326, 372],
  [1174, 320, 369],
  [1199, 296, 365],
]
const foreSilver: Slice[] = [
  [760, 250, 450],
  [877, 255, 457],
  [941, 280, 452],
  [1012, 326, 433],
  [1117, 341, 398],
  [1183, 341, 387],
  [1206, 315, 376],
]
const hindStripe: Slice[] = [
  [721, 772, 995],
  [811, 786, 1017],
  [892, 789, 995],
  [961, 830, 961],
  [1024, 883, 978],
  [1074, 942, 994],
  [1130, 947, 991],
  [1176, 940, 983],
  [1206, 909, 976],
]
const hindSilver: Slice[] = [
  [732, 775, 914],
  [812, 777, 966],
  [935, 757, 973],
  [991, 822, 987],
  [1050, 893, 1012],
  [1096, 942, 1028],
  [1160, 973, 1024],
  [1206, 960, 1010],
]

export function bodyPatch(
  tabby: boolean,
  z: number,
  up: number,
  side: number,
  yPos?: number,
  xPos = 0,
): Patch {
  const x = Math.max(175, Math.min(1011, 614 + z * 1115 + side * (4 + Math.sin(z * 12) * 3)))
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
    const u = 762 + 1190*xPos
    const v = (tabby?793:847) - 1090*((yPos??.33) - (tabby?.345:.325))
    b = [mix(b[0], u, rump), mix(b[1], v, rump)]
    weight = Math.max(rump, cap)
  }
  const dorsal: [number, number] = [542 + 1040 * z, (tabby ? 344 : 909) + xPos * 1060]
  const top = smooth(0.25, 0.87, up)*(1-smooth(.294,.348,z))
  return {
    a: [x, y],
    b,
    weight,
    dorsal,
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
): Patch {
  const v = Math.min(1204, (tabby ? 1220 : 1232) - y * 1124)
  const rail = tabby ? (fore ? foreStripe : hindStripe) : fore ? foreSilver : hindSilver
  const x = sampleRail(rail,v,around*(.82+.13*Math.abs(outer))+outer*.198)
  const skew = 7.8*outer*Math.sin(y*24+1.3)+around*3.1
  const side = bodyPatch(tabby, z, Math.max(-1, Math.min(1, (y - (tabby ? 0.33 : 0.304)) / 0.119)), outer)
  return {
    a: [x, v+skew],
    b: side.a,
    weight: smooth(0.202, 0.351, y) * 0.96,
    gain: 0.72 + 0.35 * smooth(-0.86, 0.8, outer),
  }
}
export function footPatch(
  tabby: boolean,
  fore: boolean,
  dx: number,
  z: number,
  height: number,
  shade: number,
): Patch {
  const x = tabby ? (fore ? 323 : 943) : fore ? 346 : 979
  const ground = tabby ? 1220 : 1231
  return {
    a: [x + z * 31, ground - 6 - height * 732],
    b: [x + dx * 31, ground - 7 - height * 740 + 3 * z],
    weight: smooth(-0.23, -0.76, z),
    gain: shade,
  }
}
export function tailPatch(tabby: boolean, t: number, y: number, stripe: number): Patch {
  const u = 1 - Math.abs(1 - ((t * 2.42) % 2))
  const x = 1000 + u * 239
  const v = sampleRail(tabby ? tailStripe : tailSilver, x, -y * 0.9)
  const gain = tabby ? (1 - 0.47 * stripe) * (1 - 0.59 * smooth(0.87, 0.971, t)) : 1.01 - 0.18 * stripe
  const dorsal: [number, number] = [
    888 + 341 * t,
    (tabby ? 343 : 907) - (tabby ? 28 : 37) * y * (1 - smooth(0.94, 1, t) * 0.56),
  ]
  return { a: [x, v], gain, dorsal, top: 1 }
}
