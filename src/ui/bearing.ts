import { clamp, type Point } from '../core/types'

/** In Velora north is -Z and positive yaw turns to the left. The two
 * active CSS borders meet in the top right corner before rotation. */
export function bearing(origin: Point, destination: Point, yaw: number) {
  const angle = Math.atan2(destination.x - origin.x, origin.z - destination.z) + yaw
  return { x: Math.sin(angle), y: -Math.cos(angle), rotation: angle - Math.PI / 4 }
}

type ScreenPoint = { x: number; y: number }

/** Place the destination first. Reserve enough space for two lines without
 * asking the browser for layout on every frame. A secondary scent may still
 * fit as a ring when the full name would overlap a more important label. */
export function placePin(
  occupied: ScreenPoint[],
  x: number,
  y: number,
  width: number,
  height: number,
  name: boolean,
) {
  const compact = height < 475 || width < 545
  const pad = width <= 750 ? 76 : 106
  const top = clamp(y, compact ? 82 : 104, height - (compact ? 68 : 104))
  if (name && occupied.length < (compact ? 2 : 4)) {
    const left = clamp(x, pad, width - pad)
    if (!occupied.some((p) => Math.abs(p.x - left) < pad * 2 && Math.abs(p.y - top) < 75)) {
      occupied.push({ x: left, y: top })
      return { x: left, y: top, title: true }
    }
  }
  const dot = clamp(x, 19, width - 19)
  if (occupied.some((p) => Math.abs(p.x - dot) < pad + 6 && Math.abs(p.y - top) < 43)) return
  return { x: dot, y: top, title: false }
}
