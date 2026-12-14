import {
  at,
  clamp,
  grown,
  living,
  has,
  type Position,
  type Surface,
  type Point,
  type Save,
  type Text,
} from '../core/types'

import { addPots } from './planters'
import { addDetours } from './detours'

export type RoofKind =
  | 'roof'
  | 'room'
  | 'beam'
  | 'terrace'
  | 'sill'
  | 'ramp'
  | 'branch'
  | 'float'
  | 'bridge'
  | 'glass'
  | 'garden'
  | 'steps'
  | 'floor'
  | 'perch'
export type Rect = Position & { w: number; d: number }
export type Deck = Rect & { id: string; kind: RoofKind; surface: Surface; riseX: number; riseZ: number }
export type Block = Rect & { h: number; tag: string; detail?: boolean }
export type Station = Position & { id: string; title: Text }
export type Plan = { decks: Deck[]; blocks: Block[] }

// Top face of the walnut slab, shared by the landing, clock and workbench.
export const worktop = 1.0675
export const alarm = at(-3.36, worktop, 5.28)
// The pull ring hangs directly above the focus point for the watering action.
export const rainPull = at(4.62, 0.36, -11.05)

export const stations: Station[] = [
  { id: 'well', ...at(0, 0.36, -7.2), title: ['Mondschale', 'Moon basin'] },

  { id: 'roost', ...at(-16.38, 1.36, -6.8), title: ['Schwalbengiebel', 'Swallow gable'] },
  { id: 'market', ...at(0, 0.36, -26), title: ['Marktuhr', 'Market clock'] },
  { id: 'depot', ...at(-17.3, 1.8, -28), title: ['Letzte Haltestelle', 'Last stop'] },
  { id: 'cistern', ...at(18, 1.64, -44.5), title: ['Zisterne', 'Cistern'] },
  { id: 'glasshouse', ...at(18, 1.64, -70), title: ['Glashaus', 'Glasshouse'] },
  { id: 'nest', ...at(-1.32, 1.64, -69.8), title: ['Taubenhaus', 'Dovecote'] },
  { id: 'focus', ...at(7, 3.54, -82.75), title: ['Lichtgarten', 'Garden of Light'] },
  { id: 'summit', ...at(7, 5.54, -103.45), title: ['Drei Monde', 'Three moons'] },
  { id: 'oriel', ...at(7, 9.96, -129.32), title: ['Himmelsfenster', 'Sky window'] },
]
export const on = (r: Rect, x: number, z: number, margin = 0) =>
  Math.abs(x - r.x) <= r.w * 0.5 + margin && Math.abs(z - r.z) <= r.d * 0.5 + margin
export const height = (r: Deck, x: number, z: number) =>
  r.y + r.riseX * clamp((x - r.x) / r.w, -0.5, 0.5) + r.riseZ * clamp((z - r.z) / r.d, -0.5, 0.5)
export function floor(plan: Plan, x: number, z: number, ceiling = Infinity, margin = 0.035) {
  let y = -Infinity,
    deck: Deck | undefined
  for (const d of plan.decks)
    if (on(d, x, z, d.kind === 'perch' ? Math.min(0, margin) : margin)) {
      const h = height(d, x, z)
      if (h <= ceiling + 0.001 && h > y) {
        y = h
        deck = d
      }
    }
  return { y, deck }
}
/** Upper surface of the same pitched glazing used by the renderer. */
function blockTop(b: Block, x: number) {
  if (b.tag !== 'skylight') return b.y + b.h
  const run = b.w / 2 + 0.2
  return b.y + b.h * (0.99 - 0.53 * clamp(Math.abs(x - b.x) / run, 0, 1))
}
export function blocked(plan: Plan, p: Position, r = 0.2, h = 0.46) {
  return plan.blocks.some(
    (b) => p.y + h > b.y + 0.001 && p.y < blockTop(b, p.x) - 0.001 && on(b, p.x, p.z, r),
  )
}
export function safe(plan: Plan, p: Position) {
  // The rotunda is made from overlapping slices. Its interior seams are
  // solid floor, so only the outer rim needs an inset for safe placement.
  const inner = p.z < -126 && Math.hypot(p.x - 7, p.z + 134) < 7.01
  const f = floor(plan, p.x, p.z, p.y + 0.1, inner ? 0 : -0.16)
  return f.deck && f.deck.kind !== 'perch' && Math.abs(f.y - p.y) < 0.06 && !blocked(plan, p)
    ? f.deck
    : undefined
}
export function makePlan(s: Save): Plan {
  const decks: Deck[] = [],
    blocks: Block[] = []
  function deck(
    id: string,
    kind: RoofKind,
    surface: Surface,
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    riseX = 0,
    riseZ = 0,
  ) {
    decks.push({ id, kind, surface, x, z, w, d, y, riseX, riseZ })
  }
  function block(tag: string, x: number, z: number, w: number, d: number, y: number, h: number) {
    blocks.push({ tag, x, z, w, d, y, h })
  }
  const awake = living(s)
  // Workshop. The middle casement stays wide enough for a low, continuous exit.
  deck('studio', 'room', 'wood', 0, 5, 8, 10, 0)
  deck('stool', 'sill', 'wood', 0, 0.81, 2.38, 0.98, 0.18)
  deck('window', 'sill', 'wood', 0, 0.08, 2.15, 0.62, 0.36)
  // A low door in the wainscot leads to the clockmaker's back porch.
  block('wall', 0, 10, 1.36, 0.35, 1.2, 3.5)
  for (const i of [-1, 1]) block('wall', i * 2.34, 10, 3.32, 0.35, 0, 4.7)
  for (const i of [-1, 1]) {
    block('wall', i * 4, 5, 0.34, 10, 0, 4.7)
    block('facade', i * 2.52, 0, 2.96, 0.4, 0, 4.7)
  }
  block('lintel', 0, 0, 2.12, 0.4, 2.48, 2.22)
  block('ceiling', 0, 5, 8, 10, 4.7, 0.3)
  block('bench', -2.95, 3.54, 1.48, 5, 0, worktop)
  // The tool rail and clocks leave a continuous strip along the front edge.
  blocks.push({ tag: 'tools', x: -3.36, z: 3.54, w: 1.12, d: 5, y: worktop, h: 1.18, detail: true })
  block('shelf', 3.24, 4.5, 1.02, 6.9, 0, 3.4)
  block('grandfather', -2.91, 7.77, 1.28, 1.02, 0, 3.1)
  block('rugbox', 2.2, 8.35, 1.48, 0.9, 0, 0.68)
  deck('atelier', 'roof', 'stone', 0, -6.5, 14, 13, 0.36)
  for (const [x, z] of [
    [-5, -3],
    [5.75, -4.1],
    [-4.7, -10.65],
  ])
    block('chimney', x, z, 0.95, 1.04, 0.36, 2.13)
  block('skylight', 3.22, -3.85, 1.9, 3.45, 0.36, 0.83)
  block('ladder', -5.73, -3.27, 0.85, 1.05, 0.36, 1.6)
  block('box', 4.72, -6.88, 1.16, 0.65, 0.36, 0.52)
  block('box', 5.32, -7.75, 0.95, 0.58, 0.36, 0.44)
  block('lamp', -1.45, -7.77, 0.25, 0.25, 0.36, 2.24)
  block('lamp', -1.57, -27.47, 0.25, 0.25, 0.36, 2.34)
  block('bench', -5.52, -23.54, 1.48, 2.03, 0.36, 1.09)
  block('gutter-post', 5.7135, -7.5445, 0.15, 0.15, 0.36, 1.56)
  block('barrel', 5.38, -11.22, 1.22, 1.16, 0.36, 1.3)
  block('gallery', -2.6, -13.49, 2.46, 1.26, 0.3, 2.35)
  block('planter', 1.45, -12.1, 1.03, 1.05, 0.36, 0.72)
  if (grown(s) && awake) {
    deck('living-wood', 'branch', 'wood', 0, -17, 1.05, 8.55, 0.36)
  }
  deck('market', 'roof', 'stone', 0, -28, 14, 14, 0.36)
  block('clock', -4.9, -31, 2, 2, 0.36, 4.4)
  block('skylight', 4.72, -24.45, 2, 3.6, 0.36, 0.88)

  // Paths are laid out in metres. Only actual supporting surfaces can catch a jump.
  const across = (
    id: string,
    x1: number,
    x2: number,
    z: number,
    width: number,
    y1: number,
    y2 = y1,
    metal = false,
  ) => {
    deck(
      id,
      width < 1.6 ? 'beam' : 'ramp',
      metal ? 'metal' : 'wood',
      (x1 + x2) / 2,
      z,
      x2 - x1 + 0.05,
      width,
      (y1 + y2) / 2,
      y2 - y1,
    )
  }
  const north = (
    id: string,
    x: number,
    z1: number,
    z2: number,
    width: number,
    y1: number,
    y2 = y1,
    kind: RoofKind = 'bridge',
  ) => {
    deck(
      id,
      kind,
      kind === 'steps' ? 'stone' : kind === 'bridge' ? 'metal' : 'wood',
      x,
      (z1 + z2) / 2,
      width,
      z1 - z2 + 0.05,
      (y1 + y2) / 2,
      0,
      y1 - y2,
    )
  }
  // Copper Market. The lookout and the drying loft are optional detours on the near bank.
  across('spar', -13.5, -7, -6.8, 1.26, 1.36, 0.36)
  deck('swallows', 'roof', 'metal', -19, -6.4, 11, 10.8, 1.36)
  block('belfry', -20.55, -4.23, 1.99, 2.1, 1.36, 5.8)
  block('weather', -21.51, -9.41, 0.7, 0.7, 1.36, 2.9)
  block('chimney', -15.67, -2.62, 1.28, 1.16, 1.36, 1.87)
  deck('balcony', 'terrace', 'wood', -28.68, -7.2, 5.1, 4.92, 1.89)
  across('wash', 7, 13.5, -8.84, 0.96, 0.36, 0.95, true)
  deck('laundry', 'roof', 'stone', 18, -6.1, 9, 10, 0.95)
  block('cistern', 20.85, -3.11, 1.68, 1.6, 0.95, 2.43)
  block('skylight', 15.74, -3.8, 1.8, 3.1, 0.95, 0.75)
  if (!awake) block('frame', 1.48, -11.48, 0.89, 0.42, 0.36, 0.327)
  block('can', 4.17, -12, 0.82, 0.62, 0.36, 0.58)
  if (awake) {
    block('bough', -3.34, -33, 0.51, 0.5, 0.36, 4)
    block('loft-tree', -20.61, -2.36, 0.45, 0.45, 1.36, 4.12)
    block('bush', 5.39, -5.7, 0.67, 0.67, 0.36, 1.64)
    block('bush', -5.3, -11.57, 0.79, 0.77, 0.36, 1.53)
    block('trunk', -5.94, -2.14, 0.36, 0.35, 0.36, 3.8)
  }
  for (const i of [-1, 1]) block('shutter', i * 1.41, -0.66, 0.47, 0.86, 0.37, 2.06)
  // Market hall, tram sidings, and the far bank.
  for (const x of [-4.25, 4.25]) block('stall', x, -28.17, 3.6, 1.86, 0.36, 2.57)
  block('stall', -1.11, -33.12, 3.28, 1.63, 0.36, 2.58)
  across('tram-link', -13, -7, -26.44, 2.28, 1.8, 0.36, true)
  deck('terminus', 'roof', 'wood', -19, -29, 12, 12, 1.8)
  block('tramcar', -20.1, -31.66, 6.43, 2.24, 1.8, awake && !has(s, 'brake') ? 0.93 : 2.85)
  block('pole', -15.6, -30.46, 0.32, 0.28, 1.8, 3.76)
  block('chimney', -23.56, -24.83, 1.31, 1.13, 1.8, 2.32)
  if (awake && has(s, 'tram')) {
    north('viaduct', -19, -35, -48, 1.4, 1.8, 2.92)
    deck('hanging', 'garden', 'leaf', -19, -53, 11, 10, 2.92)
    for (const x of [-22.25, -15.86]) block('arbor', x, -52.44, 1.34, 1.35, 2.92, 4.46)
  }
  across('market-link', 7, 14, -30.95, 2.32, 0.36, 1.64)
  deck('arcade', 'roof', 'stone', 18, -31, 8, 10, 1.64)
  block('booth', 20.49, -30.39, 1.44, 3.35, 1.64, 2.91)
  block('column', 15.11, -34.58, 0.5, 0.5, 1.64, 3.27)
  block('column', 20.88, -34.58, 0.5, 0.5, 1.64, 3.27)
  north('arch', 18, -36, -38, 3.6, 1.64)
  // Glass Gardens. Rotate the two steel spouts in the past to fill the canal.
  deck('quay', 'roof', 'stone', 18, -45, 20, 14, 1.64)
  for (const x of [10.26, 25.74]) {
    block('sluice', x, -48.52, 1.19, 1.19, 1.64, 1.31)
    block('basin', x < 18 ? 13.47 : 22.53, -42.14, 2.8, 3.26, 1.64, 0.87)
  }
  block('intake', 18, -49.46, 2.74, 2.02, 1.64, 0.238)
  across('dockwalk', 28, 34, -42.3, 1.17, 1.64, 2.87)
  deck('boathouse', 'roof', 'wood', 38, -45.5, 8, 10, 2.87)
  block('windpump', 39.88, -43.1, 1.62, 1.83, 2.87, 6.8)
  if (awake && has(s, 'sluice')) {
    for (let i = 0; i < 3; i++)
      deck(
        'lily-' + i,
        'float',
        'leaf',
        18 + (i === 1 ? 0.26 : 0),
        -54.35 - i * 3.65,
        2.78,
        2.64,
        1.64 + (i === 1 ? 0.19 : 0),
      )
  }
  deck('grove', 'garden', 'stone', 18, -71, 14, 14, 1.64)
  for (const x of [13, 23]) {
    block('arbor', x, -66.2, 1.22, 1.22, 1.64, 5.42)
    block('planter', x, -75.87, 1.06, 1.06, 1.64, 0.74)
  }
  across('sunroom', 25, 30, -72.6, 2.27, 1.64, 3.24)
  deck('orchid', 'glass', 'glass', 36, -74, 12, 15, 3.24)
  for (const z of [-66.549, -81.451]) block('glazing', 36, z, 12, 0.213, 3.24, 3.48)
  block('glazing', 41.96, -74, 0.231, 15, 3.24, 3.48)
  block('glazing', 30.04, -77.723, 0.231, 7.45, 3.24, 3.48)
  block('glazing', 30.04, -68.785, 0.231, 4.47, 3.24, 3.48)
  for (const x of [13, 23])
    for (const z of [-77.54, -69.93]) block('pergolapost', x, z, 0.24, 0.24, 1.64, 3.12)
  for (const x of [-19.94, -14.13])
    for (const z of [-75.2, -79.79]) block('pergolapost', x, z, 0.19, 0.19, 3.28, 3.41)
  block('beds', 40.46, -74, 1.68, 10.37, 3.24, 1.54)
  block('beds', 31.59, -76.63, 1.68, 5.08, 3.24, 1.54)
  block('beds', 31.59, -70, 1.68, 2.4, 3.24, 1.54)
  block('sundial', 36, -78.02, 1.23, 1.18, 3.24, 1.47)
  // Low cat passage through a pair of flower benches.
  for (const i of [-1, 1]) block('pots', 36 + 2.12 * i, -75.31, 3.13, 0.77, 3.24, 1.68)
  block('low', 36, -75.31, 1.14, 0.77, 3.81, 1.11)
  across('aviary', 4, 11, -72.6, 1.28, 1.64)
  deck('pigeon', 'garden', 'wood', -2, -72, 12, 12, 1.64)
  block('dovecote', -4.32, -74.7, 1.25, 1.24, 1.64, 2.8)
  block('vine', -5.87, -68.37, 1.47, 1.33, 1.64, 3.92)
  // A second way into the bird garden runs high around its western side.
  across('arc-walk', -13, -8, -69.3, 1.21, 3.28, 1.64, true)
  deck('pergola', 'garden', 'leaf', -17, -74, 8, 14, 3.28)
  block('arbor', -18.67, -72.82, 1.33, 1.41, 3.28, 6.02)
  across('orchard', -13, -8, -76.23, 1.34, 3.28, 1.64)
  north('lens-approach', 7, -72.66, -81, 1.58, 1.64, 3.54, 'ramp')
  deck('lightwell', 'roof', 'metal', 7, -85, 10, 8, 3.54)
  block('scope', 4.61, -86.34, 0.93, 0.93, 3.54, 2.52)
  block('column', 10.43, -86.69, 0.51, 0.51, 3.54, 3.6)
  across('nursery', 12, 18, -84, 1.2, 3.54, 3.54)
  deck('canopy', 'garden', 'wood', 21, -84, 6, 6, 3.54)
  north('ladder', 21, -78, -81, 1.36, 1.64, 3.54, 'steps')
  // Star Heights. The bridge joins only when its alignment has been preserved.
  if (awake && has(s, 'light')) north('refraction', 7, -89, -97, 1.54, 3.54, 5.54)
  deck('spire', 'roof', 'stone', 7, -106, 16, 18, 5.54)
  block('plate', 4.13, -104.13, 1.26, 1.26, 5.54, 0.72)
  block('sun', 7, -111.12, 1.32, 1.24, 5.54, 3.31)
  for (const i of [-1, 1]) {
    const X = 7 + i * 19
    deck(i < 0 ? 'moon' : 'starbell', 'roof', 'metal', X, -109, 10, 12, 7.3)
    block(i < 0 ? 'crescent' : 'star', X, -111.16, 1.4, 1.36, 7.3, 3.68)
    block('chimney', X + i * 3.48, -105.23, 1.25, 1.15, 7.3, 2.35)
    across(
      'bellwalk' + i,
      7 + (i < 0 ? -14 : 8),
      7 + (i < 0 ? -8 : 14),
      -108.88,
      1.34,
      i < 0 ? 7.3 : 5.54,
      i < 0 ? 5.54 : 7.3,
      true,
    )
    block('mast', 7 + i * 6.25, -99.41, 0.79, 0.78, 5.54, 6.2)
  }
  // An exposed route climbs past the west bell to the astronomer's lookout.
  north('corona', -12, -115, -121, 1.11, 7.3, 8.94, 'ramp')
  deck('lookout', 'terrace', 'wood', -12, -123.5, 6.14, 5, 8.94)
  block('observer', -14.89, -124.875, 0.94, 1.05, 8.94, 1.82)
  block('scope', -14.14, -123.86, 0.93, 0.93, 8.94, 1.71)
  deck('weights', 'terrace', 'metal', 35.72, -109, 5.74, 5.66, 7.82)
  for (const x of [34.13, 37.145]) block('winch', x, -110.885, 0.83, 0.814, 7.82, 2.44)
  if (has(s, 'chord')) north('orbits', 7, -115, -126.91, 2.87, 5.54, 9.96, 'steps')
  // Floor slices follow the curve of the rotunda.
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.78
    deck(
      'dome-' + i,
      'floor',
      'stone',
      7,
      -134 + a,
      2 * Math.sqrt(7.43 ** 2 - (Math.abs(a) + 0.21) ** 2),
      0.807,
      9.96,
    )
  }
  for (let i = 1; i < 26; i++) {
    const a = (i * 2 * Math.PI) / 26
    block('colonnade', 7 + Math.sin(a) * 7.25, -134 + Math.cos(a) * 7.25, 0.56, 0.56, 9.96, 4.07)
  }
  block('zenith', 7, -134, 14.4, 14.4, 13.89, 0.59)

  addPots({ decks, blocks }, s)
  addDetours({ decks, blocks }, s)

  // A jump can land on short props. Their padded contact planes terminate outside
  // the solid hull, so paws can also step off. They never become save points.
  for (const b of blocks) {
    if (b.h > 1.55 || b.detail || b.tag === 'low' || b.tag === 'zenith') continue
    const pad = 0.402,
      w = b.w + pad,
      d = b.d + pad,
      id = 'perch-' + decks.length
    if (b.tag === 'skylight') {
      const peak = blockTop(b, b.x),
        sill = blockTop(b, b.x + w / 2)
      for (const side of [-1, 1])
        deck(
          id + ':' + side,
          'perch',
          'glass',
          b.x + (side * w) / 4,
          b.z,
          w / 2,
          d,
          (peak + sill) / 2,
          (sill - peak) * side,
        )
    } else
      deck(
        id,
        'perch',
        ['box', 'frame', 'rugbox', 'bench'].includes(b.tag) ? 'wood' : 'metal',
        b.x,
        b.z,
        w,
        d,
        b.y + b.h,
      )
  }
  return { decks, blocks }
}

// Segment/slab intersection with a little padding protects the near plane.
export function boom(plan: Plan, a: Position, b: Position) {
  let nearest = 1
  const test = (r: Rect, low: number, high: number, glass?: Block) => {
    let min = 0,
      max = nearest
    for (const key of ['x', 'z', 'y'] as const) {
      const d = b[key] - a[key],
        o = a[key]
      const half = key === 'x' ? r.w / 2 : r.d / 2
      const lo = (key === 'y' ? low : r[key] - half) - 0.1,
        hi = (key === 'y' ? high : r[key] + half) + 0.1
      if (Math.abs(d) < 0.00001) {
        if (o < lo || o > hi) return
      } else {
        const p = (lo - o) / d,
          q = (hi - o) / d
        min = Math.max(min, Math.min(p, q))
        max = Math.min(max, Math.max(p, q))
        if (min > max) return
      }
    }
    // A skylight is the intersection of two inclined half-spaces. Its
    // bounding box would trap a camera standing on either slope at distance 0.
    if (glass) {
      const peak = blockTop(glass, glass.x) + 0.105
      for (const sign of [-1, 1]) {
        const slope = (sign * 0.53 * glass.h) / (glass.w * 0.5 + 0.2)
        const start = a.y - peak + slope * (a.x - glass.x)
        const direction = b.y - a.y + slope * (b.x - a.x)
        if (Math.abs(direction) < 1e-6) {
          if (start > 0) return
        } else if (direction > 0) max = Math.min(max, -start / direction)
        else min = Math.max(min, -start / direction)
        if (min > max) return
      }
    }
    nearest = Math.min(nearest, min)
  }
  for (const r of plan.blocks) test(r, r.y, r.y + r.h, r.tag === 'skylight' ? r : undefined)
  for (const r of plan.decks)
    if (
      r.kind === 'roof' ||
      r.kind === 'room' ||
      r.kind === 'garden' ||
      r.kind === 'glass' ||
      r.kind === 'terrace' ||
      r.kind === 'floor'
    )
      test(r, -11, r.y)
  return nearest
}
export function closestStation(p: Point) {
  return stations.reduce((a, b) =>
    Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b,
  )
}
