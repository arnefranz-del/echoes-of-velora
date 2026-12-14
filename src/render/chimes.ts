import type { City } from './city'
import { brass, ink } from './architecture'
import { clamp } from '../core/types'

/** One movement for each audible note. Successive gusts run through the
 * pipes in reverse in the later year. Their weight hangs below one shared bar. */
export function windChimes(city: City, future: boolean) {
  const hanging = Array.from({ length: 6 }, (_, i) => {
    return city.mount(
      'chime-' + i,
      (k) => {
        if (i === 5) {
          k.rod('plain', ink, [0, 0, 0], [0, -2.16, -0.307], 0.008)
          k.ring('plain', brass, 0, -2.218, -0.307, 0.08, 0.014, 0)
          k.box('plain', 0xc03827, 0, -2.393, -0.301, 0.107, 0.261, 0.016, 0.06, -0.25)
          for (const s of [-1, 1])
            k.rod('plain', 0xf3b65b, [s * 0.041, -2.263, -0.31], [s * 0.041, -2.523, -0.29], 0.004)
          return
        }
        const h = 0.68 - i * 0.085,
          y = -0.79 + i * 0.03
        const color = i % 2 ? 0xb9dada : future ? 0x7ccbc4 : brass
        k.rod('plain', ink, [0, 0, 0], [0, y, 0], 0.009, 0.007, 4)
        k.cyl('plain', color, 0, y - h * 0.5, 0, 0.057, h, 0.057, 12)
        for (const band of [y - 0.056, y - h + 0.032])
          k.ring('plain', brass, 0, band, 0, 0.057, 0.009, -Math.PI / 2, 0, 14)
        k.cyl('plain', ink, 0, y - h - 0.002, 0, 0.044, 0.005, 0.044, 9)
        k.rod('plain', ink, [0, y - h, 0], [0, y - h - 0.119, 0], 0.006)
        k.blob('plain', brass, 0, y - h - 0.125, 0, 0.045, 0.071, 0.044)
      },
      [i === 5 ? -23.391 : -23.95 + i * 0.28, 4.114, -2.64],
      2.7,
    )
  })
  return (age: number, time: number, motion: boolean) => {
    for (let i = 0; i < 6; i++) {
      const o = hanging[i],
        tag = i === 5
      const t = clamp(age - (tag ? 0.12 : 0.219 + (future ? 4 - i : i) * 0.094), 0, 3.37)
      const reach = t >= 3.37 || !motion ? 0 : Math.exp(-t * (tag ? 1.98 : 1.55))
      const rock = Math.sin(t * (tag ? 7.2 : 4.54 + 0.24 * i))
      o.rotation.x = reach * rock * (tag ? -0.228 : i % 2 ? 0.235 : -0.128)
      o.rotation.z =
        (motion ? 0.013 * Math.sin(1.81 * time - i * 0.43) : 0) +
        (future ? -1 : 1) * reach * rock * (tag ? 0.057 : 0.117)
    }
  }
}
