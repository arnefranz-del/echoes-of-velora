import { at, dist, has, type Position, type Save } from '../core/types'
import { blocked, floor, stations, type Plan } from './plan'

// Test the footprint, including the swept tail. The rotunda has overlapping
// strips of floor, so requiring both cats to fit on one deck would fail there.
function clear(plan: Plan, p: Position) {
  if (blocked(plan, p, 0.43, 0.76) || stations.some((a) => dist(a, p) < 1.33)) return false
  for (const x of [-0.41, 0, 0.41]) {
    for (const z of [-0.41, 0, 0.41]) {
      const { deck, y } = floor(plan, p.x + x, p.z + z, p.y + 0.76, 0)
      if (
        !deck ||
        deck.riseX ||
        deck.riseZ ||
        Math.abs(y - p.y) > 0.005 ||
        !['roof', 'room', 'floor', 'garden', 'terrace'].includes(deck.kind)
      )
        return false
    }
  }
  return true
}

/** The guest has no collision body or saved location. Only the camera can see it. */
export function portraitSeat(plan: Plan, save: Save, p: Position, angle: number) {
  if (!has(save, 'together') || !clear(plan, p)) return
  // The grey cat sits to the left in a front view when space permits.
  const preferred = save.era === 1926 ? 1 : -1
  for (const side of [preferred, -preferred]) {
    const d = 0.407 * side
    const seat = at(p.x + Math.cos(angle) * d, p.y, p.z - Math.sin(angle) * d)
    if (clear(plan, seat)) return { seat, side, angle: angle + side * (save.era === 1926 ? 0.312 : 0.398) }
  }
}

export type Guest = NonNullable<ReturnType<typeof portraitSeat>>
