import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

function timeline(kind: string, lang: string) {
  const name = kind + '-' + lang + '.vtt'
  const [signature, ...cues] = readFileSync(new URL('../public/media/' + name, import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n\r?\n/)
  assert.equal(signature, 'WEBVTT')
  let last = 0
  return cues.map((cue) => {
    const [times, words, ...extra] = cue.split(/\r?\n/)
    const [from, to] = times.split(' --> ').map((s) => {
      assert.match(s, /^00:00:\d{2}\.\d{3}$/)
      return Number(s.slice(6))
    })
    const hint = name + ' ' + words
    assert.ok(from >= last && to > from && to <= 41.2, hint)
    assert.equal(extra.length, 0, hint)
    assert.ok(words.trim() && words.length <= 42, hint)
    assert.ok(to - from >= 1 && words.length / (to - from) <= 17, hint)
    last = to
    return [from, to]
  })
}

test('Both editions of the letter and sound captions fit the cut and leave time to read', () => {
  for (const [kind, count] of [
    ['letter', 8],
    ['sound', 17],
  ] as const) {
    const times = timeline(kind, 'de')
    assert.equal(times.length, count)
    assert.deepEqual(timeline(kind, 'en'), times)
  }
})
