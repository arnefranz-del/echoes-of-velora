import { type Position } from './types'
import { height, on, type Deck, type Plan } from '../world/plan'

// From the root of the rig to the tip of a planted front paw. Check the
// union of decks: seams of adjoining roofs, stairs and bridges stay open.
export const pawRoom = 0.31
export const drop = 2.65
const braking = 19

export function supported(plan: Plan, x: number, z: number, low: number) {
  for (const deck of plan.decks) if (on(deck, x, z) && height(deck, x, z) >= low) return true
  return false
}

/** Leave enough room to stop *before* the outer paw goes over the lip.
 * The two axes are resolved separately so the cat can follow a rim or
 * turn away from it. Existing saves can start closer than the inset. */
export function approach(
  plan: Plan,
  p: Position,
  deck: Deck | undefined,
  axis: 'x' | 'z',
  speed: number,
  dt: number,
  low: number,
  grounded: boolean,
) {
  const sign = Math.sign(speed)
  const stride = Math.abs(speed) * dt
  if (stride < 1e-10) return 0
  const stop = grounded ? Math.max(stride, (speed * speed) / (2 * braking)) : stride
  const probe = stop + pawRoom
  if (
    deck &&
    on(deck, p.x, p.z) &&
    (p[axis] - deck[axis]) * sign + probe <= (axis === 'x' ? deck.w : deck.d) / 2
  )
    return speed
  const clear = (distance: number) =>
    axis === 'x'
      ? supported(plan, p.x + sign * distance, p.z, low)
      : supported(plan, p.x, p.z + sign * distance, low)
  const room = clear(stride + pawRoom)
  if (room && (stop <= stride || clear(probe))) return speed
  if (!room && !clear(pawRoom + 0.00025)) return 0

  // Only refine the last half metre of an actual braking manoeuvre.
  let free = room ? stride : 0,
    limit = room ? stop : stride
  for (let i = 0; i < 8; i++) {
    const sample = (free + limit) / 2
    if (clear(sample + pawRoom)) free = sample
    else limit = sample
  }
  return sign * Math.min(free / dt, Math.sqrt(2 * braking * free))
}
