import type { Props } from './props'
import { Kit, pi, turn, type Vec } from './kit'
import { iron, brass, trim, ink, teal, clock, cap, workshopFront } from './architecture'
import { plantPots } from '../world/planters'
import { planter, ivy } from './garden'
import { alarm, worktop, type Block } from '../world/plan'
export function gear(k: Kit, x: number, y: number, z: number, r: number, n = 16, flipped = false) {
  const color = flipped ? 0xac6840 : brass
  k.ring('gold', color, x, y, z, r * 0.84, r * 0.079, 0, 0, n * 2)
  k.ring('metal', color, x, y, z, r * 0.24, r * 0.09, 0, 0, n)
  for (let i = 0; i < n; i++) {
    const a = (turn * i) / n
    k.box(
      'gold',
      color,
      x + r * Math.cos(a) * 0.938,
      y + r * Math.sin(a) * 0.938,
      z,
      r * 0.205,
      r * 0.154,
      0.05,
      0,
      0,
      a,
    )
    if (i % 4 === 0)
      k.rod(
        'gold',
        color,
        [x + Math.cos(a) * r * 0.23, y + Math.sin(a) * r * 0.23, z],
        [x + Math.cos(a) * r * 0.81, y + Math.sin(a) * r * 0.81, z],
        0.05 * r,
        0.041 * r,
        5,
      )
  }
}
type P = [number, number]

// Use one UV field for all pieces of the inlay. The cream, madder and indigo
// motifs run through the same worn flecks, even across a thread of another dye.
function carpet(k: Kit) {
  const level = k.lodLevel
  k.lod(2)
  const center = 5.96
  k.box('rug', 0xd9b7a3, 0, 0.009, center, 3.75, 0.018, 3.19)
  const sand = 0xe0b57e,
    rose = 0xb8724d,
    indigo = 0x303647,
    wine = 0x773431
  const triangle = (c: number, y: number, a: P, b: P, d: P) => {
    if ((b[0] - a[0]) * (d[1] - a[1]) > (d[0] - a[0]) * (b[1] - a[1])) [b, d] = [d, b]
    const uv = ([x, z]: P) => [x * 0.74, z * 0.74]
    const point = ([x, z]: P): Vec => [x, 0.0192 + y * 0.00081, z + center]
    k.tri('wall', k.tint(c, 2.52), point(a), point(b), point(d), [...uv(a), ...uv(b), ...uv(d)])
  }
  const patch = (c: number, y: number, a: P, b: P, d: P, e: P) => {
    triangle(c, y, a, b, d)
    triangle(c, y, a, d, e)
  }
  const stitch = (c: number, y: number, a: P, b: P, t: number) => {
    const length = Math.hypot(a[0] - b[0], a[1] - b[1])
    const p = (u: P, n: number): P => [
      u[0] + ((b[1] - a[1]) * n * t * 0.5) / length,
      u[1] - ((b[0] - a[0]) * n * t * 0.5) / length,
    ]
    patch(c, y, p(a, -1), p(a, 1), p(b, 1), p(b, -1))
  }
  const diamond = (c: number, y: number, x: number, z: number, r: number, h = r) =>
    patch(c, y, [x - r, z], [x, z - h], [x + r, z], [x, z + h])
  const star = (x: number, z: number, r: number) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      const pt = (h: number, t: number): P => [x + r * h * Math.cos(a + t), z + r * h * Math.sin(a + t)]
      triangle(i % 2 ? rose : sand, 6, pt(0.46, -pi / 8), pt(1, 0), pt(0.46, pi / 8))
      triangle(indigo, 6, [x, z], pt(0.46, -pi / 8), pt(0.46, pi / 8))
    }
    diamond(sand, 7, x, z, r * 0.26)
  }
  // Mirrored sawtooth guard stripes and the knotted warp ends.
  for (const s of [-1, 1]) {
    for (const [inset, width, c] of [
      [0.045, 0.019, sand],
      [0.072, 0.013, rose],
      [0.175, 0.166, indigo],
      [0.26, 0.014, rose],
      [0.294, 0.026, sand],
      [0.328, 0.013, rose],
    ]) {
      const x = 1.875 - inset,
        z = 1.595 - inset
      stitch(c, 0, [-x, z * s], [x, z * s], width)
      stitch(c, 0, [s * x, -z], [s * x, z], width)
    }
    for (const vertical of [false, true]) {
      const len = vertical ? 1.42 : 1.7,
        n = vertical ? 14 : 17
      const edge = (u: number, v: number): P => (vertical ? [1.7 * s + v, u] : [u, 1.42 * s + v])
      for (let j = 0; j < n; j++) {
        const u = len * ((2 * (j + 0.5)) / n - 1),
          [x, z] = edge(u, 0)
        const v = j % 2 ? 0.055 : -0.055
        stitch(rose, 1, edge(u - 0.1, v), edge(u, -v), 0.017)
        stitch(rose, 1, edge(u, -v), edge(u + 0.1, v), 0.017)
        diamond(j % 2 ? sand : rose, 2, x, z, 0.052)
        diamond(j % 2 ? wine : indigo, 3, x, z, 0.027)
      }
    }
    for (let i = 0; i < 122; i++) {
      const x = -1.829 + i * 0.0302
      const z = s * (1.638 + k.random() * 0.054)
      const start: P = [x, s * 1.593],
        end: P = [x + (k.random() - 0.5) * 0.032, z]
      const w = 0.009 + k.random() * 0.009
      const strand = (p: P, h: number, u: number): Vec => [p[0] + u * w, h, center + p[1]]
      const color = i % 4 ? 0xcaaa7c : 0x9e7956
      k.tri('fabric', color, strand(start, 0.011, -0.5), strand(start, 0.011, 0.5), strand(end, 0.002, 0.25))
      k.tri('fabric', color, strand(start, 0.011, -0.5), strand(end, 0.002, 0.25), strand(end, 0.002, -0.25))
    }
  }
  // A stepped spandrel in each corner, enclosing a small weaver's star.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const p = (x: number, z: number): P => [sx * x, sz * z]
      const motif = [
        p(1.514, 0.476),
        p(1.356, 0.476),
        p(1.356, 0.658),
        p(1.186, 0.658),
        p(1.186, 0.814),
        p(1.014, 0.814),
        p(1.014, 0.983),
        p(0.83, 0.983),
        p(0.83, 1.23),
      ]
      for (let i = 1; i < motif.length; i++) {
        triangle(indigo, 1, p(1.514, 1.23), motif[i - 1], motif[i])
        stitch(rose, 2, motif[i - 1], motif[i], 0.023)
      }
      star(sx * 1.305, sz * 1.033, 0.162)
      for (const [x, z] of [
        [0.63, 1.113],
        [1.386, 0.343],
        [0.912, 0.669],
      ])
        diamond(rose, 3, x * sx, z * sz, 0.044, 0.061)
    }
  // The central medallion echoes the twelve hour marks on the wall clocks.
  for (let i = 0; i < 24; i++) {
    const a = (i * turn) / 24,
      b = a + turn / 24
    const p = (r: number, t = a): P => [Math.cos(t) * r, Math.sin(t) * r]
    const tip = i % 2 ? 0.774 : 0.963,
      next = i % 2 ? 0.963 : 0.774
    triangle(indigo, 1, [0, 0], p(tip), p(next, b))
    stitch(sand, 2, p(tip), p(next, b), 0.016)
    stitch(rose, 2, p(tip - 0.052), p(next - 0.052, b), 0.023)
    stitch(sand, 2, p(0.463), p(0.463, b), 0.011)
    triangle(wine, 1.4, [0, 0], p(0.438), p(0.438, b))
    if (i % 2 === 0) {
      patch(rose, 3, p(0.48), p(0.606, a - 0.112), p(0.806), p(0.606, a + 0.112))
      patch(sand, 4, p(0.545), p(0.625, a - 0.067), p(0.734), p(0.625, a + 0.067))
      const [x, z] = p(1.062)
      star(x, z, 0.073)
    } else {
      patch(sand, 3, p(0.489), p(0.55, a - 0.053), p(0.652), p(0.55, a + 0.053))
    }
  }
  star(0, 0, 0.407)
  k.lod(level)
}

// An ink elevation of the telescope and its rotunda, in the same proportions
// as the building on Star Heights. The mount faces into the room along -Z.
function elevationPrint(k: Kit) {
  const sepia = 0x5c4232,
    etch = 0x9b7758,
    umber = 0x43332a
  const x = -0.17,
    y = 2.24
  const at = (u: number, v: number, t = 0): Vec => [x - u, y + v, 9.725 - t]
  const stroke = (c: number, w: number, a: P, b: P, depth = 0.009) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    k.panel(
      'plain',
      c,
      ...at((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, depth),
      Math.hypot(dx, dy) + w * 0.67,
      w,
      0,
      pi,
      Math.atan2(dy, dx),
    )
  }
  const path = (c: number, w: number, pts: P[], layer = 0.009) => {
    for (let i = 1; i < pts.length; i++) stroke(c, w, pts[i - 1], pts[i], layer)
  }
  const course = (u: number, v: number, w: number, h: number, c: number, t = 0.007) =>
    k.panel('plain', c, ...at(u, v, t), w, h, 0, pi)
  const arc = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    start: number,
    end: number,
    c: number,
    t: number,
    n = 32,
  ) => {
    const pts: P[] = []
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n
      pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)])
    }
    path(c, t, pts)
  }
  // Walnut rebate, narrow gilt slip and mottled paper behind the ink.
  k.box('plank', 0x935335, ...at(0, 0, -0.061), 2.73, 1.976, 0.095)
  k.panel('wall', k.tint(0xffdfae, 2.88), ...at(0, 0), 2.52, 1.76, 0, pi)
  for (const i of [-1, 1]) {
    k.box('plank', 0x9d613e, ...at(1.307 * i, 0, 0.002), 0.126, 1.98, 0.082)
    k.box('plank', 0x976646, ...at(0, 0.928 * i, 0.002), 2.5, 0.128, 0.082)
    k.box('gold', brass, ...at(1.236 * i, 0, 0.026), 0.019, 1.723, 0.022)
    k.box('gold', brass, ...at(0, 0.854 * i, 0.026), 2.48, 0.022, 0.024)
    course(1.146 * i, 0, 0.009, 1.523, etch)
    course(0, 0.758 * i, 2.3, 0.008, etch)
    course(1.125 * i, 0, 0.003, 1.476, etch)
    course(0, 0.738 * i, 2.25, 0.004, etch)
    k.rod('metal', iron, at(0.91 * i, 1, -0.04), at(0, 1.27, -0.036), 0.009, 0.008, 5, true)
  }
  k.rod('gold', brass, at(0, 1.27, -0.102), at(0, 1.27, 0.004), 0.029, 0.046, 8)
  // Ruled construction lines, elevations, sighting arc and calibration ticks.
  for (const u of [-0.67, -0.464, 0, 0.464, 0.67]) course(u, 0.014, 0.003, 1.241, etch, 0.004)
  for (const v of [-0.512, -0.393, -0.126, 0.361]) course(0, v, 1.886, 0.004, etch, 0.004)
  arc(0, -0.106, 0.738, 0.738, 0, pi, etch, 0.007, 46)
  for (let i = 0; i <= 40; i++) {
    const a = (i * pi) / 40,
      r = i % 5 ? 0.716 : 0.681
    stroke(
      etch,
      0.005,
      [0.737 * Math.cos(a), -0.106 + 0.737 * Math.sin(a)],
      [r * Math.cos(a), -0.106 + r * Math.sin(a)],
    )
  }
  // Plinth with column bases, turned capitals and windows in the drum.
  for (const [v, w, h] of [
    [-0.508, 1.23, 0.019],
    [-0.472, 1.153, 0.014],
    [-0.4, 1.034, 0.015],
    [-0.372, 1.068, 0.022],
    [-0.163, 1.02, 0.013],
    [-0.131, 1.054, 0.031],
    [-0.103, 1.023, 0.008],
  ]) {
    course(0, v, w, h, sepia)
  }
  for (let i = -5; i <= 5; i++) {
    const u = Math.sin(i * 0.276) * 0.475
    course(u, -0.267, 0.012, 0.203, umber)
    course(u + 0.01, -0.267, 0.004, 0.195, etch)
    for (const v of [-0.345, -0.185]) course(u, v, 0.038, 0.014, sepia)
    if (i % 2 === 0) course(u, -0.435, 0.031, 0.042, sepia)
  }
  for (const i of [-1, 1]) {
    path(sepia, 0.009, [
      [0.491 * i, -0.396],
      [0.491 * i, -0.47],
      [0.542 * i, -0.47],
      [0.542 * i, -0.505],
    ])
    course(i * 0.82, -0.348, 0.006, 0.334, etch)
    for (let n = 0; n < 11; n++) course(i * 0.82, -0.504 + 0.031 * n, n % 5 ? 0.029 : 0.077, 0.005, etch)
  }
  for (const r of [0.107, 0.233, 0.385, 0.454]) arc(0, -0.105, r, 0.461, 0, pi, sepia, 0.008)
  arc(0, -0.105, 0.478, 0.472, 0, pi, umber, 0.017)
  // Cross-hatch the unlit side of the dome.
  for (let i = 1; i <= 26; i++) {
    const v = i * 0.0168
    const dx = 0.47 * Math.sqrt(1 - (v / 0.472) ** 2)
    stroke(etch, 0.004, [-dx, -0.105 + v], [-dx * 0.53, -0.115 + v])
  }
  // Telescope with a brass lip and the two orbits of the armillary.
  stroke(umber, 0.105, [0.165, 0.22], [0.576, 0.502], 0.013)
  stroke(etch, 0.073, [0.163, 0.22], [0.574, 0.5], 0.014)
  stroke(umber, 0.031, [0.505, 0.536], [0.605, 0.393], 0.015)
  stroke(umber, 0.023, [0.554, 0.572], [0.654, 0.429], 0.015)
  stroke(umber, 0.034, [0, 0.36], [0, 0.512])
  arc(0, 0.529, 0.099, 0.098, 0, turn, sepia, 0.01, 21)
  arc(0, 0.529, 0.035, 0.092, 0, turn, sepia, 0.006, 17)
  course(0, 0.529, 0.223, 0.009, sepia)
  // The plaque repeats the sign on the observatory. A small ink monogram
  // and the compass scale sit below the section drawing.
  k.panel('stars', 0xf3daac, ...at(0, -0.621, 0.016), 0.63, 0.151, 0, pi)
  for (let n = 0; n < 10; n++) course(-0.92 + n * 0.041, -0.601, n % 2 ? 0.038 : 0.026, 0.032, sepia)
  path(sepia, 0.009, [
    [0.582, -0.595],
    [0.621, -0.56],
    [0.645, -0.555],
    [0.642, -0.672],
    [0.692, -0.609],
    [0.75, -0.547],
    [0.797, -0.539],
    [0.767, -0.561],
    [0.713, -0.649],
    [0.781, -0.608],
    [0.763, -0.636],
    [0.813, -0.622],
    [0.839, -0.594],
    [0.866, -0.642],
    [0.898, -0.612],
    [0.964, -0.616],
  ])
  path(sepia, 0.007, [
    [0.61, -0.67],
    [0.711, -0.648],
    [1.028, -0.635],
    [0.932, -0.662],
  ])
}

function paneling(k: Kit, future: boolean) {
  const level = k.lodLevel
  k.lod(2)
  const stain = future ? 0x789688 : 0xab6d42
  // Joinery sits within the room's edge. The camera can still sweep close
  // along the back of the worktable and below the rim of the drawing.
  for (const sign of [-1, 1]) {
    const centre = 2.28 * sign
    k.box('plank', stain, centre, 0.581, 9.787, 3.2, 1.17, 0.094)
    k.box('plank', 0x7d4428, sign * 0.726, 0.602, 9.694, 0.093, 1.204, 0.178)
    k.box('gold', brass, sign * 0.701, 0.602, 9.6, 0.016, 1.141, 0.02)
  }
  k.box('plank', 0x77412c, 0, 1.248, 9.694, 1.568, 0.096, 0.178)
  k.box('gold', brass, 0, 1.23, 9.603, 1.411, 0.017, 0.019)
  for (const [y, h, d] of [
    [0.096, 0.18, 0.142],
    [0.213, 0.027, 0.161],
    [1.056, 0.058, 0.164],
    [1.128, 0.078, 0.2],
    [1.176, 0.031, 0.221],
    [3.77, 0.107, 0.166],
  ]) {
    if (y > 1.2) k.box('plank', stain, 0, y, 9.768, 7.693, h, d)
    else for (const sign of [-1, 1]) k.box('plank', stain, sign * 2.266, y, 9.768, 3.15, h, d)
  }
  for (let i = -4; i <= 4; i++) {
    if (!i) continue
    const x = Math.sign(i) * (0.735 + 0.775 * (Math.abs(i) - 0.5))
    k.box('plank', stain, x, 0.624, 9.715, 0.699, 0.687, 0.076)
    for (const s of [-1, 1]) {
      k.box('plank', 0x995431, x + 0.343 * s, 0.626, 9.679, 0.037, 0.713, 0.033)
      k.box('plank', 0xac7141, x, 0.626 + 0.342 * s, 9.679, 0.667, 0.038, 0.038)
    }
  }
  elevationPrint(k)
  // A brass wire map of the paired stars. The engraved heads catch the
  // light from the central pendant without becoming another objective.
  const stars: P[] = [
    [-1.761, 2.04],
    [-1.895, 2.518],
    [-2.331, 2.411],
    [-2.528, 2.129],
    [-2.818, 2.335],
    [-3.158, 2.26],
    [-3.353, 2.765],
    [-2.942, 2.846],
    [-2.375, 2.993],
    [-2.073, 3.349],
    [-1.8, 3.188],
  ]
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [7, 8],
    [8, 9],
    [9, 10],
    [8, 2],
  ]) {
    k.rod('gold', brass, [...stars[i], 9.764], [...stars[j], 9.764], 0.009, 0.007, 4, true)
  }
  for (const [i, [x, y]] of stars.entries()) {
    const r = i % 3 ? 0.04 : 0.066
    k.rod('gold', brass, [x, y, 9.83], [x, y, 9.73], r * 0.7, r, 7)
    if (i % 3 === 0)
      for (let n = 0; n < 4; n++) {
        const angle = n * pi * 0.5,
          p = (u: number, v: number): Vec => [
            x + Math.cos(angle) * u + Math.sin(angle) * v,
            y + Math.sin(angle) * u - Math.cos(angle) * v,
            9.757,
          ]
        k.tri('gold', brass, p(0, -0.052), p(n % 2 ? 0.156 : 0.11, 0), p(0, 0.052))
      }
  }
  // Two reference plates hang above the luggage. One slipped a little.
  for (const [x, y, r, a] of [
    [2.093, 2.581, 0.391, 0.052],
    [2.776, 1.768, 0.269, -0.077],
  ]) {
    k.box('plank', 0xb2764c, x, y, 9.785, r * 2.35, r * 2.35, 0.087, 0, pi, a)
    k.panel('wall', k.tint(trim, 2.35), x, y, 9.736, r * 2.12, r * 2.12, 0, pi, a)
    k.panel('mural', 0xe8c9a8, x, y, 9.73, r * 1.79, r * 1.79, 0, pi, a)
  }
  k.lod(level)
}

// Upright storage is measured from the shelf tops of the fitted bookcase,
// with the same clearances in the all-procedural fallback.
function bookcase(k: Kit, props: Props) {
  const level = k.lodLevel
  k.lod(2)
  const heights = [0.173, 0.631, 1.08, 1.545, 2.054, 2.676]
  const leather = [0x6e3327, 0x354a47, 0x883b30, 0x99512e, 0x453533, 0x794329]
  for (const [bay, z] of [2.26, 4.52, 6.8].entries()) {
    if (!props.has('shelf')) {
      for (const side of [-1, 1]) k.box('plank', 0xc5925b, 3.3, 1.649, z + side * 1.082, 1.05, 3.31, 0.092)
      for (const h of [...heights, 3.32]) k.box('plank', 0xd59f6b, 3.3, h - 0.034, z, 1.024, 0.068, 2.129)
    }
    for (const [row, y] of heights.entries()) {
      if (props.has('books') && ((bay === 1 && row === 0) || (bay === 2 && row === 3))) continue
      const gap = (heights[row + 1] ?? 3.32) - y - 0.089
      for (const s of [-1, 1]) {
        // Let the player knock the three foreground spools off the lower shelf.
        if (row === 0 && ((bay === 0 && s > 0) || bay === 2)) {
          for (let j = 0; j < 3; j++) {
            const u = z + s * 0.5 + (j - 1) * 0.259
            k.cyl('plank', 0x97552f, 3.36, y + 0.126, u, 0.109, 0.252, 0.11, 12)
            k.cyl('gold', brass, 3.36, y + 0.22, u, 0.113, 0.021, 0.113, 12)
          }
          continue
        }
        const Z = z + s * 0.495
        const style = (bay * 4 + row * 3 + s + 1) % 7
        if (style === 6 && row > 0) continue
        if (style === 1 || style === 4 || style === 6) {
          // A short run of bound notebooks, with worn gilt spine rules.
          const base = gap * (0.75 + k.random() * 0.15)
          for (let i = 0; i < 6; i++) {
            const c = leather[(bay + 3 * row + (i === 5 ? 2 : i === 4 ? 3 : 0)) % leather.length]
            const h = base * (0.91 + 0.133 * k.random()),
              x = 3.08 + k.random() * 0.07,
              u = Z + (i - 2.5) * 0.11
            k.box('plain', c, x, y + h * 0.5, u, 0.472, h, 0.106)
            k.panel(
              'plain',
              i === 4 ? teal : 0x502e26,
              x - 0.237,
              y + h * 0.69,
              u,
              0.095,
              h * 0.28,
              0,
              -pi * 0.5,
            )
            for (const v of [0.12, 0.56, 0.831, 0.91])
              k.panel('gold', 0xc39c5e, x - 0.24, y + h * v, u, 0.104, 0.007, 0, -pi * 0.5)
          }
        } else if (style === 2 || style === 3) {
          // Round brass and blued steel weights with a small collar and handle.
          let u = Z - 0.286
          for (let i = 0; i < 3; i++) {
            const color = i === 0 ? 0xc68a42 : i === 1 ? 0x536457 : 0x9a6b45
            const r = 0.082 + k.random() * 0.042,
              h = gap * (0.366 + 0.32 * k.random())
            k.cyl('metal', color, 3.046, y + h * 0.5, u, r, h, r * 0.994, 10)
            k.cyl('gold', 0xc89859, 3.046, y + h, u, r * 1.066, 0.034, r * 0.91, 10)
            k.cyl('metal', color, 3.046, y + h + 0.041, u, r * 0.24, 0.054, r * 0.415, 7)
            u += 0.255 + k.random() * 0.07
          }
        } else {
          // A rebated label holder and pull on the brass-parts drawers.
          const h = Math.min(0.332, gap * 0.87)
          k.box('plank', 0xc28957, 3.149, y + h * 0.5, Z, 0.664, h, 0.852)
          k.box('plank', 0xd3a16d, 2.803, y + h * 0.51, Z, 0.079, h * 0.794, 0.781)
          k.panel('gold', 0xdba756, 2.761, y + h * 0.61, Z, 0.272, 0.091, 0, -pi * 0.5)
          k.panel('plain', 0xe8c698, 2.759, y + h * 0.61, Z, 0.239, 0.066, 0, -pi * 0.5)
          for (let i = 0; i < 3; i++)
            k.panel(
              'plain',
              0x604f3a,
              2.756,
              y + h * 0.61 + i * 0.011,
              Z - 0.02,
              0.088 + k.random() * 0.094,
              0.005,
              0,
              -pi * 0.5,
            )
          k.box('metal', iron, 2.73, y + h * 0.286, Z, 0.076, 0.033, 0.162)
        }
      }
    }
  }
  k.lod(level)
}

function movement(k: Kit, x: number, y: number, z: number, r: number, n = 14) {
  // Hollow enough to see the mat beneath the five spokes.
  const H = 0.014
  const point = (a: number, R: number, h = H): Vec => [
    x + Math.cos(a) * r * R,
    y + h,
    z + Math.sin(a) * r * R,
  ]
  const strip = (a: Vec, b: Vec, c: Vec, d: Vec) => {
    k.tri('gold', brass, a, b, c)
    k.tri('gold', brass, a, c, d)
  }
  for (let i = 0; i < n; i++) {
    const a = (turn * i) / n,
      b = (turn * (i + 1)) / n
    strip(point(a, 0.688), point(b, 0.688), point(b, 0.851), point(a, 0.851))
    strip(point(a, 0.851), point(b, 0.851), point(b, 0.851, 0), point(a, 0.851, 0))
    strip(point(b, 0.688), point(a, 0.688), point(a, 0.688, 0), point(b, 0.688, 0))
    k.box('gold', 0xd59c53, ...point(a, 0.908, H * 0.5), 0.19 * r, H - 0.001, 0.122 * r, 0, -a)
  }
  for (let i = 0; i < 5; i++) {
    const a = (turn * i) / 5
    k.box('gold', 0xd5a45f, ...point(a, 0.426, H * 0.5), 0.55 * r, H - 0.002, 0.125 * r, 0, -a)
  }
  k.cyl('gold', brass, x, y + 0.01, z, r * 0.189, 0.02, r * 0.186, 10)
  k.cyl('metal', 0x5d4931, x, y + 0.024, z, r * 0.085, 0.011, r * 0.084, 8)
}

function repairTable(k: Kit) {
  const level = k.lodLevel
  k.lod(2)
  const steel = 0x9ca5a1,
    ebony = 0x392c2a
  // Worn eased edge, front apron and peg rail behind the mantel clock.
  k.box('plank', 0xca8c54, -2.131, 1.043, 3.54, 0.038, 0.045, 5.118)
  k.box('plank', 0xcf8e52, -2.138, 0.934, 3.54, 0.031, 0.061, 5.109)
  k.box('plank', 0xb67c4f, -3.499, 2.259, 3.62, 0.133, 0.182, 4.83)
  k.box('plank', 0xb6703f, -3.49, 2.369, 3.62, 0.185, 0.05, 4.91)
  for (let i = 0; i < 13; i++) {
    const z = 1.485 + i * 0.356
    k.rod('gold', brass, [-3.453, 2.281, z], [-3.274, 2.306, z], 0.018, 0.027, 6)
  }
  // Narrow files and pin vices, their boxwood handles graduated by length.
  for (const i of [1, 2, 3, 7, 8]) {
    const z = 1.485 + i * 0.356,
      stop = 1.84 + (i % 3) * 0.072
    k.ring('metal', 0x896541, -3.345, 2.251, z, 0.052, 0.009, 0, pi / 2, 10)
    k.rod('metal', steel, [-3.345, 2.21, z], [-3.345, stop, z], 0.017, 0.026, 7)
    k.cyl('gold', brass, -3.345, stop, z, 0.044, 0.052, 0.044, 8)
    k.cyl('plank', i % 2 ? 0xd88e52 : 0xb76c3a, -3.345, stop - 0.122, z, 0.038, 0.211, 0.052, 8)
  }
  for (const i of [4, 10]) {
    const z = 1.485 + i * 0.356
    k.ring('metal', steel, -3.344, 2.236, z, 0.074, 0.013, 0, pi / 2, 12)
    k.rod('gold', brass, [-3.386, 2.161, z], [-3.303, 2.161, z], 0.047, 0.048, 8)
    for (const sign of [-1, 1]) {
      k.rod('metal', steel, [-3.344, 2.166, z], [-3.344, 1.726, z + sign * 0.181], 0.03, 0.004, 6)
    }
    k.rod('gold', 0xbd8442, [-3.315, 1.981, z - 0.117], [-3.315, 1.981, z + 0.117], 0.009, 0.009, 6)
  }
  // The empty green strip is an invitation to land. Keep the lamp, tools,
  // loose springs and both clocks well back from the edge.
  const top = worktop
  const felt = top + 0.0007
  k.panel('fabric', 0x30574c, -2.584, felt, 3.54, 0.786, 4.86)
  for (const s of [-1, 1]) {
    k.panel('fabric', 0xb9a977, -2.584, felt + 0.0005, 3.54 + 2.38 * s, 0.706, 0.007)
    k.panel('fabric', 0xb9a977, -2.584 + s * 0.35, felt + 0.0005, 3.54, 0.006, 4.756)
  }
  for (let i = 0; i < 47; i++) {
    const length = i % 5 === 3 ? 0.078 : 0.033
    k.panel('fabric', 0xcab77d, -2.25 - length / 2, felt + 0.0005, 1.24 + i * 0.1, length, 0.006)
  }
  const mat = top + 0.004
  k.box('fabric', 0x272d35, -3.353, top + 0.002, 2.64, 0.706, 0.004, 0.98)
  movement(k, -3.423, mat, 2.427, 0.137, 22)
  movement(k, -3.235, mat, 2.55, 0.083, 12)
  k.ring('gold', 0xc6975b, -3.38, mat + 0.011, 2.855, 0.145, 0.013, -pi / 2, 0, 24)
  k.ring('gold', 0xc6975b, -3.37, mat + 0.011, 2.839, 0.106, 0.009, -pi / 2, 0, 18)
  // A polishing pencil and a pair of steel tweezers.
  k.rod('plank', 0xd2894b, [-3.06, mat + 0.031, 2.848], [-3.097, mat + 0.031, 2.603], 0.028, 0.036, 10)
  k.rod('gold', brass, [-3.097, mat + 0.031, 2.603], [-3.105, mat + 0.031, 2.546], 0.032, 0.023, 8)
  k.rod('metal', steel, [-3.105, mat + 0.031, 2.546], [-3.148, mat + 0.031, 2.269], 0.014, 0.009, 7)
  for (const s of [-1, 1]) {
    k.rod(
      'metal',
      steel,
      [-3.621, mat + 0.017, 2.919],
      [-3.635 + s * 0.029, mat + 0.009, 2.498],
      0.022,
      0.004,
      6,
    )
  }
  for (let i = 0; i < 7; i++) {
    const z = i < 3 ? 2.21 + 0.052 * i : 2.66 + 0.05 * i
    k.cyl('gold', brass, -3.161 - k.random() * 0.056, mat + 0.011, z, 0.018, 0.022, 0.014, 7)
  }
  // Pencil beaker near the lamp and a loupe beside the mantel clock.
  k.cyl('metal', 0x394443, -3.426, 1.211, 1.962, 0.125, 0.287, 0.151, 16)
  k.cyl('gold', brass, -3.426, 1.352, 1.962, 0.153, 0.022, 0.154, 16)
  k.cyl('plain', ink, -3.426, 1.367, 1.962, 0.134, 0.009, 0.134, 16)
  for (let i = 0; i < 7; i++) {
    const a = 2.4 * i,
      h = 1.475 + k.random() * 0.16
    const p: Vec = [-3.426 + 0.172 * Math.cos(a), h, 1.962 + 0.147 * Math.sin(a)]
    k.rod('plank', i % 2 ? 0xe5b255 : 0xb57443, [-3.426, 1.171, 1.962], p, 0.014, 0.016, 6)
    k.rod(
      'plain',
      0xddbb8c,
      p,
      [p[0] + Math.cos(a) * 0.019, h + 0.041, p[2] + Math.sin(a) * 0.017],
      0.016,
      0.002,
      6,
    )
  }
  k.cyl('plain', ebony, -3.317, 1.139, 4.399, 0.106, 0.144, 0.069, 14)
  k.cyl('gold', brass, -3.317, 1.214, 4.399, 0.078, 0.026, 0.076, 14)
  k.cyl('window', 0x567c84, -3.317, 1.229, 4.399, 0.061, 0.009, 0.06, 14)
  // Walnut tray, watch springs and a winding key on a repair slip.
  k.box('plank', 0xd5985b, -3.433, 1.089, 4.79, 0.471, 0.048, 0.531)
  for (const i of [-1, 1]) k.box('plank', 0xbe7e4f, -3.433 + i * 0.22, 1.155, 4.79, 0.031, 0.127, 0.531)
  for (const i of [-1, 0, 1]) k.box('plank', 0xc48956, -3.433, 1.154, 4.79 + i * 0.25, 0.412, 0.117, 0.034)
  movement(k, -3.527, 1.113, 4.671, 0.095, 18)
  k.ring('gold', 0xc69151, -3.325, 1.126, 4.66, 0.074, 0.013, -pi / 2, 0, 16)
  k.ring('metal', 0x9ca5a1, -3.534, 1.127, 4.902, 0.082, 0.014, -pi / 2, 0, 20)
  k.ring('gold', brass, -3.534, 1.124, 4.899, 0.054, 0.011, -pi / 2, 0, 16)
  movement(k, -3.33, 1.113, 4.908, 0.091, 20)
  k.box('wall', k.tint(0xfde5bb, 2.4), -3.38, 1.074, 5.749, 0.445, 0.012, 0.329, 0, 0.115)
  for (let i = 0; i < 8; i++) {
    const x = -3.542 + 0.031 * i
    k.panel('plain', i === 0 ? 0x57352b : 0xab8859, x, 1.082, 5.801 - 0.003 * i, 0.004, 0.161, -pi / 2, 0.115)
    if (i > 0)
      k.panel(
        'plain',
        0x73543a,
        x,
        1.082,
        5.641 - 0.003 * i,
        0.005,
        0.024 + k.random() * 0.061,
        -pi / 2,
        0.115,
      )
  }
  k.ring('gold', brass, -3.236, 1.097, 5.74, 0.067, 0.017, -pi / 2, 0, 16)
  k.rod('gold', brass, [-3.296, 1.097, 5.742], [-3.484, 1.1, 5.796], 0.015, 0.02, 7)
  k.box('metal', 0xc79257, -3.48, 1.1, 5.796, 0.046, 0.039, 0.043, 0, 0.26)
  // A red enamel handle on the clockmaker's test lever sits at paw height.
  const pivot: Vec = [alarm.x + 0.206, top + 0.041, alarm.z + 0.142]
  const grip: Vec = [alarm.x + 0.279, top + 0.298, pivot[2]]
  k.rod('gold', brass, [alarm.x, top + 0.027, pivot[2]], pivot, 0.017)
  k.rod('gold', brass, pivot, grip, 0.018, 0.012)
  k.cyl('iron', ink, pivot[0], top + 0.021, pivot[2], 0.041, 0.041, 0.062)
  k.rod('metal', 0xbc3721, [grip[0], grip[1], grip[2] - 0.09], [grip[0], grip[1], grip[2] + 0.09], 0.024)
  for (const s of [-1, 1]) k.blob('gold', brass, grip[0], grip[1], grip[2] + s * 0.09, 0.023, 0.023, 0.017)
  for (const [x, z, w, d] of [
    [-3.435, 3.72, 0.76, 1.72],
    [alarm.x, alarm.z, 0.567, 0.547],
    [-3.32, 1.44, 0.58, 0.55],
    [-3.426, 1.962, 0.539, 0.538],
    [-3.317, 4.399, 0.346, 0.321],
  ])
    k.shade(x, top, z, w, d)
  k.lod(level)
}

export function workshop(k: Kit, blocks: Block[], future: boolean, props: Props) {
  for (const r of blocks) {
    const { x, y, z, w, d, h } = r
    if (z < 0 || z > 10 || Math.abs(x) > 4.01) continue
    if (['wall', 'facade', 'lintel', 'ceiling'].includes(r.tag)) {
      k.box(r.tag === 'ceiling' ? 'plank' : 'wall', future ? 0x9eb3a4 : 0xd9a970, x, y + h * 0.5, z, w, h, d)
      if (r.tag === 'facade') {
        for (let i = 0; i < 8; i++) {
          k.box('plank', 0x945836, x - w * 0.5 + ((i + 0.5) * w) / 8, 0.49, 0.21, w / 8 - 0.012, 1.08, 0.087)
        }
        k.box('plank', 0xbd8b60, x, 1.06, 0.22, w, 0.086, 0.154)
      }
    }
  }
  workshopFront(k, future)
  cap(k, 0, 4.87, 5, 8.48, 10.48, 2.1, future ? 2 : 1, true)
  for (const i of [-1, 1]) {
    const X = i * 1.072
    k.box('plank', 0x906042, X, 1.35, 0, 0.137, 2.47, 0.56)
    k.box('plain', brass, X + i * 0.086, 1.37, 0.296, 0.045, 2.4, 0.067)
    for (const z of [0.33, -0.33]) k.box('metal', 0x514333, X, 1.68, z, 0.057, 2.06, 0.052)
    k.box('plank', 0xad7543, i * 3.79, 1.27, 5, 0.22, 2.58, 9.82)
    for (let j = 0; j < 4; j++) k.box('plank', 0x825132, i * 3.74, 2.36, 1.17 + j * 2.56, 0.36, 4.7, 0.26)
    // Two open glazed leaves splay towards the rooftops.
    const A = i * 0.96,
      X0 = X + 0.36 * i
    k.box('glass', 0xa3d5d9, X0, 1.44, -0.661, 1.06, 2.04, 0.04, 0, A * i * i)
    for (const v of [-1, 0, 1]) {
      k.box('plank', 0x975839, X0 + 0.29 * v, 1.44, -0.661 - 0.43 * i * v, 0.061, 2.06, 0.08, 0, A)
      k.box('plank', 0xb17444, X0, 1.44 + v, -0.661, 1.13, 0.076, 0.085, 0, A)
    }
    for (const h of [0.41, 1.89, 2.35]) {
      k.cyl('gold', brass, X, h, -0.263, 0.043, 0.157)
    }
    for (const j of [0, 1, 2])
      k.box('plank', 0x965129, i * 3.16, 4.33, 1.4 + j * 3, 1.33, 0.32, 0.25, 0, 0, i * 0.7)
  }
  for (let i = 0; i < 5; i++) k.box('plank', 0xa46744, 0, 4.42, 0.38 + i * 2.32, 7.92, 0.34, 0.29)
  k.box('plank', 0xb07842, 0, 2.52, 0, 2.46, 0.162, 0.67)
  k.box('plank', 0x855239, 0, 0.241, 0.15, 2.48, 0.21, 0.76)
  k.box('plank', 0xa77457, 0, 0.094, 0.92, 2.33, 0.16, 0.9)
  for (const i of [-1, 1]) k.box('plank', 0xb68556, i * 2.46, 2.63, 0.24, 2.78, 0.153, 0.17)
  bookcase(k, props)
  // Deep drawer units under a thick worktop
  k.box('plank', 0xe8c08b, -2.974, worktop - 0.0945, 3.54, 1.68, 0.189, 5.14)
  if (!props.has('drawer'))
    for (const Z of [1.82, 5.21]) {
      k.box('plank', 0x9b5932, -2.96, 0.435, Z, 1.4, 0.89, 1.51)
      for (let i = 0; i < 4; i++) {
        k.box('plank', 0xc28954, -2.246, 0.143 + i * 0.198, Z, 0.1, 0.181, 1.382)
        k.rod('gold', brass, [-2.2, 0.15 + i * 0.198, Z], [-2.127, 0.15 + i * 0.198, Z], 0.034, 0.052, 9)
      }
    }
  repairTable(k)
  if (!props.has('alarm')) {
    const { x, y, z } = alarm
    const cy = y + 0.21
    k.rod('metal', teal, [x - 0.099, cy, z], [x + 0.099, cy, z], 0.184, 0.181, 24)
    k.panel('dial', 0xffffff, x + 0.103, cy, z, 0.303, 0.303, 0, pi / 2)
    k.ring('gold', brass, x + 0.108, cy, z, 0.174, 0.016, 0, pi / 2)
    for (const s of [-1, 1]) {
      k.blob('gold', brass, x, cy + 0.162, z + s * 0.122, 0.065, 0.057, 0.069)
      k.rod('metal', iron, [x, cy - 0.129, z + s * 0.05], [x, y, z + s * 0.11], 0.021)
    }
  }
  if (!props.has('regulator')) {
    k.box('plain', 0xa5713e, -2.93, 1.44, 7.83, 1.24, 2.88, 0.97)
    k.box('plank', 0x6d3823, -2.93, 1.45, 7.34, 1.01, 2.66, 0.08)
    k.box('window', 0x364043, -2.93, 0.984, 7.284, 0.75, 1.377, 0.053)
    k.box('gold', brass, -2.93, 1.131, 7.24, 0.058, 1.19, 0.065)
    k.blob('gold', brass, -2.93, 0.568, 7.208, 0.225, 0.225, 0.063)
    clock(k, -2.93, 2.27, 7.25, 0.482, true)
  }
  if (!props.has('case')) {
    for (const y of [0.17, 0.51]) {
      k.box('plank', y < 0.3 ? 0x925439 : 0xd9af7a, 2.2, y, 8.35, 1.48, 0.338, 0.908)
      for (const x of [1.71, 2.69]) {
        k.box('iron', ink, x, y, 8.35, 0.079, 0.34, 0.921)
        k.box('gold', brass, x, y, 7.885, 0.09, 0.079, 0.014)
      }
    }
  }
  clock(k, -2.55, 1.868, 0.32, 0.614)
  clock(k, 1.96, 1.88, 0.327, 0.446)
  clock(k, 2.99, 2.22, 0.325, 0.28)
  clock(k, 0.27, 3.463, 0.31, 0.674)
  for (const i of [-1, 1]) gear(k, i * 1.63, 3.46, 0.38, 0.55, 16, i < 0)
  gear(k, -1.62, 1.576, 0.33, 0.31, 12)
  gear(k, 2.95, 1.47, 0.33, 0.325, 12, true)
  if (!props.has('lamp')) {
    k.cyl('metal', iron, -3.32, 1.11, 1.44, 0.168, 0.086)
    k.cyl('copper', brass, -3.32, 1.363, 1.44, 0.066, 0.471, 0.097)
    k.blob('light', 0xffd697, -3.32, 1.636, 1.44, 0.114, 0.176, 0.114)
    k.cyl('metal', teal, -3.32, 1.841, 1.44, 0.207, 0.136, 0.086)
  }
  for (let n = 0; n < 3; n++) {
    k.cyl('metal', iron, -2.01 + n * 2.01, 3.98, 5, 0.018, 1.19)
    k.cyl('copper', 0x86422e, -2.01 + n * 2.01, 3.39, 5, 0.394, 0.32, 0.09)
    k.blob('light', 0xffda8c, -2.01 + n * 2.01, 3.2, 5, 0.164, 0.129, 0.164)
  }
  carpet(k)
  paneling(k, future)
  k.shade(-2.87, 0.01, 3.58, 3.56, 6.86)
  k.shade(3, 0.01, 4.55, 3.33, 9.6)
  for (let j = 0; j < 2; j++) {
    if (!j) planter(k, ...plantPots.window)
    else if (!props.has('bush')) planter(k, ...plantPots.bay)
    if (future) ivy(k, 1.82 + j * 0.22, 4.32, 0.42, 3.27)
  }
}
