import type { Eye } from './poses'
import { inset } from './matte'
import { clamp, ease, mix, type Surface } from './surface'

type Sample = {
  index: number
  gain: number
}

// Cut the aperture out of the original cornea. Within it move the pupil
// with its own narrow ring of iris. The rim, catchlights and fur stay put.
// The inset reserves the entire bilinear footprint, even at full travel.
export class Iris {
  private visible: Sample[] = []
  private blinked = false
  constructor(
    private eye: Eye,
    private surface: Pick<Surface, 'w' | 'x' | 'y' | 'texture' | 'original'>,
  ) {
    const {
      lid: [cx, cy, rx, ry],
      rim,
      pupil,
    } = eye
    const { w, x, y, original } = surface
    const reach = Math.hypot(rx * 0.175, ry * 0.12)
    for (let j = Math.floor(cy - ry * 1.36); j <= cy + ry * 1.36; j++) {
      for (let i = Math.floor(cx - rx * 1.35); i <= cx + rx * 1.35; i++) {
        const d = inset(rim, i + 0.5, j + 0.5)
        if (d <= 1.42) continue
        const index = (j - y) * w + i - x
        const depth = inset(pupil, i + 0.5, j + 0.5)
        const gain = Math.min(ease(-rx * 0.47, 0, depth), ease(1.42, 0.44 * ry, d), (d - 1.42) / reach)
        if (!gain) continue
        const rgb = original[index]
        const red = rgb & 255,
          green = (rgb >> 8) & 255,
          blue = (rgb >> 16) & 255
        const shine = ease(71, 135, Math.min(red, green, blue))
        const reflection = ease(66, 146, blue) * ease(-6, 32, blue - red)
        this.visible.push({ index, gain: gain * (1 - Math.max(shine, reflection)) })
      }
    }
  }

  look(dx: number, dy: number, blink: number) {
    const { texture, original: src, w } = this.surface
    const [, , rx, ry] = this.eye.lid
    const u = -clamp(dx, -1, 1) * rx * 0.175,
      v = -clamp(dy, -1, 1) * ry * 0.12
    if (this.blinked) this.lids(0)
    for (const p of this.visible) {
      const ax = u * p.gain,
        ay = v * p.gain
      const x = Math.floor(ax),
        y = Math.floor(ay)
      const fx = Math.round((ax - x) * 256),
        fy = Math.round((ay - y) * 256)
      const i = p.index + y * w + x
      texture[p.index] = mix(mix(src[i], src[i + 1], fx), mix(src[i + w], src[i + w + 1], fx), fy)
    }
    if (blink > 0) this.lids(blink)
    this.blinked = blink > 0
  }

  // A slow blink can cover the iris. Only that gesture moves the two lids.
  private lids(blink: number) {
    const [cx, cy, rx, ry, slant] = this.eye.lid
    const [browX, browY] = this.eye.brow ?? [0, 0]
    const { w, x, y, texture, original } = this.surface
    for (let i = Math.floor(cx - rx * 1.5); i < cx + rx * 1.5; i++) {
      const s = (i - cx) / rx
      const mid = cy + (i - cx) * slant
      const half = ry * Math.sqrt(Math.max(0, 1.07 - 0.69 * s * s))
      const close = mid + ry * (0.23 - 0.23 * s * s)
      const above = mid - half - 1.6,
        below = mid + half + 1.6
      const upper = above + (close - above) * blink,
        lower = below + (close - below) * blink
      for (let j = Math.floor(mid - ry * 2.35); j <= mid + ry * 2.35; j++) {
        const k = (j - y) * w + i - x
        if (!blink) {
          texture[k] = original[k]
          continue
        }
        const top = j < close
        const edge = top ? upper - j : j - lower
        const reach = ease(2.22, 1.19, Math.abs(j - mid) / ry) * ease(1.25, 1.0, Math.abs(s))
        const cover = clamp(edge + 0.81) * ease(0.004, 0.125, blink) * reach
        if (cover <= 0 || !half) continue
        const row = top ? above - 4 - edge * 0.64 : below + 4 + edge * 0.72
        const source = (Math.round(row) - y) * w + i - x + (top ? browX + browY * w : 0)
        const hair = original[source]
        if (!hair || !original[k]) continue
        const seam = Math.min(Math.abs(upper - j), Math.abs(lower - j))
        const lid = mix(hair, 0x0a0a11, Math.round(16 * ease(ry, 1, seam) + 224 * ease(2.36, 0.1, seam)))
        texture[k] = mix(texture[k], lid, (cover * 256) | 0)
      }
    }
  }
}
