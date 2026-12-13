import type { Relic } from '../core/story'
import { Kit, pi, turn, type Vec } from './kit'
import { brass, ink, iron, teal } from './architecture'

/** These are memories the cat notices. The bird's home, chimes and plants
 * remain in the world once discovered. The journal keeps their impressions. */
export function curio(k: Kit, a: Relic) {
  const { x, y, z } = a
  const p = (u: number, h: number, v: number): Vec => [x + u, y + h, z + v]
  const lamp = (u: number, h: number, v: number, r: number) =>
    k.blob('light', 0xffe6aa, ...p(u, h, v), r, r, r, 6)
  k.shade(x, y, z, 0.82, 0.82)
  switch (a.id) {
    case 'watch': {
      k.cyl('gold', brass, x, y + 0.056, z, 0.133, 0.067, 0.144, 20)
      k.panel('dial', 0xffffff, x, y + 0.093, z, 0.207, 0.207)
      k.ring('gold', brass, x, y + 0.099, z, 0.132, 0.013)
      k.ring('gold', brass, x + 0.17, y + 0.05, z, 0.038, 0.0095)
      for (let i = 0; i < 21; i++)
        k.ring(
          'gold',
          brass,
          x + 0.21 + Math.sin(i * 0.27) * 0.11,
          y + 0.023,
          z + i * 0.021,
          0.017,
          0.007,
          -pi / 2 + (i % 2) * 0.84,
          0,
          7,
        )
      break
    }
    case 'nests': {
      k.cyl('bark', 0x896249, x, y + 0.053, z, 0.21, 0.103, 0.288, 12)
      for (let j = 0; j < 8; j++)
        k.ring(
          'plank',
          0xefbc73,
          x,
          y + 0.1 + j * 0.018,
          z,
          0.28 + k.random() * 0.09,
          0.03,
          -pi * 0.5 + k.random() * 0.25,
          k.random() * pi,
          10,
        )
      for (let i = 0; i < 18; i++) {
        const a = (turn * i) / 18,
          b = a + 0.93
        k.rod(
          'plank',
          i % 3 ? 0xb8874a : 0xdfb57b,
          p(0.378 * Math.sin(a), 0.252, 0.378 * Math.cos(a)),
          p(0.314 * Math.sin(b), 0.174, 0.314 * Math.cos(b)),
          0.012,
          0.003,
          4,
        )
      }
      for (let j = 0; j < 3; j++) {
        const X = x + 0.131 * Math.cos(j * 2.08),
          Z = z + 0.134 * Math.sin(j * 2.08)
        k.blob('plain', 0xcde1c7, X, y + 0.203, Z, 0.088, 0.116, 0.084, 13, 0.4, j * 0.8)
        for (let i = 0; i < 6; i++)
          k.blob(
            'plain',
            0x847055,
            X + k.random() * 0.04,
            y + 0.312 - i * 0.003,
            Z + 0.01 * i,
            0.008,
            0.007,
            0.008,
            5,
          )
      }
      const X = x + 0.095,
        Z = z + 0.264
      k.ring('gold', brass, X, y + 0.258, Z, 0.091, 0.022)
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * turn
        k.box(
          'gold',
          brass,
          X + Math.sin(a) * 0.11,
          y + 0.258,
          Z + Math.cos(a) * 0.11,
          0.019,
          0.027,
          0.039,
          0,
          a,
        )
      }
      break
    }
    case 'chimes': {
      // Five small pipes hang from the bar on the gable, each tuned to a different length.
      for (let j = 0; j < 5; j++) {
        const X = -23.95 + j * 0.28,
          Y = 3.324 + j * 0.03,
          Z = -2.64
        const h = 0.68 - j * 0.085
        k.rod('metal', iron, [X, 4.114, Z], [X, Y, Z], 0.009, 0.007, 4)
        k.cyl('gold', j % 2 ? 0xaacccd : brass, X, Y - h * 0.5, Z, 0.057, h, 0.057, 12)
        for (const H of [Y - 0.056, Y - h + 0.032]) k.ring('copper', brass, X, H, Z, 0.057, 0.009)
        k.cyl('plain', ink, X, Y - h - 0.002, Z, 0.044, 0.005, 0.044, 9)
        k.rod('metal', ink, [X, Y - h, Z], [X, Y - h - 0.119, Z], 0.006)
        k.blob('gold', brass, X, Y - h - 0.125, Z, 0.045, 0.071, 0.044)
      }
      k.rod('metal', iron, [-23.392, 3.83, -2.681], p(-0.041, 0.578, 0.163), 0.008)
      k.ring('gold', brass, ...p(-0.041, 0.53, 0.163), 0.08, 0.014, 0)
      k.box('linen', 0xb23b21, ...p(-0.041, 0.353, 0.176), 0.097, 0.25, 0.016, 0.06, -0.25)
      break
    }
    case 'feather': {
      const quill = (u: number, d = 0): Vec =>
        p((u - 0.5) * 0.49 + d * 0.83, 0.028 + 0.185 * u ** 2, 0.345 - u * 0.72 + d * 0.56)
      for (let j = 1; j <= 27; j++) {
        const u = j / 27,
          v = (j - 1) / 27
        k.rod('plain', 0xf3dec2, quill(v), quill(u), 0.012 * (1 - v) + 0.002, 0.007 * (1 - v) + 0.002, 6)
        if (j < 5) continue
        for (const sign of [-1, 1]) {
          const width = sign * (0.073 + 0.042 * sign * 0.46) * Math.sin((pi * (v - 0.13)) / 0.87) ** 0.58
          const a = quill(v),
            b = quill(u),
            c = quill(Math.min(1, u + 0.088), width),
            d = quill(Math.min(1, v + 0.077), width * 0.91)
          const color = j < 10 ? 0xe9e0ca : j > 21 ? 0x558aa3 : 0x233d61
          k.tri('fabric', color, a, b, c)
          k.tri('fabric', color, c, d, a)
        }
      }
      break
    }
    case 'lace': {
      // A spool, a loose end and the unfinished cuff on two crossed needles.
      k.cyl('plank', 0xe8c08a, x, y + 0.167, z, 0.061, 0.302, 0.061, 12)
      for (const h of [0.027, 0.317]) k.cyl('plank', 0xdead6b, x, y + h, z, 0.124, 0.046, 0.124, 20)
      for (let i = 0; i < 18; i++)
        k.ring(
          'fabric',
          i % 3 ? 0x256fa2 : 0x3e92c5,
          x,
          y + 0.057 + i * 0.014,
          z,
          0.094,
          0.013,
          -pi / 2 + 0.065 * Math.sin(i),
          0,
          17,
        )
      let last = p(0.071, 0.117, 0.052)
      for (let i = 0; i <= 26; i++) {
        const u = i / 26,
          b = p(
            0.044 + u * 0.396 + 0.097 * Math.sin(u * turn * 1.5),
            0.016 + 0.09 * (1 - u) ** 10,
            0.065 + u * 0.318,
          )
        k.rod('fabric', 0x2d87c7, last, b, 0.007, 0.007, 4, true)
        last = b
      }
      for (const sign of [-1, 1]) {
        k.rod(
          'plank',
          0xe8c28c,
          p(0.238, 0.044, 0.322 + 0.21 * sign),
          p(0.703, 0.086, 0.313 - 0.21 * sign),
          0.006,
          0.014,
        )
        k.blob('plank', 0xc78544, ...p(0.703, 0.086, 0.313 - 0.21 * sign), 0.022, 0.022, 0.022)
      }
      for (let i = 0; i < 14; i++)
        k.blob(
          'linen',
          i === 4 || i === 6 ? 0xffe3ab : 0x2279a8,
          ...p(0.441, 0.035, 0.28 + i * 0.019),
          0.092,
          0.026,
          0.024,
        )
      break
    }
    case 'fig': {
      k.cyl('plain', 0xd8d6ba, ...p(0, 0.034, 0), 0.193, 0.061, 0.323, 32)
      k.ring('plain', 0xffffe2, ...p(0, 0.067, 0), 0.309, 0.019)
      k.ring('plain', 0x29435e, ...p(0, 0.072, 0), 0.273, 0.007)
      const core = p(0.032, 0.174, 0.017)
      k.blob('plain', 0x5c345a, ...core, 0.132, 0.135, 0.129, 14)
      k.cyl('plain', 0x664561, ...p(0.032, 0.311, 0.017), 0.107, 0.145, 0.028, 13)
      k.rod('plank', 0x98714a, p(0.032, 0.373, 0.017), p(0.052, 0.415, 0.021), 0.021, 0.009)
      for (let j = 0; j < 7; j++) {
        const a = (turn * j) / 7
        k.rod(
          'plain',
          0x81586b,
          p(0.032 + 0.132 * Math.cos(a), 0.17, 0.017 + 0.132 * Math.sin(a)),
          p(0.032 + 0.032 * Math.cos(a), 0.38, 0.017 + 0.032 * Math.sin(a)),
          0.005,
          0.003,
          5,
        )
      }
      k.blob('plain', 0x85394c, ...p(-0.134, 0.107, 0.099), 0.105, 0.056, 0.117, 14)
      k.blob('plain', 0xf8cf9b, ...p(-0.134, 0.138, 0.099), 0.1, 0.035, 0.104, 14)
      k.blob('plain', 0xea6654, ...p(-0.134, 0.153, 0.099), 0.087, 0.026, 0.093, 14)
      for (let j = 0; j < 25; j++)
        lamp(-0.134 + k.random() * 0.113 - 0.056, 0.178, 0.099 + k.random() * 0.11 - 0.055, 0.005)
      break
    }
    case 'ticket': {
      k.box('plank', 0x8c4c30, ...p(0, 0.047, 0), 0.593, 0.092, 0.408, 0, 0.25)
      k.box('fabric', 0xe8c687, ...p(0, 0.102, 0), 0.578, 0.023, 0.386, 0, 0.25)
      k.box('linen', 0x2a5c60, ...p(0, 0.143, 0.019), 0.53, 0.042, 0.382, 0, 0.19)
      k.box('plain', 0xffebbc, ...p(0.062, 0.177, 0.051), 0.521, 0.014, 0.196, 0, -0.209)
      k.panel('fare', 0xffffff, ...p(0.062, 0.186, 0.051), 0.502, 0.155, -pi / 2, -0.209)
      for (let i = 0; i < 4; i++)
        k.cyl('plain', 0x694839, ...p(0.268 + i * 0.009, 0.187, 0.024 - i * 0.035), 0.009, 0.004, 0.009, 7)
      break
    }
    case 'boat': {
      for (const sign of [-1, 1]) {
        const A = p(-0.35, 0.043, 0),
          B = p(0.35, 0.043, 0),
          C = p(0.494, 0.242, 0),
          D = p(-0.494, 0.242, 0)
        const M = p(0, 0.171, 0.143 * sign),
          L = p(-0.302, 0.041, 0.093 * sign),
          R = p(0.302, 0.041, 0.093 * sign)
        const paper = sign === 1 ? 0xf9dcac : 0xe9c086
        k.tri('fabric', paper, L, R, M)
        k.tri('fabric', paper, L, M, D)
        k.tri('fabric', paper, M, R, C)
        k.tri('fabric', 0xf0cd91, L, D, A)
        k.tri('fabric', 0xf0cd91, R, B, C)
        k.tri('fabric', 0xffedc4, p(-0.31, 0.121, 0.043 * sign), p(0, 0.442, 0), p(0.31, 0.121, 0.043 * sign))
        k.rod('plain', 0x994937, M, C, 0.006, 0.003, 4)
        k.rod('plain', 0x994937, D, M, 0.003, 0.006, 4)
        k.rod('plain', 0xe1b87c, A, L, 0.027, 0.012, 4)
        k.rod('plain', 0xe1b87c, B, R, 0.027, 0.012, 4)
      }
      break
    }

    case 'rain': {
      k.cyl('copper', 0x815b3d, ...p(0, 0.045, 0), 0.228, 0.09, 0.19, 21)
      k.cyl('copper', teal, ...p(0, 0.128, 0), 0.174, 0.122, 0.337, 28)
      k.cyl('water', 0xbadad2, ...p(0, 0.188, 0), 0.32, 0.014, 0.32, 30)
      k.ring('gold', brass, ...p(0, 0.196, 0), 0.328, 0.018, -pi / 2, 0, 24)
      k.rod('copper', teal, p(0.249, 0.13, -0.154), p(0.249, 0.873, -0.154), 0.027)
      k.rod('copper', teal, p(0.249, 0.866, -0.154), p(0, 0.781, 0), 0.045, 0.032)
      k.cyl('gold', brass, ...p(0, 0.773, 0), 0.046, 0.078, 0.055, 12)
      k.blob('wet', 0xb9fbff, ...p(0, 0.706, 0), 0.03, 0.049, 0.03)
      for (const r of [0.095, 0.156, 0.23]) k.ring('wet', 0xa7cddd, ...p(0, 0.205, 0), r, 0.006)
      break
    }
    case 'orchid': {
      k.cyl('clay', 0x7d4838, ...p(0, 0.156, 0), 0.137, 0.278, 0.186, 17)
      k.cyl('plank', 0x352215, ...p(0, 0.291, 0), 0.182, 0.025, 0.184, 19)
      k.ring('copper', brass, ...p(0, 0.28, 0), 0.188, 0.02)
      const stem = (t: number) =>
        p(-0.197 * Math.sin(t * 3.67), 0.301 + t * 0.595, -0.089 * Math.sin(t * 4.4))
      for (let i = 0; i < 11; i++) k.rod('plain', 0x658442, stem(i / 11), stem((i + 1) / 11), 0.012, 0.011, 5)
      for (let i = 0; i < 6; i++) {
        const a = (turn * i) / 6
        k.blob(
          'plain',
          0x447542,
          ...p(0.148 * Math.sin(a), 0.378, 0.148 * Math.cos(a)),
          0.067,
          0.043,
          0.211,
          8,
          -0.321,
          a,
        )
      }
      for (const t of [0.596, 0.819, 1]) {
        const [u, h, v] = stem(t)
        for (let i = 0; i < 5; i++) {
          const a = (turn * i) / 5
          k.blob(
            'plain',
            i === 0 ? 0xffbe53 : 0xffe6bc,
            u + 0.075 * Math.sin(a),
            h + 0.066 * Math.cos(a),
            v,
            0.064,
            0.082,
            0.022,
            10,
            -0.18,
            0.06,
            -a,
          )
        }
        k.blob('plain', 0xf0a42c, u, h - 0.031, v + 0.036, 0.055, 0.083, 0.045)
        k.blob('light', 0xffe681, u, h, v + 0.086, 0.031, 0.024, 0.021)
      }
      break
    }
    case 'letter': {
      k.box('linen', 0xf0d4a2, ...p(0, 0.039, 0), 0.619, 0.064, 0.413, 0, -0.06)
      k.box('plain', 0xffedc1, ...p(0, 0.084, 0.013), 0.63, 0.023, 0.386)
      k.tri('fabric', 0xfae0ab, p(-0.31, 0.097, -0.177), p(0, 0.119, 0.056), p(0.31, 0.097, -0.177))
      for (const sx of [-1, 1])
        k.rod('plank', 0xb29666, p(0.31 * sx, 0.097, -0.177), p(0, 0.119, 0.056), 0.005)
      k.cyl('plain', 0x992d21, ...p(0, 0.129, 0.054), 0.084, 0.023, 0.079, 12)
      k.ring('plain', 0xd45532, ...p(0, 0.145, 0.054), 0.062, 0.008)
      k.cyl('gold', brass, ...p(0, 0.145, 0.054), 0.018, 0.006, 0.02, 6)
      k.ring('metal', iron, ...p(-0.229, 0.115, 0.173), 0.066, 0.009, -pi / 2, 0.27)
      k.rod('metal', iron, p(-0.198, 0.115, 0.211), p(-0.097, 0.105, 0.398), 0.012)
      for (let i = 0; i < 2; i++)
        k.rod(
          'metal',
          iron,
          p(-0.101 - i * 0.011, 0.105, 0.39 - i * 0.026),
          p(-0.056 - i * 0.011, 0.105, 0.365 - i * 0.026),
          0.009,
        )
      break
    }
    case 'moth': {
      const c = 0xe5edbf
      k.rod('plank', 0xf9eccd, p(0, 0.065, -0.127), p(0, 0.051, 0.157), 0.036, 0.017, 9)
      for (const sign of [-1, 1]) {
        k.blob(
          'plain',
          c,
          ...p(0.132 * sign, 0.126, -0.065),
          0.167,
          0.026,
          0.097,
          14,
          0.18,
          0.232 * sign,
          0.453 * sign,
        )
        k.blob(
          'plain',
          0xc7d4a3,
          ...p(0.111 * sign, 0.121, 0.052),
          0.129,
          0.018,
          0.112,
          14,
          0.135,
          -0.243 * sign,
          0.394 * sign,
        )
        k.rod('plain', 0xcad09d, p(0.132 * sign, 0.092, 0.093), p(0.16 * sign, 0.054, 0.31), 0.057, 0.006, 8)
        k.blob(
          'plain',
          0x515e4d,
          ...p(0.159 * sign, 0.157, -0.059),
          0.044,
          0.009,
          0.048,
          12,
          0,
          0,
          0.456 * sign,
        )
        k.blob(
          'plain',
          0xaa7b35,
          ...p(0.159 * sign, 0.162, -0.059),
          0.032,
          0.009,
          0.033,
          12,
          0,
          0,
          0.456 * sign,
        )
        lamp(0.158 * sign, 0.176, -0.059, 0.015)
        k.rod(
          'plank',
          0x6a4830,
          p(0.019 * sign, 0.068, -0.117),
          p(0.068 * sign, 0.159, -0.212),
          0.006,
          0.002,
          5,
        )
      }
      break
    }
    case 'weight': {
      k.cyl('metal', 0x9b713b, ...p(0, 0.114, 0), 0.243, 0.211, 0.216, 18)
      k.cyl('gold', 0xd69c46, ...p(0, 0.237, 0), 0.218, 0.059, 0.212, 20)
      for (const h of [0.031, 0.087, 0.227])
        k.ring('gold', brass, ...p(0, h, 0), h < 0.1 ? 0.237 : 0.212, 0.017)
      k.ring('gold', brass, ...p(0, 0.272, 0), 0.176, 0.009)
      k.blob('metal', 0x62412d, ...p(0, 0.267, 0.043), 0.069, 0.004, 0.056, 14)
      for (let i = 0; i < 4; i++) {
        const t = (i - 1.5) * 0.546
        k.blob(
          'metal',
          0x694831,
          ...p(0.132 * Math.sin(t), 0.267, 0.046 - 0.137 * Math.cos(t)),
          0.023,
          0.004,
          0.032,
          10,
          0,
          -t,
        )
      }
      for (let i = 0; i < 9; i++)
        k.ring(
          'iron',
          ink,
          ...p(-0.218 - i * 0.059, 0.049, 0.142 * Math.sin(i * 0.281)),
          0.047,
          0.012,
          i % 2 ? 0 : -pi * 0.5,
          0,
          9,
        )
      break
    }
    case 'meteor': {
      // A splinter of night caught inside a glass sphere.
      k.cyl('verdigris', teal, ...p(0, 0.092, 0), 0.194, 0.164, 0.124, 15)
      k.ring('gold', brass, ...p(0, 0.17, 0), 0.168, 0.021)
      k.blob('glass', 0x6593a5, ...p(0, 0.346, 0), 0.233, 0.233, 0.233, 24)
      k.ring('gold', 0xe8c289, ...p(0, 0.346, 0), 0.254, 0.009, 1.23, 0.69)
      k.ring('copper', brass, ...p(0, 0.346, 0), 0.25, 0.011, 0.201, -0.537)
      k.rod('light', 0xffbd51, p(-0.173, 0.46, 0), p(0.12, 0.269, 0.046), 0.004, 0.026, 8)
      lamp(0.12, 0.269, 0.046, 0.039)
      for (let i = 0; i < 35; i++)
        lamp(
          k.random() * 0.302 - 0.151,
          0.23 + k.random() * 0.241,
          k.random() * 0.22 - 0.11,
          0.004 + k.random() * 0.007,
        )
      break
    }
    case 'twins': {
      k.box('plank', 0x754427, ...p(0, 0.039, 0), 0.843, 0.071, 0.561)
      k.box('fabric', 0x1d394e, ...p(0, 0.077, 0), 0.776, 0.023, 0.507)
      k.ring('gold', brass, ...p(0, 0.092, 0), 0.227, 0.004)
      for (let i = 0; i < 38; i++) lamp(k.random() * 0.71 - 0.355, 0.094, k.random() * 0.456 - 0.228, 0.004)
      for (const side of [-1, 1]) {
        const stars = [
          [0.11, -0.165],
          [0.16, -0.05],
          [0.073, 0.022],
          [0.112, 0.105],
          [0.227, 0.178],
        ]
        const mark = (j: number) => p(side * stars[j][0], 0.099, stars[j][1] + side * 0.023)
        for (let j = 0; j < stars.length; j++) {
          const A = mark(j)
          if (j) k.rod('gold', brass, mark(j - 1), A, 0.005, 0.005, 5)
          k.rod('metal', iron, A, [A[0], A[1] + 0.045, A[2]], 0.006, 0.004, 6)
          k.blob('light', side === 1 ? 0xffda86 : 0xbcedff, A[0], A[1] + 0.045, A[2], 0.013, 0.014, 0.013)
        }
      }
      break
    }
    default:
      throw Error('Missing archive miniature ' + a.id)
  }
}
