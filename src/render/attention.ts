import { clamp, deltaAngle, dist, type Position } from '../core/types'
import type { Frame } from './view'

type Glance = Pick<Frame, 'p' | 'angle' | 'interest' | 'motion' | 'pose' | 'yarn' | 'mouse' | 'spools'>
type Motion = { seed?: Position; leaf?: Position; plane?: Position; yarn?: boolean }

// This target is only for the head and ears. It must not steer the cat,
// move the camera or keep an interaction prompt alive after a swat.
export function attention(f: Glance, animation: Motion) {
  const { p, interest: item } = f
  let moving: Position | undefined
  if (f.motion && f.pose.grounded && f.pose.speed < 0.9) {
    moving = animation.plane ?? animation.leaf ?? animation.seed
    if (!moving && p.z > 10 && f.mouse?.running) moving = f.mouse
    if (!moving && p.z > 0 && p.z < 10) {
      if (animation.yarn) moving = f.yarn
      for (const o of f.spools ?? []) {
        if (o.vx * o.vx + o.vz * o.vz < 0.11) continue
        if (!moving || dist(p, o) < dist(p, moving)) moving = o
      }
    }
  }
  const target = moving ?? item
  if (!target) return
  if (
    !moving &&
    item?.id !== 'water' &&
    item?.id !== 'seed' &&
    item?.kind !== 'relic' &&
    item?.kind !== 'shift' &&
    item?.kind !== 'play'
  )
    return

  const distance = dist(p, target)
  const direction = deltaAngle(f.angle, Math.atan2(p.x - target.x, p.z - target.z))
  const strength = moving
    ? clamp((2.44 - Math.abs(direction)) / 0.64, 0, 1) *
      clamp((distance - 0.14) / 0.27, 0, 1) *
      clamp((5.5 - distance) / 1.5, 0, 1)
    : clamp((1.29 - Math.abs(direction)) / 0.53, 0, 1) * clamp((distance - 0.31) / 0.36, 0, 1)
  if (strength <= 0) return
  const side = moving ? 0.88 : 0.62
  const up = moving ? -0.46 : 0
  return {
    angle: clamp(direction, -side, side),
    strength,
    tilt: clamp(Math.atan2(0.32 + p.y - target.y, Math.max(0.1, distance - 0.237)), up, 0.486),
  }
}
