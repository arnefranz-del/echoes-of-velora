import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { carrying, fresh, type Save } from '../src/core/types'
import { interactions, interact } from '../src/core/story'
import { optical, grove } from '../src/render/glasshouse'
import { Kit } from '../src/render/kit'

// Measure the triangles sent to the real material batch. A story flag alone
// cannot tell us whether the stone is hidden inside the masonry or drawn twice.
class GlassProbe extends Kit {
  gem = new Box3()
  feathers = new Box3()
  override tri(...args: Parameters<Kit['tri']>) {
    super.tri(...args)
    const [paint, , a, b, c] = args
    for (const [x, y, z] of [a, b, c]) {
      if (paint === 'frost') this.gem.expandByPoint(new Vector3(x, y, z))
      if (paint === 'fabric' && Math.abs(x + 4.32) < 0.62 && Math.abs(z + 74.7) < 1.1)
        this.feathers.expandByPoint(new Vector3(x, y, z))
    }
  }
}
function draw(save: Save) {
  const recorder = new GlassProbe(42)
  optical(recorder, save)
  return recorder.gem
}
function act(save: Save, ...names: string[]) {
  for (const name of names) {
    const target = interactions(save).find((t) => t.id === name)
    assert.ok(target, name)
    assert.ok(interact(save, name, target))
  }
}

test('The visible prism moves from glasshouse to feathers to lens, with no loose copy while carried', () => {
  const s = fresh()
  act(
    s,
    'well',
    'gap',
    'well',
    'seed',
    'water',
    'well',
    'mark',
    'cistern',
    'west',
    'west',
    'east',
    'east',
    'cistern',
    'glasshouse',
  )
  assert.ok(draw(s).containsPoint(new Vector3(36, 4.413, -78.02)))
  act(s, 'prism')
  assert.ok(carrying(s) && draw(s).isEmpty())
  act(s, 'cached')
  const cached = draw(s)
  assert.ok(!carrying(s) && !cached.isEmpty())
  assert.ok(cached.min.z > -74.7 + 0.716, 'The back of the crystal must clear the brickwork')
  assert.ok(
    cached.min.y > 1.64 + 0.731 && cached.max.y < 1.64 + 1.152,
    'The prism must fit between the ledges',
  )
  for (const future of [false, true]) {
    const kit = new GlassProbe(42)
    grove(kit, future)
    const f = kit.feathers
    assert.equal(kit.lodLevel, 0)
    assert.ok(f.min.x < cached.min.x && f.max.x > cached.max.x, 'Feathers on both sides')
    assert.ok(f.max.y > cached.min.y && f.min.y < cached.max.y)
  }
  act(s, 'nest')
  assert.deepEqual(draw(s), cached)
  act(s, 'retrieved')
  assert.ok(carrying(s) && draw(s).isEmpty())
  act(s, 'light')
  const installed = draw(s)
  assert.ok(!carrying(s) && installed.containsPoint(new Vector3(4.61, 5.4, -86.15)))
  assert.ok(!installed.intersectsBox(cached))
  act(s, 'nest')
  assert.deepEqual(draw(s), cached, 'The earlier nest keeps its history')
})
