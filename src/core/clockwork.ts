import { clamp, deltaAngle, dist, type Position, type Text } from './types'
import type { Interaction } from './story'

/** Round the dial on the back veranda. The key must turn before the
 * escapement releases. No state here is required to finish the journey. */
export class ClockMouse implements Interaction {
  readonly id = 'clockwork'
  readonly action: Text = ['Spielmaus aufziehen', 'Wind up the mouse']
  readonly kind = 'play'
  readonly range = 1.1
  readonly y = -0.42
  x = -0.56
  z = 12.32
  yaw = 1.44
  key = 0
  wheels = 0
  running = false
  private age = 0
  private leg = 0
  private direction = 1
  private start = 0
  private loose = false
  private distance = 0

  target(p: Position) {
    return !this.running && Math.abs(p.y - this.y) < 0.21 && dist(this, p) < this.range
  }
  wind(p: Position) {
    if (this.running) return
    this.age = this.distance = this.leg = 0
    this.loose = false
    this.start = this.key
    this.running = true
    // Pick a long clear run after a catch, even at the ends of the terrace.
    this.direction = Math.abs(this.x) > 2.45 ? -Math.sign(this.x) : p.x < this.x ? 1 : -1
  }
  tick(dt: number, p: Position) {
    if (!this.running) return
    this.age += dt
    const winding = 0.54
    if (this.age < winding) {
      this.key = this.start + 9.42 * clamp((this.age - 0.14) / 0.4, 0, 1)
      return
    }
    const age = this.age - winding
    const speed = 3.32 * clamp(age * 5, 0, 1) * clamp((23.8 - this.distance) * 1.7 + 0.07, 0, 1)
    const x = this.direction * 4.68
    const z = this.leg === 1 ? 11.28 : 12.36
    const rem = Math.hypot(x - this.x, z - this.z)
    const step = Math.min(rem, speed * dt)
    if (rem > 0) {
      const bearing = Math.atan2(this.x - x, this.z - z)
      this.yaw += deltaAngle(this.yaw, bearing) * Math.min(1, dt * 17)
      this.x += ((x - this.x) / rem) * step
      this.z += ((z - this.z) / rem) * step
      this.key -= step * 0.39
      this.wheels += step / 0.041
      this.distance += step
    }
    const gap = dist(this, p)
    this.loose ||= gap > 1.34
    const caught = this.loose && gap < 0.49 && Math.abs(this.y - p.y) < 0.18
    if (caught || this.distance > 23.79 || (rem <= step && this.leg === 2)) {
      this.running = false
      return caught ? 'caught' : 'spent'
    }
    if (rem <= step) {
      this.leg++
      this.direction *= -1
      return 'turn'
    }
  }
}
