import type { District, Era } from '../core/types'
import { type Mixer, range, unit } from './mixer'

export interface Place {
  era: Era
  district: District
  indoor: boolean
  water: number
  leaves: number
}

/** Continuous textures follow the positional mix. Foreground details run on
 * the audio clock, which freezes on suspend. No timers run in a hidden tab. */
export class City {
  private layers: AudioParam[]
  private nextMix = 0
  private nextClock = 0.25
  private nextBird = 4
  private nextTram = 13
  private nextDrop = 2
  private nextRustle = 1.2
  private tick = true

  constructor(private mix: Mixer) {
    this.layers = [
      mix.layer(108, 0.9, -0.12, 0.73), // distant city
      mix.layer(208, 1.4, 0.45, 0.87), // crosswind
      mix.layer(536, 1.8, -0.51, 0.84), // air passing the eaves
      mix.layer(610, 0.7, -0.34, 0.94), // canal
      mix.layer(2090, 0.8, 0.26, 0.79), // surface
      mix.layer(3640, 1.03, 0.57, 0.83), // foliage on the near side
      mix.layer(5120, 1.18, -0.61, 0.93), // canopy
    ]
  }

  update(s: Place, quiet: boolean) {
    const t = this.mix.time
    if (t < this.nextMix) return
    this.nextMix = t + 0.079
    const future = s.era === 2126
    const gust = 0.59 + 0.23 * Math.sin(0.47 * t) + 0.18 * Math.sin(0.88 * t + 1)
    const wind = gust * (s.district === 2 ? 1.48 : 1)
    const water = unit(s.water) * (0.82 + 0.11 * Math.sin(2.4 * t) + 0.07 * Math.cos(4.09 * t))
    const leaves = unit(s.leaves) * gust * (0.74 + 0.26 * Math.sin(2.3 * t + 4 * Math.sin(1.7 * t)))
    const distance = (s.indoor ? 0.23 : 1) * (quiet ? 0.6 : 1)
    const levels = [
      future ? 0.071 : 0.108,
      0.108 * wind,
      0.045 * wind,
      0.073 * water,
      0.029 * water,
      0.025 * leaves,
      0.012 * leaves,
    ]
    this.layers.forEach((param, i) => param.setTargetAtTime(distance * levels[i], t, i > 4 ? 0.16 : 0.42))

    if (quiet) return
    if (s.indoor && t >= this.nextClock) {
      this.clock(t)
      this.nextClock = Math.max(this.nextClock + 1, t + 0.91)
    }
    if (!s.indoor && t >= this.nextBird) {
      this.bird(t)
      this.nextBird = t + range(10, 28) / (1 + leaves)
    }
    if (s.district === 0 && !s.indoor && t >= this.nextTram) {
      this.transit(t, future)
      this.nextTram = t + range(36, 67)
    }
    if (water > 0.22 && t >= this.nextDrop) {
      this.drops(t, 0.037 * water)
      this.nextDrop = t + range(1.05, 4.2)
    }
    if (!s.indoor && leaves > 0.17 && t >= this.nextRustle) {
      // Separate leaves catch one gust at different times along the canopy.
      const pan = range(-0.58, 0.34)
      for (let i = 0; i < 6; i++) {
        this.mix.play('noise', 'ambience', t + 0.079 * i, range(0.024, 0.061) * leaves, range(0.26, 0.83), {
          filter: range(1340, 4950),
          q: 1.29,
          pan: pan + i * 0.08,
          attack: range(0.026, 0.116),
        })
      }
      this.nextRustle = t + range(2, 6)
    }
  }

  drops(t: number, gain: number, bus: 'ambience' | 'effects' = 'ambience') {
    const pan = range(-0.5, 0.5)
    for (let i = 0; i < 4; i++) {
      const hz = range(410, 1590)
      const at = t + i * 0.073 + range(0, 0.043)
      this.mix.play(hz, bus, at, gain * range(0.38, 1), 0.102, { pan, slide: hz * 2.45 })
      this.mix.play('noise', bus, at + 0.004, gain * 0.86, 0.136, { filter: hz * 2, pan })
    }
  }

  private clock(at: number) {
    const pan = -0.46
    this.tick = !this.tick
    this.mix.play('noise', 'ambience', at, 0.077, 0.043, { filter: 3200, q: 1.5, pan })
    this.mix.play(this.tick ? 1476 : 1165, 'ambience', at + 0.007, 0.019, 0.081, { pan })
    this.mix.play(473, 'ambience', at + 0.011, 0.021, 0.068, { pan })
    this.mix.play('noise', 'ambience', at + 0.024, 0.048, 0.038, { filter: 1850, q: 2, pan })
  }

  private bird(at: number) {
    const pan = range(-0.8, 0.8)
    const f = range(1780, 2660)
    const gain = range(0.006, 0.015)
    const count = Math.floor(range(2, 6))
    const tempo = range(0.088, 0.164)
    for (let i = 0; i < count; i++) {
      const start = at + i * tempo + range(0, 0.032)
      const h = f * (i === 1 ? 1.24 : 1)
      this.mix.play(h, 'ambience', start, gain, 0.126, { attack: 0.035, pan, slide: h * 1.62 })
      this.mix.play(h * 1.23, 'ambience', start + 0.033, gain * 0.71, 0.105, { pan, slide: h * 0.71 })
    }
  }

  private transit(at: number, future: boolean) {
    for (let i = 0; i < 3; i++) {
      const pan = -0.61 + 0.55 * i
      this.mix.play('noise', 'ambience', at + 1.7 * i, 0.137, 5.3, { filter: 171, q: 0.8, pan, attack: 1.72 })
      if (future) {
        this.mix.play(223, 'ambience', at + 1.7 * i, 0.02, 5.3, { pan, attack: 1.57, slide: 212 })
      } else {
        this.mix.play('noise', 'ambience', at + 1.7 * i, 0.057, 3.9, { filter: 954, q: 5, pan, attack: 1.52 })
      }
    }
    if (!future) {
      for (const delay of [1.32, 1.65])
        this.mix.play('bronze', 'ambience', at + delay, 0.079, 2.3, { pan: -0.25, rate: 2.24 })
    }
  }
}
