import { flags, has, at, clamp, type Save, type Flag, type Graphics, type Language } from './types'
import { makePlan, safe, stations, type Plan } from '../world/plan'
import { relics } from './story'

export type Options = {
  lang: Language
  quality: Graphics
  touch: 'auto' | 'on' | 'off'
  sensitivity: number
  invertY: boolean
  reduced: boolean
  assist: boolean
  follow: boolean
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
/** A v1 cat might have stopped *inside* a decorative pot before it was solid.
 * Move only those valid checkpoints, and only on their original floor.
 * Never use recovery to admit out-of-bounds, locked or forged positions. */
function clearOldSpot(plan: Plan, s: Save) {
  if (safe(plan, s.place)) return
  const older = {
    ...plan,
    blocks: plan.blocks.filter((b) => !['pot', 'gallery', 'observer'].includes(b.tag)),
  }
  const was = safe(older, s.place)
  if (!was) return
  const { x, y, z } = s.place
  for (let step = 1; step <= 16; step++) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      const candidate = at(x + 0.075 * step * Math.sin(a), y, z + 0.075 * step * Math.cos(a))
      if (safe(plan, candidate) === was) {
        s.place = candidate
        return
      }
    }
  }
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
  // Crossing to 2126 records a station, even if the player later returns.
  const crossed = s.visited.length > 0
  check(crossed || (s.era === 1926 && !has(s, 'gap') && !has(s, 'flock')))
  // A watered seed is legal before any crossing. Seeing the tree in
  // 2126 (by either route) completes 'gap' before leaving the first roof.
  if (s.era === 2126 && has(s, 'water')) check(has(s, 'gap'))
  for (const id of s.found) {
    const item = relics.find((i) => i.id === id)!
    check(crossed || item.era === 1926)
    check(!item.require || item.require({ ...s, era: item.era }))
  }
  const plan = makePlan(s)
  clearOldSpot(plan, s)
  check(safe(plan, s.place))
  // A coordinate can be on a roof and still be across an unopened gap.
  function unlocked({ x, z }: { x: number; z: number }) {
    if (z <= -20) check(has(s, 'water') && has(s, 'gap'))
    if (z <= -63) check(has(s, 'sluice'))
    if (z <= -96) check(has(s, 'light'))
    if (z <= -125 && x > -4) check(has(s, 'chord'))
  }
  unlocked(p)
  for (const id of s.visited) unlocked(stations.find((a) => a.id === id)!)
  check(has(s, 'water') || (s.west === 3 && s.east === 1))
  return s
}
const problem = (error: unknown): Problem => (error instanceof SaveFault ? error.problem : 'disabled')
function readSlot(raw: string | null): Loaded {
  if (raw === null) return {}
  try {
    return { save: parseSave(raw) }
  } catch (e) {
    return { issue: problem(e) }
  }
}
/** A single active writer per origin. Detect a different tab before overwriting its journey. */
export class JournalStore {
  private seen: string | null = null
  private seenBackup: string | null | undefined = null
  private previousOK = false
  private currentOK = false
  constructor(private storage?: Data) {}
  private data() {
    return this.storage ?? window.localStorage
  }
  load(): Loaded {
    try {
      const db = this.data()
      const raw = db.getItem(slot)
      const primary = readSlot(raw)
      // Only a missing or damaged primary needs a fallback. A newer format
      // must never silently resume from an obsolete backup.
      const prev = raw === null || primary.issue === 'invalid' ? db.getItem(backup) : undefined
      const fallback = readSlot(prev ?? null)
      this.seen = raw
      this.seenBackup = prev
      this.currentOK = !!primary.save
      this.previousOK = !!fallback.save
      if (fallback.save) return { save: fallback.save, issue: 'recovered' }
      return raw === null ? fallback : primary
    } catch {
      // A denied read of either required slot must leave the entire previous
      // observation intact, including the next write's conflict check.
      return { issue: 'disabled' }
    }
  }
  write(s: Save, replace = false): Problem | undefined {
    try {
      // Validate before touching storage. A failed transfer can still leave
      // a safe, resumable in-memory save in the caller.
      const value = JSON.stringify(s)
      if (!this.currentOK || value !== this.seen) parseSave(value)
      const db = this.data(),
        latest = db.getItem(slot)
      if (this.seen !== latest) return 'changed'
      // When the primary was unavailable, the backup may be the only copy.
      if (this.seenBackup !== undefined && this.seenBackup !== db.getItem(backup)) return 'changed'
      if (value === latest && !replace) return
      if (!replace && !this.hasCurrent() && (latest !== null || this.seenBackup != null)) return 'invalid'
      const previous = this.currentOK && !replace ? latest : null
      // Commit the active slot first. A quota error must leave both copies intact.
      db.setItem(slot, value)
      this.seen = value
      this.seenBackup = undefined
      this.currentOK = true
      this.previousOK = false
      if (replace) {
        db.removeItem(backup)
      } else if (previous) {
        try {
          db.setItem(backup, previous)
        } catch {
          /* A full store may only have room for the primary slot. */
        }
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
        : 'auto',
    touch: stored.touch === 'on' || stored.touch === 'off' ? stored.touch : 'auto',
    sensitivity: level('sensitivity', 1, 0.3, 2),
    invertY: bit('invertY', false),
    reduced: bit('reduced', matchMedia('(prefers-reduced-motion: reduce)').matches),
    assist: bit('assist', true),
    follow: bit('follow', true),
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
