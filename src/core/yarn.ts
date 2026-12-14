import { clamp, dist, type Position, type Text } from './types'
import type { Motion } from './motion'
import type { Interaction } from './story'
import type { Plan } from '../world/plan'

export const radius = 0.112
export function onRug(p: Position) {
  return Math.abs(p.x) < 1.86 && Math.abs(p.z - 5.96) < 1.59
}

/** A loose ball of wool in each century. Only the ball responds to contact.
 * It cannot block a path, advance a puzzle, or change a checkpoint. */
export class Yarn implements Interaction {
  readonly kind = 'play'
  readonly id = 'yarn'
  readonly range = 0.685
  readonly action: Text = ['Mit dem Wollknäuel spielen', 'Bat the ball of yarn']
  x = 1.24
  y = 0
  z = 5.55
  vx = 0
  vz = 0
  private windup = 0
  private quiet = 0
  private readonly obstacles
  constructor(plan: Plan) {
    this.obstacles = [
      ...plan.blocks.filter((b) => b.z > 0 && b.y === 0 && Math.abs(b.x) < 4),
      { x: 0, z: 0.92, w: 2.33, d: 0.9 },
      { x: 2.16, z: 1.32, w: 1.09, d: 1.72 },
    ]
  }
  target(p: Position) {
    return (
      p.y < 0.09 &&
      p.z > 0 &&
      !this.windup &&
      this.vx ** 2 + this.vz ** 2 < 0.24 &&
      dist(this, p) <= this.range
    )
  }
  swat() {
    this.windup = 0.2
  }
  private solid(x: number, z: number) {
    return (
      z < 0.22 + radius ||
      z > 9.78 - radius ||
      Math.abs(x) > 3.76 - radius ||
      this.obstacles.some(
        (b) => Math.abs(x - b.x) < b.w * 0.5 + radius && Math.abs(z - b.z) < b.d * 0.5 + radius,
      )
    )
  }
  tick(dt: number, cat: Motion) {
    if (!this.windup && !this.vx && !this.vz && !this.quiet && (cat.p.z < 0 || cat.speed < 0.085))
      return false
    this.quiet = Math.max(0, this.quiet - dt)
    const batting = this.windup > 0 && this.windup <= dt + 1e-8
    this.windup = batting ? 0 : Math.max(0, this.windup - dt)
    let tap = false
    if (cat.p.y < 0.16 && cat.p.y > -0.12) {
      const d = dist(cat.p, this)
      const dx = d > 0.002 ? (this.x - cat.p.x) / d : -Math.sin(cat.angle)
      const dz = d > 0.002 ? (this.z - cat.p.z) / d : -Math.cos(cat.angle)
      const approach = cat.vx * dx + cat.vz * dz
      const contact = batting && d < this.range + 0.07
      const bump = d < 0.427 && approach > 0.07 && approach > this.vx * dx + this.vz * dz - 0.03
      if (contact || bump) {
        const speed = contact ? 3.6 : clamp(0.81 + approach * 1.08, 1.08, 5.6)
        this.vx = speed * dx
        this.vz = speed * dz
        tap = contact || !this.quiet
        this.quiet = 0.38
      }
    }
    const nextX = this.x + this.vx * dt,
      nextZ = this.z + this.vz * dt
    if (this.solid(nextX, this.z)) this.vx *= -0.61
    else this.x = nextX
    if (this.solid(this.x, nextZ)) this.vz *= -0.61
    else this.z = nextZ
    const drag = Math.exp(-dt * (onRug(this) ? 1.96 : 1.36))
    this.vx *= drag
    this.vz *= drag
    if (this.vx ** 2 + this.vz ** 2 < 0.0036) this.vx = this.vz = 0
    return tap
  }
}
