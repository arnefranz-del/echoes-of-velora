import type { Surface } from '../core/types'
import { City, type Place } from './city'
import { Mixer, type Mix, range, unit } from './mixer'
import { music } from './score'

export type { Place, Mix, Surface }
export type Cue =
  | 'meow'
  | 'reply'
  | 'sniff'
  | 'purr'
  | 'nudge'
  | 'take'
  | 'jump'
  | 'reach'
  | 'land'
  | 'shift'
  | 'discovery'
  | 'solve'
  | 'water'
  | 'bell'
  | 'alarm'
  | 'wool'
  | 'windup'
  | 'paper'
  | 'petals'
  | 'spool'
  | 'greet'
  | 'chimes'
  | 'wake'
  | 'finale'
  | 'reset'

// The same paw pads excite different surfaces. [impact, texture, ring, ring length]
const contact = {
  wood: [153, 587, 349, 0.14],
  stone: [185, 1330, 694, 0.063],
  metal: [174, 1930, 991, 0.29],
  glass: [219, 2280, 1570, 0.33],
  leaf: [126, 2370, 0, 0],
} as const

// Avoid stacking a fresh voice on every frame of a held input.
const spacing: Record<Cue, number> = {
  meow: 0.58,
  reply: 1.08,
  sniff: 0.38,
  purr: 3,
  nudge: 0.11,
  take: 0.12,
  jump: 0.13,
  reach: 0.55,
  land: 0.13,
  shift: 0.55,
  discovery: 0.37,
  solve: 0.6,
  water: 0.47,
  bell: 0.065,
  alarm: 1.03,
  wool: 0.24,
  windup: 0.51,
  paper: 0.73,
  petals: 0.45,
  spool: 0.09,
  greet: 1.8,
  chimes: 0.62,
  wake: 3,
  finale: 21,
  reset: 0.47,
}

/** Constructing the soundscape does not open an audio device.
 * The player must opt in via a gesture (Start, Resume, etc.) before unlock. */
export class Soundscape {
  private mix?: Mixer
  private city?: City
  private levels: Mix = { master: 0.8, music: 0.76, effects: 0.9, ambience: 0.7, muted: false }
  private paused = true
  private checkResume = 0
  private closed = false
  private unsupported = false
  private until: Partial<Record<Cue, number>> = {}
  private nextStep = 0
  private left = true
  private quietUntil = 0
  private silence = 56

  get status(): string {
    if (this.closed) return 'closed'
    return this.mix?.ctx.state ?? (this.unsupported ? 'unavailable' : 'locked')
  }

  async unlock(): Promise<void> {
    if (this.closed || this.paused) return
    if (!this.mix) {
      let ctx: AudioContext | undefined
      try {
        ctx = new AudioContext({ latencyHint: 'interactive' })
        this.mix = new Mixer(ctx)
        this.mix.settings(this.levels)
        this.city = new City(this.mix)
      } catch {
        this.unsupported = true
        this.mix = undefined
        void ctx?.close().catch(() => {})
        return
      }
    }
    const ctx = this.mix.ctx
    // Queue this even if a recent suspend() has yet to resolve. If the
    // player pauses during activation, the newer decision wins.
    await ctx.resume().catch(() => {})
    if (this.paused && !this.closed && ctx.state === 'running') await ctx.suspend().catch(() => {})
  }

  settings(s: Mix) {
    this.levels = { ...s }
    this.mix?.settings(s)
  }

  pause(paused: boolean) {
    if (this.closed || paused === this.paused) return
    this.paused = paused
    const ctx = this.mix?.ctx
    // Returning from another tab can leave a previously playing context
    // suspended. Check once after the device has had time to come back.
    // A brand new context still needs the player's first gesture.
    this.checkResume = !paused && ctx && ctx.currentTime > 0 ? 0.55 : 0
    if (paused) void ctx?.suspend().catch(() => {})
    else void this.unlock()
  }

  update(dt: number, s: Place) {
    const mix = this.mix
    if (!mix || this.paused) return
    if (this.checkResume > 0) {
      this.checkResume -= dt
      if (mix.ctx.state === 'running') this.checkResume = 0
      else if (this.checkResume <= 0 && mix.ctx.state === 'suspended') void this.unlock()
    }
    if (mix.ctx.state !== 'running') return
    this.city?.update(s, mix.time < this.quietUntil)
    this.silence -= unit(dt)
    if (this.silence <= 0) {
      music(mix, s.district, s.era === 2126)
      this.silence = range(67, 109)
    }
  }

  step(surface: Surface, speed: number) {
    const mix = this.mix
    if (!mix || this.paused || mix.time < this.nextStep || !(speed > 0)) return
    const now = mix.time
    this.nextStep = now + 0.049
    const [impact, texture, ring, tail] = contact[surface]
    this.left = !this.left
    const pan = this.left ? -0.105 : 0.105
    const weight = (0.37 + 0.86 * unit(speed / 4.65)) * range(0.79, 1.14) * (this.left ? 1 : 0.9)
    const hz = impact * range(0.89, 1.12)
    // The toe brushes the surface before the weight of the pad follows.
    const press = now + range(0.006, 0.021)
    mix.play('noise', 'effects', now, 0.097 * weight, 0.143, {
      filter: texture * range(0.73, 1.28),
      pan,
      attack: 0.011,
    })
    mix.play('noise', 'effects', press, 0.317 * weight, 0.162, { filter: hz, q: 0.71, pan, attack: 0.013 })
    mix.play(hz, 'effects', press, 0.052 * weight, 0.152, { slide: hz * 0.53, pan, attack: 0.012 })
    if (ring) {
      mix.play(ring * range(0.948, 1.048), 'effects', press, 0.02 * weight, tail, { pan, attack: 0.009 })
    } else {
      mix.play('noise', 'effects', press + 0.018, 0.068 * weight, 0.248, {
        filter: 4160,
        q: 0.69,
        pan,
        attack: 0.037,
      })
    }
  }

  cue(name: Cue, era: Place['era'], note = 0) {
    const mix = this.mix
    if (!mix || this.paused || mix.time < (this.until[name] ?? 0)) return
    const t = mix.time
    this.until[name] = t + spacing[name]
    const future = era === 2126
    const rub = (frequency: number, gain: number, duration: number, offset = 0, attack = 0.009) =>
      mix.play('noise', 'effects', t + offset, gain, duration, { filter: frequency, attack })
    switch (name) {
      case 'greet':
        this.cue('meow', era)
        // The two quiet taps answer the cat as the hand reaches the counter.
        rub(840, 0.071, 0.147, 0.62)
        mix.play(354, 'effects', t + 0.67, 0.046, 0.12, { slide: 307 })
        mix.play(412, 'effects', t + 0.81, 0.042, 0.16, { slide: 335 })
        break
      case 'chimes':
        rub(2570, 0.067, 0.42, 0.135, 0.064)
        for (let i = 0; i < 5; i++) {
          const pick = future ? 4 - i : i
          const hz = [659.26, 739.99, 880, 987.77, 1108.73][pick]
          const at = t + 0.219 + i * 0.094
          const pan = (pick - 2) * 0.18
          mix.play(hz, 'effects', at, 0.065, 1.78, { pan, attack: 0.003 })
          mix.play(hz * 2.72, 'effects', at + 0.006, 0.015, 0.52, { pan, attack: 0.002 })
        }
        break
      case 'meow':
        mix.play(future ? 'blue' : 'tabby', 'effects', t, future ? 0.214 : 0.232, 0.93, {
          rate: range(0.94, 1.06),
        })
        break
      case 'reply': {
        const voice = future ? 'tabby' : 'blue'
        const rate = future ? 1.053 : 0.97
        mix.play(voice, 'effects', t, 0.163, 0.95, { rate, filter: 2360, pan: -0.079 })
        mix.play(voice, 'effects', t + 0.14, 0.044, 0.91, { rate, filter: 1280, pan: 0.28 })
        break
      }
      case 'sniff':
        rub(2850, 0.153, 0.178, 0, 0.046)
        rub(3240, 0.124, 0.209, 0.147, 0.051)
        break
      case 'purr':
        mix.play('purr', 'effects', t, 0.217, 3.46)
        break
      case 'wool':
        rub(640, 0.087, 0.082)
        rub(1100, 0.058, 0.176, 0.05, 0.034)
        break
      case 'windup':
        for (let i = 0; i < 7; i++) {
          const start = 0.14 + i * 0.057
          rub(3750, 0.07, 0.033, start, 0.002)
          mix.play(530 + i * 17, 'effects', t + start, 0.042, 0.047, { slide: 310 + i * 16 })
        }
        mix.play(future ? 1319 : 1175, 'effects', t + 0.573, 0.064, 0.317, { slide: 988 })
        break
      case 'petals':
        rub(2510, 0.087, 0.145, 0.18)
        rub(3330, 0.059, 0.235, 0.24, 0.042)
        rub(4430, 0.037, 0.27, 0.37, 0.094)
        break
      case 'paper':
        rub(2070, 0.133, 0.164, 0.16, 0.014)
        rub(3680, 0.101, 0.255, 0.27, 0.063)
        rub(1520, 0.056, 0.52, 0.51, 0.168)
        break
      case 'spool': {
        const f = 297 + 39 * note
        rub(1345, 0.105, 0.075, 0, 0.003)
        mix.play(f, 'effects', t, 0.133, 0.108, { slide: f * 0.81 })
        mix.play(f * 2.45, 'effects', t + 0.023, 0.058, 0.062)
        break
      }
      case 'nudge':
        rub(831, 0.161, 0.27)
        mix.play(344, 'effects', t, 0.084, 0.18, { slide: 280 })
        mix.play(538, 'effects', t + 0.062, 0.049, 0.235)
        break
      case 'take':
        rub(1320, 0.13, 0.23)
        mix.play('bronze', 'effects', t + 0.045, 0.081, 0.49, { rate: 1.5 })
        break
      case 'reach':
        rub(936, 0.118, 0.36, 0, 0.051)
        rub(1430, 0.067, 0.37, 0.06, 0.13)
        break
      case 'jump':
        rub(547, 0.185, 0.36, 0, 0.058)
        rub(1890, 0.115, 0.121)
        break
      case 'land':
        rub(680, 0.217, 0.235)
        mix.play(157, 'effects', t, 0.145, 0.19, { slide: 68 })
        mix.play(119, 'effects', t + 0.069, 0.084, 0.157, { slide: 62 })
        break
      case 'shift':
        // Two opposing sweeps cross at the instant of the era change.
        for (const sign of [-1, 1]) {
          mix.play('noise', 'effects', t, 0.189, 1.91, {
            attack: 0.472,
            filter: sign < 0 ? 410 : 1650,
            q: 1.8,
            pan: sign * 0.57,
          })
          mix.play(future ? 196 : 392, 'effects', t, 0.054, 1.73, {
            attack: 0.407,
            slide: (future ? 392 : 196) + sign * 2,
            pan: sign * 0.72,
          })
        }
        music(mix, name, future)
        this.silence = Math.max(19, this.silence)
        break
      case 'discovery':
        mix.play('glass', 'effects', t, 0.145, 1.96, { rate: 2.24, pan: -0.18 })
        mix.play('glass', 'effects', t + 0.179, 0.143, 1.82, { rate: 3.36, pan: 0.18 })
        break
      case 'water':
        rub(1250, 0.235, 1.52, 0.03, 0.17)
        this.city?.drops(t + 0.05, 0.114, 'effects')
        this.city?.drops(t + 0.42, 0.075, 'effects')
        break
      case 'alarm': {
        // The paw reaches the case after 0.2 s. A tired spring only manages
        // two strokes in 2126. These are smaller bells than the chimes outside.
        rub(1640, 0.08, 0.08, 0.196, 0.003)
        const strikes = future ? [0, 0.166] : [0, 0.071, 0.14, 0.21, 0.358, 0.431, 0.504]
        strikes.forEach((delay, i) => {
          const gain = (1 - delay * 0.68) * (future ? 0.092 : 0.077)
          mix.play('bronze', 'effects', t + 0.209 + delay, gain, 0.36, {
            rate: (i % 2 ? 3.65 : 3.23) * (future ? 0.87 : 1),
            pan: i % 2 ? 0.06 : -0.06,
            attack: 0.0018,
          })
        })
        break
      }
      case 'bell': {
        const rate = [1.12246, 1.49831, 1.68179][note] ?? 1.12246
        mix.play('bronze', 'effects', t, 0.275, 3.8, { rate })
        break
      }
      case 'solve':
      case 'wake':
      case 'finale':
        music(mix, name, future)
        if (name === 'wake') {
          // A distant voice outside the open window, heard only on a fresh start.
          mix.play('blue', 'effects', t + 1.36, 0.102, 0.96, { filter: 1950, rate: 0.97, pan: -0.07 })
        }
        if (name === 'finale') {
          this.quietUntil = t + 23
          mix.play('purr', 'effects', t + 2.17, 0.157, 3.6, { pan: -0.22 })
          mix.play('purr', 'effects', t + 3.62, 0.15, 3.9, { rate: 0.93, pan: 0.22 })
        }
        this.silence = range(57, 91)
        break
      case 'reset':
        rub(530, 0.123, 0.82, 0, 0.12)
        mix.play('felt', 'effects', t + 0.26, 0.119, 1.56, { rate: 0.84 })
        break
    }
  }

  dispose() {
    this.closed = true
    this.mix?.dispose()
    this.city = this.mix = undefined
  }
}
