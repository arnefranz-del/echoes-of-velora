import type { City } from './city'
import type { Kit, Vec } from './kit'
import { clamp, type Position } from '../core/types'
import { flightTime, letters } from '../world/letters'

/** One folded sheet. The central pleat sits on the stone and catches a
 * shadow. A contrasting tip makes the direction clear from either side. */
function fold(k: Kit, tint: number) {
  function sheet(color: number, a: Vec, b: Vec, c: Vec) {
    k.tri('plain', color, a, b, c)
    k.tri('plain', color, a, c, b)
  }
  const point: Vec = [0, 0.04, -0.312]
  for (const s of [-1, 1]) {
    const center: Vec = [s * 0.026, 0.104, 0.211]
    const wing: Vec = [s * 0.297, 0.165, 0.232]
    const rim: Vec = [s * 0.235, 0.139, 0.118]
    const mid: Vec = [s * 0.019, 0.091, 0.102]
    sheet(0xfaf1d5, point, [0, 0.007, 0.196], center)
    sheet(tint, point, mid, rim)
    sheet(0xffebc3, mid, rim, center)
    sheet(0xffebc3, rim, wing, center)
    sheet(tint, wing, [s * 0.253, 0.162, 0.143], rim)
  }
}
export function airmail(city: City, future: boolean) {
  const sheets = letters.map((letter, i) => {
    const root = city.mount(
      letter.id,
      (k) => fold(k, future ? 0x138dbb : 0xe8351a),
      [letter.x, letter.y + 0.013, letter.z],
      4.9,
    )
    const yaw = letter.x > 0 ? -0.43 : 0.43
    root.rotation.set(0, yaw, 0, 'YXZ')
    return { letter, root, yaw, sign: i % 2 === 0 ? 1 : -1 }
  })
  let last = ''
  return (flight?: { id: string; age: number }, motion = true) => {
    if (!last && !flight) return
    let airborne: Position | undefined
    for (const { letter, root, yaw, sign } of sheets) {
      const active = flight?.id === letter.id && motion
      if (!active && letter.id !== last) continue
      const u = active ? clamp((flight.age - 0.18) / (flightTime - 0.18), 0, 1) : 0
      // Catch the updraft in one banked turn, then coast back to the mark.
      const a = 2 * Math.PI * u,
        lift = Math.sin(u * Math.PI)
      const dx = 1.36 * (1 - Math.cos(a)) * sign,
        dz = -2.08 * Math.sin(a)
      const angle = Math.atan2(-1.36 * sign * Math.sin(a), 2.08 * Math.cos(a))
      root.position.set(
        letter.x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
        letter.y + 0.013 + 1.71 * lift * (1.45 - 0.9 * u),
        letter.z + dz * Math.cos(yaw) - dx * Math.sin(yaw),
      )
      if (active) airborne = root.position
      root.rotation.set(
        0.54 * Math.sin(2 * a) * Math.min(1, lift * 4),
        yaw + angle,
        -sign * 0.56 * lift,
        'YXZ',
      )
    }
    last = motion && flight ? flight.id : ''
    return airborne
  }
}
