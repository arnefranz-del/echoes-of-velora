import { clamp, has, type Save } from '../core/types'
import type { buildScene } from './scene'

type MovingParts = Pick<
  ReturnType<typeof buildScene>,
  'resonators' | 'west' | 'east' | 'ring' | 'pipe' | 'drip' | 'seed' | 'bud'
>
const halfTurn = Math.PI * 0.5
const names = ['moonbell', 'sunbell', 'starbell']
const timed = [...names, 'west', 'east', 'water', 'seed', 'alarm', 'yarn', 'chimes', 'clockwork']
const curve = (u: number) => {
  const a = clamp(u, 0, 1)
  return a * a * (3 - 2 * a)
}

/** A local reaction to a successful action, or to a bell struck out of order.
 * Save data is already authoritative. Interruptions and reduced motion skip to
 * the correct final pose and cannot apply the move a second time. */
export class Actions {
  private readonly active = new Map<string, number>()
  private phase = 0
  reset() {
    this.active.clear()
  }
  start(id: string) {
    if (id === 'ribbon') this.active.set('chimes', 0)
    if (id.startsWith('spool-')) this.active.set('spool', 0)
    if (timed.includes(id)) this.active.set(id, 0)
  }
  advance(dt: number, motion: boolean) {
    if (!motion) this.reset()
    this.phase = motion ? (this.phase + dt) % (Math.PI * 2) : 0
    for (const [id, t] of this.active) {
      if (t + dt >= 4) this.active.delete(id)
      else this.active.set(id, t + dt)
    }
  }
  age(id: string) {
    return this.active.get(id) ?? 4
  }
  strike(i: number) {
    const t = this.age(names[i])
    return t >= 4 ? 0 : Math.sin(t * (5.16 + 0.38 * i)) * Math.exp(-1.36 * t) * 0.334
  }
  turn(which: 'west' | 'east', index: number) {
    const u = this.age(which) / 0.327
    return ((u >= 1 ? 0 : 1 - curve(u)) - index) * halfTurn
  }
  pose(rig: MovingParts, s: Save) {
    rig.resonators.forEach((g, i) => (g.rotation.x = this.strike(i)))
    rig.west.rotation.y = this.turn('west', s.west)
    rig.east.rotation.y = this.turn('east', s.east)
    const t = this.age('water')
    const tipped = has(s, 'water') ? curve((t - 0.141) / 0.481) : 0
    rig.ring.rotation.x = has(s, 'water') ? -0.735 * curve((t - 0.152) / 0.286) : 0
    rig.pipe.rotation.set(0, -0.52 * (1 - tipped), 0.064 * (1 - tipped), 'YXZ')
    if (rig.drip) {
      const flow = Math.max(0.001, curve((t - 0.509) / 0.187))
      // A brief gush settles to a thread beside the shoot.
      const surge = 1 - 0.81 * curve((t - 1.12) / 0.89)
      const width = flow * surge * (1 + 0.118 * Math.sin(this.phase * 17))
      rig.drip.scale.set(width, flow, width)
      rig.drip.rotation.y = 0.23 * Math.sin(this.phase * 9)
    }
    if (rig.bud) {
      // A quick second press can tip the gutter before the seed lands.
      const growth = Math.min(t - 0.764, this.age('seed') - 0.947)
      const f = Math.max(0.001, curve(growth / 0.911))
      rig.bud.scale.set(f, f * (1 + 0.072 * Math.sin(t * 7.6) * (1 - f)), f)
      rig.bud.rotation.z = 0.139 * Math.sin(t * 10.4) * (1 - f)
    }
    if (rig.seed) {
      const u = clamp((this.age('seed') - 0.232) / 0.715, 0, 1)
      const z = -11.345 - 0.775 * u
      // Ballistic trajectory from the crate to the soil in world metres.
      rig.seed.position.set(1.38 + 0.09 * u, 0.732 + 0.351 * u + 2.506 * u * (1 - u), z)
      rig.seed.rotation.set(u * Math.PI * 2, u * Math.PI, 0.21 * u)
    }
  }
}
