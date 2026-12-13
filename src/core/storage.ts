import { flags, has, at, clamp, type Save, type Flag, type Quality, type Language } from './types'
import { makePlan, safe, stations } from '../world/plan'
import { relics } from './story'

export type Options = {
  lang: Language
  quality: Quality
  touch: 'auto' | 'on' | 'off'
  sensitivity: number
  invertY: boolean
  reduced: boolean
  assist: boolean
  guide: boolean
  master: number
  music: number
  effects: number
  ambience: number
  muted: boolean
}
export const slot = 'velora.save.v1'
const backup = slot + '.previous',
  config = 'velora.options.v1'
export const limit = 32768
export type Problem = 'invalid' | 'future' | 'disabled' | 'recovered' | 'changed'
type Data = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Loaded = { save?: Save; issue?: Problem }
export class SaveFault extends Error {
  constructor(readonly problem: Problem) {
    super(problem)
  }
}
function check(v: unknown): asserts v {
  if (!v) throw new SaveFault('invalid')
}
function ids<T extends string>(value: unknown, all: readonly T[]): T[] {
  check(
    Array.isArray(value) &&
      value.length <= all.length &&
      value.length === new Set(value).size &&
      value.every((id) => all.includes(id)),
  )
  return [...value]
}
const requires: Partial<Record<Flag, Flag>> = {
  seed: 'gap',
  water: 'seed',
  mark: 'water',
  sluice: 'water',
  prism: 'sluice',
  cached: 'prism',
  retrieved: 'cached',
  light: 'retrieved',
  score: 'light',
  chord: 'score',
  together: 'chord',
  flock: 'vane',
  brake: 'water',
  tram: 'brake',
}
/** Parse into a fresh object. Never copy untrusted object properties into the live session. */
export function parseSave(raw: string): Save {
  check(raw.length > 0 && raw.length <= limit)
  let v
  try {
    v = JSON.parse(raw)
  } catch {
    throw new SaveFault('invalid')
  }
  check(v && typeof v === 'object' && !Array.isArray(v))
  if (typeof v.v === 'number' && v.v > 1) throw new SaveFault('future')
  check(v.v === 1 && (v.era === 1926 || v.era === 2126))
  const { place: p, yaw, west, east, bells, vane } = v
  check(p && typeof p === 'object' && [p.x, p.y, p.z, yaw].every(Number.isFinite) && Math.abs(yaw) < 100000)
  check([west, east, bells, vane].every((n) => Number.isInteger(n) && n >= 0 && n <= 3))
  const s: Save = {
    v: 1,
    era: v.era,
    place: at(p.x, p.y, p.z),
    yaw,
    west,
    east,
    bells,
    vane,
    flags: ids(v.flags, flags),
    found: ids(
      v.found,
      relics.map((r) => r.id),
    ),
    visited: ids(
      v.visited,
      stations.map((a) => a.id),
    ),
  }
  for (const flag of s.flags) {
    const before = requires[flag]
    check(!before || has(s, before))
  }
  check((s.west === 1 && s.east === 3) === has(s, 'sluice'))
  check((s.vane === 3) === has(s, 'vane'))
  check(s.bells === 0 || has(s, 'score'))
  check((s.bells === 3) === has(s, 'chord'))
  check(s.era !== 2126 || s.visited.length > 0)
  for (const id of s.found) {
    const item = relics.find((i) => i.id === id)!
    check(!item.require || item.require({ ...s, era: item.era }))
  }
  const plan = makePlan(s)
  check(safe(plan, s.place))
  // A coordinate can be on a roof and still be across an unopened gap.
  function unlocked({ x, z }: { x: number; z: number }) {
    if (z <= -20) check(has(s, 'water'))
    if (z <= -63) check(has(s, 'sluice'))
    if (z <= -96) check(has(s, 'light'))
    if (z <= -125 && x > -4) check(has(s, 'chord'))
  }
  unlocked(p)
  for (const id of s.visited) unlocked(stations.find((a) => a.id === id)!)
  check(!has(s, 'gap') || s.visited.length > 0)
  check(has(s, 'water') || (s.west === 3 && s.east === 1))
  return s
}
const problem = (error: unknown): Problem => (error instanceof SaveFault ? error.problem : 'disabled')
/** A single active writer per origin. Detect a different tab before overwriting its journey. */
export class JournalStore {
  private seen: string | null = null
  private previousOK = false
  private currentOK = false
  constructor(private storage?: Data) {}
  private data() {
    return this.storage ?? window.localStorage
  }
  load(): Loaded {
    this.currentOK = false
    this.previousOK = false
    try {
      const db = this.data(),
        raw = (this.seen = db.getItem(slot))
      if (raw !== null) {
        const save = parseSave(raw)
        this.currentOK = true
        return { save }
      }
      const prev = db.getItem(backup)
      if (prev) {
        const save = parseSave(prev)
        this.previousOK = true
        return { save, issue: 'recovered' }
      }
      return {}
    } catch (e) {
      if (problem(e) === 'future') return { issue: 'future' }
      try {
        const prev = this.data().getItem(backup)
        if (prev) {
          const save = parseSave(prev)
          this.previousOK = true
          return { save, issue: 'recovered' }
        }
      } catch {
        /* Preserve the first failure. */
      }
      return { issue: problem(e) }
    }
  }
  write(s: Save, replace = false): Problem | undefined {
    try {
      const db = this.data(),
        latest = db.getItem(slot)
      if (this.seen !== latest) return 'changed'
      const value = JSON.stringify(s)
      if (value === latest && !replace) return
      parseSave(value)
      if (!replace && latest !== null && !this.currentOK && !this.previousOK) return 'invalid'
      if (this.currentOK && latest && !replace) {
        try {
          db.setItem(backup, latest)
        } catch {
          /* A full store may still allow the primary slot. */
        }
      }
      db.setItem(slot, value)
      this.seen = value
      this.currentOK = true
      if (replace) {
        this.previousOK = false
        db.removeItem(backup)
      }
    } catch (e) {
      return problem(e)
    }
  }
  hasCurrent() {
    return this.currentOK || this.previousOK
  }
}
export function readOptions(): Options {
  const touch = matchMedia('(pointer:coarse)').matches
  let stored: Partial<Options> = {}
  try {
    const parsed = JSON.parse(window.localStorage.getItem(config) || '{}')
    if (parsed && typeof parsed === 'object') stored = parsed
  } catch {
    /* Unavailable or unreadable preferences use defaults. */
  }
  const level = (key: keyof Options, fallback: number, min = 0, max = 1) =>
    typeof stored[key] === 'number' && Number.isFinite(stored[key])
      ? clamp(stored[key] as number, min, max)
      : fallback
  const bit = (key: keyof Options, fallback: boolean) =>
    typeof stored[key] === 'boolean' ? (stored[key] as boolean) : fallback
  const url = new URLSearchParams(location.search).get('lang')
  return {
    lang: url === 'en' || (url === null && stored.lang === 'en') ? 'en' : 'de',
    quality:
      stored.quality === 'low' || stored.quality === 'high' || stored.quality === 'medium'
        ? stored.quality
        : touch
          ? 'low'
          : 'medium',
    touch: stored.touch === 'on' || stored.touch === 'off' ? stored.touch : 'auto',
    sensitivity: level('sensitivity', 1, 0.3, 2),
    invertY: bit('invertY', false),
    reduced: bit('reduced', matchMedia('(prefers-reduced-motion: reduce)').matches),
    assist: bit('assist', true),
    guide: bit('guide', true),
    master: level('master', 0.76),
    music: level('music', 0.66),
    effects: level('effects', 0.82),
    ambience: level('ambience', 0.61),
    muted: bit('muted', false),
  }
}
export function writeOptions(s: Options) {
  try {
    localStorage.setItem(config, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
