import { BufferGeometry, Float32BufferAttribute, Vector2, Vector3, LatheGeometry } from 'three'
import { fresh, flags } from '../core/types'
import { makePlan } from '../world/plan'
import { Kit, turn, type Vec, type Tint } from './kit'
import { scaleOf } from './palette'

const canopy = [0x80b653, 0x6da652, 0xa6c963, 0x92be68, 0x92c168, 0xaed268, 0x759e4f]
const autumn = [0xffad39, 0xff982f, 0xfc8224, 0xf7932c, 0xffab3d, 0xffb441, 0xf47d21]
const herbs = [0x68843e, 0x678441, 0x466834, 0x527644, 0x758a38, 0x9cad52, 0x8caa5b]
const gold = 2.39996323
const pick = (k: Kit, colors: number[]) => colors[Math.floor(k.random() * colors.length)]
const offset = (v: Vec, a: number, d: number, h: number): Vec => [
  v[0] + Math.cos(a) * d,
  v[1] + h,
  v[2] + Math.sin(a) * d,
]
const mix = (a: Vec, b: Vec, t: number): Vec => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

/**
 * A sweep with a gradually turning cross-section. Root flare, branch taper and
 * the spiral grooves are in the silhouette, with continuous bark UVs at bends.
 * Only the trunk, large limbs and exposed roots need this much structure.
 */
function bole(k: Kit, path: Vec[], radii: number[], sides: number, bark: Tint, groove = 0.035) {
  const pos: number[] = [],
    normals: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const dir = new Vector3(),
    u = new Vector3(),
    v = new Vector3(),
    radial = new Vector3()
  const tmp = new Vector3()
  let along = 0
  for (let i = 0; i < path.length; i++) {
    const p = path[i],
      a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)]
    dir.fromArray(b).sub(tmp.fromArray(a))
    const slope =
      (radii[Math.max(0, i - 1)] - radii[Math.min(path.length - 1, i + 1)]) / Math.max(0.0001, dir.length())
    dir.normalize()
    if (!i) {
      if (Math.abs(dir.y) > 0.87) u.set(1, 0, 0)
      else u.set(0, 1, 0)
    } else along += tmp.fromArray(p).distanceTo(radial.fromArray(a))
    u.addScaledVector(dir, -u.dot(dir)).normalize()
    v.crossVectors(dir, u)
    const lobes = sides > 10 ? 5 : 3
    for (let j = 0; j <= sides; j++) {
      const angle = (turn * j) / sides
      const phase = lobes * angle + i * 0.36
      const r = radii[i] * (1 + Math.cos(phase) * groove)
      radial.copy(u).multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle))
      pos.push(p[0] + r * radial.x, p[1] + r * radial.y, p[2] + r * radial.z)
      const g = groove * lobes * Math.sin(phase)
      radial.addScaledVector(u, -g * Math.sin(angle)).addScaledVector(v, g * Math.cos(angle))
      radial.addScaledVector(dir, slope).normalize()
      normals.push(radial.x, radial.y, radial.z)
      uv.push((j / sides) * 1.6, along)
      if (i && j) {
        const id = i * (sides + 1) + j,
          prev = id - sides - 1
        indices.push(prev - 1, prev, id - 1, prev, id, id - 1)
      }
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  k.stamp(geo, 'bark', bark, 0, 0, 0, 1, 1, 1)
  geo.dispose()
}

const crownUV = [
  [0, 0, 1, 0, 0.5, 0.5],
  [1, 0, 1, 1, 0.5, 0.5],
  [1, 1, 0, 1, 0.5, 0.5],
  [0, 1, 0, 0, 0.5, 0.5],
]

function fan(k: Kit, tint: Tint, bl: Vec, br: Vec, tr: Vec, tl: Vec, center: Vec) {
  k.tri('foliage', tint, bl, br, center, crownUV[0])
  k.tri('foliage', tint, br, tr, center, crownUV[1])
  k.tri('foliage', tint, tr, tl, center, crownUV[2])
  k.tri('foliage', tint, tl, bl, center, crownUV[3])
}

// A single scratch grid for close boughs. Kit copies its vertices immediately.
// Shared normals across each curve prevent bright triangular edge flashes.
const sheet = new BufferGeometry()
const leafPos = new Float32BufferAttribute(new Float32Array(27), 3)
const leafNorm = new Float32BufferAttribute(new Float32Array(27), 3)
sheet.setAttribute('position', leafPos)
sheet.setAttribute('normal', leafNorm)
sheet.setAttribute(
  'uv',
  new Float32BufferAttribute([0, 0, 0.5, 0, 1, 0, 0, 0.51, 0.5, 0.51, 1, 0.51, 0, 1, 0.5, 1, 1, 1], 2),
)
sheet.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 4, 2, 5, 4, 3, 4, 6, 4, 7, 6, 4, 5, 8, 4, 8, 7])

/** The twig in the cutout starts at u=.5,v=0. Keep it attached to the limb
 * while varying the pitch, droop, width and roll of each individual spray. */
function bough(
  k: Kit,
  p: Vec,
  a: number,
  pitch: number,
  size: number,
  tint: Tint,
  roll: number,
  shape: 'small' | 'curved' | 'forked' = 'small',
) {
  const bent = shape !== 'small'
  const ca = Math.cos(a),
    sa = Math.sin(a),
    s = Math.sin(roll),
    c = Math.cos(roll)
  const half = size * (0.37 + k.random() * 0.2)
  const perpendicular: Vec = [
    -sa * c - ca * s * Math.sin(pitch),
    s * Math.cos(pitch),
    ca * c - sa * s * Math.sin(pitch),
  ]
  const normal: Vec = [
    sa * s - ca * c * Math.sin(pitch),
    c * Math.cos(pitch),
    -ca * s - sa * c * Math.sin(pitch),
  ]
  const at = (q: Vec, across: number, out: number): Vec => [
    q[0] + half * perpendicular[0] * across + normal[0] * size * out,
    q[1] + half * perpendicular[1] * across + normal[1] * size * out,
    q[2] + half * perpendicular[2] * across + normal[2] * size * out,
  ]
  const tip = offset(p, a, size * Math.cos(pitch), size * Math.sin(pitch))
  const bend = Math.sin(a * 7 + pitch) * (bent ? 0.179 : 0.094)
  const lower = at(p, -1, bent ? -0.096 + bend * 0.56 : 0),
    upper = at(p, 1, bent ? -0.084 - bend * 0.5 : 0),
    flank = at(tip, 0.83, -0.127 + bend),
    end = at(tip, -0.84, -0.138 - bend)
  const mid = at(mix(p, tip, 0.51), 0.064, 0.091)
  mid[1] += 0.068 * size
  if (!bent) {
    fan(k, tint, lower, upper, flank, end, mid)
    return
  }
  const ridge = 0.081 + k.random() * 0.083
  const l = at(mid, -1, -ridge - bend * 0.18),
    r = at(mid, 1, -ridge + bend * 0.18)
  const vertices = [lower, p, upper, l, mid, r, end, tip, flank]
  // Bias the normals toward the ends of the twigs so grazing sunlight
  // picks out individual tips instead of flat, uniformly bright streaks.
  const tangent = [ca * Math.cos(pitch), Math.sin(pitch), sa * Math.cos(pitch)]
  for (let i = 0; i < 9; i++) {
    const edge = ((i % 3) - 1) * ridge * 5.19 - bend * (Math.floor(i / 3) - 1) * 1.95
    const fold = (Math.floor(i / 3) - 1) * 0.65 + 0.64 - bend * ((i % 3) - 1)
    const j = i * 3
    for (let d = 0; d < 3; d++) {
      leafPos.array[j + d] = vertices[i][d]
      leafNorm.array[j + d] = normal[d] * 0.49 + perpendicular[d] * edge + tangent[d] * fold
    }
  }
  k.stamp(sheet, 'foliage', tint, 0, 0, 0, 1, 1, 1)
  if (shape === 'forked') {
    // A small spray bends away from the stem, breaking its edge-on silhouette.
    const side = bend < 0 ? -1 : 1
    const base = mix(mid, tip, 0.39)
    const top = at(mix(base, tip, 0.62), bend * 1.7, side * (0.29 + ridge))
    const br = at(base, 0.43, -0.045 * side),
      bl = at(base, -0.43, 0.04 * side)
    const tr = at(top, 0.51, 0.08 * side),
      tl = at(top, -0.48, 0.016 * side)
    const center = at(mix(base, top, 0.49), 0.058, 0.031)
    fan(k, k.tint(tint, 0.85), bl, br, tr, tl, center)
  }
}

/** A folded leaf for the close-up tips, herbs and small shoots. */
function blade(k: Kit, p: Vec, a: number, length: number, rise: number, width: number, color: Tint) {
  const tip = offset(p, a, length, rise)
  const crease = mix(p, tip, 0.43)
  crease[1] += 0.15 * length
  const l = offset(crease, a + Math.PI * 0.5, width, -width * 0.4)
  const r = offset(crease, a - Math.PI * 0.5, width, -width * 0.31)
  const deep = k.tint(color, 0.66),
    bright = k.tint(color, 1.08)
  k.tri('leaf', deep, p, l, crease)
  k.tri('leaf', color, l, tip, crease)
  k.tri('leaf', color, p, crease, r)
  k.tri('leaf', bright, crease, tip, r)
}

/** The watered seed bends into the light, clear of the copper gutter.
 * Leaves grow in opposite pairs with a folded blade and a pale midrib. */
export function sapling(k: Kit) {
  const stalk: Vec[] = [
    [0, -0.02, 0],
    [-0.072, 0.123, 0.079],
    [-0.19, 0.24, 0.139],
    [-0.234, 0.386, 0.163],
    [-0.223, 0.542, 0.185],
    [-0.267, 0.665, 0.18],
  ]
  for (let i = 1; i < stalk.length; i++) {
    const radius = 0.026 - i * 0.003
    k.rod('leaf', i < 3 ? 0x7d9440 : 0xb9c943, stalk[i - 1], stalk[i], radius + 0.005, radius, 8)
  }
  function leaf(origin: Vec, a: number, reach: number, rise: number, tint: number) {
    const p = offset(origin, a, 0.044, 0.031)
    k.rod('leaf', 0xabc23c, origin, p, 0.012, 0.009, 6)
    const half = reach * 0.388
    const points = (f: number) => {
      const curve = Math.sin(f * Math.PI)
      const spine = offset(p, a, reach * f, f * rise + reach * curve * 0.201)
      const edge = (sign: number) => {
        const width = half * Math.pow(curve, 0.76) * (1.14 - 0.32 * f)
        return offset(spine, a + sign * Math.PI * 0.5, width, (-0.42 + sign * 0.185) * width)
      }
      return [edge(-1), spine, edge(1)]
    }
    let previous = points(0)
    for (let i = 1; i <= 8; i++) {
      const section = points(i / 8)
      for (let j = 0; j < 2; j++) {
        const color = k.tint(tint, 0.76 + 0.128 * j + 0.041 * i)
        if (i > 1) k.tri('leaf', color, previous[j], previous[j + 1], section[j])
        if (i < 8) k.tri('leaf', color, section[j], previous[j + 1], section[j + 1])
      }
      k.rod('leaf', 0xcadd58, previous[1], section[1], 0.006 - i * 0.00055, 0.0055 - i * 0.00055, 4)
      previous = section
    }
  }
  leaf(stalk[2], 2.64, 0.251, 0.017, 0x6ba336)
  leaf(stalk[2], 0.51, 0.224, -0.054, 0x88be37)
  leaf(stalk[3], 1.31, 0.234, 0.077, 0x74ba38)
  leaf(stalk[3], 4.45, 0.214, 0.061, 0x94bb23)
  leaf(stalk[4], 2.79, 0.285, 0.086, 0x9aca31)
  leaf(stalk[4], -0.35, 0.275, 0.137, 0xbadf36)
  blade(k, stalk[5], 2.12, 0.137, 0.193, 0.054, 0xd5dd53)
  blade(k, stalk[5], -0.48, 0.123, 0.128, 0.051, 0xb2d431)
}

// A raised pot, a built-in bed, and a tree growing through the boards have
// different root flares, irrespective of autumn colour. Fit hard edging
// entirely inside the occupied area of each trunk on the unlocked plan.
const treeSites = makePlan({ ...fresh(), era: 2126, flags: [...flags] }).blocks.filter((b) =>
  ['arbor', 'vine', 'trunk', 'bough', 'planter'].includes(b.tag),
)

function roots(k: Kit, p: Vec, h: number, potted: boolean, trunk: (t: number) => Vec, bed: number) {
  if (potted) {
    // The amber tree begins 58 cm above the terrace. Old roots clasp the
    // 53.5 cm planter, cross its rolled rim and flatten out on the paving.
    k.shade(p[0], p[1] - 0.58, p[2], 1.61, 1.64)
    for (const [a, drift, reach] of [
      [0.26, 0.65, 0.99],
      [1.76, 0.47, 0.86],
      [-0.84, -0.32, 1.03],
    ]) {
      const path = [
        trunk(1.34 / h),
        offset(trunk(0.78 / h), a - 0.18, 0.236, 0),
        mix(offset(p, a, 0.35, 0.44), trunk(0.44 / h), 0.11),
        offset(p, a + 0.08, 0.45, 0.308),
        offset(p, a + 0.13, 0.57, 0.239),
        offset(p, a + 0.16, 0.59, 0.107),
        offset(p, a + 0.21, 0.516, -0.125),
        offset(p, a + drift * 0.7, 0.43, -0.362),
        offset(p, a + drift, 0.397, -0.495),
        offset(p, a + drift * 0.82, 0.49, -0.547),
        offset(p, a + drift * 0.84, 0.631, -0.568),
        offset(p, a + drift * 0.71, reach, -0.596),
      ]
      bole(
        k,
        path,
        [0.08, 0.114, 0.123, 0.114, 0.096, 0.088, 0.081, 0.064, 0.057, 0.048, 0.036, 0.011],
        9,
        0xeed4b4,
        0.082,
      )
      const foot = path[10]
      k.shade(foot[0], p[1] - 0.58, foot[2], 0.59, 0.48)
      bole(
        k,
        [
          path[8],
          offset(p, a + drift + 0.11, 0.465, -0.545),
          offset(p, a + drift + 0.32, 0.53, -0.57),
          offset(p, a + drift + 0.37, 0.708, -0.586),
        ],
        [0.037, 0.034, 0.023, 0.008],
        5,
        0xc6b298,
        0.074,
      )
      for (let j = 0; j < 4; j++) {
        const d = a + drift + j * 0.127
        const base = offset(p, d, 0.508 + j * 0.024, -0.583)
        bough(
          k,
          base,
          d,
          0.61 + 0.39 * (j % 3),
          0.115 + 0.025 * j,
          k.tint(0xa6c96e, 0.92),
          -0.81 + j * 0.53,
          'curved',
        )
        blade(k, base, d + 0.45, 0.069, 0.056, 0.021, 0x718743)
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = i * gold
      bole(
        k,
        [
          trunk(0.94 / h),
          offset(trunk(0.53 / h), a - 0.24, 0.245, 0),
          offset(p, a, 0.353, 0.29),
          offset(p, a + 0.26, 0.43, 0.13),
        ],
        [0.072, 0.133, 0.085, 0.025],
        7,
        0xead6b7,
        0.085,
      )
    }
    // Small shoots spring from the seams alongside the root flare.
    for (let i = 0; i < 13; i++) {
      const a = i * gold
      const start = offset(p, a, 0.406, 0.161)
      const length = 0.13 + 0.076 * Math.sin(i * 3.4)
      bough(k, start, a, 0.66, length, k.tint(0xd0bd5a, 1.02), 0.39)
      if (i % 3 === 0) blade(k, start, a + 0.61, 0.113, 0.054, 0.04, 0xa78435)
    }
  } else {
    k.shade(p[0], p[1], p[2], 0.54 * h, 0.54 * h)
    const a0 = k.random() * turn
    for (let i = 0; i < 7; i++) {
      const a = a0 + i * gold,
        reach = Math.min(h * (0.098 + k.random() * 0.08), bed ? bed * 0.85 : Infinity)
      const turnTo = a + (k.random() - 0.5) * 0.8
      const soil = bed > 0.5 ? 0.12 : 0
      const path = [
        offset(p, a - 0.35, 0.015 * h, 0.138 * h),
        offset(p, a - 0.21, 0.025 * h, 0.074 * h),
        offset(p, a, Math.min(0.049 * h, reach * 0.6), 0.032 * h + soil * 0.65),
        offset(p, a, Math.min(0.076 * h, reach * 0.78), 0.014 * h + soil),
        offset(p, turnTo, reach * 0.88, 0.003 * h + soil * 0.92),
        offset(p, turnTo + 0.12, reach, soil * 0.65 - 0.007 * h),
      ]
      bole(
        k,
        path,
        [0.012, 0.018, 0.019, 0.012, 0.006, 0.003].map((n) => n * h),
        6,
        0xeedcc3,
        0.076,
      )
    }
  }
}

export function tree(k: Kit, x: number, y: number, z: number, h: number, amber = false, far = false) {
  const level = k.lodLevel,
    rand = k.random,
    colors = amber ? autumn : canopy
  const p: Vec = [x, y, z]
  const azimuth = rand() * turn
  const r = h * (amber ? 0.033 : 0.031)
  const trunk = (t: number) =>
    offset(p, azimuth + Math.sin(7 * t) * 0.79, h * (0.05 * t + 0.016 * Math.sin(t * 13)), h * t)
  const site = treeSites.find((b) => Math.hypot(b.x - x, b.z - z) < 0.05)
  const potted = site?.tag === 'planter' && y - site.y > 0.5
  const bed = site && !potted ? Math.max(0.47, Math.min(site.w, site.d) * 0.486) : 0
  if (!far) roots(k, p, h, potted, trunk, bed)
  const sections = far
    ? [0, 0.22, 0.48, 0.72, 0.95]
    : [0, 0.045, 0.099, 0.176, 0.242, 0.31, 0.392, 0.485, 0.56, 0.67, 0.769, 0.861, 0.929, 0.985]
  const spine = sections.map(trunk)
  spine[0][1] -= 0.033
  bole(
    k,
    spine,
    sections.map((t) => r * (0.035 + 1.3 * (1 - t) ** 1.11 + 0.18 * Math.exp(-32 * t))),
    far ? 6 : 15,
    0xf5dfc2,
    far ? 0.02 : 0.078,
  )
  const n = far ? 8 : 12
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const attach = 0.282 + t * 0.565 + rand() * 0.028
    const a = azimuth + i * gold + (rand() - 0.5) * 0.57
    const reach = h * (0.235 + rand() * 0.125) * (1 - 0.74 * t ** 1.7)
    const segment = sections.findIndex((q) => q > attach)
    const lo = sections[segment - 1]
    const start = mix(spine[segment - 1], spine[segment], (attach - lo) / (sections[segment] - lo))
    const rise = h * (0.153 + rand() * 0.112) * (1 - 0.37 * t)
    const curve = (rand() - 0.5) * 0.91
    const end = offset(start, a, reach, rise)
    const knee = offset(start, a + curve * 0.61, 0.58 * reach, 0.45 * rise)
    const upper = offset(start, a + curve * 0.26, 0.81 * reach, 0.61 * rise)
    const radius = r * (0.59 - 0.32 * t)
    if (far) {
      k.rod('bark', 0xe8cda2, start, knee, radius, radius * 0.56, 4, true)
      k.rod('bark', 0xd1bb93, knee, end, radius * 0.58, radius * 0.12, 4, true)
    } else {
      const first = offset(start, a + curve, 0.19 * reach, 0.22 * rise)
      bole(
        k,
        [start, first, knee, upper, end],
        [radius, radius * 0.83, radius * 0.58, radius * 0.37, radius * 0.095],
        7,
        0xecd6b6,
        0.06,
      )
    }
    const light = (amber ? 2.1 : 1.43) * (0.78 + t * 0.32 + rand() * 0.26)
    const clusters = far ? 3 : 5
    for (let j = 0; j < clusters; j++) {
      const terminal = j === clusters - 1
      const frac = j / (clusters - 1)
      const theta = a + (j % 2 ? 1 : -1) * (0.48 + rand() * 0.96)
      const base = terminal
        ? end
        : far
          ? mix(knee, end, frac * 0.84)
          : frac < 0.5
            ? mix(knee, upper, frac * 2)
            : mix(upper, end, frac * 2 - 1)
      const node = terminal
        ? end
        : offset(base, theta, (0.055 + rand() * 0.095) * h, (0.034 + rand() * 0.093) * h)
      const joint = far
        ? mix(base, node, 0.54)
        : offset(mix(base, node, 0.54), theta - 0.72, 0.011 * h, 0.019 * h)
      if (!terminal) {
        if (far) k.rod('bark', 0xcab497, base, node, radius * 0.39, radius * 0.09, 3, true)
        else {
          k.rod('bark', 0xd1b490, base, joint, radius * 0.41, radius * 0.22, 5, true)
          k.rod('bark', 0xe8d8ae, joint, node, radius * 0.23, radius * 0.05, 4, true)
        }
      }
      const main = terminal ? a : theta
      const span = (0.114 + rand() * 0.061) * h * (far ? 1.31 : 1)
      const count = far ? 7 : 6
      for (let m = 0; m < count; m++) {
        const angle = main + m * gold + rand() * 0.46
        const pitch = -0.57 + rand() * 1.94
        const color = k.tint(pick(k, colors), light * (0.75 + rand() * 0.245 + Math.sin(pitch) * 0.175))
        const size = span * (0.658 + rand() * 0.339)
        bough(
          k,
          terminal ? node : mix(joint, node, 0.35 + rand() * 0.65),
          angle,
          pitch,
          size,
          color,
          (rand() - 0.5) * 2.1,
          far ? 'small' : 'forked',
        )
      }
      if (far) continue
      // Additional hanging branchlets extend the same silhouette. The base
      // geometry remains a complete tree beyond the close detail cutoff.
      k.lod(Math.max(1, level))
      const outside = offset(node, main, 0.049 * h, -0.038 * h)
      k.rod('bark', 0xdab999, node, outside, 0.0028 * h, 0.00062 * h, 4, true)
      for (let m = 0; m < 6; m++) {
        const angle = main + m * gold + rand() * 0.44
        const pitch = -1.12 + rand() * 2.06
        const color = k.tint(pick(k, colors), light * (0.625 + rand() * 0.564))
        bough(
          k,
          m < 3 ? outside : base,
          angle,
          pitch,
          span * (0.472 + rand() * 0.263),
          color,
          (rand() - 0.5) * 2.6,
          'curved',
        )
      }
      k.lod(Math.max(2, level))
      for (let m = 0; m < 8; m++) {
        const angle = main + m * gold
        const length = span * (0.065 + rand() * 0.055)
        blade(
          k,
          mix(node, outside, m / 8),
          angle,
          length,
          length * (rand() - 0.67),
          length * 0.34,
          k.tint(pick(k, colors), light * 0.38),
        )
      }
      k.lod(level)
    }
  }
  if (bed && site) treeBed(k, [x, site.y, z], bed)
}

/** Window boxes and small branch shoots. */
export function spray(k: Kit, x: number, y: number, z: number, r: number, n = 32, amber = false) {
  const root: Vec = [x, y - r * 0.27, z],
    rand = k.random,
    colors = amber ? autumn : canopy
  const step = rand() * turn
  if (n <= 9) {
    for (let i = 0; i < n; i++) {
      const a = step + i * gold,
        len = r * (0.59 + rand() * 0.63)
      blade(k, root, a, len, len * (rand() * 0.97 - 0.12), len * 0.38, pick(k, herbs))
    }
    return
  }
  const count = Math.ceil(n * (amber ? 0.26 : 0.39))
  for (let i = 0; i < count; i++) {
    const a = i * gold + step
    const len = r * (0.71 + rand() * 0.71)
    const pitch = -0.49 + rand() * 1.94
    const tint = k.tint(
      pick(k, colors),
      (amber ? 1.82 : 1.18) * (0.65 + 0.38 * rand() + Math.sin(pitch) * 0.28),
    )
    bough(k, root, a, pitch, len, tint, (rand() - 0.5) * 2.62, n < 32 ? 'small' : amber ? 'forked' : 'curved')
    if (n >= 32 && i % 2 === 0) {
      const tip = offset(root, a, r * 0.41, r * 0.32)
      k.rod('leaf', amber ? 0x875531 : 0x436635, root, tip, r * 0.017, r * 0.008, 3, true)
      blade(k, tip, a, len * 0.32, len * 0.2, len * 0.103, k.tint(tint, 0.53))
    }
  }
}

/** Turn a rolled rim, recessed neck and slightly flared foot. The pot uses
 * a mottled patch from one stone in the existing texture, avoiding tile seams. */
function clayPot(k: Kit, x: number, y: number, z: number, r: number, paint: Tint) {
  const shape = [
    [0.635, 0],
    [0.678, 0.022],
    [0.703, 0.063],
    [0.702, 0.138],
    [0.684, 0.174],
    [0.849, 0.837],
    [0.916, 1.012],
    [0.917, 1.047],
    [0.948, 1.067],
    [1.012, 1.086],
    [1.035, 1.154],
    [1.033, 1.259],
    [1.068, 1.305],
    [1.069, 1.369],
    [1.04, 1.415],
    [0.989, 1.435],
    [0.91, 1.413],
    [0.889, 1.356],
    [0.873, 1.224],
  ]
  const pot = new LatheGeometry(
    shape.map(([u, v]) => new Vector2(u * r, v * r)),
    24,
  )
  const { position, uv } = pot.attributes
  const scale = scaleOf('stone')
  for (let i = 0; i < uv.count; i++) {
    const t = position.getY(i) / r
    const u = uv.getX(i) * 4
    const sweep = Math.abs(u - 2 * Math.floor(u * 0.5) - 1)
    uv.setXY(i, scale * (0.422 + 0.11 * sweep + 0.004 * Math.sin(t * 4)), scale * (0.565 + t * 0.083))
  }
  const tone = k.tint(paint, 4.2 + Math.sin(z * 1.77 + x) * 0.6).lerp(k.tint(0xf4ddc4, 2.1), 0.43)
  k.stamp(pot, 'stone', tone, x, y, z, 1, 1, 1, 0, x + z)
  pot.dispose()
}
export function planter(
  k: Kit,
  x: number,
  y: number,
  z: number,
  r: number,
  filled = true,
  paint: Tint = 0xad543b,
) {
  k.shade(x, y, z, r * 3.35, r * 3.35)
  clayPot(k, x, y, z, r, paint)
  k.cyl('plain', 0x34211b, x, y + r * 1.289, z, r * 0.891, r * 0.104, r * 0.891, 20)
  if (filled) {
    const base = y + r * 1.41
    const flowers = k.random() < 0.54 ? [0xffebbe, 0xffd9ce, 0xf99042] : [0xbb7ccc, 0xffafd0, 0xfa7265]
    spray(k, x, base + r * 0.25, z, r, 52)
    const angle = k.random() * turn
    const level = k.lodLevel
    k.lod(Math.max(1, level))
    for (let i = 0; i < 11; i++) {
      const a = i * gold + angle
      const start: Vec = [x + 0.62 * r * Math.cos(a), base, z + 0.62 * r * Math.sin(a)]
      const len = r * (0.5 + k.random() * 0.76),
        pitch = 0.69 + k.random() * 0.79
      bough(k, start, a, pitch, len, k.tint(pick(k, canopy), 1.49), (k.random() - 0.5) * 1.62, 'curved')
      if (i % 2 === 0) {
        const lip = offset(start, a, 0.39 * r, 0.139 * r)
        const spill = offset(lip, a, 0.12 * r, -0.14 * r)
        k.rod('leaf', 0x618040, start, lip, 0.011, 0.007, 3, true)
        k.rod('leaf', 0x618040, lip, spill, 0.007, 0.005, 3, true)
        blade(k, lip, a + 0.63, 0.31 * r, -0.09 * r, 0.13 * r, 0x699048)
        bough(
          k,
          spill,
          a,
          -1.19 - k.random() * 0.53,
          len * 0.71,
          k.tint(pick(k, canopy), 1.44),
          0.18,
          'curved',
        )
        bough(k, lip, a + 0.94, -0.53, 0.39 * r, k.tint(pick(k, canopy), 1.25), -0.5, 'curved')
      }
      if (i < 7) flower(k, start[0], base, start[2], r * (1.15 + k.random() * 0.75), pick(k, flowers))
    }
    k.lod(level)
  }
}

export function flower(k: Kit, x: number, y: number, z: number, h: number, color: Tint) {
  const a = k.random() * turn,
    root: Vec = [x, y, z]
  const elbow = offset(root, a, 0.14 * h, 0.58 * h)
  const top = offset(elbow, a + 0.76, h * 0.17, h * 0.42)
  k.rod('leaf', 0x536932, root, elbow, h * 0.011, h * 0.008, 4, true)
  k.rod('leaf', 0x65772f, elbow, top, h * 0.009, h * 0.005, 4, true)
  for (let j = 0; j < 4; j++) {
    const s = mix(root, elbow, 0.33 + j * 0.21)
    blade(k, s, a + j * gold, h * 0.175, h * (0.04 + k.random() * 0.18), 0.052 * h, pick(k, herbs))
  }
  const radius = h * (0.107 + k.random() * 0.049),
    n = 6 + Math.floor(k.random() * 4)
  const dark = k.tint(color, 0.81),
    sun = k.tint(color, 1.17)
  const tilt = 0.31 + k.random() * 0.76
  for (let i = 0; i < n; i++) {
    const side = a + (turn * i) / n
    const lift = Math.cos(side - a) * tilt
    const tip = offset(top, side, radius, radius * (lift + 0.263))
    const middle = offset(top, side, radius * 0.68, radius * (lift * 0.68 + 0.184))
    const left = offset(middle, side - Math.PI * 0.5, radius * 0.305, radius * 0.058)
    const right = offset(middle, side + Math.PI * 0.5, radius * 0.305, radius * 0.052)
    const corner = offset(top, side, radius * 0.928, radius * (lift * 0.928 + 0.26))
    const l = offset(corner, side - Math.PI * 0.5, radius * 0.202, radius * 0.07)
    const r = offset(corner, side + Math.PI * 0.5, radius * 0.183, radius * 0.07)
    k.tri('leaf', dark, top, right, middle)
    k.tri('leaf', color, top, middle, left)
    k.tri('leaf', color, right, r, middle)
    k.tri('leaf', sun, r, tip, middle)
    k.tri('leaf', sun, middle, tip, l)
    k.tri('leaf', color, middle, l, left)
  }
  k.rod(
    'leaf',
    0xf3af26,
    top,
    offset(top, a, -radius * 0.19 * tilt, radius * 0.235),
    radius * 0.37,
    radius * 0.22,
    7,
  )
}

export function ivy(k: Kit, x: number, y: number, z: number, len: number, axis = 0) {
  if (len <= 0) return
  const phase = k.random() * turn
  len *= 0.92 + Math.cos(phase) * 0.078
  const n = Math.ceil(len * 6)
  let stem: Vec = [x, y, z]
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      step = Math.sin(phase + i * 0.69) * 0.09
    const end: Vec = [
      x + (axis ? 0.03 : 1) * step,
      y - len * t,
      z + (axis ? step : 0.046 * Math.cos(i * 0.51 + phase)),
    ]
    const a = (i % 2 ? 0 : Math.PI) + (axis ? Math.PI * 0.5 : 0) + k.random() * 0.64 - 0.32
    k.rod('leaf', 0x4b5728, stem, end, 0.011 * (1 - 0.5 * t), 0.011 * (1 - 0.52 * t), 3, true)
    const size = (0.22 + 0.19 * k.random()) * (1 - 0.63 * t)
    bough(
      k,
      stem,
      a,
      -0.36 - k.random(),
      size,
      k.tint(pick(k, canopy), 0.94 + 0.54 * k.random()),
      1.16,
      'curved',
    )
    bough(
      k,
      end,
      a + Math.PI,
      -0.72 - k.random() * 0.68,
      size * 0.93,
      k.tint(pick(k, canopy), 0.69 + 0.41 * k.random()),
      -0.95,
    )
    blade(k, stem, a, size * 0.36, -size * 0.29, size * 0.138, pick(k, herbs))
    stem = end
  }
}

export function grass(k: Kit, x: number, y: number, z: number, w: number, d: number, n: number) {
  const groups = Math.ceil(n / 5),
    rand = k.random
  const edge = n > 45
  for (let j = 0; j < groups; j++) {
    const cx = x + w * (rand() - 0.5),
      cz = z + d * (rand() - 0.5)
    const h = (0.079 + rand() * 0.18) * (edge ? 1.21 : 0.91)
    const angle = rand() * turn
    if (!edge) k.shade(cx, y, cz, h * 1.21, h * 1.42)
    for (let i = 0; i < (edge ? 6 : 9); i++) {
      const a = angle + i * gold
      const base: Vec = [cx + 0.064 * (rand() - 0.5), y - 0.013, cz + 0.062 * (rand() - 0.5)]
      const height = h * (0.49 + 0.66 * rand()),
        spread = h * (0.21 + rand() * 0.72),
        width = h * (0.017 + 0.032 * rand())
      const tip = offset(base, a, spread, height)
      const mid = offset(base, a, spread * 0.31, height * 0.71)
      const side = a + Math.PI * 0.5 + rand() * 0.84
      const left = offset(base, side, width, 0),
        right = offset(base, side, -width, 0)
      const ml = offset(mid, side + 0.27, width * 0.55, 0),
        mr = offset(mid, side + 0.27, -width * 0.55, 0)
      const tint = pick(k, herbs)
      k.tri('leaf', k.tint(tint, 0.49), left, right, mr)
      k.tri('leaf', k.tint(tint, 0.75), left, mr, ml)
      k.tri('leaf', k.tint(tint, 1.25), ml, mr, tip)
    }
    if (!edge && j % 2 === 0) {
      const base: Vec = [cx, y, cz]
      bough(k, base, angle, 0.59, h * 1.15, k.tint(pick(k, canopy), 1.14), 0.37, 'curved')
      for (let i = 0; i < 4; i++)
        blade(k, base, angle + i * gold, h * 0.43, h * 0.17, h * 0.122, pick(k, herbs))
    }
    if (!edge && j === 0 && rand() < 0.22) flower(k, cx, y, cz, h * 1.32, rand() > 0.5 ? 0xfef1bd : 0xf9b52c)
  }
}

// A small, tilted spray of five-petalled flowers for the drifts of colour
// along the terrace. Keep the more intricate single flowers for the pots.
const blossom = [0xffc356, 0xff7946, 0xff9958, 0xffdb77, 0xfff6d4, 0xffb6b1, 0xf995b3, 0xb9a0ff]
function borderPlant(k: Kit, p: Vec, h: number, colour: number, flowers: number) {
  const phase = turn * k.random()
  for (let j = 0; j < 5; j++) {
    const a = phase + gold * j
    const len = h * (0.66 + 0.39 * k.random())
    const tint = k.tint(pick(k, canopy), 1.23 + j * 0.19)
    bough(k, p, a, 0.43 + j * 0.211, len, tint, k.random() * 2.42 - 1.2)
    if (j % 2 === 0) blade(k, p, a + 0.4, len * 0.71, len * 0.43, len * 0.16, pick(k, herbs))
    if (j >= flowers) continue
    const top = offset(p, a, h * (0.28 + 0.27 * k.random()), h * (0.78 + k.random() * 0.47))
    k.rod('leaf', 0x628143, p, top, 0.0045, 0.003, 3, true)
    const r = (0.146 + 0.064 * k.random()) * h
    // Each corolla faces out at a slightly different angle.
    const tilt = 0.34 + 0.73 * k.random()
    const petal = k.tint(colour, 0.97 + k.random() * 0.72)
    const heart = offset(top, a, r * 0.09, r * 0.26)
    const point = (angle: number, d: number, lift: number) =>
      offset(top, angle, r * d, r * (lift - d * Math.cos(angle - a) * tilt))
    for (let i = 0; i < 5; i++) {
      const t = a + (turn * i) / 5
      const end = point(t, 1, 0.26)
      k.tri('leaf', petal, top, point(t + 0.588, 0.72, 0.29), end)
      k.tri('leaf', petal, top, end, point(t - 0.588, 0.72, 0.21))
      k.tri('leaf', 0xffb932, heart, point(t + turn / 5, 0.31, 0.08), point(t, 0.31, 0.08))
    }
  }
}

export function treeBed(k: Kit, p: Vec, radius: number) {
  const level = k.lodLevel
  const raised = radius > 0.5
  const [x, y, z] = p
  const n = 15
  const centre: Vec = [x, y + (raised ? 0.356 : 0.089), z]
  const angle = k.random() * turn
  k.lod(Math.max(1, level))
  k.shade(x, y, z, radius * 3.18, radius * 3.18)
  const rim: Vec[] = []
  for (let i = 0; i < n; i++) {
    const a = angle + (i * turn) / n
    const d = radius * (raised ? 0.886 : 0.91 + k.random() * 0.16)
    rim.push(offset(p, a, d, raised ? 0.123 + k.random() * 0.017 : 0.004))
    if (raised) {
      const height = 0.162 + 0.014 * k.random()
      const block = offset(p, a, 0.895 * radius, height * 0.5)
      const colour = k.tint(0xf6d8b8, 1.08 + 0.39 * k.random())
      k.box('stone', colour, ...block, radius * 0.183, height, 1.76 * radius * Math.tan(Math.PI / n), 0, -a)
    }
  }
  for (let i = 0; i < n; i++) {
    const a = rim[(i + 1) % n],
      b = rim[i]
    k.tri('grass', 0x654130, centre, a, b, [x, z, a[0], a[2], b[0], b[2]])
  }
  k.lod(Math.max(2, level))
  for (let i = 0; i < (raised ? 10 : 5); i++) {
    const a = angle + gold * i
    const root = offset(p, a, radius * (0.62 + 0.161 * k.random()), raised ? 0.149 : 0.006)
    borderPlant(k, root, raised ? 0.201 + 0.181 * k.random() : 0.167, pick(k, blossom), i % 2 === 0 ? 2 : 0)
  }
  // A few windblown leaves caught against the kerb.
  if (raised)
    for (let i = 0; i < 13; i++) {
      const a = angle + i * gold
      const base = offset(p, a, radius + 0.051 + k.random() ** 2 * 0.49, 0.008)
      const length = 0.059 + 0.082 * k.random()
      blade(
        k,
        base,
        a + k.random() * turn,
        length,
        0.006,
        length * 0.284,
        pick(k, [0x9d993a, 0xd18e32, 0xddb048, 0xa0ae58]),
      )
    }
  k.lod(level)
}

// Short, mown sedum and taller tussocks at the margins. Only the two turf
// roofs get this layer. Leave the walked centre and stone path bare.
export function groundCover(k: Kit, x: number, y: number, z: number, w: number, d: number) {
  const level = k.lodLevel
  k.lod(Math.max(2, level))
  const rand = k.random
  for (let i = 0; i < 61; i++) {
    const side = i % 2 ? 1 : -1
    const u = 1.36 + (w * 0.5 - 1.942) * rand()
    const v = (rand() - 0.5) * (d - 1.22)
    const edge = u > w * 0.5 - 1.17 || Math.abs(v) > d * 0.5 - 1.095
    const p: Vec = [x + u * side, y - 0.003, z + v]
    const h = (edge ? 0.127 : 0.052) * (0.78 + rand() * 0.95)
    for (let j = 0; j < 7; j++) {
      const base = offset(p, turn * rand(), 0.454 * rand(), 0)
      const len = h * (0.47 + rand() * 0.72)
      const a = turn * rand()
      if (j === 0 && edge) borderPlant(k, base, h * 0.89, blossom[4], 1)
      else if (j % 4 === 0) bough(k, base, a, 0.64, len * 1.48, k.tint(pick(k, canopy), 1.615), 0.32)
      for (let f = 0; f < 5; f++) {
        const t = a + gold * f
        const stem = offset(base, t, 0.031 * rand(), 0)
        const tip = offset(stem, t, len * (0.22 + 0.91 * rand()), len * (0.55 + 0.682 * rand()))
        const left = offset(stem, t + Math.PI * 0.5, 0.0067, 0)
        const right = offset(stem, t - Math.PI * 0.5, 0.0067, 0)
        k.tri('leaf', k.tint(pick(k, herbs), 0.76 + rand() * 0.65), left, right, tip)
      }
    }
  }
  k.lod(level)
}

// The troughs project out over the cornice. Only foliage reaches back over
// the deck. Wrought braces and brass straps support the timber at each end.
export function railingBox(k: Kit, p: Vec, a: number, length: number, colour: number) {
  const level = k.lodLevel
  const along = a + Math.PI * 0.5
  const at = (u: number, h: number, v: number) => offset(offset(p, along, u, h), a, v, 0)
  k.lod(Math.max(1, level))
  k.box('plank', 0xc58a5a, ...at(0, 0.033, 0.218), 0.456, 0.129, length, 0, -a)
  k.box('grass', 0x644832, ...at(0, 0.118, 0.218), 0.39, 0.109, length - 0.034, 0, -a)
  const post = length * 0.5 - 0.169
  for (const s of [-1, 1]) {
    k.box('plank', 0xd1a07e, ...at(0, 0.135, 0.218 + s * 0.213), 0.046, 0.146, length, 0, -a)
    k.box('copper', 0xbf985b, ...at(0, 0.205, 0.218 + s * 0.213), 0.06, 0.027, length + 0.013, 0, -a)
    k.box('plank', 0xc49470, ...at(s * (length / 2 - 0.022), 0.117, 0.218), 0.396, 0.159, 0.041, 0, -a)
    const u = s * post
    k.box('metal', 0x675e51, ...at(u, 0.095, 0.218), 0.477, 0.251, 0.06, 0, -a)
    k.rod('metal', 0x645c4e, at(u, -0.461, 0), at(u, -0.018, 0.398), 0.026, 0.026, 5, true)
    k.rod('copper', 0xc9884f, at(u, 0.131, -0.017), at(u, 0.131, -0.032), 0.021, 0.018, 6)
    k.rod('metal', 0x374542, at(u, 0.196, 0.416), at(u, 0.596, 0.416), 0.018, 0.016, 5, true)
    k.rod('copper', 0xd09d56, at(u, 0.567, 0.416), at(u, 0.622, 0.416), 0.026, 0.018, 6)
  }
  k.rod('metal', 0x435b51, at(-post - 0.037, 0.534, 0.416), at(post + 0.037, 0.534, 0.416), 0.017, 0.017, 6)
  k.cable('metal', 0x435b51, at(-post, 0.51, 0.416), at(post, 0.51, 0.416), 0.182, 0.009, 8)
  const n = Math.ceil(length / 0.213)
  for (let j = 0; j < n; j++) {
    k.lod(Math.max(j % 2 ? 2 : 1, level))
    const u = ((j + 0.5) / n - 0.5) * length
    const pos = at(u, 0.158, 0.125 + k.random() * 0.171)
    const height = 0.242 + k.random() * 0.225
    borderPlant(k, pos, height, j % 4 ? blossom[colour] : blossom[4], j % 3 ? 2 : 1)
    if (j % 2 === 0) {
      const lip = at(u, 0.221, 0.446)
      bough(k, lip, a, -0.83, 0.49, k.tint(pick(k, canopy), 1.69), 0.39)
    }
  }
  k.lod(Math.max(1, level))
  ivy(
    k,
    ...at(length * (k.random() - 0.5) * 0.84, 0.217, 0.459),
    1.61 + 1.26 * k.random(),
    Math.abs(Math.cos(a)) > 0.5 ? 1 : 0,
  )
  k.lod(level)
}
