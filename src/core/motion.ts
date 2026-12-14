import { at, clamp, deltaAngle, dist, mix, type Position, type Surface } from './types'
import { blocked, floor, height, on, safe, type Deck, type Plan } from '../world/plan'
import { approach, drop, pawRoom, supported } from './edges'

export type Stick = { x: number; forward: number; run: boolean; sneak: boolean; jump: boolean }
export const still = (): Stick => ({ x: 0, forward: 0, run: false, sneak: false, jump: false })
const gravity = 15.4,
  launch = 5.5,
  step = 0.245,
  settleTime = 0.24,
  longReach = 4.8,
  secondTap = 0.46,
  airLimit = 7.85,
  airResponse = 4.4
type Perch = 'bench' | 'rugbox' | 'box' | 'skylight'
type Leap = {
  to: Position
  from: Position
  time: number
  total: number
  target?: Perch
  lift?: number
  ballistic?: boolean
}
type Takeoff = { p: Position; dx: number; dz: number; time: number }
function thin(d: Deck) {
  return d.kind !== 'perch' && d.kind !== 'floor' && d.kind !== 'sill' && Math.min(d.w, d.d) < 1.55
}

/** When the cat is already against the lip, rise before reaching over it.
 * The height is ballistic. At a distance the whole arc moves forwards. */
function arc(leap: Leap, t: number) {
  const { from: a, to: b, total, lift = 0 } = leap
  const u = Math.max(0, (t - lift) / (1 - lift))
  const curve = leap.target || leap.ballistic ? 0.5 * gravity * total * total : 3.6
  return at(mix(a.x, b.x, u), mix(a.y, b.y, t) + curve * t * (1 - t), mix(a.z, b.z, u))
}

function clear(map: Plan, leap: Leap) {
  // Match the fixed simulation steps. A coarse subdivision can miss a
  // corner shared by a crate and the sloped skylight next to it.
  for (let t = 1 / 120; t < leap.total; t += 1 / 120) {
    const p = arc(leap, t / leap.total)
    // Perches are already tested against their true solid hull by blocked.
    // Testing their padded planes as walls would close the workshop door.
    if (
      blocked(map, p) ||
      map.decks.some((d) => d.kind !== 'perch' && on(d, p.x, p.z) && height(d, p.x, p.z) > p.y + 0.01)
    )
      return false
  }
  return !blocked(map, leap.to)
}

/** Only aim at broad, empty supports on this floor. A slight inset fits all
 * four paws. The guard against sideways pull keeps a jump along a wall free. */
function perch(map: Plan, p: Position, dx: number, dz: number) {
  let best: Leap | undefined
  let range = 2.7
  for (const b of map.blocks) {
    const tag = b.tag
    if (tag !== 'rugbox' && tag !== 'box' && tag !== 'skylight' && !(tag === 'bench' && b.z > 0)) continue
    if (Math.abs(b.y - p.y) > 0.04 || !on(b, p.x, p.z, range)) continue
    const w = Math.max(0, b.w / 2 - 0.36),
      d = Math.max(0, b.d / 2 - 0.36)
    const nearX = (x: number) => (tag === 'bench' ? b.x + w : clamp(x, b.x - w, b.x + w))
    const nearZ = (z: number) => clamp(z, b.z - d, b.z + d)
    const aim = Math.hypot(nearX(p.x) - p.x, nearZ(p.z) - p.z)
    const x = nearX(p.x + dx * aim),
      z = nearZ(p.z + dz * aim)
    const r = Math.hypot(x - p.x, z - p.z)
    if (r < 0.2 || r > range || (x - p.x) * dx + (z - p.z) * dz < r * 0.72) continue
    if (Math.abs((z - p.z) * dx - (x - p.x) * dz) > 0.55) continue
    const { deck, y } = floor(map, x, z, p.y + 1.1)
    if (deck?.kind !== 'perch' || y < p.y + step) continue
    const rise = y - p.y,
      extra = 0.27 + r * 0.052
    const total = Math.sqrt((2 * (rise + extra)) / gravity) + Math.sqrt((2 * extra) / gravity)
    const gap = Math.max(0, Math.abs(p.x - b.x) - b.w / 2 - 0.2, Math.abs(p.z - b.z) - b.d / 2 - 0.2)
    const lift = Math.max(0, (2 * rise) / (gravity * total * total) - gap / (2 * r))
    const leap: Leap = { from: { ...p }, to: at(x, y, z), total, time: 0, target: tag, lift }
    if (clear(map, leap)) {
      range = r
      best = leap
    }
  }
  return best
}

export function perchAhead(plan: Plan, p: Position, angle: number) {
  return perch(plan, p, -Math.sin(angle), -Math.cos(angle))?.target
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
    // At the foot of a parapet the paws must rise before reaching across.
    const gapToLip = Math.max(0, Math.abs(p.x - d.x) - d.w / 2, Math.abs(p.z - d.z) - d.d / 2)
    const lift = Math.max(0, (y - p.y) / 3.6 - gapToLip / (2 * r))
    // A lower awning across a gap should not pull the cat down early.
    // Keep the normal takeoff and gravity so a second tap still has time.
    const leap = { from: { ...p }, to: at(x, y, z), time: 0, total: 0.45 + r * 0.074, lift }
    if (y < p.y - step && gapAlong(map, p, dx, dz, r)) {
      const total = (launch + Math.sqrt(launch ** 2 + 2 * gravity * (p.y - y))) / gravity
      const dropLeap = { ...leap, total, ballistic: true }
      if (clear(map, dropLeap)) return dropLeap
    }
    if (clear(map, leap)) return leap
  }
}

function firstGap(map: Plan, p: Position, dx: number, dz: number, range: number) {
  for (let r = 0.06; r < range; r += 0.06)
    if (!supported(map, p.x + dx * r, p.z + dz * r, p.y - drop)) return r
  return Infinity
}

function gapAlong(map: Plan, p: Position, dx: number, dz: number, range: number) {
  return firstGap(map, p, dx, dz, range) < range
}

/** Free jumps use the same launch, gravity and air control as the simulation.
 * A run takes more stopping room, especially when landing on a lower awning.
 * Over a real gap, commit only to a clear trajectory with room for all paws. */
function preview(map: Plan, p: Position, dx: number, dz: number, speed: number, initial: number, up: number) {
  const limit = p.y + (up * up) / (2 * gravity)
  let total = (2 * up) / gravity
  const range = () => speed * total + ((initial - speed) * (1 - Math.exp(-airResponse * total))) / airResponse
  let r = range()
  let end = floor(map, p.x + dx * r, p.z + dz * r, limit, 0)
  if (!end.deck || end.y < p.y - drop) return false
  if (end.y < p.y - step) {
    total = (up + Math.sqrt(up * up + 2 * gravity * (p.y - end.y))) / gravity
    r = range()
    end = floor(map, p.x + dx * r, p.z + dz * r, limit, 0)
  }
  const { deck, y } = end
  const x = p.x + dx * r,
    z = p.z + dz * r
  if (!deck || y < p.y - drop || !supported(map, x + dx * pawRoom, z + dz * pawRoom, p.y - drop)) return false
  if (!gapAlong(map, p, dx, dz, r)) return true
  if (deck.kind === 'perch' || !on(deck, x, z, -pawRoom)) return false
  const square = up * up + 2 * gravity * (p.y - y)
  // floor() has a millimetre of tolerance at the ceiling. At an apex we
  // still need a genuine descending crossing with a finite travel time.
  if (square < 1.6) return false
  total = (up + Math.sqrt(square)) / gravity
  if (r > longReach || r > total * airLimit) return false
  const leap = { from: p, to: at(x, y, z), time: 0, total, ballistic: true }
  return clear(map, leap) ? leap : false
}

/** A second push lengthens this jump. Solve the descending intersection
 * with the next roof from the *current* height and velocity. Distance is
 * measured from takeoff, so a late tap cannot skip a locked crossing. */
function stretch(
  map: Plan,
  takeoff: Takeoff,
  p: Position,
  vy: number,
  dx: number,
  dz: number,
  assist = false,
) {
  const boost = Math.min(6.55 - 10 * takeoff.time, vy + 1.6 + 3 * takeoff.time)
  if (boost < 0.55) return
  const travelled = dist(takeoff.p, p)
  const extra = Math.sqrt(2 * gravity * step)
  const straight = assist && takeoff.time > 0 && takeoff.dx * dx + takeoff.dz * dz > 0.98
  const gap = straight && boost < extra ? firstGap(map, takeoff.p, dx, dz, longReach) : Infinity
  for (let r = longReach - travelled; r > 1.2 && r + travelled > 2.45; r -= 0.075) {
    const x = p.x + r * dx,
      z = p.z + r * dz
    const { deck, y } = floor(map, x, z, takeoff.p.y + 1.15)
    if (!deck || deck.kind === 'perch' || !on(deck, x, z, -0.29)) continue
    const delta = y - takeoff.p.y
    if (delta > 1.15 || delta < -2.35) continue
    // A late tap on a straight crossing can otherwise stop on the cloth
    // just below the intended roof. Allow at most a step of extra lift.
    // Keep the original bounds on distance, speed and clearance.
    let up = boost
    if (Math.abs(delta) <= step && travelled + r > gap) {
      const t = r / airLimit
      const required = (y - p.y) / t + gravity * t * 0.5
      up = Math.max(up, Math.min(required, extra))
    }
    const square = up * up + 2 * gravity * (p.y - y)
    if (square < 1.6) continue
    const total = (up + Math.sqrt(square)) / gravity
    if (r > total * airLimit + 1e-8) continue
    const jump = { from: p, to: at(x, y, z), time: 0, total, ballistic: true }
    if (clear(map, jump)) return { jump, up, speed: r / total }
  }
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
  edge = false
  landed = false
  jumped = false
  extended = false
  paw = false
  private departed?: number
  private refused?: Takeoff & { extend: boolean; signal: boolean }
  private edgePause = 0
  get canExtend() {
    return !!this.refused?.extend
  }
  private hang = 0.105
  private buffered = 0
  private settle = 0
  private stride = 0
  private air?: Leap
  private takeoff?: Takeoff
  private held = false
  private surge = 0
  get stretching() {
    return this.surge > 0
  }
  get flightHeading() {
    const jump = this.air
    if (jump) return Math.atan2(jump.from.x - jump.to.x, jump.from.z - jump.to.z)
  }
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
    this.speed = this.vx = this.vy = this.vz = this.buffered = this.turn = this.settle = 0
    this.hang = 0.1
    this.departed = undefined
    this.refused = undefined
    this.edge = false
    this.edgePause = 0
    this.air = undefined
    this.takeoff = undefined
    this.surge = 0
    this.extended = false
  }
  tick(dt: number, input: Stick, yaw: number, plan: Plan, assist = true) {
    this.landed = this.fell = this.jumped = this.extended = this.paw = this.edge = false
    this.edgePause = Math.max(0, this.edgePause - dt)
    const press = input.jump && !this.held
    this.held = input.jump
    const before = this.p
    const mag = Math.hypot(input.x, input.forward)
    const dx = (Math.cos(yaw) * input.x - Math.sin(yaw) * input.forward) / (mag || 1)
    const dz = (-Math.sin(yaw) * input.x - Math.cos(yaw) * input.forward) / (mag || 1)
    const { deck: d } = floor(plan, before.x, before.z, before.y + step, 0)
    this.balance = !!d && thin(d) && this.ground
    this.sneak = input.sneak
    const desired = (input.sneak ? 0.76 : input.run ? 4.65 : 2.15) * Math.min(1, mag)
    // Let all four paws settle on a small object before sprinting. A new
    // direction, a fresh jump or releasing the control cancels this easing.
    if (this.settle > 0) {
      if (!mag || input.jump || dx * Math.sin(this.angle) + dz * Math.cos(this.angle) > -0.5) this.settle = 0
      else this.settle = Math.max(0, this.settle - dt)
    }
    // Touch input rescales the outer ring to the running speed. Limit the
    // resulting travel, so pushing farther on a beam never slows the cat.
    const pace =
      this.surge || (this.balance ? Math.min(2, desired) : desired) * (1 - this.settle / settleTime) ** 2
    const gain =
      1 - Math.exp(-dt * (this.ground ? (mag ? 18 : 26) : this.surge ? (mag ? 2.8 : 0) : airResponse))
    this.vx = mix(this.vx, pace * dx, gain)
    this.vz = mix(this.vz, pace * dz, gain)
    if (this.balance && d && assist && mag > 0) {
      if (d.w < d.d && Math.abs(dx) < 0.35 && on(d, before.x, before.z, -0.02))
        this.vx += ((d.x - before.x) * 6 - this.vx) * 0.6
      if (d.d < d.w && Math.abs(dz) < 0.35 && on(d, before.x, before.z, -0.02))
        this.vz += ((d.z - before.z) * 6 - this.vz) * 0.6
    }
    this.hang = this.ground ? 0.105 : Math.max(0, this.hang - dt)
    this.buffered = press ? 0.14 : Math.max(0, this.buffered - dt)
    if (this.refused) {
      const ledge = this.refused
      ledge.time += dt
      if (ledge.time > secondTap) ledge.extend = false
      if (
        !this.ground ||
        (mag > 0.1 ? ledge.dx * dx + ledge.dz * dz < 0.75 : !ledge.extend && !ledge.signal)
      ) {
        this.refused = undefined
      }
    }
    if (this.takeoff && (this.takeoff.time += dt) > secondTap) this.takeoff = undefined
    const pending = this.refused?.extend ? this.refused : undefined
    const basis = pending ?? this.takeoff
    if (press && basis) {
      const start = pending ? { ...pending, p: before, time: 0 } : basis
      const x = mag > 0.1 ? dx : start.dx,
        z = mag > 0.1 ? dz : start.dz
      const push = stretch(plan, start, before, pending ? launch : this.vy, x, z, assist)
      this.takeoff = undefined
      if (pending) pending.extend = false
      this.buffered = 0
      const across = push && gapAlong(plan, before, x, z, dist(before, push.jump.to))
      if (push && (!pending || across)) {
        this.extended = this.jumped = true
        this.departed = start.p.y
        this.refused = undefined
        this.hang = 0
        this.ground = false
        this.surge = push.speed
        this.air = assist || across ? push.jump : undefined
        this.vx = x * push.speed
        this.vz = z * push.speed
        this.vy = push.up + gravity * dt * 0.5
      }
    }
    if (this.buffered > 0 && this.hang > 0 && !this.air) {
      this.buffered = 0
      const x = mag > 0.1 ? dx : -Math.sin(this.angle),
        z = mag > 0.1 ? dz : -Math.cos(this.angle)
      const start = { p: before, dx: x, dz: z, time: 0 }
      const climb = this.ground ? perch(plan, before, x, z) : undefined
      const guided = assist
        ? (climb ?? (mag > 0.1 ? landing(plan, before, dx, dz, d) : undefined))
        : undefined
      const up = climb?.target === 'bench' ? 6.45 : launch
      const initial = Math.max(0, this.vx * x + this.vz * z)
      const flight = guided ?? preview(plan, before, x, z, pace, initial, up)
      if (flight) {
        this.air = flight === true ? undefined : flight
        this.takeoff = start
        this.departed = before.y
        this.refused = undefined
        this.jumped = true
        this.hang = 0
        this.vy = up
        this.ground = false
      } else {
        // A wide gap may take two presses. Wait on the lip for the second
        // one rather than gambling that the player will press again.
        const far = this.ground && stretch(plan, start, before, launch, x, z)
        this.refused = {
          ...start,
          extend: !!far && gapAlong(plan, before, x, z, dist(before, far.jump.to)),
          signal: !this.edgePause,
        }
      }
    }
    if (this.air) {
      const a = this.air
      a.time += dt
      const t = Math.min(1, a.time / a.total)
      this.p = arc(a, t)
      this.vy = (this.p.y - before.y) / dt
      if (t >= 1) {
        this.ground = this.landed = true
        this.air = undefined
        this.vy = 0
        this.surface = floor(plan, this.p.x, this.p.z, this.p.y + 0.02).deck?.surface ?? this.surface
        if (a.target || a.ballistic) {
          this.settle = settleTime
          this.vx = this.vz = 0
        } else {
          this.vx *= 0.32
          this.vz *= 0.32
        }
      }
    } else {
      const p = { ...before }
      const clearance = this.ground ? step : 0.025
      // The same support rule holds while steering a jump, walking down
      // onto an awning or playing without jump and balance assistance.
      const low = (this.departed ?? p.y) - (this.refused && this.ground ? step : drop)
      if (this.refused && this.ground && Math.min(Math.abs(this.vx), Math.abs(this.vz)) > 1e-8) {
        // Brake along the approach heading. A failed diagonal jump should
        // not send the cat sliding sideways along the full length of a roof.
        const factor = Math.min(
          approach(plan, p, d, 'x', this.vx, dt, low, true) / this.vx,
          approach(plan, p, d, 'z', this.vz, dt, low, true) / this.vz,
        )
        this.vx *= factor
        this.vz *= factor
      }
      for (const axis of ['x', 'z'] as const) {
        const key = axis === 'x' ? 'vx' : 'vz'
        if (Math.abs(this[key]) < 1e-8) continue
        this[key] = approach(plan, p, d, axis, this[key], dt, low, this.ground)
        if (!this[key]) continue
        p[axis] += dt * this[key]
        const f = floor(plan, p.x, p.z, p.y + clearance, 0)
        const target = this.ground ? Math.max(p.y, f.y) : p.y
        // Only stop entry into a wall. While close to its face the cat
        // must still be able to move along it or back away from it.
        const ledge = plan.decks.some(
          (r) =>
            (r.kind === 'roof' ||
              r.kind === 'room' ||
              r.kind === 'garden' ||
              r.kind === 'glass' ||
              r.kind === 'terrace' ||
              r.kind === 'ramp') &&
            on(r, p.x, p.z, 0.12) &&
            Math.abs(before[axis] - r[axis]) > (axis === 'x' ? r.w : r.d) / 2 &&
            Math.abs(p[axis] - r[axis]) < Math.abs(before[axis] - r[axis]) &&
            height(r, p.x, p.z) > target + (this.ground ? step : 0.005),
        )
        // Check the whole column down to the next foothold. Steering
        // above a tall solid must never leave the cat stranded inside it.
        const y = Math.min(f.y, target)
        if (!f.deck || f.y < low || ledge || blocked(plan, { ...p, y }, 0.2, 0.46 + target - y)) {
          p[axis] = before[axis]
          this[key] = 0
        }
      }
      this.vy -= gravity * dt
      let y = before.y + this.vy * dt
      if (this.vy > 0 && blocked(plan, { ...p, y })) {
        this.vy = 0
        y = before.y
      }
      const floorHere = floor(plan, p.x, p.z, before.y + clearance, 0)
      if (this.vy <= 0 && floorHere.deck && (y <= floorHere.y || (this.ground && y - floorHere.y < step))) {
        this.landed = !this.ground && this.vy < -1.5
        y = floorHere.y
        this.ground = true
        this.vy = 0
        this.surface = floorHere.deck.surface
      } else {
        if (this.ground) this.departed = before.y
        this.ground = false
      }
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
      this.departed = undefined
      this.takeoff = undefined
      // Allow the whole input window for a second push. At a dead end,
      // wait until the run has stopped so that the sniff can play in full.
      if (this.refused?.signal && (this.refused.extend || this.speed <= 0.07)) {
        this.edge = true
        this.refused.signal = false
        this.edgePause = 0.75
      }
      if (this.surge) {
        this.surge = 0
        this.vx = this.vz = 0
        this.settle = settleTime
      }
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
    } else if (!this.air && this.p.y < (this.departed ?? this.safeSpot.y) - drop - 0.1) {
      this.warp(safe(plan, this.lastFirm) ? this.lastFirm : this.safeSpot)
      this.fell = true
    }
  }
}
