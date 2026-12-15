import { inset, Matte } from './matte'
import type { Cat } from './poses'
import { clamp, ease, Skin, vertex, type Vertex } from './surface'

// A twitch travels from the bend to the tip, with the tail resting on the
// pavement. Keep the sections closest to the hip (and the hind paw) still.
type TailNode = Vertex & { t: number; weight: number; height: number }
const step = 5
export class Tail extends Skin {
  private rows: TailNode[][] = []
  constructor(parent: HTMLElement, photo: HTMLImageElement, cat: Cat) {
    const [, root, mid, tip] = cat.tail,
      r = cat.radius
    const x = Math.floor(Math.min(root[0], tip[0]) - 0.49 * r)
    const y = Math.floor(Math.min(root[1], mid[1], tip[1]) - 0.7 * r)
    const right = Math.ceil(Math.max(root[0], tip[0]) + 0.51 * r)
    super(parent, photo, 'tail', x, y, right - x, Math.ceil(Math.max(root[1], mid[1], tip[1]) - y + 0.56 * r))
    this.matte = new Matte(cat.tip, this.x, this.y, this.w, this.h)
    this.matte.clip(this.original)
    const dx = tip[0] - root[0],
      dy = tip[1] - root[1]
    for (let i = 0; i <= Math.ceil(this.h / step); i++) {
      const v = this.y + Math.min(i * step, this.h)
      const row = []
      for (let j = 0; j <= Math.ceil(this.w / step); j++) {
        const u = this.x + Math.min(j * step, this.w)
        const t = clamp(((u - root[0]) * dx + (v - root[1]) * dy) / (dx * dx + dy * dy))
        const px = root[0] + t * dx,
          py = root[1] + t * dy + 4 * t * (1 - t) * (mid[1] - (root[1] + tip[1]) * 0.5)
        const dist = Math.hypot(u - px, v - py) / r
        const height = Math.sqrt(Math.max(0, 0.27 ** 2 - dist ** 2)) * r
        const weight =
          ease(0, 1, t) *
          ease(2, 0.18 * r, inset(cat.tip, u, v)) *
          ease(0, 11, Math.min(u - x, right - u, v - y, y + this.h - v))
        row.push({ ...vertex(u, v), height, weight, t })
      }
      this.rows.push(row)
    }
  }
  draw(t: number, side: number, strength: number) {
    for (let i = 0; i < this.rows.length; i++) {
      const row = this.rows[i]
      for (const v of row) {
        if (!v.weight) continue
        const f = clamp(t * 1.14 - v.t * 0.14)
        const wave = strength * Math.sin(f * Math.PI) ** 2
        const roll = wave * Math.sin(f * 3 * Math.PI) * 0.13
        v.x = v.u + side * v.weight * (wave * 1.8 + v.height * Math.sin(roll))
        v.y = v.v - v.weight * (wave * 4.5 + v.height * (1 - Math.cos(roll)))
      }
    }
    this.project(this.rows, step)
  }
}
