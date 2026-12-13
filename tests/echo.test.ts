import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/core/session'
import { fresh, at, type Era } from '../src/core/types'
import { still } from '../src/core/motion'
function scene(era: Era = 1926, z = -6.1) {
  const heard: string[] = []
  const g = new Session({ ...fresh(), place: at(0, 0.36, z), era, visited: ['well'] }, (e) => {
    if (e.kind === 'sound') heard.push(e.cue)
  })
  const time = (seconds: number, forward = 0) => {
    for (let n = 0; n < Math.round(60 * seconds); n++)
      g.advance(1 / 60, { ...still(), forward, run: true }, true)
  }
  return { g, time, heard }
}
for (const era of [1926, 2126] as const) {
  test(era + ' meow at a basin receives a single delayed reply with visible feedback', () => {
    const { g, time, heard } = scene(era)
    const before = structuredClone(g.state)
    g.do('meow')
    time(0.7)
    assert.deepEqual(heard, ['meow'])
    assert.equal(g.answer, 0)
    time(0.33)
    assert.equal(heard[1], 'reply')
    assert.ok(g.answer > 0)
    g.do('meow')
    time(1.46)
    assert.equal(g.answer, 0)
    assert.equal(heard.filter((c) => c === 'reply').length, 1)
    assert.deepEqual(g.state, before)
  })
}
test('Crossing, leaving or returning to safety cancels a call in flight', () => {
  for (const exit of ['shift', 'run', 'recover']) {
    const { g, time, heard } = scene()
    g.do('meow')
    if (exit === 'shift') g.do('interact')
    if (exit === 'recover') g.do('reset')
    time(2, exit === 'run' ? -1 : 0)
    assert.equal(g.answer, 0)
    assert.ok(!heard.includes('reply'))
  }
  const far = scene(1926, -2.16)
  far.g.do('meow')
  far.time(1.23)
  assert.ok(!far.heard.includes('reply'))
})
