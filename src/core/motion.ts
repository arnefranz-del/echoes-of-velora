import { at, clamp, deltaAngle, dist, mix, type Position, type Surface } from './types'
import { blocked, floor, on, safe, type Deck, type Plan } from '../world/plan'

export type Stick = { x: number; forward: number; run: boolean; sneak: boolean; jump: boolean }
export const still = (): Stick => ({ x: 0, forward: 0, run: false, sneak: false, jump: false })
const gravity = 15.4,
  launch = 5.5,
  step = 0.245
type Leap = { to: Position; from: Position; time: number; total: number }
function thin(d: Deck) {
  return d.kind !== 'perch' && d.kind !== 'floor' && d.kind !== 'sill' && Math.min(d.w, d.d) < 1.55
}
/** Search across an actual gap and check every part of the assisted arc. */
function landing(map: Plan, p: Position, dx: number, dz: number, source?: Deck): Leap | undefined {
  let gap = false
  for (let r = 0.1; r <= 3.35; r += 0.09) {
    const x = p.x + dx * r,
      z = p.z + dz * r
    const { deck: d, y } = floor(map, x, z, p.y + 0.94)
    if (!d || y < p.y - 0.58) {
      gap = true
      continue
    }
    if (
      (!gap && y <= p.y + step) ||
      r < 0.84 ||
      d.kind === 'perch' ||
      d === source ||
      !on(d, x, z, -0.29) ||
      blocked(map, at(x, y, z))
    )
      continue
    const to = at(x, y, z),
      total = 0.45 + r * 0.074
    let clear = true
    for (let i = 1; i <= 16; i++)
      if (blocked(map, arc(p, to, i / 16))) {
        clear = false
        break
      }
    if (clear) return { from: { ...p }, to, time: 0, total }
  }
}
function arc(a: Position, b: Position, t: number) {
  return at(mix(a.x, b.x, t), mix(a.y, b.y, t) + 3.6 * t * (1 - t), mix(a.z, b.z, t))
}

export class Motion {
  p: Position
  safeSpot: Position
  angle = 0
  vx = 0
  vz = 0
  vy = 0
  turn = 0
  speed = 0
  ground = true
  balance = false
  sneak = false
  surface: Surface = 'wood'
  fell = false
  landed = false
  jumped = false
  paw = false
  private hang = 0.105
  private buffered = 0
  private stride = 0
  private air?: Leap
  private lastFirm: Position
  constructor(start: Position) {
    this.p = { ...start }
    this.safeSpot = { ...start }
    this.lastFirm = { ...start }
  }
  warp(p: Position) {
    this.p = { ...p }
    this.lastFirm = { ...p }
    this.safeSpot = { ...p }
    this.ground = true
    this.speed = this.vx = this.vy = this.vz = this.buffered = this.turn = 0
    this.hang = 0.1
    this.air = undefined
  }
  tick(dt: number, input: Stick, yaw: number, plan: Plan, assist = true) {
    this.landed = this.fell = this.jumped = this.paw = false
    const before = this.p
    const mag = Math.hypot(input.x, input.forward)
    const dx = (Math.cos(yaw) * input.x - Math.sin(yaw) * input.forward) / (mag || 1)
    const dz = (-Math.sin(yaw) * input.x - Math.cos(yaw) * input.forward) / (mag || 1)
    const { deck: d } = floor(plan, before.x, before.z, before.y + step)
    this.balance = !!d && thin(d) && this.ground
    this.sneak = input.sneak
    const desired = (input.sneak ? 0.76 : input.run ? 4.65 : 2.15) * Math.min(1, mag)
    // Touch input rescales the outer ring to the running speed. Limit the
    // resulting travel, so pushing farther on a beam never slows the cat.
    const pace = this.balance ? Math.min(2, desired) : desired
    const gain = 1 - Math.exp(-dt * (this.ground ? (mag ? 18 : 26) : 4.4))
    this.vx = mix(this.vx, pace * dx, gain)
    this.vz = mix(this.vz, pace * dz, gain)
    if (this.balance && d && assist && mag > 0) {
      if (d.w < d.d && Math.abs(dx) < 0.35 && on(d, before.x, before.z, -0.02))
        this.vx += ((d.x - before.x) * 6 - this.vx) * 0.6
      if (d.d < d.w && Math.abs(dz) < 0.35 && on(d, before.x, before.z, -0.02))
        this.vz += ((d.z - before.z) * 6 - this.vz) * 0.6
    }
    this.hang = this.ground ? 0.105 : Math.max(0, this.hang - dt)
    this.buffered = input.jump ? 0.14 : Math.max(0, this.buffered - dt)
    if (this.buffered > 0 && this.hang > 0 && !this.air) {
      this.jumped = true
      this.hang = 0
      this.buffered = 0
      if (assist && mag > 0.1) this.air = landing(plan, before, dx, dz, d)
      this.vy = launch
      this.ground = false
    }
    if (this.air) {
      const a = this.air
      a.time += dt
      const t = Math.min(1, a.time / a.total)
      this.p = arc(a.from, a.to, t)
      this.vy = (this.p.y - before.y) / dt
      if (t >= 1) {
        this.ground = this.landed = true
        this.air = undefined
        this.vy = 0
        this.vx *= 0.32
        this.vz *= 0.32
      }
    } else {
      const p = { ...before }
      for (const axis of ['x', 'z'] as const) {
        const n = axis === 'x' ? this.vx : this.vz
        p[axis] += dt * n
        const f = floor(plan, p.x, p.z, p.y + step)
        const target = this.ground ? Math.max(p.y, f.y) : p.y
        const ledge = plan.decks.some(
          (r) =>
            r.y > target + step &&
            (r.kind === 'roof' || r.kind === 'room' || r.kind === 'garden' || r.kind === 'glass') &&
            on(r, p.x, p.z, 0.12),
        )
        if (ledge || blocked(plan, { ...p, y: target })) {
          p[axis] = before[axis]
          if (axis === 'x') this.vx = 0
          else this.vz = 0
        }
      }
      this.vy -= gravity * dt
      let y = before.y + this.vy * dt
      if (this.vy > 0 && blocked(plan, { ...p, y })) {
        this.vy = 0
        y = before.y
      }
      const floorHere = floor(plan, p.x, p.z, before.y + (this.ground ? step : 0.025))
      if (this.vy <= 0 && floorHere.deck && (y <= floorHere.y || (this.ground && y - floorHere.y < step))) {
        this.landed = !this.ground && this.vy < -1.5
        y = floorHere.y
        this.ground = true
        this.vy = 0
        this.surface = floorHere.deck.surface
      } else this.ground = false
      p.y = y
      this.p = p
    }
    // If an exceptional corner contact (e.g. two intersecting solids above a
    // roof) leaves no headroom, recover before the next tick can trap us.
    if (blocked(plan, this.p)) {
      this.warp(this.safeSpot)
      this.fell = true
      return
    }
    this.speed = dist(before, this.p) / dt
    this.turn = 0
    if (this.speed > 0.07) {
      const target = Math.atan2(before.x - this.p.x, before.z - this.p.z)
      this.turn = clamp(deltaAngle(this.angle, target) * 22, -14, 14)
      this.angle += this.turn * dt
    }
    if (this.ground) {
      this.stride += this.speed * dt
      if (this.stride > (this.speed > 3 ? 0.47 : 0.365)) {
        this.stride = 0
        this.paw = true
      }
      const here = safe(plan, this.p)
      if (here) {
        this.safeSpot = { ...this.p }
        if (!thin(here) && on(here, this.p.x, this.p.z, -0.49)) this.lastFirm = { ...this.p }
      }
    } else if (this.p.y < this.safeSpot.y - 2.8 || this.p.y < -5) {
      this.warp(safe(plan, this.lastFirm) ? this.lastFirm : this.safeSpot)
      this.fell = true
    }
  }
}
