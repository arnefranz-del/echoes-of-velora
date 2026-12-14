import { strict as assert } from 'node:assert'
import test from 'node:test'
import { FrameBudget, preset } from '../src/render/budget'

test('Automatic rendering starts with the lighter mobile preset and leaves fixed presets alone', () => {
  assert.equal(preset('auto', true), 'low')
  assert.equal(preset('auto', false), 'medium')
  for (const [q, expected] of [
    ['low', 750000],
    ['medium', 1728000],
    ['high', 3840000],
  ] as const) {
    assert.equal(preset(q, true), q)
    const b = new FrameBudget()
    b.configure(q, false)
    for (let i = 0; i < 600; i++) assert.equal(b.observe(0.06), false)
    assert.equal(b.pixels, expected)
    assert.equal(b.level, 0)
  }
})

test('Ignore a single hitch, reduce sustained load, hold near 30 Hz, then restore detail cautiously', () => {
  const b = new FrameBudget()
  b.configure('medium', true)
  const initial = b.pixels
  const feed = (fps: number, seconds: number) => {
    let changes = 0
    for (let i = 0; i < fps * seconds; i++) if (b.observe(1 / fps)) changes++
    return changes
  }
  feed(60, 2)
  b.observe(0.2)
  assert.equal(feed(60, 2), 0)
  assert.equal(b.pixels, initial)
  assert.equal(feed(20, 9), 2)
  assert.ok(b.pixels < initial)
  const reduced = b.pixels
  assert.ok(b.shadowInterval(false) > b.shadowInterval(true))
  assert.equal(b.photo(true), true)
  assert.equal(b.reduction, 0)
  assert.equal(b.pixels, 1728000)
  assert.equal(feed(60, 18), 0)
  assert.equal(b.photo(false), true)
  assert.equal(b.pixels, reduced)
  assert.equal(b.reduction, 2)
  assert.equal(feed(30, 8), 0)
  assert.equal(feed(60, 2), 0)
  assert.equal(feed(60, 18), 2)
  assert.equal(b.pixels, initial)
  feed(17, 5)
  b.configure('high', false)
  assert.equal(b.pixels, 3840000)
})
