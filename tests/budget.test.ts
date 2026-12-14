import { strict as assert } from 'node:assert'
import test from 'node:test'
import { graphicsHint } from '../src/ui/graphics'
import { FrameBudget, PlayRate, preset } from '../src/render/budget'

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

test('The automatic preset distinguishes steady 30 Hz from a stuttering 30 fps average', () => {
  const b = new FrameBudget()
  b.configure('medium', true)
  for (let i = 0; i < 240; i++) assert.equal(b.observe(1 / 30), false)
  for (let i = 0; i < 180; i++) b.observe(i % 2 ? 1 / 60 : 3 / 60)
  assert.equal(b.reduction, 1)
  assert.equal(b.ratio(1920, 1080, 1), Math.sqrt(1036800 / (1920 * 1080)))
  b.photo(true)
  assert.ok(b.ratio(1920, 1080, 1) > 0.9)
})
test('High supports real Full HD in the browser without forcing it on a small screen', () => {
  const b = new FrameBudget()
  b.configure('high', false)
  assert.equal(b.ratio(1920, 1080, 1), 1)
  assert.equal(b.ratio(960, 540, 2), 2)
  assert.equal(b.ratio(1280, 720, 1), 1)
  assert.ok(b.ratio(3840, 2160, 1) < 1)
})

test('The settings sample counts real play frames and includes the full cost of a long stall', () => {
  const meter = new PlayRate()
  for (let i = 0; i < 199; i++) meter.frame(20)
  assert.equal(meter.fps, undefined)
  meter.frame(20)
  assert.equal(meter.fps, 50)
  for (let i = 0; i < 149; i++) meter.frame(20)
  assert.equal(meter.fps, 50)
  meter.frame(1020)
  assert.equal(meter.fps, 37.5)
  meter.reset()
  for (const ms of [0, NaN, -2, Infinity, 3900]) meter.frame(ms)
  assert.equal(meter.fps, undefined)
  meter.frame(1100)
  assert.equal(meter.fps, 0.4)
})

test('The pause menu gives one relevant suggestion only after a slow sample', () => {
  assert.match(graphicsHint('high', false)[0], /Spiegelungen/)
  assert.match(graphicsHint('high', false, 28)[1], /reflections/)
  assert.match(graphicsHint('high', false, 16)[0], /Automatisch/)
  assert.match(graphicsHint('medium', false, 3)[1], /Low/)
  assert.match(graphicsHint('auto', false, 16)[0], /Sparsam/)
  // On coarse screens Auto already starts at Low and can go even lower.
  assert.match(graphicsHint('auto', true, 16)[0], /Grafikbeschleunigung/)
  assert.match(graphicsHint('low', false, 9)[1], /graphics acceleration/)
  assert.doesNotMatch(graphicsHint('low', true, 35)[1], /acceleration/)
})
