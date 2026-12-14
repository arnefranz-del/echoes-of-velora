import type { Graphics, Quality } from '../core/types'

export function preset(selection: Graphics, touch: boolean): Quality {
  return selection === 'auto' ? (touch ? 'low' : 'medium') : selection
}

const fixed = { low: 750000, medium: 1728000, high: 3840000 }
const mobile = [750000, 560000, 420000]
const desktop = [1440000, 1036800, 714000]

/** Adjust only the 3D back buffer and distant detail. Keep text at CSS
 * resolution. Staying on the same material set avoids a shader rebuild
 * when the player is already seeing slow frames. No frame history is saved. */
export class FrameBudget {
  private quality: Quality = 'medium'
  private automatic = false
  private elapsed = 0
  private frames = 0
  private slow = 0
  private fast = 0
  private warm = 0
  private still = false
  level = 0

  configure(q: Quality, automatic: boolean) {
    if (q === this.quality && automatic === this.automatic) return false
    this.quality = q
    this.automatic = automatic
    this.level = 0
    this.restart()
    return true
  }
  private restart() {
    this.elapsed = this.frames = this.slow = this.fast = 0
    this.warm = 0.85
  }
  get pixels() {
    if (!this.automatic || this.still) return fixed[this.quality]
    return (this.quality === 'low' ? mobile : desktop)[this.level]
  }
  // Temporarily restore the full size and detail for a still. Returning
  // to play resumes at the same adaptive step without a second warm-up.
  photo(active: boolean) {
    if (this.still === active) return false
    this.still = active
    return this.automatic
  }
  get reduction() {
    return this.still ? 0 : this.level
  }
  shadowInterval(moving: boolean) {
    if (!this.automatic) return moving ? 0 : 0.03
    return (moving ? [1 / 30, 1 / 22, 1 / 16] : [1 / 15, 1 / 10, 1 / 6])[this.reduction]
  }
  observe(dt: number) {
    if (!this.automatic || this.still || dt <= 0) return false
    if (this.warm > 0) {
      this.warm -= dt
      return false
    }
    this.elapsed += Math.min(dt, 0.115)
    ++this.frames
    if (this.elapsed < 1.38) return false
    const fps = this.frames / this.elapsed
    this.elapsed = this.frames = 0
    this.slow = fps < 28 ? this.slow + 1 : 0
    this.fast = fps > 48 ? this.fast + 1 : 0
    if (this.slow >= 2 && this.level < 2) ++this.level
    else if (this.fast >= 5 && this.level > 0) --this.level
    else return false
    this.restart()
    return true
  }
}
