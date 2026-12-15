import { inset, Matte } from './matte'
import { Iris } from './iris'
import type { Cat } from './poses'
import { clamp, ease, Skin, vertex, type Vertex } from './surface'

export type Expression = {
  x: number
  y: number
  focus: number
  eyesX: number
  eyesY: number
  wink: number
  listen: number
  calling: number
  cock: number
}

type Node = Vertex & {
  dx: number
  dy: number
  z: number
  neck: number
  earX: number
  earY: number
  jaw: number
}

// Fit a cranium, nose and ear hinges to the camera. The muzzle is closer to
// the lens than the brows, the ear tips further away. At the collar, the
// weight of the moving skull passes gradually to the stationary shoulders.
function anatomy(cat: Cat, u: number, v: number): Node {
  const {
    skull: [cx, cy],
    radius: r,
    nose: [nx, ny],
  } = cat
  const dx = u - cx,
    dy = v - cy
  const x = dx / r,
    y = dy / r
  const length = x * x + 1.12 * y * y
  const mass = ease(1.72, 0.42, length)
  const nose = ((u - nx) / r) ** 2 + ((v - ny) / r) ** 2
  const snout = ease(0.45, 0, nose)
  const cranium = Math.sqrt(Math.max(0.04, 1 - 0.75 * length))
  let earX = 0,
    earY = 0
  let neck = Math.max(ease(2.06, 0.87, length), snout)
  let z = cranium * 0.82 * mass + 0.19 * snout
  for (const [ex, ey] of cat.ears) {
    const t = clamp((v - ey) / (0.78 * r))
    const localX = (u - (ex + 0.24 * t * (cx - ex))) / r
    const width = 0.235 + 0.32 * t
    const w =
      ease(width + 0.31, width * 0.66, Math.abs(localX)) *
      ease(ey - r * 0.37, ey - r * 0.075, v) *
      ease(1, 0.24, t)
    if (!w) continue
    const side = ex < cx ? -1 : 1
    const ang = side * (side > 0 ? 0.091 : 0.077) * w
    earX = -(v - (ey + 0.65 * r)) * ang
    earY = (u - (ex - 0.21 * r * side)) * ang
    z -= w * 0.046
    neck = Math.max(neck, w)
  }
  // Feather the motion *inside* the fur. Pin the outer guard band so even
  // a grazing ray cannot sample the sky, the other cat or a market light.
  const clearance = inset(cat.face, u, v)
  let support = ease(3.5, 0.3 * r, clearance)
  // Keep the eye socket on a single plane as the head turns. The far
  // eye in Tayo's three-quarter view sits close to his silhouette.
  for (const eye of [cat.left, cat.right]) {
    const [ex, ey, rx, ry] = eye.lid
    const d = ((u - ex) / rx) ** 2 + ((v - ey) / ry) ** 2
    const lock = ease(7.5, 2.45, d)
    if (!lock) continue
    const fixed = 0.82 * Math.sqrt(1 - 0.75 * (((ex - cx) / r) ** 2 + 1.12 * ((ey - cy) / r) ** 2))
    z += (fixed - z) * lock
    neck += (1 - neck) * lock
    support = Math.max(support, lock * ease(0.15, 0.031 * r, clearance))
  }
  z *= support
  neck *= support
  earX *= support
  earY *= support
  const jaw = ease(0, 0.27, (v - ny) / r) * ease(0.31, 0.06, nose)
  return { ...vertex(u, v), dx, dy, z: z * r, neck, earX, earY, jaw }
}

const step = 4
export class Head extends Skin {
  private eyes: [Iris, Iris]
  private nodes: Node[][] = []
  constructor(
    parent: HTMLElement,
    photo: HTMLImageElement,
    private cat: Cat,
  ) {
    const {
        skull: [x, y],
        radius: r,
      } = cat,
      side = 2 * Math.ceil(1.47 * r),
      top = Math.ceil(r * 1.72)
    const left = cat.name === 'Feli' && r < 100 ? 1160 : x - side / 2
    const right = cat.name === 'Tayo' && r < 100 ? 1160 : x + side / 2
    super(parent, photo, 'head', left, y - top, right - left, top + Math.ceil(1.38 * r))
    this.matte = new Matte(cat.face, this.x, this.y, this.w, this.h)
    this.matte.clip(this.original)
    this.texture = this.original.slice()
    this.eyes = [new Iris(cat.left, this), new Iris(cat.right, this)]
    for (let i = 0; i <= Math.ceil(this.h / step); i++) {
      const row = []
      for (let j = 0; j <= Math.ceil(this.w / step); j++)
        row.push(anatomy(cat, this.x + Math.min(this.w, j * step), this.y + Math.min(this.h, i * step)))
      this.nodes.push(row)
    }
  }

  draw(p: Expression) {
    const { cat, nodes } = this
    const {
      skull: [cx, cy],
      radius: r,
      looking: [lx, ly],
      turn,
    } = cat
    const tx = turn * (p.x - lx * p.focus),
      ty = turn * (p.y - ly * p.focus)
    const yaw = tx * 0.088,
      pitch = ty * 0.079 - 0.035 * p.calling * turn
    const roll = tx * 0.041 + p.cock * 0.055 * turn
    const ca = Math.cos(yaw),
      sa = Math.sin(yaw),
      cb = Math.cos(pitch),
      sb = Math.sin(pitch),
      cc = Math.cos(roll),
      sc = Math.sin(roll)
    const gx = clamp(p.eyesX - p.x * 0.32 - lx * p.focus, -1.05, 1.05)
    const gy = clamp(p.eyesY - p.y * 0.22 - ly * p.focus, -1, 1)
    for (const eye of this.eyes) eye.look(gx * turn, gy * turn, p.wink)
    for (let i = 0; i < nodes.length; i++) {
      const row = nodes[i]
      for (let j = 0; j < row.length; j++) {
        const v = row[j]
        if (!v.neck) continue
        const x = ca * v.dx + sa * v.z,
          z = ca * v.z - sa * v.dx,
          y = cb * v.dy + sb * z
        const perspective = 1 + (cb * z - sb * v.dy - v.z) / (r * 12)
        const sx = perspective * (x * cc - y * sc),
          sy = perspective * (y * cc + x * sc)
        const t = v.neck
        v.x = cx + v.dx + (sx - v.dx) * t + v.earX * p.listen * turn + t * r * tx * 0.035
        v.y =
          cy +
          v.dy +
          (sy - v.dy) * t +
          v.earY * p.listen * turn +
          t * r * (0.032 * ty - 0.02 * p.calling * turn) +
          v.jaw * r * 0.029 * p.calling
      }
    }
    this.project(nodes, step)
  }
}
