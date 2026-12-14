import { Quaternion, type Group, type Vector3 } from 'three'
import { clamp } from '../core/types'
import { onRug } from '../core/yarn'
import { floor, height, on, stations, type Deck, type Plan } from '../world/plan'
import { stairCount, treadTop } from '../world/treads'
import { V, smooth } from './sculpt'

const up = V(0, 1, 0)
const inset = 0.092 // leave room to roll off without scraping the riser

/** Local support under one animal. A flight of stairs has two surfaces:
 * a continuous grade for the shoulders and horizontal stones for the pads.
 * No contact here affects the player position or the camera. */
export class Ground {
  private around: Plan = { decks: [], blocks: [] }
  private stone?: Deck
  private sill = false
  private centre?: Deck
  private basin?: (typeof stations)[number]
  private slope = V()
  private rotation = new Quaternion()
  private up = V()
  private sample = V()
  private root!: Group

  get rise() {
    return this.stone ? Math.abs(this.stone.riseZ) / stairCount(this.stone) : this.sill ? 0.19 : 0
  }

  stride(length: number) {
    const level = length * (1 - this.rise * 1.17)
    if (!this.stone) return level
    // At a creep each paw advances by one whole stone. Keep the two
    // diagonal pairs in phase with the steps over a long flight.
    const depth = this.stone.d / stairCount(this.stone)
    return level + (depth - level) * smooth(0.638, 0.453, length)
  }

  prepare(root: Group, plan?: Plan) {
    this.root = root
    this.stone = this.centre = undefined
    this.basin = undefined
    this.sill = false
    if (!plan) return
    const p = root.position
    const { deck, y } = floor(plan, p.x, p.z, p.y + 0.1, 0)
    if (!deck) return
    this.centre = deck
    this.around.decks.length = 0
    this.sill = plan.decks.some((d) => d.kind === 'sill' && on(d, p.x, p.z, 1.15))
    for (const d of plan.decks) {
      if (!on(d, p.x, p.z, 1.2) || (d.kind === 'perch') !== (deck.kind === 'perch')) continue
      // Only include surfaces meeting this one. An awning a storey below
      // a roof cannot catch a foot when the cat looks over the edge.
      const x = clamp(p.x, d.x - d.w / 2, d.x + d.w / 2),
        z = clamp(p.z, d.z - d.d / 2, d.z + d.d / 2)
      if (Math.abs(height(d, x, z) - height(deck, x, z)) > (this.sill ? 0.43 : 0.252)) continue
      this.around.decks.push(d)
      if (d.kind === 'steps') this.stone = d
    }
    this.basin = stations.find(
      (a) => Math.abs(a.x - p.x) < 2.1 && Math.abs(a.z - p.z) < 2.1 && Math.abs(a.y - y) < 0.1,
    )
    // Span the shoulders and hips, so the trunk pitches into a climb
    // progressively. The head doesn't snap when the centre changes deck.
    const r = 0.268
    const west = this.grade(p.x - r, p.z),
      east = this.grade(p.x + r, p.z)
    if (this.rise) {
      // Fit a plane across a stone landing or the two workshop sills.
      // Quadratic weights taper at the ends of the body.
      let total = 0,
        sum = 0,
        moment = 0,
        norm = 0
      for (let i = 1; i <= 12; i++) {
        const t = (i - 0.5) / 12,
          w = 1 - t * t,
          dz = t * 0.417
        const a = this.grade(p.x, p.z - dz),
          b = this.grade(p.x, p.z + dz)
        total += w
        sum += w * (a + b)
        moment += w * (a - b) * dz
        norm += w * dz * dz
      }
      p.y = 0.002 + sum / (2 * total)
      this.slope.set((west - east) / (2 * r), 1, moment / (2 * norm))
    } else {
      const north = this.grade(p.x, p.z - r),
        south = this.grade(p.x, p.z + r)
      p.y = 0.002 + (west + east + north + south) / 4
      this.slope.set((west - east) / (2 * r), 1, (north - south) / (2 * r))
    }
    // A cat crossing a slope sideways flexes the uphill legs instead of
    // rolling its whole torso towards the drop.
    this.up.set(1, 0, 0).applyQuaternion(root.quaternion)
    this.slope.addScaledVector(this.up, -0.65 * this.slope.dot(this.up)).normalize()
    root.quaternion.premultiply(this.rotation.setFromUnitVectors(up, this.slope))
  }

  private trim(x: number, z: number, margin = 0) {
    if (this.basin) {
      const r = Math.hypot(x - this.basin.x, z - this.basin.z)
      return r < 0.815 - margin ? 0.053 : r < 1.014 + margin ? 0.068 : 0
    }
    if (this.centre?.kind !== 'room') return 0
    return onRug(this.sample.set(x, 0, z)) ? 0.019 : 0
  }

  private grade(x: number, z: number) {
    const { deck, y } = floor(this.around, x, z, Infinity, 0)
    const trim = this.basin
      ? 0.055 * smooth(1.162, 0.867, Math.hypot(x - this.basin.x, z - this.basin.z))
      : this.trim(x, z)
    return (deck ? y : height(this.centre!, x, z)) + trim
  }

  /** Clear the next lip before the toe crosses it. The same envelope
   * protects the heel until it is clear on the way down. */
  clearance(p: Vector3, phase: number, tuck: number, ceiling: number) {
    const base = p.y - 0.001 - 0.031 * Math.abs(tuck)
    if (!this.rise) {
      if (!this.basin) return 0
      const trim = this.trim(p.x, p.z, 0.051)
      return trim ? Math.max(0, this.basin.y + trim - base) : 0
    }
    let lift = 0
    const peak = smooth(0, 0.215, phase) * smooth(1, 0.785, phase)
    for (const d of this.around.decks) {
      const dx = Math.abs(p.x - d.x) - d.w * 0.5,
        dz = Math.abs(p.z - d.z) - d.d * 0.5
      const gap = Math.max(dx, dz)
      if (gap > 0.181) continue
      let y = height(d, p.x, p.z)
      if (d.kind === 'steps') {
        const count = stairCount(d)
        const depth = d.d / count,
          start = d.z - d.d / 2
        const index = clamp(Math.floor((p.z - start) / depth), 0, count - 1)
        y = treadTop(d, index, count)
        if (index > 0) {
          const lip = p.z - (start + depth * index)
          const high = treadTop(d, index - 1, count)
          if (high < ceiling) lift = Math.max(lift, (high + 0.012 - base) * smooth(0.181, 0.059, lip) * peak)
        }
      }
      if (y < ceiling) lift = Math.max(lift, (y + 0.012 - base) * smooth(0.181, 0.059, gap) * peak)
      lift = Math.max(lift, (y - base) * smooth(0.087, 0.054, gap))
    }
    return lift
  }

  /** Position the soft shadow on the actual face beneath a swinging foot. */
  project(p: Vector3) {
    if (!this.centre) return
    const { deck: d, y } = floor(this.around, p.x, p.z, Infinity, 0)
    if (!d) return
    if (d.kind === 'steps') {
      const count = stairCount(d)
      const step = clamp(Math.floor(((p.z - d.z) / d.d + 0.5) * count), 0, count - 1)
      p.y = treadTop(d, step, count) + 0.002
    } else p.y = y + this.trim(p.x, p.z) + 0.002
  }

  /** Given a proposed pad centre, choose a support point and its normal.
   * Keep the whole paw clear of both the riser and the far edge. */
  place(p: Vector3, normal: Vector3) {
    normal.copy(up)
    if (!this.centre) {
      normal.applyQuaternion(this.root.quaternion)
      p.y =
        this.root.position.y -
        (normal.x * (p.x - this.root.position.x) + normal.z * (p.z - this.root.position.z)) / normal.y
      return
    }
    const d = floor(this.around, p.x, p.z, Infinity, 0).deck ?? this.centre
    if (this.basin) {
      // Land inside or outside the raised brass ring. Keep the centre
      // of the paw away from its outer drop, even on a diagonal path.
      const dx = p.x - this.basin.x,
        dz = p.z - this.basin.z,
        r = Math.hypot(dx, dz)
      if (r > 0.756 && r < 1.074) {
        const k = (r < 0.815 ? 0.756 : r < 1.014 ? clamp(r, 0.858, 0.954) : 1.074) / r
        p.x = this.basin.x + dx * k
        p.z = this.basin.z + dz * k
      }
    }
    p.x = clamp(p.x, d.x - d.w / 2 + 0.052, d.x + d.w / 2 - 0.052)
    const s = this.stone
    if (d === s) {
      const count = stairCount(s),
        depth = s.d / count,
        start = s.z - s.d / 2
      const step = clamp(Math.floor((p.z - start) / depth), 0, count - 1)
      const edge = start + step * depth
      p.z = clamp(p.z, edge + inset, edge + depth - inset)
      p.y = treadTop(s, step, count) + 0.002
      return
    }
    if (this.sill)
      for (const h of this.around.decks) {
        if (h === d || h.y <= d.y || !on(h, p.x, p.z, inset)) continue
        if (Math.abs(p.x - h.x) - h.w / 2 > Math.abs(p.z - h.z) - h.d / 2)
          p.x = h.x + Math.sign(p.x - h.x) * (h.w / 2 + inset)
        else p.z = h.z + Math.sign(p.z - h.z) * (h.d / 2 + inset)
      }
    const margin = this.rise ? inset : 0.052
    p.z = clamp(p.z, d.z - d.d / 2 + margin, d.z + d.d / 2 - margin)
    p.y = height(d, p.x, p.z) + this.trim(p.x, p.z, 0.051) + 0.002
    normal.set(-d.riseX / d.w, 1, -d.riseZ / d.d).normalize()
  }
}
