import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
import { rng } from '../core/types'
import { type Kit, type Vec, type Tint, turn } from './kit'

type Plot = { x: number; z: number; w: number; d: number; tower: boolean; eave: number }
type Style = 'sail' | 'court' | 'steps'
type Garden = { site: Plot; levels: number; style: Style; height: number }
const ivory = 0xffefd7
const bronze = 0xda9453
const deep = 0x254751
const green = 0x30685b
const deckHeight = 3.12
const { sin, cos } = Math

// The first two pairs straddle the canal, the next pair above the east
// bank overlooks the glasshouses. Each new floor has a real building below.
// Skip a plot if an extended route has already taken its place.
export function gardenPlan<T extends Plot>(lots: T[]) {
  const anchors: [number, number, number, Style][] = [
    [-35.55, -45.42, 4, 'steps'],
    [-32.32, -72.78, 5, 'sail'],
    [51.86, -45.34, 5, 'court'],
    [55.59, -74.26, 6, 'steps'],
    [35.55, -92.41, 8, 'sail'],
    [50.86, -109.27, 8, 'court'],
    [-23.15, -92.36, 7, 'court'],
    [-30.9, -108.53, 6, 'steps'],
    [-26.92, -125.31, 9, 'sail'],
    [27.73, -132, 6, 'steps'],
    [-38.22, -28, 3, 'steps'],
    [42.69, -27.78, 3, 'steps'],
    [-57, -10, 6, 'sail'],
    [57, -9, 6, 'sail'],
    [-61, -77, 12, 'steps'],
    [71, -91, 13, 'sail'],
    [-68, -137, 12, 'court'],
    [42, -154, 11, 'court'],
    [-51, -165, 6, 'steps'],
    [32, -178, 7, 'sail'],
    [-23, -175, 9, 'court'],
    [-30, 34, 6, 'court'],
    [9, 49, 8, 'steps'],
    [34, 34, 9, 'sail'],
    [-55, 24, 5, 'steps'],
  ]
  const gardens = new Map<T, Garden>()
  for (const [x, z, levels, style] of anchors) {
    let best: T | undefined
    let range = 15
    for (const s of lots) {
      if (s.tower || gardens.has(s) || Math.min(s.w, s.d) < 8.6 || (z < 0 && Math.abs(s.x - 6) < 17)) continue
      const gap = Math.hypot(s.x - x, s.z - z)
      if (gap < range) {
        best = s
        range = gap
      }
    }
    if (best) gardens.set(best, { site: best, levels, style, height: best.eave + levels * deckHeight })
  }
  return gardens
}

// One mipmapped texture for a whole street of homes, generated once per
// renderer. The low sun catches a few blinds. At other windows you see a
// shaded curtain, a reading lamp or tall plants through the reflected sky.
export function gardenWindows() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  const random = rng(602813)
  for (let floor = 0; floor < 4; floor++) {
    for (let bay = 0; bay < 16; bay++) {
      const lit = random() < 0.098
      c.save()
      c.translate(bay * 32, floor * 128)
      const glass = c.createLinearGradient(0, 0, 0, 128)
      glass.addColorStop(0, '#142530')
      glass.addColorStop(0.21, lit ? '#855937' : '#162b35')
      glass.addColorStop(0.65, lit ? '#e5b16b' : random() < 0.6 ? '#416a6e' : '#2c4958')
      glass.addColorStop(1, '#1e424a')
      c.fillStyle = glass
      c.fillRect(0, 0, 32, 128)
      if (lit) {
        c.fillStyle = '#533c35'
        c.fillRect(15, 5, 1, 24)
        c.fillStyle = '#fff5cb'
        c.fillRect(10, 29, 11, 4)
      } else if (random() < 0.33) {
        const height = 15 + Math.floor(72 * random())
        c.fillStyle = random() < 0.45 ? '#ad9677' : '#a2bab8'
        c.fillRect(2, 8, 29, height)
        c.fillStyle = '#3e5962'
        for (let j = 14; j < height; j += 5) c.fillRect(2, j, 29, 1)
      } else {
        c.fillStyle = '#a8d1d157'
        const w = random() * 18
        c.fillRect(3, 10, w, 101)
        c.fillRect(28, 10, 3, 101)
      }
      if (random() < 0.21) {
        c.fillStyle = '#183338'
        for (let i = 0; i < 7; i++) {
          c.beginPath()
          c.ellipse(
            17 + random() * 8 - 4,
            87 + random() * 19,
            1.6,
            8 + 17 * random(),
            random() * 1.65 - 0.87,
            0,
            turn,
          )
          c.fill()
        }
      }
      if (random() < 0.38) {
        c.fillStyle = '#27383d'
        c.fillRect(1, 100, 25, 4)
        c.fillRect(22, 104, 3, 10)
        c.fillRect(6, 104, 3, 10)
        c.fillStyle = '#455d55'
        c.fillRect(11, 86, 11, 14)
      }
      // A broken high reflection and the thin leading edge of each blind.
      c.fillStyle = '#ccf8ff19'
      c.fillRect(1, 24 + random() * 3, 31, 14)
      c.fillStyle = '#e9dcbf40'
      c.fillRect(1, 38 + random() * 2, 31, 1)
      c.fillStyle = '#0c252c'
      c.fillRect(0, 0, 3, 128)
      c.fillRect(0, 0, 32, 8)
      c.fillRect(0, 114, 32, 14)
      c.fillStyle = '#d4ded2'
      c.fillRect(0, 118, 32, 5)
      c.fillStyle = '#abcdca'
      c.fillRect(2, 9, 1, 105)
      c.fillRect(0, 17, 32, 1)
      c.restore()
    }
  }
  const map = new CanvasTexture(canvas)
  map.wrapS = map.wrapT = RepeatWrapping
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return new MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.36,
    roughness: 0.18,
    metalness: 0.52,
    envMapIntensity: 1.86,
    vertexColors: true,
  })
}

function pane(
  k: Kit,
  tint: Tint,
  a: Vec,
  b: Vec,
  c: Vec,
  d: Vec,
  u: number,
  v: number,
  w: number,
  h: number,
) {
  k.tri('window', tint, a, b, c, [u, v, u + w, v, u + w, v + h])
  k.tri('window', tint, a, c, d, [u, v, u + w, v + h, u, v + h])
}

// Half-barrel roof over the sheltered growing beds. The ribs stand above
// the panes, so the profile still reads in silhouette from a low camera.
function greenhouse(k: Kit, center: Vec, width: number, depth: number) {
  const [x, y, z] = center
  const p = (t: number, j: number, lip = 0): Vec => [
    x + width * (0.5 - t),
    y + (depth * 0.67 + lip) * sin((j * Math.PI) / 8),
    z + (depth * 0.5 + lip) * cos((j * Math.PI) / 8),
  ]
  for (let j = 0; j < 8; j++) {
    const a = p(1, j),
      b = p(0, j),
      c = p(0, j + 1),
      d = p(1, j + 1)
    const color = j < 3 ? 0x367373 : j === 3 ? 0xa2c8bc : 0x547e83
    k.tri('far', color, a, b, c)
    k.tri('far', color, a, c, d)
    k.tri('far', 0x1e484d, [x - width * 0.5, y, z], a, d)
    k.tri('far', 0x3e6366, [x + width * 0.5, y, z], c, b)
    for (const i of [0, 1]) k.rod('far', bronze, p(i, j), p(i, j + 1), 0.075, 0.075, 4, true)
    for (const i of [0.25, 0.5, 0.75]) {
      const u = i + 0.052 / width,
        v = i - 0.052 / width
      k.tri('far', ivory, p(u, j, 0.034), p(v, j, 0.034), p(v, j + 1, 0.034))
      k.tri('far', ivory, p(u, j, 0.034), p(v, j + 1, 0.034), p(u, j + 1, 0.034))
    }
  }
  for (const i of [0, 1]) {
    const root: Vec = [x + width * (0.5 - i), y, z]
    for (const j of [2, 4, 6]) k.rod('far', bronze, root, p(i, j), 0.067, 0.043, 4, true)
  }
  k.rod('far', bronze, p(0, 4), p(1, 4), 0.1, 0.1, 5, true)
}

function leaf(k: Kit, origin: Vec, a: number, h: number, r: number, w: number, c: Tint) {
  const [x, y, z] = origin
  const pt = (side: number, reach: number): Vec => [
    x + r * reach * sin(a) - side * w * cos(a),
    y + reach * h,
    z + r * reach * cos(a) + side * w * sin(a),
  ]
  const left = pt(-0.74, 0),
    right = pt(0.74, 0),
    top = pt(1, 1)
  k.tri('foliage', c, left, right, top, [0, 0.08, 1, 0.08, 1, 1])
  k.tri('foliage', c, left, top, pt(-1, 1), [0, 0.08, 1, 1, 0, 1])
}

// Rounded floor plates grow towards the sun in two- or three-storey
// terraces. The intervening floors and window reveals live in the glazing
// map. Only ledges that cast a silhouette need individual triangles.
export function gardenTower(k: Kit, garden: Garden, random: () => number) {
  const {
    site: { x, z, w, d, eave },
    levels,
    style,
  } = garden
  const sign = x < 0 ? -1 : 1
  const sail = style === 'sail',
    steps = style === 'steps'
  const near = Math.abs(x) < 58 && z > -151 && z < 22
  const n = near ? 16 : 12
  const plates = Math.ceil(levels / (sail ? 3 : 2))
  const square = (v: number) => Math.sign(v) * Math.abs(v) ** (sail ? 0.77 : steps ? 0.31 : 1)
  const tint = sail ? 0xceeafc : steps ? 0xffd5a3 : 0x97e4d7
  const stone = steps ? 0xe9a161 : sail ? 0xfff4e3 : 0xb2d0b8
  const hue = steps ? 0x884331 : sail ? bronze : ivory
  let floor = 0
  k.box('far', green, x, eave + 0.06, z, w, 0.145, d)
  for (let i = 0; i < plates; i++) {
    const t = i / plates
    const rise = Math.round(((i + 1) * levels) / plates) - floor
    const h = rise * deckHeight
    const y = eave + floor * deckHeight
    const top = i === plates - 1
    const shrink = steps ? 1 - t * 0.45 : sail ? 1 - 0.29 * t * t : 1 - 0.075 * cos(8 * t)
    const X = x + sign * w * (steps ? 0.17 * t : sail ? -0.092 * t : 0.032 * sin(5 * t))
    const Z = z + (steps ? 0.06 * t * d : 0.411 * cos(5 * t))
    const point = (j: number, inset: number, H: number): Vec => {
      const a = (turn * (j % n)) / n
      const reach = steps ? 0 : sail ? 0.241 * cos(2 * a + t * 5) : 0.469 * cos(3 * a + t * 3)
      return [
        X + square(sin(a)) * (w * 0.48 * shrink + reach - inset),
        y + H,
        Z + square(cos(a)) * (d * 0.46 * shrink - reach - inset),
      ]
    }
    const crown = top && sail
    const above: Vec = [X, y + h + (crown ? 2.73 : 0), Z]
    const below: Vec = [X, above[1] - 0.55, Z]
    const raised = (j: number) => (crown ? 0.33 + 4.8 * (0.5 + sign * 0.5 * sin((turn * j) / n)) : 0)
    const recess = steps ? 1.15 : sail ? 0.69 : 0.92
    const lip = steps ? -0.31 : crown ? -0.44 : 0
    const v = Math.floor(random() * 4) / 4
    let u = Math.floor(random() * 16) / 16
    for (let j = 0; j < n; j++) {
      const a = point(j, recess, 0),
        b = point(j + 1, recess, 0)
      const A = point(j, recess, h - 0.446),
        B = point(j + 1, recess, h - 0.446)
      const width = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.23)) / 16
      pane(k, tint, a, b, B, A, u, v, width, rise / 4)
      u += width
      const al = point(j, lip + 0.36, h + raised(j) - 0.55),
        bl = point(j + 1, lip + 0.36, h + raised(j + 1) - 0.55)
      if (crown) {
        // A separate clerestory sits under the rising collector so that
        // the floors, blinds and lintels below it stay level.
        const l = point(j, recess, h + raised(j) - 0.27)
        const r = point(j + 1, recess, h + raised(j + 1) - 0.27)
        const glass = j % 3 === 0 ? 0x5691a2 : 0x366674
        k.tri('far', glass, A, B, r)
        k.tri('far', glass, A, r, l)
        k.tri('far', 0x4c615e, al, r, bl)
        k.tri('far', 0x4c615e, al, l, r)
      } else k.tri('far', 0x4c615e, below, bl, al)
      if (i > 0 && !steps) k.tri('far', deep, [X, y - 0.008, Z], b, a)
      const at = point(j, lip, h + raised(j)),
        bt = point(j + 1, lip, h + raised(j + 1))
      const face = point(j, lip, h + raised(j) - 0.28)
      const next = point(j + 1, lip, h + raised(j + 1) - 0.28)
      k.tri('far', 0x4c5850, al, bl, next)
      k.tri('far', 0x4c5850, al, next, face)
      k.tri('far', stone, face, next, bt)
      k.tri('far', stone, face, bt, at)
      k.tri('far', top && sail ? 0x426577 : 0x546842, above, at, bt)
      // Deep porcelain shields face the sun. Slender brass fins separate
      // the corner windows of the lower terraced houses.
      if (near && ((sail && j % 4 === 0) || j % 4 === 1)) {
        const rad = steps ? 0.117 : sail ? 0.192 : 0.253
        const base = point(j, recess - 0.09, 0)
        const tip = j + (steps ? 0 : sail ? 0.27 : 0.55)
        const top = point(tip, recess - 0.42, h + raised(tip) - 0.427)
        k.rod('far', hue, base, top, rad, rad * 0.71, 5, true)
      }
      if (!steps && j % 4 === 0) {
        const width = sail ? 0.238 : 0.414
        const base = point(j + 0.61, recess - 0.25, 0)
        const cap = point(j + 1.18, recess - 0.53, h + raised(j + 1.18) - 0.419)
        k.rod('far', ivory, base, cap, width * 0.69, width, 6, true)
      }
      if (crown || (steps ? j % 3 === 1 : (j + i) % 4 !== 1)) continue
      const root = point(j, lip + 0.24, h - 0.051)
      const angle = (turn * j) / n
      const spread = 0.52 + random() * (steps ? 0.85 : 0.69)
      leaf(k, root, angle, -0.58 - random() * 1.86, 0.75, spread, 0x89bd7a)
      leaf(k, root, angle + 0.31, -0.45 - random() * 1.28, 0.71, spread * 0.75, 0xa8c471)
      if (steps) leaf(k, root, angle - 0.38, 1.49 + random(), 0.53, spread * 1.07, 0xbcda73)
      leaf(k, root, angle - 0.81, 0.88 + random() * 1.28, 0.31, spread, 0x91ce67)
      leaf(k, root, angle + 0.91, 1 + random() * 0.57, 0.46, 0.7, 0x6da856)
    }
    if (crown) {
      // A sloping photovoltaic crown with a copper rim and raised seams.
      for (let j = 0; j < n; j++) {
        const edge = (at: number) => point(at, lip + 0.05, h + raised(at) + 0.02)
        k.rod('far', bronze, edge(j), edge(j + 1), 0.107, 0.107, 5, true)
        k.rod('far', deep, above, edge(j), 0.054, 0.054, 4, true)
      }
    } else if (top && steps) {
      greenhouse(k, above, w * shrink * 0.68, d * shrink * 0.49)
    } else if (top) {
      for (const side of [-1, 1]) {
        const x0 = X + side * w * 0.145
        k.rod('far', 0x795b42, [x0, above[1], Z], [x0, above[1] + 1.84, Z], 0.17, 0.091, 5, true)
        for (let u = 0; u < 9; u++)
          leaf(k, [x0, above[1] + 1.25, Z], u * 2.4, 1.58 + random() * 1.54, 1.63, 1.67, 0x8db46c)
      }
    }
    floor += rise
  }
}

// Enclosed walks join only towers on the same bank, always outside the
// playable street. Their floors enter the nearest inhabited level at each end.
export function skywalks(k: Kit, gardens: Map<Plot, Garden>) {
  const pairs = [
    [35.55, -92.41, 50.86, -109.27],
    [-32.32, -72.78, -23.15, -92.36],
    [51.86, -45.34, 42.69, -27.78],
    [-30.9, -108.53, -26.92, -125.31],
  ]
  const plot = (x: number, z: number) => [...gardens.values()].find((g) => g.site.x === x && g.site.z === z)
  for (const [x, z, X, Z] of pairs) {
    const a = plot(x, z),
      b = plot(X, Z)
    if (!a || !b) continue
    const limit = Math.min(a.height, b.height) - deckHeight
    const start = a.site.eave + Math.round((limit - a.site.eave) / deckHeight) * deckHeight
    const end = b.site.eave + Math.round((limit - b.site.eave) / deckHeight) * deckHeight
    const width = Math.hypot(X - x, Z - z)
    const p = (t: number, h: number, d: number): Vec => [
      x + (X - x) * t - (d * (Z - z)) / width,
      start + (end - start) * t + h,
      z + (Z - z) * t + (d * (X - x)) / width,
    ]
    for (const s of [-1, 1]) {
      const quad = (d: number, y: number, D: number, Y: number) =>
        [p(0, y, d * s), p(1, y, d * s), p(1, Y, D * s), p(0, Y, D * s)] as const
      const [a, b, c, d] = quad(0.99, 0, 0.99, 2.4)
      const bays = Math.round(width / 1.18) / 16
      if (s > 0) pane(k, 0xc3ebee, a, b, c, d, 0, 0.25, bays, 0.25)
      else pane(k, 0xc3ebee, b, a, d, c, 0, 0.25, bays, 0.25)
      for (const [lo, hi] of [
        [-0.44, 0.03],
        [2.4, 2.58],
      ]) {
        const [l, r, R, L] = quad(1, lo, 1, hi)
        k.tri('far', ivory, l, s > 0 ? r : L, R)
        k.tri('far', ivory, l, R, s > 0 ? L : r)
      }
    }
    for (const [lo, dir] of [
      [-0.44, 1],
      [2.58, -1],
    ]) {
      const a = p(0, lo, -dir),
        b = p(1, lo, -dir),
        c = p(1, lo, dir),
        d = p(0, lo, dir)
      k.tri('far', deep, a, b, c)
      k.tri('far', deep, a, c, d)
    }
  }
}
