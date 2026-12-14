import { rgb, smooth } from './sculpt'

/** Pattern coordinates are in the undeformed coat so stripes follow the skin. */
export function palette(tabby: boolean) {
  const cream = rgb(tabby ? 0xeacdb1 : 0x757983)
  const base = rgb(tabby ? 0x784c2c : 0x60626b)
  const dark = rgb(tabby ? 0x251810 : 0x3c3b42)
  const light = rgb(tabby ? 0xa7774c : 0x797982)
  const boot = rgb(tabby ? 0x975e36 : 0x52545b)
  const stripe = (phase: number, width = 0.32) =>
    smooth(width + 0.23, width - 0.17, Math.abs(Math.sin(phase)))
  const band = (phase: number) => smooth(-0.02, 0.52, Math.cos(phase))
  const wave = (a: number, b: number) =>
    Math.sin(95 * a + 4 * Math.sin(52 * b)) * 0.04 + Math.cos(130 * b - 19 * a) * 0.06

  return {
    cream,
    base,
    dark,
    light,
    boot,
    tabby,
    band,
    stripe,
    wave,
    body(z: number, y: number, x: number) {
      // y and x are normalized cross-section coordinates.
      const flank = 1 - Math.abs(y)
      const n = wave(z, 0.14 * y)
      const arch =
        z * 58 + 2.7 * y * y + 2.8 * y * Math.sin(z * 12) + n * 2 + 0.45 * Math.sin(32 * z) + x * 0.46
      const ribs = stripe(arch, 0.29 + 0.2 * y)
      const spine = smooth(0.82, 0.99, y)
      const ink = Math.max(ribs * smooth(-0.62, 0.24, y + n * 0.8), spine * 0.96)
      const bib = smooth(-0.1, -0.28, z) * 0.39
      const white = smooth(-0.49 + bib, -0.94 + bib, y + n)
      const c = base
        .clone()
        .lerp(light, 0.59 * flank + 0.15)
        .lerp(dark, ink * (tabby ? 0.95 : 0.018))
        .lerp(dark, smooth(-0.21, -0.37, z) * 0.12)
        .lerp(cream, white)
      return c.multiplyScalar(0.83 + 0.17 * y + n * (tabby ? 1 : 0.28))
    },
    leg(y: number, z: number, front: boolean, side: number) {
      const n = wave(z, y)
      const cuffs = stripe(y * 81 + z * 13 + side * 0.4 + n, 0.4)
      const smudge = front ? 0.5 : 0.2
      const lightness = smooth(0.25, 0.09, y)
      return base
        .clone()
        .lerp(light, 0.08 + lightness * 0.65)
        .lerp(dark, cuffs * (tabby ? 0.87 : 0.019) * (1 - 0.55 * lightness))
        .lerp(
          tabby && front && side > 0 ? base : boot,
          smooth(0.1 + smudge * 0.03, 0.062, y + n * 0.06 + side * 0.008),
        )
        .multiplyScalar(0.92 + n * (tabby ? 1 : 0.28))
    },
  }
}
export type Palette = ReturnType<typeof palette>
