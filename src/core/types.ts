export type Era = 1926 | 2126
export type District = 0 | 1 | 2
export type Point = { x: number; z: number }
export type Position = Point & { y: number }
export type Text = readonly [string, string]
export type Surface = 'stone' | 'wood' | 'metal' | 'glass' | 'leaf'
export type Quality = 'low' | 'medium' | 'high'
export type Graphics = Quality | 'auto'
export type Language = 'de' | 'en'
export type Pose =
  'idle' | 'sit' | 'curl' | 'stretch' | 'groom' | 'sniff' | 'meow' | 'nudge' | 'carry' | 'slip'
export const at = (x: number, y: number, z: number): Position => ({ x, y, z })
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const deltaAngle = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const labels: Text[] = [
  ['Kupfermarkt', 'Copper Market'],
  ['Glasgärten', 'Glass Gardens'],
  ['Sternenhöhe', 'Star Heights'],
]
export const districtAt = ({ z }: Point): District => (z < -92 ? 2 : z < -36 ? 1 : 0)
export const inside = ({ x, z }: Point) => Math.abs(x) < 4 && z > -0.06 && z < 10
export const start = at(0, 0, 6.1)

export const flags = [
  'gap',
  'seed',
  'water',
  'mark',
  'sluice',
  'prism',
  'cached',
  'retrieved',
  'light',
  'score',
  'chord',
  'together',
  'vane',
  'flock',
  'brake',
  'tram',
] as const
export type Flag = (typeof flags)[number]
export type Save = {
  v: 1
  era: Era
  flags: Flag[]
  found: string[]
  visited: string[]
  place: Position
  yaw: number
  west: number
  east: number
  bells: number
  vane: number
}
export function fresh(): Save {
  return {
    v: 1,
    era: 1926,
    flags: [],
    found: [],
    visited: [],
    place: { ...start },
    yaw: 0,
    west: 3,
    east: 1,
    bells: 0,
    vane: 0,
  }
}
export const has = (s: Save, k: Flag) => s.flags.includes(k)
export const carrying = (s: Save) =>
  s.era === 1926 ? has(s, 'prism') && !has(s, 'cached') : has(s, 'retrieved') && !has(s, 'light')
export const grown = (s: Save) => has(s, 'seed') && has(s, 'water')
export const living = (s: Save) => s.era === 2126
export const other = (e: Era): Era => (e === 1926 ? 2126 : 1926)
export const t = (lang: Language, pair: Text) => pair[lang === 'de' ? 0 : 1]
export function add(s: Save, id: Flag) {
  if (!has(s, id)) s.flags.push(id)
}
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
