import { at, dist, type Position, type Text } from './types'
import type { Interaction } from './story'
import { blocked, floor, type Plan } from '../world/plan'

export const handover = 1.65
const lifetime = 2
type Stall = 'flowers' | 'tickets'
export type CounterVisit = Readonly<{
  stall: Stall
  age: number
  landing: Readonly<Position>
  origin?: Readonly<Position>
  swat?: number
}>

// Never add the paper slip to the journal. The old ticket in the hanging
// garden remains a distinct memory with its original save ID.
export class Offering {
  age = 0
  swat?: number
  readonly prompt: Interaction
  constructor(
    readonly stall: Stall,
    readonly landing: Position,
    readonly origin?: Readonly<Position>,
  ) {
    this.prompt = {
      ...landing,
      kind: 'play',
      range: 0.81,
      id: stall === 'flowers' ? 'blossom' : 'fare',
      action:
        stall === 'flowers'
          ? ['Blüte anstupsen', 'Bat the flower']
          : ['Fahrkarte wegstupsen', 'Flick the ticket'],
    }
  }

  selectable(p: Position) {
    return (
      this.age >= handover &&
      this.swat === undefined &&
      Math.abs(p.y - this.landing.y) < 0.16 &&
      dist(p, this.landing) <= this.prompt.range
    )
  }
  advance(tick: number, p: Position) {
    this.age += tick
    if (this.swat !== undefined && (this.swat += tick) >= lifetime) return false
    return dist(p, this.landing) < 5
  }
  reply(future: boolean): Text {
    if (this.stall === 'tickets')
      return future
        ? ['„Du bist zu Fuß sowieso schneller, Tayo.“', '“You’re faster on foot anyway, Tayo.”']
        : ['„Na gut. Dann eben zu Fuß.“', '“Walking it is, then.”']
    return future
      ? ['„Jetzt riechst du wenigstens nach Rosen.“', '“At least you smell of roses now.”']
      : ['„Die war für den Bürgermeister!“', '“That was for the mayor!”']
  }
}

/** Pass the gift towards the near forepaw. At the lip of the stall,
 * turn the throw along the counter instead of dropping it into the wood.
 * The object stays where it lands even if the player walks away. */
export function offer(plan: Plan, site: Interaction, p: Position) {
  const id = site.id
  if (id !== 'flowers' && id !== 'tickets') return
  const heading = Math.atan2(site.x - p.x, site.z - p.z)
  for (const turn of [0.21, 0.51, -0.51, 0.92, -0.92, 1.42, -1.42, 1.85, -1.85, 2.45, Math.PI]) {
    const x = p.x + 0.47 * Math.sin(heading + turn)
    const z = p.z + 0.47 * Math.cos(heading + turn)
    if (id === 'tickets' ? x > 19.43 : z < -12.56) continue
    const { y, deck } = floor(plan, x, z, p.y + 0.12, -0.1)
    if (!deck || Math.abs(y - p.y) > 0.09) continue
    const point = at(x, y, z)
    if (!blocked(plan, point, 0.11, 0.08)) return new Offering(id, point, { ...p })
  }
}
