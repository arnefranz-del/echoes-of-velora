import type { Deck } from '../world/plan'
import { stairCount, treadTop } from '../world/treads'
import { Kit, pi, turn, type Vec } from './kit'
import { iron, brass, ink, trim } from './architecture'
import { flower, grass, ivy } from './garden'

/** Raised edges of Victoria lilies curl back on themselves. Keep the centre
 * level with the physical floor. Carry the last few millimetres of the
 * radial texture round the lip so the fine copper veins remain continuous. */
function giantLeaf(k: Kit, d: Deck) {
  const { x, y, z } = d
  const n = 120,
    phase = k.random() * turn
  const point = (a: number, r: number, h = 0): Vec => {
    const radius =
      (1.018 +
        0.016 * Math.sin(5 * a + phase) +
        0.014 * Math.sin(13 * a) +
        0.006 * Math.sin(32 * a - phase)) *
      r
    const lift = 0.007 * Math.sin(6 * a) * r + 0.013 * r ** 5 * Math.cos(11 * a + phase)
    return [x + Math.sin(a) * 1.47 * radius, y + lift + h, z + Math.cos(a) * 1.39 * radius]
  }
  const uv = (a: number, r: number) => [0.5 + r * Math.sin(a + phase), 0.5 + r * Math.cos(a + phase)]
  const edge = (a: number) => {
    const crease = 0.075 * Math.sin(24 * a + phase) + 0.057 * Math.sin(53 * a)
    const gap = Math.min(1, Math.abs(Math.sin(2 * a + phase)) * 9)
    const h =
      (0.099 + 0.018 * Math.sin(9 * a) + 0.021 * Math.cos(3 * a + phase) + 0.013 * crease) *
      (0.24 + 0.76 * gap)
    return [
      { p: point(a, 0.976), uv: uv(a, 0.468) },
      { p: point(a, 0.995, 0.013), uv: uv(a, 0.476) },
      { p: point(a, 1 + crease * 0.024, h * 0.765), uv: uv(a, 0.487) },
      { p: point(a, 0.997 + crease * 0.049, h), uv: uv(a, 0.4974) },
      { p: point(a, 0.989 + crease * 0.055, h - 0.009), uv: uv(a, 0.481) },
      { p: point(a, 1.005 + crease * 0.028, h * 0.724), uv: uv(a, 0.494) },
      { p: point(a, 1.001, -0.017), uv: uv(a, 0.48) },
      { p: point(a, 0.87, -0.085), uv: uv(a, 0.43) },
      { p: point(a, 0.548, -0.223), uv: uv(a, 0.27) },
      { p: point(a, 0.29, -0.392), uv: uv(a, 0.15) },
    ]
  }
  const core: Vec = [x, y - 0.002, z]
  let q = edge(0)
  for (let i = 0; i < n; i++) {
    const a = (i * turn) / n,
      b = ((i + 1) * turn) / n,
      next = edge(b)
    k.tri('lily', 0xebffd9, core, q[0].p, next[0].p, [0.5, 0.5, ...q[0].uv, ...next[0].uv])
    for (let j = 1; j < q.length; j++) {
      const u = q[j - 1],
        v = q[j],
        w = next[j - 1],
        s = next[j]
      const lit = 0.94 + 0.057 * Math.cos(21 * a + phase)
      const c =
        j < 4 ? k.tint(0xe9da98, lit) : j === 4 ? 0xffddaa : j < 6 ? 0xd4af76 : k.tint(0xb67542, lit * 0.64)
      k.tri('lily', c, u.p, v.p, s.p, [...u.uv, ...v.uv, ...s.uv])
      k.tri('lily', c, u.p, s.p, w.p, [...u.uv, ...s.uv, ...w.uv])
    }
    k.lod(2)
    if (i % 5 === 0) {
      // Forked radial ribs are exposed to the water on the underside.
      const angle = a - phase
      const middle = point(angle, 0.81, -0.128)
      k.rod('leaf', 0x945530, point(angle, 0.36, -0.381), middle, 0.023, 0.014, 5, true)
      for (const sign of [-1, 1])
        k.rod('leaf', 0xa3613c, middle, point(angle + sign * 0.077, 0.996, -0.016), 0.012, 0.005, 4, true)
    }
    if (i % 2 === 0) {
      const spine = q[5].p
      k.rod('leaf', 0xb8753b, spine, point(a, 1.023, spine[1] - y + 0.01), 0.0032, 0.0007, 4, true)
    }
    k.lod(0)
    q = next
  }
  k.cyl('leaf', 0x628736, x, y - 0.456, z, 0.084, 0.832, 0.126, 9)
  k.lod(1)
  for (let j = 0; j < 68; j++) {
    const a = k.random() * turn,
      r = 0.008 + k.random() ** 3 * 0.025
    const p = point(a, 0.085 + 0.819 * Math.sqrt(k.random()), r * 0.14 + 0.002)
    k.blob('dew', 0xc2eceb, ...p, r, r * (0.6 + k.random() * 0.23), r * 0.947, 8)
  }
  for (let i = 0; i < 3; i++) {
    const p = point(turn * 0.28 + i * 0.094, 0.87, 0.008)
    flower(k, ...p, 0.17 + k.random() * 0.16, i === 1 ? 0xffbe87 : 0xffe6d5)
  }
  k.lod(0)
}

export function link(k: Kit, d: Deck, future: boolean) {
  if (d.kind === 'float') {
    giantLeaf(k, d)
    return
  }
  const { w, x, y, z, id, riseX, riseZ } = d
  const alongX = w > d.d
  const run = alongX ? w : d.d,
    width = alongX ? d.d : w
  const slope = alongX ? riseX : riseZ
  const L = Math.hypot(run, slope)
  const angle = Math.atan2(slope, run)
  const ridge = (f: number, off: number, dy: number): Vec => [
    x + (alongX ? run * (f - 0.5) : off),
    y + slope * (f - 0.5) + dy,
    z + (alongX ? off : run * (f - 0.5)),
  ]
  const deck = (
    material: Parameters<Kit['box']>[0],
    tint: number,
    f: number,
    off: number,
    dy: number,
    len: number,
    thick: number,
    breadth: number,
  ) => {
    k.box(
      material,
      tint,
      ...ridge(f, off, dy),
      alongX ? len : breadth,
      thick,
      alongX ? breadth : len,
      alongX ? 0 : -angle,
      0,
      alongX ? angle : 0,
    )
  }
  const magic = id === 'refraction'
  const step = d.kind === 'steps'
  const rail = id === 'viaduct'
  const patina = d.surface === 'metal'
  const count = step ? stairCount(d) : Math.ceil(L / (magic ? 0.81 : 0.29))
  if (!magic) {
    deck(
      step ? 'wall' : patina ? 'metal' : 'plank',
      step ? 0xd4bb9b : 0x51483c,
      0.5,
      0,
      -0.139,
      L,
      0.111,
      width - 0.06,
    )
  }
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count
    const c = step ? 0xf9e4c1 : patina ? (future ? 0xc0e1ce : 0xaf8766) : 0xd9b490
    const thickness = magic ? 0.128 : step ? 0.22 : 0.104
    const off = ((-thickness * L) / run) * 0.5
    const seam = magic ? 0.05 : step ? 0.005 : 0.012
    if (step)
      k.box(
        'stone',
        0xf3dcb3,
        x,
        treadTop(d, i, count) - thickness * 0.5,
        z + run * (f - 0.5),
        width,
        thickness,
        run / count - seam,
      )
    else
      deck(
        magic ? 'frost' : patina ? 'verdigris' : 'plank',
        magic ? [0x70cfe7, 0x879bdc, 0x9cebda, 0xe5bc8d][i % 4] : c,
        f,
        0,
        off,
        L / count - seam,
        thickness,
        width,
      )
    if (magic) {
      deck('light', [0x86fff9, 0xc0afff, 0xffd68c][i % 3], f, 0, -0.015, 0.026, 0.037, width)
      deck('glass', 0x376f82, f, 0, -0.26, L / count - 0.02, 0.34, width * 0.74)
    }
    k.lod(2)
    if (i % 2 === 0)
      for (const j of [-1, 1]) {
        const pt = ridge(f, j * (width * 0.5 - 0.103), 0.006)
        if (!step) k.cyl('iron', ink, ...pt, 0.019, 0.012, 0.02, 6)
      }
    k.lod(0)
  }
  for (const i of [-1, 1]) {
    const near = width * 0.5 - 0.044
    deck(step ? 'wall' : 'iron', step ? trim : iron, 0.5, i * near, -0.11, L, 0.292, 0.112)
    deck(
      magic ? 'light' : 'metal',
      magic ? 0x9de8ef : patina ? 0x7e806e : 0x74513c,
      0.5,
      i * near,
      0.036,
      L,
      0.042,
      0.083,
    )
    if (rail) deck('metal', 0x947b6d, 0.5, i * 0.48, 0.029, L, 0.058, 0.081)
    const segments = Math.max(2, Math.floor(run / 1.94))
    for (let m = 0; m < segments; m++) {
      const f = m / segments,
        next = (m + 1) / segments
      const post = ridge(f, i * near, -0.19),
        end = ridge(next, i * near, -0.19),
        bottom = ridge((f + next) / 2, i * near, step ? -1.27 : -0.68)
      k.rod('metal', iron, post, bottom, 0.056, 0.04, 5, true)
      k.rod('metal', iron, bottom, end, 0.04, 0.056, 5, true)
      if ((step || width > 2.2 || magic) && run > 3) {
        const high = magic ? 0.39 : 0.89
        if (!m) k.rod('iron', ink, ridge(f, i * near, -0.07), ridge(f, i * near, high), 0.049, 0.029)
        k.rod('iron', ink, ridge(next, i * near, -0.07), ridge(next, i * near, high), 0.049, 0.029)
        k.rod(
          magic ? 'light' : 'copper',
          magic ? 0x99f4eb : brass,
          ridge(f, i * near, high),
          ridge(next, i * near, high),
          0.041,
        )
        if (!magic)
          k.cable('metal', ink, ridge(f, i * near, 0.46), ridge(next, i * near, 0.46), 0.08, 0.015, 6)
      }
    }
  }
  if (rail) {
    for (let i = 0; i < 9; i++) {
      const pt = ridge((i + 1) / 11, 0.553, 0.027)
      grass(k, ...pt, 0.29, 0.88, 23)
      ivy(k, pt[0] + 0.17, pt[1], pt[2], 0.76 + k.random() * 2.2)
    }
  }
}
