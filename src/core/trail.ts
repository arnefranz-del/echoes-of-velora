import { at, dist, type Position } from './types'
import type { Interaction } from './story'
import { floor, height, type Plan, type Rect } from '../world/plan'

const scale = 4
const step = 0.245
const air = -Infinity

/** A sniff is a question, never a command to move. Make a short-lived map of
 * clear ground between the cat and the clue on demand. Perches do not count
 * as walkways. Deliberate gaps need a known jump or unlocked lily pads.
 * Each sample is a place the player can actually stand, not an off-mesh line
 * through a market stall or across the locked canal. */
export function findTrail(plan: Plan, p: Position, goal: Interaction): Position[] {
  if (dist(p, goal) <= goal.range && Math.abs(p.y - goal.y) < 0.8) return []
  const left = Math.floor(Math.min(p.x, goal.x)) - 8
  const top = Math.floor(Math.min(p.z, goal.z)) - 8
  const cols = (Math.ceil(Math.max(p.x, goal.x)) + 12 - left) * scale + 1
  // A walk back from the astronomer's terrace goes south to the bell first.
  const limit = p.z < -115 && p.x < -5 ? -107 : -Infinity
  const rows = (Math.ceil(Math.max(p.z, goal.z, limit)) + 8 - top) * scale + 1
  const size = cols * rows
  const ground = new Float32Array(size).fill(air)
  const walls = new Uint8Array(size)
  const X = (i: number) => left + (i % cols) / scale
  const Z = (i: number) => top + Math.floor(i / cols) / scale
  const index = (x: number, z: number) =>
    Math.round((z - top) * scale) * cols + Math.round((x - left) * scale)

  function stamp(box: Rect, pad: number, paint: (i: number) => void) {
    const l = Math.max(1, Math.ceil((box.x - left - box.w / 2 - pad) * scale))
    const r = Math.min(cols - 2, Math.floor((box.x - left + box.w / 2 + pad) * scale))
    const a = Math.max(1, Math.ceil((box.z - top - box.d / 2 - pad) * scale))
    const b = Math.min(rows - 2, Math.floor((box.z - top + box.d / 2 + pad) * scale))
    if (l > r) return
    for (let z = a; z <= b; z++) for (let x = l; x <= r; x++) paint(z * cols + x)
  }
  for (const d of plan.decks)
    if (d.kind !== 'perch') stamp(d, 0, (i) => (ground[i] = Math.max(ground[i], height(d, X(i), Z(i)))))
  for (const b of plan.blocks)
    stamp(b, 0.29, (i) => {
      if (ground[i] + 0.46 > b.y + 0.001 && ground[i] < b.y + b.h - 0.001) walls[i] = 1
    })

  // Keep the outside paw clear of exposed rims. Never trim a shared seam.
  const walk = new Uint8Array(size)
  const along = [-cols, 1, cols, -1]
  const perched = floor(plan, p.x, p.z, p.y + 0.03, 0).deck?.kind === 'perch'
  let start = -1,
    nearest = perched ? 2.2 * 2.2 : 0.9 * 0.9
  for (let i = cols; i < size - cols; i++) {
    const y = ground[i]
    if (y === air || walls[i]) continue
    if (
      ground[i - 1] < y - step ||
      ground[i + 1] < y - step ||
      ground[i - cols] < y - step ||
      ground[i + cols] < y - step
    )
      continue
    walk[i] = 1
    const d = (X(i) - p.x) ** 2 + (Z(i) - p.z) ** 2
    if (d < nearest && (Math.abs(p.y - y) < 0.29 || (perched && p.y > y && p.y - y < 1.62))) {
      start = i
      nearest = d
    }
  }
  if (start < 0) return []
  const jumps = new Map<number, number>()
  function leap(a: number, b: number) {
    if (walk[a] && walk[b]) {
      jumps.set(a, b)
      jumps.set(b, a)
    }
  }
  // Return hops from the neighbouring roofs, west balcony and bell weights.
  // Never connect a solid roof to a point outside the current search window.
  function bridge(x: number, z: number, u: number, v: number) {
    if (
      Math.min(x, u) <= left ||
      Math.max(x, u) >= left + (cols - 1) / scale ||
      Math.min(z, v) <= top ||
      Math.max(z, v) >= top + (rows - 1) / scale
    )
      return
    leap(index(x, z), index(u, v))
  }
  bridge(30.5, -109, 33.25, -109)
  bridge(11.25, -6.75, 11.25, -8.75)
  bridge(-11.25, -9, -11.25, -6.75)
  bridge(-26.75, -7.25, -24, -7.25)
  for (const leaf of plan.decks)
    if (leaf.kind === 'float') {
      // Find the next solid bank on either side of the leaf. The middle of
      // the water stays dark. The separate light on each leaf marks a landing.
      const x = leaf.x
      if (x <= left || x >= left + (cols - 1) / scale) continue
      for (const dir of [-1, 1]) {
        const z = leaf.z + (dir * leaf.d) / 2
        if (z <= top || z >= top + (rows - 1) / scale) continue
        const from = index(x, z - dir * 0.59)
        for (let j = 2; j <= 10; j++) {
          const to = index(x, z + dir * (j / scale))
          if (walk[to]) {
            leap(from, to)
            break
          }
        }
      }
    }

  const queue = new Int32Array(size),
    parent = new Int32Array(size)
  let count = 1
  queue[0] = start
  parent[start] = start
  const enter = (from: number, to: number, hop = false) => {
    if (!parent[to] && walk[to] && Math.abs(ground[to] - ground[from]) < (hop ? 0.9 : step)) {
      parent[to] = from
      queue[count++] = to
    }
  }
  const r2 = (goal.range - 0.14) ** 2
  for (let n = 0; n < count; n++) {
    const i = queue[n]
    if ((X(i) - goal.x) ** 2 + (Z(i) - goal.z) ** 2 <= r2 && Math.abs(ground[i] - goal.y) < 0.69) {
      const path: Position[] = []
      let j = i
      while (j !== start) {
        path.push(at(X(j), ground[j], Z(j)))
        j = parent[j]
      }
      return path.reverse()
    }
    for (let k = 0; k < 4; k++) {
      const side = i + along[k]
      enter(i, side)
      // A low awning may meet a higher roof without a gap. Cross this
      // lip with one jump. A wall, missing ground or second rise stops it.
      if (!walk[side] && !walls[side] && ground[side] !== air) {
        const far = side + along[k]
        if (
          Math.abs(ground[far] - ground[i]) >= step &&
          Math.abs(ground[far] - ground[side]) < 0.9 &&
          Math.abs(ground[i] - ground[side]) < 0.9
        )
          enter(i, far, true)
      }
      const other = along[(k + 1) % 4]
      if (walk[side] && walk[i + other]) enter(i, side + other)
    }
    const jump = jumps.get(i)
    if (jump !== undefined) enter(i, jump, true)
  }
  return []
}

/** Between requests reuse the same route as the cat follows it. A new
 * interaction, crossing or detour invalidates it. No storage or timer jobs. */
export class ScentGuide {
  private plan?: Plan
  private target?: Interaction
  private path: Position[] = []
  private last?: Position
  private clock = -1
  private visible?: Position[]
  private first = -1
  read(plan: Plan, p: Position, goal: Interaction | undefined, time: number) {
    if (!goal || (dist(p, goal) <= goal.range && Math.abs(p.y - goal.y) < 0.8)) {
      this.plan = undefined
      return
    }
    if (
      this.plan !== plan ||
      this.target !== goal ||
      !this.last ||
      (time - this.clock > 0.34 &&
        dist(p, this.last) > 1.45 &&
        !this.path.some((q) => dist(q, p) < 1.3 && Math.abs(q.y - p.y) < 0.28))
    ) {
      this.plan = plan
      this.last = { ...p }
      this.target = goal
      this.clock = time
      this.path = findTrail(plan, p, goal)
      this.first = -1
    }
    if (!this.path.length) return
    // Keep the lights anchored to the ground as the cat moves past them.
    let first = 0,
      nearest = Infinity
    for (let i = 0; i < this.path.length; i++) {
      const q = this.path[i]
      const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + (q.y - p.y) ** 2
      if (d < nearest) {
        nearest = d
        first = i
      }
    }
    if (this.first !== first) {
      this.first = first
      this.visible = this.path.slice(first)
    }
    return this.visible
  }
}
