import { radius, onRug } from '../core/yarn'
import { shelf, type Spool } from '../core/spools'
import type { City } from './city'
import type { Kit } from './kit'

// Turned beech end caps and a label on each spindle. The loose thread,
// seam and eccentric maker's mark show which way the bobbin is spinning.
function spool(k: Kit, i: number) {
  const thread = [0x198b8e, 0xc2462d, 0xdd923d][i]
  const peg = (z: number, r: number, length: number, color: number) =>
    k.rod('plain', color, [0, 0, z - length / 2], [0, 0, z + length / 2], r, r, 20)
  peg(0, 0.083, 0.183, thread)
  for (let j = -7; j <= 7; j++)
    k.ring('plain', k.tint(thread, j % 3 ? 1.16 : 0.89), 0, 0, j * 0.0114, 0.084, 0.0061, 0, 0, 14)
  k.rod('plain', k.tint(thread, 1.23), [0.089, -0.024, -0.09], [0.084, 0.018, 0.084], 0.005)
  for (const sign of [-1, 1]) {
    peg(sign * 0.097, radius, 0.022, 0xce955c)
    peg(sign * 0.109, 0.083, 0.004, 0xffdda3)
    k.ring('plain', 0x7d4927, 0, 0, sign * 0.111, 0.065, 0.0032, 0, 0, 16)
    peg(sign * 0.112, 0.023, 0.003, 0x452a21)
    k.rod('plain', thread, [0, 0.042, sign * 0.11], [0, 0.042, sign * 0.115], 0.014)
  }
}

export function spindles(city: City) {
  const reels = shelf.map((z, i) => {
    const [chunk] = city.make('bobbin-' + i, (k) => spool(k, i), '', true)
    chunk.bounds.center.set(1, 0.23, z)
    chunk.bounds.radius = 5
    return chunk.root
  })
  return (objects?: readonly Spool[]) => {
    for (let i = 0; i < reels.length; i++) {
      const o = objects?.[i],
        model = reels[i]
      const x = o?.x ?? 2.847,
        z = o?.z ?? shelf[i]
      const rug = o && onRug(o) ? 0.019 : 0
      model.position.set(x, radius + (o?.y ?? 0.173) + rug, z)
      model.rotation.set((o?.tip ?? 0) - Math.PI / 2, o?.yaw ?? 0, -(o?.roll ?? 0), 'YXZ')
    }
  }
}
