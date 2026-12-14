import { bazaar, swallowLoft, laundry, endOfLine } from './market'
import { canal, intake, mill, spout } from './canal'
import { glasshouse, grove, optical } from './glasshouse'
import { melody } from '../core/story'
import { bells, ridge, rotunda, belfries, casting } from './heights'
import { catchRing, gutter, fallingWater, tipping } from './cistern'
import type { City } from './city'
import { link } from './paths'
import { districtAt } from '../core/types'
import type { Props } from './props'
import { grown, has, living, type Save } from '../core/types'
import { type Plan, stations } from '../world/plan'
import { relics } from '../core/story'
import { curio } from './curios'
import { windChimes } from './chimes'
import { clockwork } from './clockwork'
import { airmail } from './letters'
import { spindles } from './spools'
import { Kit, pi, turn, type Vec } from './kit'
import {
  brass,
  cap,
  chimney,
  clock,
  iron,
  ink,
  lamp,
  roof,
  skylight,
  solar,
  teal,
  tower,
  trim,
} from './architecture'
import { ivy, planter, spray, tree } from './garden'
import { gear, workshop } from './workshop'
import { observatory, vista } from './skyline'
import { leavings } from './weathering'
import { horizon } from './horizon'
import { plantPots, eastPots } from '../world/planters'
import { drawDetours } from './detours'
import { gallery, observationStep } from './folkGallery'

function rain(k: Kit, s: Save, props: Props) {
  const leaf = has(s, 'seed')
  const old = grown(s) && living(s)
  if (!props.has('barrel')) {
    k.cyl('plank', 0xb48353, 5.38, 0.98, -11.22, 0.55, 1.26, 0.567, 14)
    for (const y of [0.5, 1.36, 1.59]) k.cyl('iron', ink, 5.38, y, -11.22, 0.58, 0.066, 0.58, 14)
  }
  gutter(k, living(s))
  if (!props.has('planter')) planter(k, 1.45, 0.36, -12.1, 0.535, false, old ? 0x765d4c : 0xb45e3b)
  else k.cyl('plain', 0x3c291f, 1.45, 1.037, -12.1, 0.461, 0.058, 0.452, 22)
  if (old) {
    tree(k, 1.45, 0.94, -12.12, 8.46, true)
    const anchors: Vec[] = [
      [1.43, 1.17, -12.14],
      [0.56, 0.252, -12.67],
      [0, -0.116, -13.39],
      [0, -0.116, -16.2],
      [0, -0.116, -19.2],
      [0, -0.116, -21.6],
    ]
    for (let i = 1; i < (props.has('log') ? 3 : anchors.length); i++)
      k.rod('bark', 0xb5a180, anchors[i - 1], anchors[i], 0.51, 0.51, 14)
    for (const sign of [-1, 1]) {
      if (!props.has('log'))
        k.rod('bark', 0xebd2a4, [sign * 0.31, 0.104, -12.39], [sign * 0.349, 0.11, -21.31], 0.254, 0.258, 10)
      for (let j = 0; j < 4; j++) {
        const z = -14 - j * 1.82 + sign * 0.46 + k.random() * 0.32,
          reach = 0.9 + k.random() * 0.82,
          h = k.random() * 0.44 + 0.091 - (j === 3 ? 0.154 : 0)
        k.rod('bark', 0xcabc95, [0.14 * sign, -0.07, z], [sign * 0.78, 0.086, z - 0.5], 0.182, 0.087, 9)
        k.rod('bark', 0xad9973, [sign * 0.78, 0.086, z - 0.5], [sign * reach, h, z - 0.81], 0.095, 0.032, 8)
        spray(k, sign * reach, h, z - 0.81, 0.39, 49, true)
      }
    }
    for (let i = 0; i < 32; i++) {
      const x = (k.random() - 0.5) * 4.3,
        z = -11.2 + k.random() * 4.6
      if (z > -13) {
        const leaf = k.random() * 0.067 + 0.042,
          a = k.random() * pi * 2,
          X = x + Math.sin(a) * leaf,
          Z = z + Math.cos(a) * leaf
        k.tri('leaf', 0xf29a2e, [x, 0.37, z], [X, 0.378, Z], [X + leaf * 0.57, 0.375, Z - leaf * 0.31])
        k.tri('leaf', 0xd67024, [x, 0.37, z], [X, 0.378, Z], [X - leaf * 0.51, 0.373, Z + leaf * 0.31])
      }
    }
  } else if (!living(s)) {
    if (!props.has('box')) k.box('plank', 0xe8c593, 1.48, 0.521, -11.48, 0.83, 0.322, 0.406)
    // The box and the loose husks remain after the largest seed is batted
    // into the planter. Only the single moving grain changes ownership.
    k.box('linen', 0xc3ac77, 1.463, 0.688, -11.49, 0.602, 0.012, 0.327, 0, -0.076)
    for (let i = 0; i < 11; i++) {
      const x = 1.485 + k.random() * 0.232,
        z = -11.461 - k.random() * 0.134
      k.blob('plank', 0xffc475, x, 0.707, z, 0.028, 0.017, 0.041, 7, 0.31, k.random() * 3)
    }
    if (!leaf) wingnut(k, 1.38, 0.732, -11.345)
  }
  if (!props.has('planter')) k.ring('gold', brass, 1.45, 0.87, -12.1, 0.493, 0.019)
}
function wingnut(k: Kit, x: number, y: number, z: number) {
  k.blob('gold', 0xf7a32a, x, y, z, 0.048, 0.036, 0.076, 12)
  k.blob('bronze', 0x754116, x, y + 0.011, z - 0.053, 0.052, 0.044, 0.039, 9)
  for (const dir of [-1, 1]) {
    k.rod(
      'plank',
      0xbd632f,
      [x + dir * 0.019, y + 0.025, z - 0.04],
      [x + dir * 0.038, y + 0.007, z + 0.109],
      0.01,
      0.003,
      6,
    )
  }
}
export function moon(k: Kit, x: number, y: number, z: number, future: boolean) {
  const metal = future ? 0x668c80 : 0xab7146,
    glint = future ? 0x91f4e3 : 0xffe2a2
  const before = k.lodLevel
  k.lod(0).cyl('bronze', metal, x, y + 0.019, z, 1.015, 0.035, 0.998, 64)
  k.cyl('water', future ? 0x487478 : 0x396470, x, y + 0.036, z, 0.849, 0.023, 0.852, 64)
  k.ring('gold', brass, x, y + 0.045, z, 0.866, 0.022, -pi / 2, 0, 64)
  k.ring('light', glint, x, y + 0.052, z, 0.835, 0.006, -pi / 2, 0, 64)
  k.shade(x, y, z, 3.01, 3.01)
  // A clock dial scaled to the cat. The twelve studs and four longer arcs
  // sit above a recessed enamel band polished along the waterline.
  k.lod(2).ring('bronze', 0xe8a361, x, y + 0.033, z, 0.999, 0.013, -pi / 2, 0, 64)
  k.ring('gold', 0xeac88e, x, y + 0.049, z, 0.842, 0.011, -pi / 2, 0, 64)
  k.ring('metal', ink, x, y + 0.029, z, 0.929, 0.038, -pi / 2, 0, 64)
  k.ring('bronze', metal, x, y + 0.045, z, 0.973, 0.012, -pi / 2, 0, 64)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * turn,
      C = Math.cos(a),
      S = Math.sin(a),
      big = i % 15 === 0
    if (i % 5) {
      k.box('gold', 0xffd68c, x + C * 0.93, y + 0.066, z + S * 0.93, 0.039, 0.007, 0.009, 0, -a)
    } else {
      const x0 = x + C * 0.929,
        z0 = z + S * 0.929
      k.box('bronze', 0xba895f, x0, y + 0.056, z0, 0.123, 0.032, big ? 0.092 : 0.068, 0, -a)
      k.cyl('gold', brass, x0, y + 0.072, z0, 0.031, 0.013, 0.027, 12)
      k.dome(big ? 'light' : 'metal', big ? glint : 0x95633b, x0, y + 0.078, z0, 0.02, 0.012, 9)
      if (big) {
        const R: Vec = [x + C * 0.811, y + 0.054, z + S * 0.811]
        const L: Vec = [x + C * 0.696, y + 0.052, z + S * 0.696]
        for (const sign of [-1, 1]) {
          const I: Vec = [x + C * 0.782 - S * 0.028 * sign, y + 0.053, z + S * 0.782 + C * 0.028 * sign]
          k.tri(
            'gold',
            sign === 1 ? 0xffdda2 : brass,
            ...((sign === 1 ? [R, L, I] : [L, R, I]) as [Vec, Vec, Vec]),
          )
        }
      }
    }
  }
  k.lod(before)
}
export function buildScene(s: Save, plan: Plan, city: City, props: Props) {
  const future = living(s)
  city.begin(s.era)
  const make = city.make
  make('valley', (k) => horizon(k, future))
  make('copper', (k) => vista(k, future))
  make('star', (k) => {
    observatory(k, 7, 9.96, -134, future)
    rotunda(k, future)
  })
  make('ridge', (k) => ridge(k, future))
  make('bells', (k) => bells(k, s), [has(s, 'score'), s.bells].join())
  // Mechanisms have one local-space batch per material and rotate around
  // their own mount. Room visibility is measured at that mount in world space.
  const moving = (name: string, draw: (k: Kit) => void, at: Vec, radius: number, revision = '') => {
    const [piece] = make(name, draw, revision)
    piece.moving = true
    piece.root.position.set(...at)
    piece.bounds.center.copy(piece.root.position)
    piece.bounds.radius = radius
    return piece.root
  }
  const resonators = belfries.map(([x, y, z], i) => {
    const active = melody.slice(0, s.bells).some((note) => note === i)
    return moving('casting-' + i, (k) => casting(k, i, active), [x, y + 2.477, z], 2.2, String(active))
  })
  const west = moving('west-spout', (k) => spout(k, future), [10.26, 1.64, -48.52], 2.52)
  const east = moving('east-spout', (k) => spout(k, future), [25.74, 1.64, -48.52], 2.52)
  const wet = has(s, 'water') && !future
  const ring = moving('cistern-catch', (k) => catchRing(k, future), [4.72, 1.26, -11.04], 0.86)
  const pipe = moving(
    'rain-collector',
    (k) => tipping(k, wet, future),
    [5.03, 1.575, -11.41],
    3.85,
    String(wet),
  )
  const drip = wet ? moving('falling-water', fallingWater, [1.54, 1.397, -12.1], 0.6) : undefined
  const seed =
    !future && has(s, 'seed')
      ? moving(
          'grain',
          (k) => {
            wingnut(k, 0, 0, 0)
          },
          [1.47, 1.083, -12.12],
          1.7,
        )
      : undefined
  const bud = wet
    ? moving(
        'sprout',
        (k) => {
          k.rod('plain', 0x729747, [0, 0, 0], [-0.036, 0.208, -0.03], 0.019, 0.012)
          k.rod('plain', 0x729747, [-0.036, 0.208, -0.03], [0.022, 0.49, -0.06], 0.014, 0.009)
          spray(k, -0.029, 0.243, -0.03, 0.168, 4)
          spray(k, 0.022, 0.49, -0.06, 0.212, 7)
        },
        [1.47, 1.076, -12.12],
        0.8,
      )
    : undefined
  drawDetours(city, plan, future)
  for (const d of plan.decks) {
    if (d.id.startsWith('detour-')) continue
    if (['roof', 'garden', 'terrace', 'glass'].includes(d.kind))
      make('house-' + d.id, (k) => {
        roof(k, d, future)
        leavings(k, d, plan.blocks, future)
      })
    else if (['ramp', 'bridge', 'steps', 'float', 'beam'].includes(d.kind))
      make('path-' + d.id, (k) => link(k, d, future))
    else if (d.kind === 'room' || d.kind === 'sill')
      make(
        d.id,
        (k) => k.box('plank', d.id === 'studio' ? 0xeac09b : 0xdeaa7b, d.x, d.y - 0.12, d.z, d.w, 0.24, d.d),
        '',
        true,
      )
  }
  make('timekeeper', (k) => workshop(k, plan.blocks, future, props))
  for (let district = 0; district <= 2; district++)
    make('steel' + district, (k) => {
      for (const b of plan.blocks) {
        if (districtAt(b) !== district) continue
        const { x, y, z, w, h, d } = b
        if (b.tag === 'chimney') chimney(k, x, y, z, w, h, d)
        if (b.tag === 'skylight') skylight(k, b, future)
        if (b.tag === 'box' && !props.has('box')) {
          k.box('plank', 0xbe864e, x, y + h / 2, z, w, h, d)
          for (const side of [-1, 1])
            k.box('iron', ink, x + side * w * 0.34, y + h / 2, z, 0.061, h + 0.006, d + 0.01)
        }
        if (b.tag === 'clock') tower(k, x, y, z, 1.02, 4.49, true)
      }
      for (const a of stations) if (districtAt(a) === district) moon(k, a.x, a.y, a.z, future)
      if (district !== 0) return
      if (future || !props.has('street')) lamp(k, -1.42, 0.36, -7.77, 1.27, future)
      if (future || !props.has('street')) lamp(k, -1.57, 0.36, -27.47, 1.55, future)
      if (!future || !props.has('bush')) planter(k, ...plantPots.west)
      if (future) {
        for (const [x, y, z, radius] of eastPots) planter(k, x, y, z, radius)
        for (let j = 0; j < 7; j++) ivy(k, -5.11 + 0.129 * j, 2.44, -10.07, 1.27 + 0.6 * k.random())
        tree(k, -5.94, 0.37, -2.14, 4.86)
        for (const i of [-1, 1]) k.box('metal', iron, 4.25 + i * 1.364, 3.18, -28.16, 0.061, 0.799, 0.068)
        solar(k, 4.25, 3.17, -28.16, 3.41, 1.76)
      }
    })
  make('gallery', (k) => gallery(k, future))
  make('observation-step', (k) => observationStep(k, future))
  make('bazaar', (k) => bazaar(k, plan.blocks, future))
  make('loft', (k) => swallowLoft(k, s), String(s.vane))
  make('washing', (k) => laundry(k, future))
  make('line', (k) => endOfLine(k, s), [has(s, 'tram'), has(s, 'brake')].join())
  make('canal', (k) => canal(k, s), String(has(s, 'sluice')))
  make('mill', (k) => mill(k, future))
  make('pumps', (k) => intake(k, s), [s.west, s.east].join())
  make('glasshouse', (k) => glasshouse(k, s, plan.blocks))
  make('grove', (k) => grove(k, future))
  make(
    'prism',
    (k) => optical(k, s),
    [has(s, 'prism'), has(s, 'cached'), has(s, 'retrieved'), has(s, 'light')].join(),
  )
  make('seed', (k) => rain(k, s, props), [has(s, 'seed'), has(s, 'water')].join())
  for (const a of relics) {
    if (a.id === 'chimes' || a.era !== s.era || (a.require && !a.require(s))) continue
    if (a.id === 'watch' && (props.has('watch') || s.found.includes('watch'))) continue
    make('item-' + a.id, (k) => {
      k.lod(1)
      curio(k, a)
    })
  }
  return {
    resonators,
    west,
    east,
    ring,
    pipe,
    drip,
    seed,
    bud,
    chimes: windChimes(city, future),
    spools: spindles(city),
    mouse: clockwork(city, future),
    letters: airmail(city, future),
  }
}
