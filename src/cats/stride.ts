import { Quaternion, type Group, type Vector3 } from 'three'
import { clamp, deltaAngle } from '../core/types'
import type { Plan } from '../world/plan'
import type { Limb } from './body'
import { Ground } from './ground'
import { V, smooth, sat } from './sculpt'

const up = V(0, 1, 0)
const sole = V(0, -0.024, -0.017)
const pad = () => ({ point: V(), rotation: new Quaternion() })
type Pad = ReturnType<typeof pad>
const track = () => ({
  planted: pad(),
  next: pad(),
  current: pad(),
  shadow: { ...pad(), clearance: 0 },
  active: false,
  phase: 0,
  release: 1,
  brake: undefined as number | undefined,
  tuck: 0,
})
type Foot = ReturnType<typeof track>
function copy(out: Pad, from: Pad) {
  out.point.copy(from.point)
  out.rotation.copy(from.rotation)
}
function load(f: Foot) {
  return f.active ? smooth(0.045, 0.008, f.shadow.clearance) : 0
}

// Only weight-bearing legs raise a shoulder or hip over a high tread.
function support(a: Foot, b: Foot) {
  const l = load(a),
    r = load(b)
  return 0.39 * clamp((l * a.shadow.point.y + r * b.shadow.point.y) / Math.max(1, l + r), -0.071, 0.071)
}

/** A paw stays where it took the load, including its heading. Its next
 * footprint leads the shoulder along the curve. Only a swinging foot can
 * change foothold. All positions are in world space until the IK solve. */
export class Stride {
  readonly feet = [track(), track(), track(), track()]
  grade = 0
  shoulders = 0
  hips = 0
  private ground = new Ground()
  private previous = V()
  private lastUp = V()
  private displacement = V()
  private inverse = new Quaternion()
  private axis = V()
  private work = V()
  private orientation = new Quaternion()
  private proposal = pad()
  private angle = 0
  private turn = 0
  private steer = 0
  private lastSpeed = 0
  private dt = 0
  private interval = 0
  private prediction = 1
  private pivot = 0
  private halt = false
  private react = 0
  private corner = false

  constructor(private root: Group) {}

  advance(dt: number, speed: number, length: number, first: boolean, enabled: boolean, plan?: Plan) {
    const { position, quaternion } = this.root
    this.ground.prepare(this.root, plan)
    this.inverse.copy(quaternion).invert()
    const forward = this.axis.set(0, 0, -1).applyQuaternion(quaternion)
    this.grade = forward.y
    const heading = Math.atan2(-forward.x, -forward.z)
    const yaw = deltaAngle(this.angle, heading)
    this.angle = heading
    const heightChange = Math.abs(position.y - this.previous.y)
    this.displacement.subVectors(position, this.previous).setY(0)
    this.previous.copy(position)
    const travel = this.displacement.length()
    const normal = this.axis.copy(up).applyQuaternion(quaternion)
    const reset =
      first ||
      travel > 0.62 ||
      heightChange > 0.32 ||
      Math.abs(yaw) > 1.5 ||
      !enabled ||
      (!plan && normal.distanceTo(this.lastUp) > 0.02)
    this.lastUp.copy(normal)
    if (reset) {
      for (const f of this.feet) f.active = false
      this.shoulders = this.hips = 0
    } else if (dt) {
      const weight = 1 - Math.exp(-dt * 16)
      this.shoulders += (support(this.feet[0], this.feet[2]) - this.shoulders) * weight
      this.hips += (support(this.feet[1], this.feet[3]) - this.hips) * weight
    }
    // A small steady stick input is still walking. Gather the feet only
    // once the root has stopped or the remaining speed is coasting away.
    const braking = speed < 0.204 && speed < this.lastSpeed * Math.exp(-dt * 9)
    this.halt = (speed < 0.001 || braking) && Math.abs(yaw) < 0.35 * dt
    this.lastSpeed = speed
    this.dt = dt
    if (reset) return (dt * speed) / length
    if (this.halt) return 0
    // Frozen photos and repeated physics frames reuse the last swing.
    if (!dt || travel + Math.abs(yaw) < 1e-7) {
      this.dt = 0
      return 0
    }
    // A turn in place still moves the shoulders and hips around the pivot.
    const arc = 0.22 * yaw
    const pace = Math.hypot(travel, arc)
    const pivot = 1 - 0.31 * (arc / pace) ** 2
    // A quick change of heading must not spend an entire swing in one
    // frame. Keep the angular part of the stride within the gait's tempo.
    const tempo = Math.min(5.9, 3.55 + 0.8 * speed)
    const interval = Math.min(
      dt * tempo,
      pace / (this.ground.stride(length) * pivot * clamp(pace / dt / 0.49, 0.45, 1)),
    )
    this.interval = interval
    // The sprint animation takes longer to slow down than the player
    // entering a narrow flight. Shorten the projected step on braking.
    this.prediction = clamp((0.36 + 0.19 * speed) / length, 0.71, 1)
    this.pivot = smooth(0.6, 5, Math.abs(yaw) / dt)
    this.corner =
      this.displacement.dot(this.axis.set(0, 0, -1).applyQuaternion(quaternion).setY(0).normalize()) <
      travel * 0.966
    this.react = 1 - Math.exp(-dt * 21)
    this.displacement.divideScalar(interval)
    this.turn = yaw / interval
    this.steer = clamp((0.05 * yaw) / dt, -0.39, 0.39)
    return interval
  }

  private aim(foot: Pad, local: Vector3, yaw: number, lead: number) {
    const { position, quaternion } = this.root
    const turn = clamp(this.turn * lead, -0.57, 0.57)
    const point = foot.point.copy(local).add(sole).applyQuaternion(quaternion)
    point.applyAxisAngle(up, turn).add(position)
    if (lead)
      point.add(
        this.work
          .copy(this.displacement)
          .applyAxisAngle(up, this.corner ? 0 : turn * 0.5)
          .multiplyScalar(lead),
      )
    this.ground.place(point, this.axis)
    foot.rotation.setFromAxisAngle(up, this.angle + yaw + turn)
    foot.rotation.premultiply(this.orientation.setFromUnitVectors(up, this.axis))
  }

  /** Finish a raised foot first, then gather the legs in diagonal pairs.
   * Do not snap all four from mid-stride to the standing pose. */
  private brake(f: Foot, leg: Limb) {
    const { front, side, paw } = leg
    if (f.brake === undefined) {
      copy(f.planted, f.current)
      const home = this.work.copy(paw.rest)
      home.z += side * (front ? 0.022 : -0.029)
      this.aim(f.next, home, paw.rotation.y, 0)
      const moving = f.release < 1
      if (!moving && f.next.point.distanceTo(f.planted.point) < 0.042) {
        copy(f.next, f.planted)
        f.brake = 1
        return 1
      }
      const diagonal = front ? side : -side
      f.brake = moving ? 0 : diagonal < 0 ? -0.036 : -0.118
      f.release = 1
    }
    f.brake += this.dt
    return sat(f.brake / 0.144)
  }

  private swing(f: Foot, leg: Limb, t: number, duty: number, motion: number) {
    const { paw, target } = leg
    const { planted, next } = f
    let start = false
    if (f.brake !== undefined) {
      copy(planted, f.current)
      if (f.shadow.clearance > 0.0001) {
        f.release = Math.max(0, Math.min(t - this.interval * 0.5, duty))
        start = true
      }
      f.brake = undefined
    }
    if (!start && t < f.phase && (f.phase - t > 0.5 || this.interval > 0.4)) {
      if (f.release < 1) copy(planted, next)
      f.release = 1
    }
    if (f.release === 1) {
      // The inside and outside feet follow different radii. Lift early
      // instead of dragging a loaded paw when a sharp turn uses up reach.
      const local = this.work.subVectors(planted.point, this.root.position).applyQuaternion(this.inverse)
      const stretch =
        Math.abs(local.x - paw.rest.x) > 0.113 ||
        Math.abs(local.x - paw.rest.x - local.z * this.steer) > 0.147 ||
        local.z - paw.rest.z + 0.017 > 0.244 ||
        local.z - paw.rest.z < -0.354
      if (t < duty && !stretch) {
        copy(next, planted)
        return 0
      }
      f.release = Math.max(0, Math.min(t - (stretch ? this.interval * 0.55 : 0), duty))
      start = true
    }
    const flight = sat((t - f.release) / (1 - f.release))
    // Aim for mid-stance, then finish the swing to the selected stone.
    const lead = (1 - t + duty * 0.5) * motion * this.prediction
    const local = this.work.copy(paw.rest)
    local.x = target.x
    this.aim(this.proposal, local, paw.rotation.y, lead)
    if (start || flight < 0.39) copy(next, this.proposal)
    else {
      // Steer across the selected tread as the shoulders turn. Only
      // change steps late if a reversal would pull a leg out of reach.
      const gap = Math.abs(next.point.z - this.proposal.point.z)
      const level = Math.abs(this.proposal.point.y - next.point.y) < 0.012
      if (level || gap > 0.245) {
        next.point.lerp(this.proposal.point, this.react)
        if (!level) this.ground.place(next.point, this.axis)
      } else if (this.ground.rise) {
        next.point.x += (this.proposal.point.x - next.point.x) * this.react
        this.ground.place(next.point, this.axis)
      }
      next.rotation.slerp(this.proposal.rotation, this.react)
    }
    return flight
  }

  step(i: number, leg: Limb, t: number, duty: number, motion: number, lift: number, enabled: boolean) {
    const { paw, target } = leg
    const f = this.feet[i]
    if (!enabled) {
      f.active = false
      return
    }
    const { planted, next, current, shadow } = f
    const { position } = this.root
    if (!f.active) {
      this.aim(current, target, paw.rotation.y, 0)
      copy(planted, current)
      copy(next, current)
      f.release = 1
      f.active = true
      f.brake = this.halt ? 1 : undefined
      f.phase = t
      f.tuck = shadow.clearance = 0
    } else if (this.dt) {
      if (!this.halt) {
        motion = Math.max(motion, this.pivot, 0.56)
        lift = Math.max(lift, 0.037 * this.pivot, 0.022)
      }
      // When changing gait, let each limb catch up to its new offset
      // without reversing a swing or skipping across a landing.
      if (!this.halt && f.brake === undefined) {
        const clock = f.phase + this.interval
        const error = t - clock - Math.round(t - clock)
        t = (clock + clamp(error, -this.interval * 0.24, this.interval * 0.24)) % 1
      }
      const flight = this.halt ? this.brake(f, leg) : this.swing(f, leg, t, duty, motion)
      f.phase = t
      const rise = next.point.y - planted.point.y
      const climbing = this.ground.rise && Math.abs(rise) > 0.047
      const travel = smooth(climbing && rise > 0 ? 0.14 : 0, climbing && rise < 0 ? 0.86 : 1, flight)
      const arc = Math.sin(Math.PI * flight) ** 1.16
      const point = current.point.lerpVectors(planted.point, next.point, travel)
      current.rotation.slerpQuaternions(planted.rotation, next.rotation, travel)
      if (this.halt) lift = Math.min(0.029, planted.point.distanceTo(next.point) * 0.34)
      f.tuck = (0.12 + 0.48 * Math.sin((flight - 0.5) * Math.PI)) * arc * motion
      shadow.clearance = arc * lift + (climbing ? sat(arc * 1.5) * this.ground.rise * 0.39 : 0)
      if (flight > 0 && flight < 1) {
        const ceiling = Math.max(planted.point.y, next.point.y)
        shadow.clearance = Math.max(shadow.clearance, this.ground.clearance(point, flight, f.tuck, ceiling))
      }
      point.y += shadow.clearance
    }
    shadow.point.copy(current.point).addScaledVector(up, -shadow.clearance)
    this.ground.project(shadow.point)
    shadow.clearance = current.point.y - shadow.point.y
    shadow.point.sub(position).applyQuaternion(this.inverse)
    shadow.rotation.multiplyQuaternions(this.inverse, current.rotation)
    paw.quaternion.copy(shadow.rotation)
    paw.rotateX(f.tuck)
    target
      .copy(current.point)
      .sub(position)
      .applyQuaternion(this.inverse)
      .sub(this.work.copy(sole).applyQuaternion(paw.quaternion))
    paw.position.copy(target)
  }
}
