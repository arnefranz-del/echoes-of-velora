import { clamp, deltaAngle, dist } from './types'
import type { Position } from './types'
import type { Plan } from '../world/plan'
import type { Motion } from './motion'
import { Roller, radius } from './yarn'

// The low shelf is clear along its front lip. The middle bay holds books.
export const shelf = [2.91, 6.09, 7.24] as const
const lip = 0.173
export class Spool extends Roller {
  readonly range = 0.89
  shelved = true
  private age = -1
  private vy = 0
  roll = 0
  yaw = 0
  tip = 0
  constructor(
    plan: Plan,
    readonly index: number,
  ) {
    super(plan, 'spool-' + index, 2.847, shelf[index], [
      'Spule vom Regal schubsen',
      'Knock a spool off the shelf',
    ])
    this.y = lip
  }
  target(p: Position) {
    return this.age < 0 && super.target(p)
  }
  swat() {
    if (!this.shelved) return super.swat()
    if (this.age < 0) this.age = 0
  }
  tick(dt: number, cat: Motion) {
    if (this.shelved && this.age < 0) {
      // A dash can brush a spool off without relying on an action prompt.
      if (cat.p.y > 0.24 || cat.p.y < -0.02 || cat.vx < 2.7 || dist(this, cat.p) > 0.484) return false
      this.age = 0.19
    }
    let knock = false
    if (this.age >= 0) {
      this.age += dt
      if (this.age < 0.2) return false
      if (this.shelved) {
        this.shelved = false
        this.action = ['Spule anstupsen', 'Bat the spool']
        const kick = clamp((this.z - cat.p.z) * 2.1, -0.73, 0.73)
        // The paw draws across the lip. Tip over the outside edge, then fall.
        this.vx = -2.63
        this.vz = kick + (this.index === 1 ? -0.52 : 0.48)
        this.vy = 0.99
        this.yaw = Math.atan2(-this.vz, this.vx)
      }
      this.x += this.vx * dt
      this.z += this.vz * dt
      this.vy -= 15.4 * dt
      this.y += this.vy * dt
      this.tip = Math.min(Math.PI / 2, (this.age - 0.2) * 7.71)
      this.roll += Math.hypot(this.vx, this.vz) * dt * 5.16
      if (this.y <= 0) {
        knock = this.vy < -0.51
        this.y = 0
        this.vy *= -0.32
        if (this.vy < 0.28) this.age = -1
      }
    } else {
      knock = super.tick(dt, cat)
      if (this.vx || this.vz) {
        const heading = Math.atan2(-this.vz, this.vx)
        // A wheel bouncing off the wall can roll backwards on the same axle.
        let turn = deltaAngle(this.yaw, heading)
        const backwards = Math.abs(turn) > Math.PI * 0.5
        if (backwards) turn = deltaAngle(this.yaw, heading + Math.PI)
        this.yaw += turn * (1 - Math.exp(-dt * 14))
        this.roll += ((backwards ? -1 : 1) * Math.hypot(this.vx, this.vz) * dt) / radius
      }
    }
    return knock
  }
}
