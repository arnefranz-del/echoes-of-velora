import { ClockMouse } from '../core/clockwork'
import type { City } from './city'
import type { Kit, Vec } from './kit'

const gilt = 0xf3b348,
  pearl = 0xfcebd1,
  ink = 0x182836
function shell(k: Kit, future: boolean) {
  const enamel = future ? 0x17aeb3 : 0xb92821
  k.shade(0, 0.005, 0, 0.43, 0.65)
  k.blob('plain', enamel, 0, 0.114, 0.025, 0.125, 0.104, 0.172, 14)
  k.blob('plain', gilt, 0, 0.083, 0.02, 0.124, 0.07, 0.177, 14)
  k.rod('plain', enamel, [0, 0.12, -0.069], [0, 0.094, -0.231], 0.103, 0.021, 12)
  k.blob('plain', ink, 0, 0.094, -0.232, 0.023, 0.021, 0.016)
  for (const s of [-1, 1]) {
    k.blob('plain', gilt, 0.089 * s, 0.2, -0.072, 0.065, 0.061, 0.02, 12, 0, -0.31 * s)
    k.blob('plain', pearl, 0.087 * s, 0.198, -0.08, 0.05, 0.047, 0.021, 10, 0, -0.31 * s)
    k.blob('plain', ink, 0.057 * s, 0.144, -0.144, 0.018, 0.018, 0.017)
    k.blob('plain', pearl, 0.057 * s, 0.152, -0.158, 0.006, 0.006, 0.006)
    // The cork and brass wheels are unpainted at the hub.
    for (const z of [-0.084, 0.101]) {
      k.rod('plain', ink, [s * 0.074, 0.041, z], [s * 0.116, 0.041, z], 0.041, 0.041, 14)
      k.rod('plain', gilt, [s * 0.116, 0.041, z], [s * 0.12, 0.041, z], 0.028)
    }
  }
  let a: Vec = [0, 0.105, 0.16]
  for (let i = 1; i <= 12; i++) {
    const u = i / 12,
      b: Vec = [0.06 * Math.sin(6 * u), 0.105 + 0.071 * Math.sin(4 * u), 0.16 + u * 0.264]
    k.rod('plain', gilt, a, b, 0.008)
    a = b
  }
  k.rod('plain', ink, [0, 0.187, 0.064], [0, 0.232, 0.064], 0.032)
}
export function clockwork(city: City, future: boolean) {
  const [mouse] = city.make('clock-mouse', (k) => shell(k, future))
  const [key] = city.make(
    'clock-key',
    (k) => {
      k.rod('plain', gilt, [0, 0, 0], [0, 0.085, 0], 0.013)
      for (const s of [-1, 1]) k.ring('plain', gilt, s * 0.046, 0.084, 0, 0.046, 0.011, 0, 0, 12)
    },
    '',
    true,
  )
  for (const c of [mouse, key]) {
    c.bounds.center.set(0, -0.21, 12)
    c.bounds.radius = 5.1
  }
  const rest = new ClockMouse()
  return (toy = rest, motion = true) => {
    const bump = motion && toy.running ? 0.009 * Math.sin(toy.wheels) : 0
    const root = mouse.root
    root.position.set(toy.x, toy.y + 0.007, toy.z)
    root.rotation.set(bump, toy.yaw, 0, 'YXZ')
    key.root.position.set(0, 0.226, 0.064).applyEuler(root.rotation).add(root.position)
    key.root.rotation.set(bump, toy.yaw + toy.key, 0, 'YXZ')
  }
}
