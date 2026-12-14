import type { Point } from './surface'

export type CatName = 'Feli' | 'Tayo'
export type Picture = 'past' | 'future' | 'rooftop'
// An eye is specified by corneal centre, exposed radii and lid inclination.
export type Eye = readonly [number, number, number, number, number]
// Cross-sections in the resting portrait, from shoulder to toe.
type Section = readonly [height: number, left: number, right: number]
export interface Cat {
  name: CatName
  radius: number
  skull: Point
  nose: Point
  left: Eye
  right: Eye
  ears: readonly [Point, Point]
  looking: Point
  paw: Point
  cuff: number
  elbow: number
  leg: readonly Section[]
  // Outward direction, floor behind the lifted paw, then visible tail arc.
  side: 1 | -1
  floor: number
  flank: Point
  ground: Point
  tail: readonly Point[]
}
const past: Cat = {
  name: 'Feli',
  radius: 108,
  skull: [1127, 369],
  nose: [1098, 404],
  left: [1066, 359, 15.4, 14, -0.02],
  right: [1148, 355, 18, 14, -0.2],
  ears: [
    [1012, 240],
    [1222, 228],
  ],
  looking: [-0.32, -0.05],
  paw: [1091, 867],
  side: -1,
  cuff: 843,
  elbow: 699,
  floor: 801,
  flank: [1314, 690],
  ground: [998, 856],
  leg: [
    [578, 1063, 1165],
    [623, 1067, 1164],
    [677, 1072, 1165],
    [714, 1076, 1155],
    [752, 1080, 1144],
    [800, 1083, 1140],
    [834, 1082, 1138],
    [842, 1079, 1136],
    [847, 1069, 1135],
    [855, 1061, 1133],
    [867, 1057, 1130],
    [877, 1060, 1128],
    [884, 1066, 1121],
    [889, 1080, 1108],
    [891, 1090, 1102],
  ],
  tail: [
    [1420, 750],
    [1434, 812],
    [1376, 839],
    [1238, 856],
  ],
}
const future: Cat = {
  name: 'Tayo',
  radius: 116,
  skull: [1118, 370],
  nose: [1159, 392],
  left: [1101.8, 371.3, 15.8, 11.8, 0.22],
  right: [1174.6, 351.3, 11.6, 12.6, -0.46],
  ears: [
    [990, 280],
    [1173, 227],
  ],
  looking: [0.34, -0.24],
  paw: [1158, 869],
  side: 1,
  cuff: 847,
  elbow: 692,
  floor: 835,
  flank: [1293, 694],
  ground: [941, 844],
  leg: [
    [554, 1124, 1254],
    [602, 1128, 1254],
    [652, 1133, 1244],
    [694, 1132, 1228],
    [748, 1130, 1207],
    [808, 1128, 1192],
    [843, 1126, 1189],
    [850, 1125, 1191],
    [860, 1122, 1195],
    [872, 1122, 1197],
    [885, 1126, 1194],
    [892, 1134, 1187],
    [896, 1149, 1177],
    [898, 1153, 1165],
  ],
  tail: [
    [1388, 771],
    [1421, 815],
    [1386, 848],
    [1214, 862],
  ],
}
const grey: Cat = {
  name: 'Tayo',
  radius: 91,
  skull: [1067, 382],
  nose: [1119, 391],
  left: [1068.4, 378.1, 12.4, 9.3, 0.24],
  right: [1122.5, 357.2, 8.2, 10.6, -0.36],
  ears: [
    [971, 316],
    [1093, 266],
  ],
  looking: [0.52, -0.43],
  paw: [1061, 767],
  side: -1,
  cuff: 747,
  elbow: 625,
  floor: 762,
  flank: [965, 635],
  ground: [733, 769],
  leg: [
    [516, 970, 1081],
    [553, 974, 1081],
    [603, 985, 1077],
    [635, 994, 1077],
    [675, 1010, 1079],
    [721, 1026, 1083],
    [745, 1030, 1085],
    [751, 1031, 1087],
    [761, 1029, 1091],
    [772, 1029, 1093],
    [780, 1035, 1088],
    [786, 1046, 1079],
    [788, 1055, 1068],
  ],
  tail: [
    [904, 686],
    [828, 710],
    [852, 742],
    [964, 752],
  ],
}
const tiger: Cat = {
  name: 'Feli',
  radius: 79,
  skull: [1266, 391],
  nose: [1273, 417],
  left: [1233.5, 391.7, 12.7, 9, 0.21],
  right: [1295, 379, 11.3, 10.7, -0.39],
  ears: [
    [1168, 315],
    [1312, 280],
  ],
  looking: [0.02, -0.08],
  paw: [1270, 765],
  side: 1,
  cuff: 746,
  elbow: 628,
  floor: 755,
  flank: [1374, 633],
  ground: [1522, 821],
  leg: [
    [511, 1266, 1354],
    [550, 1263, 1357],
    [588, 1260, 1344],
    [632, 1257, 1332],
    [677, 1254, 1309],
    [720, 1250, 1298],
    [742, 1248, 1296],
    [750, 1244, 1296],
    [761, 1241, 1300],
    [771, 1243, 1300],
    [777, 1249, 1296],
    [782, 1261, 1289],
    [784, 1268, 1280],
  ],
  tail: [
    [1439, 715],
    [1491, 717],
    [1567, 725],
    [1608, 745],
  ],
}
export const portraits: Record<Picture, Cat[]> = { past: [past], future: [future], rooftop: [grey, tiger] }
