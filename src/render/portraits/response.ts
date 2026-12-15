import type { Cat } from './poses'
import { clamp, ease, type Point } from './surface'
import type { Expression } from './head'

export type Spot = 'head' | 'fur' | 'tail'
const distance = (x: number, y: number, a: Point, b: Point) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)
}

// Fit the hit areas to the animals, not the rectangular bounds of the art.
export function spot(cat: Cat, x: number, y: number): Spot | undefined {
  const { radius: r, skull: s, tail, paw } = cat
  for (let i = 1; i < tail.length; i++) {
    if (distance(x, y, tail[i - 1], tail[i]) < r * 0.287) return 'tail'
  }
  if (
    Math.hypot((x - s[0]) / r, (y - s[1]) / (r * 0.94)) <= 1.05 ||
    cat.ears.some((e) => distance(x, y, e, s) < r * 0.245)
  )
    return 'head'
  const [cx, high] = cat.shoulder
  const shoulder: Point = [cx - cat.side * r * 0.38, high]
  const hip: Point = [tail[0][0] + Math.sign(s[0] - tail[0][0]) * r * 0.9, cat.floor - r * 0.78]
  if (
    distance(x, y, s, shoulder) < 0.94 * r ||
    distance(x, y, shoulder, hip) < 1.07 * r ||
    distance(x, y, [cx, high], paw) < r * 0.38 ||
    distance(x, y, shoulder, [paw[0] - 0.67 * cat.side * r, paw[1]]) < 0.35 * r
  )
    return 'fur'
}

const settle = (from: number, to: number, dt: number, speed: number) => {
  const value = to + (from - to) * Math.exp(-dt * speed)
  return Math.abs(value - to) < 0.0025 ? to : value
}
const pulse = (t: number, a: number, b: number, c: number, d: number) => ease(a, b, t) * ease(d, c, t)

/** Eye motion leads the head. Only a deliberate touch can move a tail. */
export class Response {
  readonly pose: Expression = {
    x: 0,
    y: 0,
    focus: 0,
    eyesX: 0,
    eyesY: 0,
    wink: 0,
    listen: 0,
    calling: 0,
    cock: 0,
  }
  flickSize = 1
  tail = 1
  private target: Point
  private focus = 0
  private until = -10
  private touch = -10
  private tap = -10
  private flick = -10
  private blink = -10
  private blinkAt: number
  private last: number
  private rub?: Point
  private stroked = -10

  constructor(
    readonly cat: Cat,
    now: number,
  ) {
    this.blinkAt = now + (cat.name === 'Feli' ? 2.15 : 4.23)
    this.last = now
    this.target = cat.skull
  }
  glance(x: number, y: number, now: number) {
    this.target = [x, y]
    this.focus = 1
    this.until = now + 0.25
  }
  pet(now: number, x: number, y: number) {
    if (!this.rub || now - this.stroked > 1.3) this.rub = [x, y]
    if (now - this.tap > 2.65 && Math.hypot(x - this.rub[0], y - this.rub[1]) > this.cat.radius * 0.52) {
      this.tap = now
      this.rub = [x, y]
    }
    this.stroked = now
  }
  watch(x: number, y: number, now: number, chosen?: Spot) {
    this.target = [x, y]
    this.focus = 1
    this.until = now + (chosen ? 1.38 : 2.4)
    if (chosen) {
      this.rub = undefined
      this.touch = now
      this.tap = chosen === 'head' ? now : -10
      this.flick = now
      this.flickSize = chosen === 'tail' ? 1 : 0.55
    }
  }
  leave(now: number) {
    this.until = Math.min(this.until, Math.max(now + 0.19, this.touch + 0.95))
  }
  step(now: number) {
    const { cat, pose: p } = this
    const dt = clamp(now - this.last, 0.001, 0.083)
    this.last = now
    if (now >= this.blinkAt) {
      this.blink = now
      this.blinkAt = now + 5.7 + Math.random() * 5
    }
    if (now > this.until) this.focus = 0
    const a = now - this.touch,
      b = now - this.blink,
      h = now - this.tap,
      f = now - this.flick
    const [x, y] = this.target,
      [cx, cy] = cat.skull
    const gx = Math.tanh((x - cx) / (cat.radius * 1.73)) * this.focus
    const gy = Math.tanh((y - cy) / (cat.radius * 1.92)) * this.focus
    this.tail = clamp(f / 0.86)
    const old = [p.x, p.y, p.focus, p.eyesX, p.eyesY, p.wink, p.cock, p.listen, p.calling]
    p.focus = settle(p.focus, this.focus, dt, 7.8)
    p.eyesX = settle(p.eyesX, gx, dt, 25)
    p.eyesY = settle(p.eyesY, gy, dt, 25)
    p.x = settle(p.x, gx, dt, 8.2)
    p.y = settle(p.y, gy, dt, 7.3)
    p.wink = Math.max(pulse(h, 0.04, 0.22, 0.35, 0.64), pulse(b, 0, 0.083, 0.119, 0.242))
    p.listen = pulse(a, 0, 0.08, 0.105, 0.32)
    p.calling = pulse(a, 0, 0.16, 0.3, 0.61)
    p.cock = cat.side * (pulse(h, 0.025, 0.32, 0.6, 1.14) - 0.86 * pulse(f, 0.05, 0.28, 0.45, 0.87))
    const current = [p.x, p.y, p.focus, p.eyesX, p.eyesY, p.wink, p.cock, p.listen, p.calling]
    const changed = old.some((v, i) => v !== current[i])
    const moving = p.focus !== this.focus || p.x !== gx || p.y !== gy || p.eyesX !== gx || p.eyesY !== gy
    const live = moving || b < 0.26 || a < 1.16 || h < 1.16
    return {
      changed,
      wake: live ? now : Math.min(this.blinkAt, this.focus ? this.until : Infinity),
    }
  }
}
