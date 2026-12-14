import { grown, living, type Save, type Surface } from '../core/types'
import type { Plan } from './plan'

/** Outside edges of the lower roofs, in metres. Adjacent runs share the
 * same seam. The canvas is stretched over a frame strong enough for paws. */
export function addDetours(plan: Plan, s: Save) {
  function run(
    id: string,
    left: number,
    right: number,
    near: number,
    far: number,
    level: number,
    surface: Surface = 'wood',
    end = level,
  ) {
    plan.decks.push({
      id: 'detour-' + id,
      kind: id === 'catflap' ? 'sill' : id === 'sunporch' ? 'floor' : end === level ? 'terrace' : 'ramp',
      surface,
      x: (left + right) / 2,
      z: (near + far) / 2,
      y: (level + end) / 2,
      w: right - left,
      d: far - near,
      riseX: 0,
      riseZ: end - level,
    })
  }

  // A continuous way around the workshop. The ramps meet the *sides* of
  // the existing spar and washing line, leaving no tunnel under either.
  for (const west of [true, false]) {
    const name = west ? 'west' : 'east'
    const l = west ? -9.48 : 7,
      r = west ? -7 : 9.48
    const a = west ? -7.43 : -9.32,
      b = west ? -6.17 : -8.36
    const crown = west ? 0.55 : 0.47
    run(name + '-awning', l, r, -13, a - 2, -0.42)
    run(name + '-rise', l, r, a - 2, a, -0.42, 'wood', crown)
    run(name + '-fall', l, r, b, b + 2, crown, 'wood', -0.42)
    run(name + '-shade', l, r, b + 2, 0, -0.42)
    run(name + '-corner', west ? -9.48 : 4.12, west ? -4.12 : 9.48, 0, 2.34, -0.42, 'metal')
    run(name + '-walk', west ? -6.92 : 4.12, west ? -4.12 : 6.92, 2.34, 10.18, -0.42)
    run(name + '-porch', west ? -6.92 : 0.68, west ? -0.68 : 6.92, 10.18, 13.66, -0.42, 'stone')
  }
  run('sunporch', -0.68, 0.68, 10.74, 13.66, -0.42, 'stone')
  run('catflap', -0.68, 0.68, 10, 10.74, -0.21)
  // Two short hops via the cloth or one long leap across it. Each of the
  // two flanking roofs also has a route home via the original high walks.
  run('study', 10.55, 13.5, -7.32, -1.18, 0.13, 'metal')
  run('cooper', -13.5, -10.55, -12.56, -8.44, 0.51)
  run('west-valance', -9.48, -3.84, -14.8, -13, -0.42)
  run('east-valance', 1.35, 9.48, -14.8, -13, -0.42)
  if (!living(s) || !grown(s)) run('valance', -1.36, 1.35, -14.8, -13, -0.42)

  // A café below the covered market and the overhanging flower stall on
  // the other side. The step at the counter leads up to the ticket booth.
  run('flowers', -9.43, -7, -35, -27.58, -0.4)
  run('tea-shade', 7, 9.48, -29.79, -21.2, -0.4)
  run('tea', 9.48, 12.36, -29.24, -23.77, 0.02, 'stone')
  run('counter', 12.36, 14, -29.24, -26, 0.84)

  // Look back at the approach from beside the canal. Both halves of the
  // water crossing retain a wide expanse of open water between them.
  run('wharf', 5.42, 8, -52, -38, 0.87)
  run('boatyard', 0.38, 5.42, -49.6, -42, 0.87, 'stone')
  run('orangery', 4, 11, -71.96, -64, 0.88, 'leaf')
  run('lens', -0.67, 2, -89, -81, 2.76, 'metal')
  run('lantern', -5.48, -0.67, -87.3, -82, 2.11, 'stone')

  // The paths sit below the bell walks. Neither approaches the locked
  // rotunda. Dropping from the west bell takes the low route to the spire.
  run('west-chime', -3.34, -1, -108.21, -97, 4.76, 'metal')
  run('dial', -7, -3.34, -107.42, -101, 5.08, 'stone')
  run('east-chime', 15, 17.6, -108.21, -98.52, 4.76, 'metal')
  run('peal', 17.6, 19.3, -107.87, -101.33, 5.54, 'stone')
  run('keys', 19.3, 21, -107.87, -103, 6.42, 'metal')

  // Give the solid furniture the same footprint and upper surface as the
  // model. Short casks, the reading desk and the stone troughs are perches.
  const prop = (tag: string, x: number, y: number, z: number, w: number, d: number, h: number) =>
    plan.blocks.push({ tag: 'detour-' + tag, x, y, z, w, d, h })
  prop('desk', 12.02, 0.13, -1.78, 1.91, 0.76, 0.64)
  prop('cask', -12.79, 0.51, -11.9, 0.84, 0.84, 0.99)
  prop('cask', -11.88, 0.51, -11.96, 0.7, 0.7, 0.78)
  prop('cask', 1.18, 0.87, -48.71, 0.89, 0.89, 1.07)
  prop('cask', 2.04, 0.87, -48.88, 0.69, 0.69, 0.8)
  prop('bitts', 1.43, 0.87, -43, 0.94, 0.55, 0.49)
  prop('table', 11.1, 0.02, -24.44, 1.32, 0.81, 0.61)
  prop('pot', 10.83, 0.63, -24.45, 0.33, 0.27, 0.24)
  for (const sign of [-1, 1]) {
    prop('trough', sign * 4.12, -0.42, 13.28, 2.42, 0.56, 0.41)
    prop('trough', 7.5 + sign * 1.84, 0.88, -64.64, 2.43, 0.75, 0.41)
  }
}
