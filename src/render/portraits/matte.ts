import type { Point } from './surface'
import { clamp } from './surface'

// Positions on the original artwork, in its own pixel coordinates. The same
// contour limits both the motion of the subject and the pixels we draw.
export type Contour = readonly Point[]

// Use the lower endpoint only so a shared vertex counts once.
function crosses(y: number, a: Point, b: Point) {
  return (a[1] <= y && y < b[1]) || (b[1] <= y && y < a[1])
}

// Signed distance, positive on the inside. Used once per vertex or iris
// sample at setup. Do not query the full image every animation frame.
export function inset(line: Contour, x: number, y: number) {
  let nearest = Infinity,
    inside = false
  let a = line[line.length - 1]
  for (const b of line) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    const u = x - a[0],
      v = y - a[1]
    if (crosses(y, a, b) && u < (v * dx) / dy) inside = !inside
    const t = clamp((u * dx + v * dy) / (dx * dx + dy * dy || 1))
    nearest = Math.min(nearest, (u - t * dx) ** 2 + (v - t * dy) ** 2)
    a = b
  }
  return (inside ? 1 : -1) * Math.sqrt(nearest)
}

// Scan-convert the silhouette only once. Strips between the ears and the
// skyline are transparent, as is every pixel outside the tip of a tail.
// Adjacent empty spans are merged to avoid doing work on empty scanlines.
export class Matte {
  private holes: number[] = []
  constructor(contour: Contour, x: number, y: number, w: number, h: number) {
    const ends: number[] = []
    let previous = 0
    for (let j = 0; j < h; j++) {
      const row = y + j + 0.5
      ends.length = 0
      let a = contour[contour.length - 1]
      for (const b of contour) {
        if (crosses(row, a, b)) {
          const t = (row - a[1]) / (b[1] - a[1])
          ends.push(a[0] + t * (b[0] - a[0]) - x - 0.5)
        }
        a = b
      }
      ends.sort((a, b) => a - b)
      for (let n = 0; n < ends.length; n += 2) {
        // Stay a half texel inside both edges, including points exactly on a line.
        const first = j * w + clamp(Math.ceil(ends[n] + 0.5), 0, w)
        const end = j * w + clamp(Math.ceil(ends[n + 1] - 0.5), 0, w)
        if (first >= end) continue
        if (first > previous) this.holes.push(previous, first)
        previous = end
      }
    }
    if (previous < w * h) this.holes.push(previous, w * h)
  }
  clip(pixels: Int32Array) {
    const gaps = this.holes
    for (let i = 0; i < gaps.length; i += 2) pixels.fill(0, gaps[i], gaps[i + 1])
  }
}
