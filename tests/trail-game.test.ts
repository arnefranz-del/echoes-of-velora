import test from 'node:test'
import assert from 'node:assert/strict'
import { dayKey, dailyRound, score, pin, challengeLink, places } from '../src/site/trail/round'
import { readFileSync } from 'node:fs'

test('UTC changes the trail once per day and shared dates survive a later visit', () => {
  const date = new Date('2026-12-16T23:59:59Z')
  const tomorrow = new Date('2026-12-17T00:00:00Z')
  assert.equal(dayKey(null, date), '2026-12-16')
  assert.equal(dayKey(null, tomorrow), '2026-12-17')
  assert.equal(dayKey('2026-12-16', tomorrow), '2026-12-16')
  for (const bad of [
    '2026-02-29',
    '2026-01-00',
    '2026-12-31',
    '2099-12-01',
    '2026-04-31',
    '@',
    '<b>',
    '2026-12-16+00:00',
    '',
  ])
    assert.equal(dayKey(bad, date), '2026-12-16')
  assert.equal(dayKey('2024-02-29', date), '2024-02-29')
  for (const en of [true, false]) {
    const origin = 'https://velora.invalid'
    const link = challengeLink(origin, en, dayKey(null, date))
    assert.equal(link, origin + (en ? '/en/trail/' : '/spur/') + '?d=2026-12-16')
    const shared = dayKey(new URL(link).searchParams.get('d'), tomorrow)
    assert.deepEqual(dailyRound(shared), dailyRound(dayKey(null, date)))
  }
})
test('Every trail is playable on both views of each district, without a repeated location tomorrow', () => {
  for (const scene of places) {
    for (const suffix of ['', '-1926']) {
      const f = readFileSync('public/media/' + scene.image + suffix + '.webp')
      // The ordinary WebP files are lossy key frames, not animated assets.
      const header = f.indexOf(Buffer.from([0x9d, 1, 0x2a]), 20)
      assert.ok(header > 0 && header < 100)
      assert.equal(f.readUInt16LE(header + 3) & 0x3fff, 1920)
      assert.equal(f.readUInt16LE(header + 5) & 0x3fff, 1080)
    }
  }
  const seen = new Set<string>()
  let previous: ReturnType<typeof dailyRound> | undefined
  for (let d = 0; d < 2730; d++) {
    const r = dailyRound(dayKey(null, new Date(Date.UTC(2026, 11, 16 + d))))
    assert.equal(r.length, 3)
    r.forEach(({ target }, i) => {
      assert.ok(target[0] >= 6 && target[0] <= 94 && target[1] >= 8 && target[1] <= 92)
      if (previous) assert.notDeepEqual(previous[i].target, target)
    })
    previous = r
    seen.add(JSON.stringify(r.map((s) => s.target)))
  }
  assert.equal(seen.size, 2730)
})
test('The score uses the same physical distance along both axes, never the player’s screen size', () => {
  const goal = [50, 50] as const
  assert.equal(score(goal, goal), 100)
  assert.equal(score(goal, [52.5, 50]), 100)
  assert.equal(score(goal, [59, 50]), score(goal, [50, 66]))
  assert.equal(score(goal, [0, 100]), 0)
  assert.deepEqual(pin(-4, 120), [0, 100])
  assert.deepEqual(pin(120, -4), [100, 0])
  for (let x = 0; x <= 100; x += 0.5) {
    const n = score(goal, [x, 50])
    assert.ok(n >= 0 && n <= 100 && Number.isInteger(n))
  }
})
