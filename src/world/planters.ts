import { has, living, type Save } from '../core/types'
import type { Plan } from './plan'

// The actual terracotta rims. Leave air at the end of the washing line
// and at both ends of the awning so a cat can walk up to the edge.
export const plantPots = {
  window: [1.86, 0, 0.79, 0.25],
  bay: [2.27, 0, 1.78, 0.345],
  west: [-5.22, 0.36, -11.72, 0.39],
  booth: [20.43, 1.64, -32.44, 0.37],
  laundry: [20.56, 0.95, -4.36, 0.41],
  pergola: [-17.32, 2.92, -57.407, 0.401],
} as const
export const eastPots = [
  [6.43, 0.36, -4.7, 0.32],
  [6.43, 0.36, -5.88, 0.361],
  [6.43, 0.36, -7.06, 0.402],
  [6.43, 0.36, -10.16, 0.443],
] as const

export function addPots({ blocks }: Plan, s: Save) {
  function put([x, y, z, r]: readonly number[]) {
    blocks.push({ tag: 'pot', x, y, z, w: r * 2, d: r * 2, h: r * 1.39 })
  }
  put(plantPots.window)
  put(plantPots.bay)
  if (living(s)) {
    for (const pot of eastPots) put(pot)
    put(plantPots.booth)
    put(plantPots.laundry)
    if (has(s, 'tram')) put(plantPots.pergola)
  } else put(plantPots.west)
}
