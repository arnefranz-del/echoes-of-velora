/** Original mono sources. One shared table per timbre, generated on first use. */
export type Timbre = 'noise' | 'felt' | 'glass' | 'bronze' | 'tabby' | 'blue' | 'purr'
const sampleRate = 32_000
const tau = Math.PI * 2

// Ratios, amplitudes and decay times of the vibrating modes at middle C.
// Slightly detuned pairs beat against one another as a note dies away.
const modes = {
  felt: [
    [1, 0.44, 0.98],
    [1.004, 0.22, 0.68],
    [2.002, 0.24, 0.47],
    [2.008, 0.091, 0.39],
    [3.011, 0.133, 0.25],
    [4.027, 0.069, 0.13],
    [5.06, 0.052, 0.085],
    [6.097, 0.034, 0.16],
    [7.166, 0.012, 0.29],
  ],
  glass: [
    [1, 0.44, 0.96],
    [0.997, 0.21, 1.26],
    [2.004, 0.14, 0.94],
    [3.026, 0.067, 0.67],
    [4.011, 0.043, 0.83],
    [5.32, 0.024, 0.19],
    [6.99, 0.016, 0.32],
  ],
  bronze: [
    [1, 0.42, 0.65],
    [0.502, 0.22, 0.71],
    [1.19, 0.13, 0.57],
    [1.498, 0.12, 0.48],
    [2.012, 0.24, 0.26],
    [2.69, 0.13, 0.14],
    [3.97, 0.057, 0.093],
    [5.41, 0.05, 0.06],
  ],
} as const

function struck(out: Float32Array, kind: keyof typeof modes, noise: () => number) {
  // Damped oscillator recurrence. No inner-loop sin/exp and no worklet needed.
  for (const [ratio, weight, decay] of modes[kind]) {
    const w = (tau * 261.626 * ratio) / sampleRate
    const radius = Math.exp(-1 / (decay * sampleRate))
    const a = 2 * radius * Math.cos(w)
    const b = radius * radius
    let x = 0,
      y = -weight * Math.sin(w)
    const end = Math.min(out.length, Math.ceil(8 * decay * sampleRate))
    for (let i = 0; i < end; i++) {
      const next = a * x - b * y
      y = x
      x = next
      out[i] += x
    }
  }
  if (kind === 'felt') {
    // The muted mechanical sound of a cloth-covered hammer moving the key.
    let felt = 0
    for (let i = 0; i < 2710; i++) {
      felt = 0.86 * felt + 0.14 * noise()
      out[i] += 0.32 * felt * Math.exp(-i / 550)
    }
  }
  // Soften the glass bow. Keep the hammer attack on the other instruments.
  for (let i = 0; i < out.length; i++) {
    out[i] *= Math.min(1, i / (kind === 'glass' ? 3500 : 90), (out.length - 1 - i) / 1600)
  }
}

function resonator(width: number, rate = sampleRate) {
  const r = Math.exp((-Math.PI * width) / rate)
  let a = 0,
    b = 0
  let last = 0,
    feed = 0,
    feedback = 0
  return (input: number, frequency: number) => {
    if (frequency !== last) {
      last = frequency
      const theta = (tau * frequency) / rate
      feed = (1 - r) * Math.sin(theta)
      feedback = 2 * r * Math.cos(theta)
    }
    const y = input * feed + feedback * a - r * r * b
    b = a
    a = y
    return y
  }
}

function soft(x: number) {
  const y = Math.max(0, Math.min(1, x))
  return y * y * (3 - 2 * y)
}

function mew(out: Float32Array, blue: boolean, noise: () => number) {
  // A pulse train excites three moving vocal-tract resonances. Mouth opening
  // and pitch evolve independently, from closed 'm' through 'ee-ah' to 'ow'.
  const chest = resonator(360),
    mouth = resonator(470),
    nose = resonator(730)
  let phase = 0,
    drift = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / sampleRate
    const u = i / out.length
    const open = soft((u - 0.058) / 0.32) * (1 - soft((u - 0.51) / 0.35))
    const round = soft((u - 0.28) / 0.45)
    const lift = soft(u / (blue ? 0.4 : 0.29))
    const fall = soft((u - 0.34) / 0.6)
    drift = 0.974 * drift + noise() * 0.54
    const vibrato = Math.sin(t * tau * 15 + Math.sin(t * tau * 6))
    const pitch =
      (blue ? 308 + 162 * lift - 204 * fall : 422 + 238 * lift - 285 * fall) +
      drift * 2 +
      7 * vibrato +
      11 * Math.sin(24 * t)
    phase = (phase + pitch / sampleRate) % 1
    const pulse =
      phase < 0.42
        ? Math.sin((Math.PI * phase) / 0.42)
        : phase < 0.57
          ? -2.8 * Math.sin((Math.PI * (phase - 0.42)) / 0.15)
          : 0
    const excitation = pulse * (1 + drift * 0.03) + noise() * (0.13 + 0.15 * (1 - open))
    const scale = blue ? 0.85 : 1
    const low = chest(excitation, Math.round(scale * (585 + 565 * open)))
    const middle = mouth(excitation, Math.round(scale * (3070 - 1570 * round)))
    const high = nose(excitation, Math.round(scale * (4430 - 860 * round)))
    const vowel = low * 0.91 + (middle * 0.63 + high * 0.45) * (0.22 + 0.78 * open)
    out[i] =
      Math.tanh(vowel * 1.55) *
      soft(u / 0.115) *
      (0.5 + 0.5 * open) *
      (1 - soft((u - 0.59) / 0.41)) *
      (0.94 + 0.06 * vibrato)
  }
}

function purr(out: Float32Array, noise: () => number, rate: number) {
  const low = resonator(68, rate),
    high = resonator(152, rate),
    breathNoise = resonator(385, rate)
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    const breath = Math.sin(tau * t * 0.46)
    phase += (25.5 + 2.2 * breath + 0.6 * Math.sin(13 * t)) / rate
    const flutter = 0.5 + 0.5 * Math.sin(tau * phase)
    const trill = flutter * flutter * flutter * flutter
    const air = (noise() * 0.72 + 0.52) * (0.2 + trill) * (0.22 + 0.78 * Math.abs(breath))
    out[i] =
      Math.tanh(low(air, 104) * 3.2 + high(air, 246) * 1.5 + breathNoise(air, 715) * 0.46) *
      Math.min(1, t * 9, (out.length - i - 1) / (0.23 * rate))
  }
}

export function synthesize(context: BaseAudioContext, kind: Timbre) {
  const seconds = { noise: 6.79, felt: 4.9, glass: 5.4, bronze: 4.5, tabby: 0.61, blue: 0.76, purr: 3.3 }
  const rate = kind === 'purr' ? 12_000 : sampleRate
  const buffer = context.createBuffer(1, Math.ceil(rate * seconds[kind]), rate)
  const out = buffer.getChannelData(0)
  let seed = 0x56454c
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  switch (kind) {
    case 'noise':
      for (let i = 0; i < out.length; i++) out[i] = noise()
      break
    case 'tabby':
    case 'blue':
      mew(out, kind === 'blue', noise)
      break
    case 'purr':
      purr(out, noise, rate)
      break
    default:
      struck(out, kind, noise)
  }
  return buffer
}
