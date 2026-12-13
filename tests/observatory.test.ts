import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/core/types'
import { makePlan } from '../src/world/plan'
import { Kit } from '../src/render/kit'
import { bells, belfries, rotunda } from '../src/render/heights'

class RingProbe extends Kit {
  collars: number[][] = []
  plaques: number[][] = []
  override cyl(...args: Parameters<Kit['cyl']>) {
    const [paint, , x, y, z, radius] = args
    if (paint === 'copper' && radius === 0.329) this.collars.push([x, y, z])
    super.cyl(...args)
  }
  override ring(...args: Parameters<Kit['ring']>) {
    const [paint, , x, y, z, radius] = args
    if (paint === 'copper' && radius === 0.476) this.plaques.push([x, y, z])
    super.ring(...args)
  }
}

test('rotunda trim belongs to real columns and the stair opening stays unobstructed', () => {
  const s = fresh()
  for (const era of [1926, 2126] as const) {
    s.era = era
    const columns = makePlan(s).blocks.filter((b) => b.tag === 'colonnade')
    assert.equal(columns.length, 25)
    const kit = new RingProbe(211)
    rotunda(kit, era === 2126)
    for (const [x, , z] of kit.collars)
      assert.ok(
        columns.some((c) => Math.hypot(x - c.x, z - c.z) < 0.001),
        'unsupported collar at ' + x + ', ' + z,
      )
    assert.equal(kit.collars.length, columns.length * 3)
  }
})

test('bell medallions have a face on both the approach and the return route', () => {
  const kit = new RingProbe(173)
  bells(kit, fresh())
  for (const [x, y, z] of belfries) {
    const sides = kit.plaques.filter(([u, v]) => u === x && v > y)
    assert.deepEqual(sides.map((p) => Math.sign(p[2] - z)).sort(), [-1, 1])
  }
})
