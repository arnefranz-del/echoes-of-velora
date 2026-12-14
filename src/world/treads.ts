import type { Deck } from './plan'

/** The motion surface stays continuous. The stone blocks and the soles
 * above them use these same face positions, in metres along the Z axis. */
export function stairCount(d: Deck) {
  return Math.ceil(Math.hypot(d.d, d.riseZ) / 0.383)
}

export function treadTop(d: Deck, index: number, count: number) {
  return d.y + d.riseZ * ((index + 0.5) / count - 0.5) + 0.016
}
