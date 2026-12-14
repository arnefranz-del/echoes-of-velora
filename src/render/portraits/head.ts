import type { Cat, Eye } from './poses'
import { clamp, ease, mix, Skin, vertex, type Vertex } from './surface'

export type Expression = {
  x: number
  y: number
  focus: number
  eyesX: number
  eyesY: number
  lean: number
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
  const edge = ease(1.45, 1.14, Math.abs(x)) * ease(-1.69, -1.4, y)
  const shared = r < 100 ? ease(0.5, 32, Math.abs(u - 1160)) : 1
  const support = shared * edge
  z *= support
  neck *= support
  earX *= support
  earY *= support
  const jaw = ease(0, 0.27, (v - ny) / r) * ease(0.31, 0.06, nose)
  return { ...vertex(u, v), dx, dy, z: z * r, neck, earX, earY, jaw }
}

const step = 9
export class Head extends Skin {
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
    this.texture = this.original.slice()
    for (let i = 0; i <= Math.ceil(this.h / step); i++) {
      const row = []
      for (let j = 0; j <= Math.ceil(this.w / step); j++)
        row.push(anatomy(cat, this.x + Math.min(this.w, j * step), this.y + Math.min(this.h, i * step)))
      this.nodes.push(row)
    }
  }

  // The iris turns under the lids. Keep the rim and the corneal glint fixed.
  // A blink brings both furry lids to the same curved seam from opposite sides.
  private eye([cx, cy, rx, ry, slant]: Eye, dx: number, dy: number, blink: number) {
    const { w, x, y, texture: tex, original: o } = this
    for (let i = Math.floor(cx - rx * 1.5); i < cx + rx * 1.5; i++) {
      const s = (i - cx) / rx
      const mid = cy + (i - cx) * slant
      const arc = Math.sqrt(Math.max(0, 1.07 - 0.69 * s * s))
      const half = ry * arc
      const close = mid + ry * (0.23 - 0.23 * s * s)
      const above = mid - half - 1.6,
        below = mid + half + 1.6
      const upper = above + (close - above) * blink,
        lower = below + (close - below) * blink
      for (let j = Math.floor(mid - ry * 2.35); j <= mid + ry * 2.35; j++) {
        const k = (j - y) * w + i - x
        const base = o[k]
        const d = s * s + ((j - mid) / ry) ** 2
        const q = ease(1.02, 0.27, d)
        let col = base
        if (q) {
          const u = i - x - q * dx * rx * 0.255,
            v = j - y - q * dy * ry * 0.25
          const t = (v | 0) * w + (u | 0),
            fx = ((u % 1) * 256) | 0,
            fy = ((v % 1) * 256) | 0
          const iris = mix(mix(o[t], o[t + 1], fx), mix(o[t + w], o[t + w + 1], fx), fy)
          const light = Math.min(base & 255, (base >> 8) & 255, (base >> 16) & 255)
          col = mix(iris, base, (ease(128, 223, light) * 256) | 0)
        }
        if (blink > 0 && half > 0) {
          const top = j < close
          const edge = top ? upper - j : j - lower
          const reach = ease(2.22, 1.19, Math.abs(j - mid) / ry) * ease(1.25, 1.0, Math.abs(s))
          const cover = clamp(edge + 0.81) * ease(0.004, 0.125, blink) * reach
          if (cover > 0) {
            const row = top ? above - 4 - edge * 0.64 : below + 4 + edge * 0.72
            const hair = o[(Math.round(row) - y) * w + i - x]
            const seam = Math.min(Math.abs(upper - j), Math.abs(lower - j))
            const lid = mix(hair, 0x0a0a11, Math.round(16 * ease(ry, 1, seam) + 224 * ease(2.36, 0.1, seam)))
            col = mix(col, lid, (cover * 256) | 0)
          }
        }
        tex[k] = col
      }
    }
  }
  draw(p: Expression) {
    const { cat, nodes } = this
    const {
      skull: [cx, cy],
      radius: r,
      looking: [lx, ly],
    } = cat
    const tx = p.x - lx * p.focus,
      ty = p.y - ly * p.focus
    const yaw = tx * 0.088,
      pitch = ty * 0.079 + 0.034 * p.lean - 0.035 * p.calling
    const roll = tx * 0.041 + p.cock * 0.055 + cat.side * p.lean * 0.022
    const ca = Math.cos(yaw),
      sa = Math.sin(yaw),
      cb = Math.cos(pitch),
      sb = Math.sin(pitch),
      cc = Math.cos(roll),
      sc = Math.sin(roll)
    const gx = clamp(p.eyesX - p.x * 0.32 - lx * p.focus, -1.05, 1.05)
    const gy = clamp(p.eyesY - p.y * 0.22 - ly * p.focus, -1, 1)
    this.eye(cat.left, gx, gy, p.wink)
    this.eye(cat.right, gx, gy, p.wink)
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
        v.x =
          cx + v.dx + (sx - v.dx) * t + v.earX * p.listen + t * r * (tx * 0.035 + cat.side * 0.026 * p.lean)
        v.y =
          cy +
          v.dy +
          (sy - v.dy) * t +
          v.earY * p.listen +
          t * r * (0.032 * ty + 0.039 * p.lean - 0.02 * p.calling) +
          v.jaw * r * 0.029 * p.calling
      }
    }
    this.project(nodes, step)
  }
}
