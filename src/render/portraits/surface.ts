import type { Matte } from './matte'

// Camera coordinates in the three 1672 by 941 cover illustrations.
// Project only the moving parts into small, short-lived canvases. No second
// WebGL context, scene download, video decoder or frame-by-frame DOM changes.
export const WIDTH = 1672,
  HEIGHT = 941
export type Point = readonly [number, number]
export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
export function ease(a: number, b: number, n: number) {
  const x = clamp((n - a) / (b - a))
  return x * x * (3 - 2 * x)
}

export function sheet(parent: HTMLElement, id: string, x: number, y: number, w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;pointer-events:none;${id === 'flight' ? 'z-index:0' : 'z-index:1'}`
  el.dataset.part = id
  el.setAttribute('aria-hidden', 'true')
  const ctx = el.getContext('2d', { willReadFrequently: id !== 'flight' })
  if (!ctx) throw Error('Canvas 2D')
  parent.append(el)
  return ctx
}

// Interpolate in pairs of channels. Alpha is 255 within the source print.
const rb = 0x00ff00ff,
  g = 0x0000ff00
export function mix(a: number, b: number, q: number) {
  const rc = a & rb,
    gc = a & g
  return (
    ((rc + (Math.imul((b & rb) - rc, q) >> 8)) & rb) |
    ((gc + (Math.imul((b & g) - gc, q) >> 8)) & g) |
    0xff000000
  )
}

// Sample the surface in short spans using 16-bit fractional coordinates.
function opaque(
  out: Int32Array,
  tex: Int32Array,
  w: number,
  i: number,
  end: number,
  u: number,
  v: number,
  du: number,
  dv: number,
) {
  for (; i < end; i++, u += du, v += dv) {
    const j = (v >> 16) * w + (u >> 16),
      fx = (u >> 8) & 255,
      fy = (v >> 8) & 255
    // Interpolate both rows in signed 32-bit lanes.
    const a = tex[j],
      b = tex[j + 1],
      c = tex[j + w],
      d = tex[j + w + 1]
    // Do not sample across the cutout. The unmoved colour already in
    // the output is authoritative where the footprint crosses the rim.
    if (!(a && b && c && d)) continue
    const l = a & rb,
      m = c & rb,
      p = a & g,
      q = c & g
    const top = (l + (Math.imul((b & rb) - l, fx) >> 8)) & rb
    const bottom = (m + (Math.imul((d & rb) - m, fx) >> 8)) & rb
    const greenTop = (p + (Math.imul((b & g) - p, fx) >> 8)) & g
    const greenBottom = (q + (Math.imul((d & g) - q, fx) >> 8)) & g
    out[i] =
      ((top + (Math.imul(bottom - top, fy) >> 8)) & rb) |
      ((greenTop + (Math.imul(greenBottom - greenTop, fy) >> 8)) & g) |
      0xff000000
  }
}

export type Vertex = { x: number; y: number; u: number; v: number }
export const vertex = (u: number, v: number): Vertex => ({ x: u, y: v, u, v })

/** Only the local texture for a single articulated part is needed. */
export class Surface {
  readonly ctx: CanvasRenderingContext2D
  readonly original: Int32Array
  readonly pixels: Int32Array
  readonly frame: ImageData
  texture: Int32Array
  constructor(
    parent: HTMLElement,
    photo: HTMLImageElement,
    id: string,
    readonly x: number,
    readonly y: number,
    readonly w: number,
    readonly h: number,
  ) {
    const c = (this.ctx = sheet(parent, id, x, y, w, h))
    c.drawImage(photo, x, y, w, h, 0, 0, w, h)
    this.original = this.texture = new Int32Array(c.getImageData(0, 0, w, h).data.buffer)
    // All three cover illustrations are opaque. Never use an empty canvas
    // read as fur, even when the browser returned it without an exception.
    if (this.original[(h >> 1) * w + (w >> 1)] >>> 24 !== 255) throw Error('Empty cover')
    this.frame = c.createImageData(w, h)
    this.pixels = new Int32Array(this.frame.data.buffer)
    this.hide()
  }
  hide() {
    if (!this.ctx.canvas.hidden) this.ctx.canvas.hidden = true
  }
  show() {
    this.ctx.putImageData(this.frame, 0, 0)
    if (this.ctx.canvas.hidden) this.ctx.canvas.hidden = false
  }
}
// On the skull and tail the view has only one visible surface per ray.
// Invert the projected patch at grid intersections, then fill short spans.
export class Skin extends Surface {
  protected matte?: Matte
  private delta?: Float32Array
  private coords?: Float32Array

  project(grid: Vertex[][], step: number) {
    const { w, h, pixels: out, texture: tex } = this
    const n = grid.length,
      m = grid[0].length
    const a = (this.delta ??= new Float32Array(2 * m * n))
    const b = (this.coords ??= new Float32Array(2 * m * n))
    let k = 0
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const v = grid[i][j]
        a[k++] = (v.x - v.u) / step
        a[k++] = (v.y - v.v) / step
      }
    out.set(tex)
    k = 0
    for (let y = 0; y < n; y++)
      for (let x = 0; x < m; x++, k += 2) {
        let dx = a[k],
          dy = a[k + 1]
        if (dx === 0 && dy === 0) {
          b[k] = b[k + 1] = 0
          continue
        }
        // Under a steep three-quarter turn the outer cheek can stretch
        // over several texels. Relax the inverse solve at these slopes.
        for (let j = 0; j < 9; j++) {
          const s = clamp(x - dx, 0, m - 1.0001),
            t = clamp(y - dy, 0, n - 1.0001)
          const u = s | 0,
            v = t | 0,
            fu = s - u,
            fv = t - v
          const l = (v * m + u) * 2,
            r = l + m * 2
          const aa = (1 - fu) * (1 - fv),
            ab = fu * (1 - fv),
            ba = (1 - fu) * fv,
            bb = fu * fv
          const ux = a[l] * aa + a[l + 2] * ab + a[r] * ba + a[r + 2] * bb - dx
          const uy = a[l + 1] * aa + a[l + 3] * ab + a[r + 1] * ba + a[r + 3] * bb - dy
          if (ux * ux + uy * uy < 0.000002) break
          dx += ux * 0.51
          dy += uy * 0.51
        }
        b[k] = -dx * step
        b[k + 1] = -dy * step
      }
    const stride = m * 2
    // The final row and column stay at rest. The last moving texel needs
    // its right and bottom neighbours for bilinear sampling.
    for (let j = 0; j < n - 1; j++) {
      const y = j * step,
        endY = Math.min(y + step, h - 1)
      for (let i = 0; i < m - 1; i++) {
        const l = j * stride + i * 2,
          r = l + stride
        const u = b[l],
          v = b[l + 1],
          u1 = b[l + 2],
          v1 = b[l + 3]
        if (!u && !v && !u1 && !v1 && !b[r] && !b[r + 1] && !b[r + 2] && !b[r + 3]) continue
        const x = i * step,
          len = Math.min(step, w - 1 - x)
        const du = (b[r] - u) / step,
          dv = (b[r + 1] - v) / step
        const du1 = (b[r + 2] - u1) / step,
          dv1 = (b[r + 3] - v1) / step
        for (let row = y; row < endY; row++) {
          const t = row - y,
            tx = u + t * du,
            ty = v + t * dv
          const sx = ((x + tx) * 65536) | 0,
            sy = ((row + ty) * 65536) | 0
          const ds = ((1 + (u1 + t * du1 - tx) / step) * 65536) | 0,
            dt = (((v1 + t * dv1 - ty) / step) * 65536) | 0
          const index = w * row + x
          opaque(out, tex, w, index, index + len, sx, sy, ds, dt)
        }
      }
    }
    this.matte?.clip(out)
    this.show()
  }
}
