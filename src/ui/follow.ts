import { clamp, deltaAngle, mix } from '../core/types'
import type { Session } from '../core/session'
import type { Options } from '../core/storage'

type Frame = { x: number; forward: number; yaw: number; pitch: number }
type Preferences = Pick<Options, 'follow' | 'reduced' | 'assist'>

/** The direction of a held key or stick belongs to the view at the start of
 * the gesture. Feeding the rotating camera straight back into movement would
 * make a cat running to the left walk in a circle. */
export class Follow {
  private basis = 0
  private origin?: number
  private elapsed = 0
  private grace = 0
  private side = 1
  private finish?: number
  private settle = 0
  private manual = false
  get framing() {
    return !this.manual
  }
  reset() {
    this.manual = false
    this.origin = undefined
    this.finish = undefined
    this.settle = 0
    this.elapsed = this.grace = 0
  }

  /** Follow the water from the barrel to the planter. The view and the
   * heading used for the next step stay together. The normal finish path
   * yields immediately to a key, a thumb or a manual look. */
  gutter(s: Session, opts: Preferences) {
    if (!opts.follow || opts.reduced || this.manual || this.grace) return
    // Approaching from the seed leaves the planter behind the camera.
    // Look back along the gutter without swinging through the barrel.
    const facing = deltaAngle(0, s.yaw)
    if (facing > -0.33 || facing < -2.35) return
    const p = s.motion.p
    const target = clamp(Math.atan2(p.x - 3.14, p.z + 11.83), 0, 0.84)
    this.elapsed = 0
    this.finish = target
    this.settle = 1.86
  }

  /** Let the player see the hand-off after calling from the side. The
   * slightest movement or a look cancels it, just as at the rain barrel. */
  counter(s: Session, opts: Preferences) {
    const offer = s.counter
    if (!offer || !opts.follow || opts.reduced || this.manual || this.grace) return
    const p = s.motion.p
    const ticket = offer.stall === 'tickets'
    const desk = ticket ? -Math.PI / 2 : 0
    const clerk = ticket ? Math.atan2(p.x - 20.327, p.z + 30.738) : Math.atan2(p.x + 2.283, p.z + 13.632)
    this.finish = desk + clamp(deltaAngle(desk, clerk), -0.75, 0.75)
    this.elapsed = 0
    this.settle = 1.94
  }

  /** Manual orbit has already been applied to the camera. Return the separate
   * movement heading for the simulation. Never change the cat's position. */
  steer(s: Session, input: Frame, dt: number, opts: Preferences, drag: boolean) {
    if (!opts.follow || s.shift > 0 || s.fall > 0 || s.finale !== undefined) {
      this.reset()
      return s.yaw
    }
    const looking = drag || input.yaw !== 0 || input.pitch !== 0
    this.grace = looking ? 1.15 : Math.max(0, this.grace - dt)
    const power = Math.hypot(input.x, input.forward)
    if (looking) this.manual = true
    else if (!this.grace && power > 0.18) this.manual = false
    const airborne = s.motion.flightHeading
    if (this.grace || (airborne === undefined && power >= 0.04)) {
      this.finish = undefined
    } else if (airborne !== undefined) {
      // Releasing Space and a direction before landing must give the same
      // view as holding the keys. A jump without a stick uses its actual arc.
      this.finish ??= this.origin === undefined ? airborne : this.basis + this.origin
      this.settle = opts.reduced ? 0 : 0.38
    } else if ((this.settle -= dt) <= 0) this.finish = undefined
    if (power < 0.04) {
      this.origin = undefined
      if (this.finish !== undefined) {
        this.turn(s, this.finish, dt, opts, 0)
        return s.yaw
      }
      this.elapsed = 0
      return s.yaw
    }
    const direction = Math.atan2(-input.x, input.forward)
    if (this.origin === undefined || Math.abs(deltaAngle(this.origin, direction)) > 0.48) {
      // Reorient only when the player steers. Slight thumb drift must not
      // repeatedly pick up the camera's own rotation on a narrow beam.
      this.origin = direction
      this.basis = s.yaw
      if (opts.assist && this.grace === 0) {
        const axis = Math.round(s.yaw / (Math.PI / 2)) * (Math.PI / 2)
        if (Math.abs(s.yaw - axis) < 0.075) this.basis = axis
      }
      this.elapsed = 0
      if (Math.abs(input.x) > 0.15) this.side = -Math.sign(input.x)
    } else this.basis += input.yaw

    if (this.grace > 0 || power < 0.18 || (s.motion.speed < 0.09 && airborne === undefined)) {
      this.elapsed = 0
      return this.basis
    }
    // Let players sidestep or back away from a ledge without swinging the view.
    const pause = airborne !== undefined ? 0 : Math.abs(direction) > 2.45 ? 0.29 : 0.16
    const target = this.finish ?? this.basis + direction
    // Backing through the workshop door puts a solid jamb halfway
    // around a 180° orbit. Keep the cat in sight until the step is clear.
    const { x, z } = s.motion.p
    const facing = Math.cos(this.basis)
    const goingOut = facing > 0 && z > 5.21 && z < 10.83
    const goingIn = facing < 0 && z < 13.95 && z > 9.17
    if (
      airborne === undefined &&
      Math.abs(direction) > 2.86 &&
      Math.abs(facing) > 0.97 &&
      Math.abs(x) < 0.68 &&
      (goingOut || goingIn)
    ) {
      this.elapsed = pause
      return this.basis
    }
    this.turn(s, target, dt, opts, pause)
    // Finish a turn already close to the travel direction. Otherwise, after
    // a reversal the next straight walk can miss a narrow window by metres.
    const gap = Math.abs(deltaAngle(s.yaw, target))
    if (airborne === undefined && !opts.reduced && this.elapsed > pause + 0.16 && gap > 0.01 && gap < 0.47) {
      this.finish = target
      this.settle = 0.34
    }
    return this.basis
  }

  private turn(s: Session, target: number, dt: number, opts: Preferences, pause: number) {
    const step = Math.min(dt, 0.073)
    this.elapsed += step
    const start = clamp((this.elapsed - pause - (opts.reduced ? 0.12 : 0)) / 0.14, 0, 1)
    if (!start) return
    let remaining = deltaAngle(s.yaw, target)
    if (Math.abs(remaining) > Math.PI - 0.03) remaining = Math.abs(remaining) * this.side
    const rate = (opts.reduced ? 1.26 : 2.67) * step * start
    const rotation = remaining * (1 - Math.exp(-step * (opts.reduced ? 3.5 : 7.8)))
    s.yaw += clamp(Math.abs(remaining) < 0.001 ? remaining : rotation, -rate, rate)
    if (!opts.reduced && (s.pitch < 0.19 || s.pitch > 0.49)) {
      s.pitch = mix(s.pitch, 0.302, 1 - Math.exp(-step * 2.7 * start))
    }
  }
}
