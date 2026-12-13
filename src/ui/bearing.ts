import type { Point } from '../core/types'

/** In Velora north is -Z and positive yaw turns to the left. The two
 * active CSS borders meet in the top right corner before rotation. */
export function bearing(origin: Point, destination: Point, yaw: number) {
  const angle = Math.atan2(destination.x - origin.x, origin.z - destination.z) + yaw
  return { x: Math.sin(angle), y: -Math.cos(angle), rotation: angle - Math.PI / 4 }
}
