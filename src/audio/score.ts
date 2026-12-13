import type { District } from '../core/types'
import type { Mixer } from './mixer'

/** One pulse is a half swing of the watchmaker's pendulum.
 * Each tuple is [pulse, MIDI key, velocity]. */
type Phrase = readonly (readonly [number, number, number])[]
type Instrument = 'felt' | 'glass'

// Four notes frame an open fifth. The later voice answers in reverse.
const windowLight: Phrase = [
  [0, 50, 0.58],
  [0.07, 57, 0.33],
  [1, 62, 0.92],
  [2.5, 69, 0.67],
  [3, 66, 0.72],
  [5, 64, 0.62],
  [7, 57, 0.45],
]
const afterRain: Phrase = [
  [0, 55, 0.52],
  [1, 64, 0.57],
  [2, 66, 0.69],
  [3, 69, 0.58],
  [4.5, 74, 0.55],
  [6, 62, 0.54],
  [7.25, 59, 0.48],
]
const gardens: Phrase = [
  [0, 47, 0.54],
  [0.5, 54, 0.39],
  [1.5, 62, 0.7],
  [3.5, 61, 0.52],
  [4, 57, 0.57],
  [5, 55, 0.48],
  [5.5, 59, 0.36],
  [7, 66, 0.59],
]
const summit: Phrase = [
  [0, 52, 0.48],
  [0.5, 59, 0.4],
  [1, 67, 0.65],
  [2.5, 66, 0.67],
  [4, 57, 0.42],
  [5, 62, 0.68],
  [7, 64, 0.49],
  [9, 69, 0.36],
]

function play(mix: Mixer, voice: Instrument, start: number, pulse: number, phrase: Phrase, gain: number) {
  const pan = voice === 'felt' ? -0.24 : 0.24
  for (const [beat, key, velocity] of phrase) {
    const rate = 2 ** ((key - 60) / 12)
    mix.play(voice, 'music', start + beat * pulse, gain * velocity, 5.3, { rate, pan })
  }
}

export function music(mix: Mixer, theme: 'wake' | 'solve' | 'shift' | 'finale' | District, future: boolean) {
  const now = mix.time + 0.018
  const voice = future ? 'glass' : 'felt'
  switch (theme) {
    case 'wake':
      play(mix, voice, now + 0.18, 0.64, future ? afterRain : windowLight, 0.19)
      break
    case 'solve':
      play(
        mix,
        voice,
        now + 0.1,
        0.45,
        [
          [0, 55, 0.6],
          [0.5, 62, 0.85],
          [1, 69, 0.65],
          [2, 66, 0.73],
        ],
        0.205,
      )
      break
    case 'shift':
      play(
        mix,
        future ? 'felt' : 'glass',
        now,
        0.24,
        [
          [0, 62, 0.73],
          [1, 69, 0.54],
        ],
        0.17,
      )
      play(
        mix,
        voice,
        now + 0.36,
        0.34,
        [
          [0, 64, 0.72],
          [1, 69, 0.67],
          [2, 74, 0.46],
        ],
        0.17,
      )
      break
    case 'finale': {
      // The melodies are finally in the same room. Their last note is a unison.
      const beat = 0.71
      const start = now + 0.45
      play(
        mix,
        'glass',
        start,
        beat,
        [
          [0, 38, 0.44],
          [0.12, 45, 0.28],
          [4, 43, 0.37],
          [8, 35, 0.48],
          [12, 43, 0.41],
          [16, 40, 0.43],
          [19, 45, 0.38],
          [22, 38, 0.44],
          [22.08, 45, 0.29],
        ],
        0.146,
      )
      play(mix, 'felt', start, beat, windowLight, 0.21)
      play(mix, 'glass', start + 4 * beat, beat, afterRain, 0.17)
      play(mix, 'felt', start + 8 * beat, beat, gardens, 0.18)
      play(mix, 'glass', start + 13 * beat, beat, summit, 0.16)
      play(
        mix,
        'felt',
        start + 17 * beat,
        beat,
        [
          [0, 55, 0.55],
          [1, 59, 0.5],
          [2, 57, 0.62],
          [3, 61, 0.56],
          [5, 50, 0.58],
          [5.07, 57, 0.43],
          [6, 66, 0.53],
          [8, 62, 0.66],
        ],
        0.2,
      )
      play(
        mix,
        'glass',
        start + 22 * beat,
        beat,
        [
          [0, 74, 0.55],
          [1, 69, 0.5],
          [3, 62, 0.48],
        ],
        0.17,
      )
      break
    }
    default:
      play(mix, voice, now, 0.72, [future ? afterRain : windowLight, gardens, summit][theme], 0.117)
  }
}
