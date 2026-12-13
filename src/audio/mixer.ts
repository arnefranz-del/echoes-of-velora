import { synthesize, type Timbre } from './waveforms'

export interface Mix {
  master: number
  effects: number
  music: number
  ambience: number
  muted: boolean
}

type Bus = 'effects' | 'music' | 'ambience'
type Voice = {
  attack?: number
  pan?: number
  /** Sample playback speed. */
  rate?: number
  /** An oscillator's final frequency. */
  slide?: number
  filter?: number
  q?: number
}

export const range = (low: number, high: number) => low + Math.random() * (high - low)
export const unit = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0)

/** Separate paths for music, interaction sounds and the living city. */
export class Mixer {
  private master: GainNode
  private buses: Record<Bus, GainNode>
  private tables = new Map<Timbre, AudioBuffer>()
  private persistent: AudioBufferSourceNode[] = []

  constructor(readonly ctx: AudioContext) {
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)

    const guard = ctx.createDynamicsCompressor()
    guard.threshold.value = -9
    guard.knee.value = 8
    guard.ratio.value = 8
    guard.attack.value = 0.003
    guard.release.value = 0.18
    guard.connect(this.master)

    const room = ctx.createGain()
    room.connect(guard)
    this.buses = { music: ctx.createGain(), effects: ctx.createGain(), ambience: ctx.createGain() }
    for (const bus of Object.values(this.buses)) bus.gain.value = 0
    this.buses.music.connect(room)
    this.buses.effects.connect(room)
    this.buses.ambience.connect(guard)

    // Early reflections off two nearby facades. No feedback loop.
    for (const [seconds, pan, gain] of [
      [0.056, -0.6, 0.107],
      [0.113, 0.72, 0.072],
    ]) {
      const wall = ctx.createBiquadFilter()
      wall.frequency.value = 2430
      wall.Q.value = 0.5
      const delay = ctx.createDelay(0.2)
      delay.delayTime.value = seconds
      const level = ctx.createGain()
      level.gain.value = gain
      room.connect(wall).connect(delay).connect(level)
      this.output(level, guard, pan)
    }
  }

  get time() {
    return this.ctx.currentTime
  }

  settings(mix: Mix) {
    for (const bus of ['music', 'effects', 'ambience'] as const) {
      this.buses[bus].gain.setTargetAtTime(unit(mix[bus]), this.time, 0.018)
    }
    const value = mix.muted ? 0 : unit(mix.master)
    this.master.gain.setTargetAtTime(value, this.time, 0.008)
  }

  private table(kind: Timbre) {
    let table = this.tables.get(kind)
    if (!table) {
      table = synthesize(this.ctx, kind)
      this.tables.set(kind, table)
    }
    return table
  }

  private output(node: AudioNode, target: AudioNode, pan: number) {
    if (!pan || !this.ctx.createStereoPanner) {
      node.connect(target)
      return
    }
    const stereo = this.ctx.createStereoPanner()
    stereo.pan.value = pan
    node.connect(stereo).connect(target)
  }

  private band(node: AudioNode, frequency: number, q: number) {
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    node.connect(filter)
    return filter
  }

  /** One noise table, offset and filtered independently for each layer. */
  layer(frequency: number, q: number, pan: number, rate: number) {
    const noise = this.ctx.createBufferSource()
    noise.buffer = this.table('noise')
    noise.playbackRate.value = rate
    noise.loop = true
    const level = this.ctx.createGain()
    level.gain.value = 0
    this.band(noise, frequency, q).connect(level)
    this.output(level, this.buses.ambience, pan)
    this.persistent.push(noise)
    noise.start(0, Math.random() * noise.buffer.duration)
    return level.gain
  }

  /** A finite source owns its envelope and optional filters. Web Audio collects
   * the chain after stop. Only buffers and persistent ambience have JS owners. */
  play(sound: Timbre | number, bus: Bus, at: number, gain: number, duration: number, v: Voice = {}) {
    let source: AudioBufferSourceNode | OscillatorNode
    if (typeof sound === 'number') {
      const oscillator = this.ctx.createOscillator()
      oscillator.frequency.setValueAtTime(sound, at)
      if (v.slide) oscillator.frequency.exponentialRampToValueAtTime(v.slide, at + duration)
      source = oscillator
    } else {
      const sample = this.ctx.createBufferSource()
      sample.buffer = this.table(sound)
      sample.playbackRate.value = v.rate ?? 1
      source = sample
    }
    const level = this.ctx.createGain()
    const attack = v.attack ?? 0.004
    level.gain.setValueAtTime(0, at)
    level.gain.linearRampToValueAtTime(gain, at + attack)
    if (typeof sound === 'number' || sound === 'noise') {
      level.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    } else {
      level.gain.setValueAtTime(gain, at + duration * 0.78)
      level.gain.linearRampToValueAtTime(0, at + duration)
    }

    const input = v.filter ? this.band(source, v.filter, v.q ?? 0.76) : source
    input.connect(level)
    this.output(level, this.buses[bus], v.pan ?? 0)
    if ('buffer' in source && sound === 'noise') {
      source.loop = true
      source.start(at, Math.random() * source.buffer!.duration)
    } else {
      source.start(at)
    }
    source.stop(at + duration + 0.005)
  }

  dispose() {
    this.master.disconnect()
    for (const layer of this.persistent) layer.stop()
    this.persistent = []
    this.tables.clear()
    void this.ctx.close().catch(() => {})
  }
}
