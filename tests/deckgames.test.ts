import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session, tick } from '../src/core/session'
import { still } from '../src/core/motion'
import { at, fresh, flags, type Save } from '../src/core/types'
import { ClockMouse } from '../src/core/clockwork'
import { interact } from '../src/core/story'
import { flightTime, letters } from '../src/world/letters'
import { blocked, floor, safe } from '../src/world/plan'

const run = (s: Session, seconds: number) => {
  for (let i = 0; i < seconds / tick; i++) s.advance(tick, still(), true)
}

test('Both new camera holds last through the visible change but release as soon as the player walks away', () => {
  const game = new Session(fresh(), () => {})
  game.motion.warp(at(1.34, 0.36, -10.51))
  assert.equal(game.selected?.id, 'seed')
  game.do('interact')
  assert.equal(Boolean(game.selected), false)
  run(game, 1)
  assert.equal(game.interest?.id, 'seed')
  run(game, 0.37)
  assert.equal(Boolean(game.interest), false)
  game.motion.warp(at(4.37, 0.36, -10.17))
  game.do('interact')
  run(game, 1.71)
  assert.equal(game.interest?.id, 'water')
  game.motion.warp(at(3.21, 0.36, -9.41))
  run(game, 0.07)
  assert.equal(game.interest, undefined)
})

for (const era of [1926, 2126] as const) {
  test(
    'Every paper plane launches from a solid roof in ' + era + ' and comes back without changing a flag',
    () => {
      const s: Save = { ...fresh(), era, flags: [...flags] }
      const game = new Session(s, () => {})
      assert.equal(new Set(letters.map((x) => x.id)).size, letters.length)
      for (const letter of letters) {
        const spot = at(letter.x, letter.y, letter.z + 0.69)
        assert.ok(safe(game.plan, letter), letter.id)
        assert.ok(safe(game.plan, spot), letter.id)
        game.motion.warp(spot)
        assert.equal(game.selected?.id, letter.id)
        game.do('interact')
        assert.deepEqual(game.message, era === 2126 ? letter.future : letter.past)
        assert.equal(game.flight?.id, letter.id)
        run(game, flightTime - 0.7)
        assert.equal(Boolean(game.selected), false)
        game.do('interact')
        run(game, 0.74)
        assert.equal(game.flight, undefined)
        assert.equal(game.selected?.id, letter.id)
        assert.equal(interact(game.state, letter.id, at(letter.x + 3, letter.y, letter.z)), undefined)
      }
      assert.deepEqual(game.state.flags, flags)
      assert.deepEqual(game.state.found, [])
    },
  )
  test(
    'Clockwork mouse winds up under the paw, stays on the terrace and can be caught again in ' + era,
    () => {
      const sounds: string[] = []
      const game = new Session({ ...fresh(), era }, (e) => {
        if (e.kind === 'sound') sounds.push(e.cue)
      })
      const toy = game.mouse
      game.motion.warp(at(0, -0.42, 11.74))
      assert.equal(game.selected, toy)
      game.do('interact')
      const origin = toy.x
      run(game, 0.43)
      assert.equal(toy.x, origin)
      assert.ok(toy.key > 0)
      assert.equal(game.selected, undefined)
      run(game, 0.96)
      assert.ok(toy.running && toy.x < -1.8)
      game.motion.warp(at(-4.3, -0.42, 12.32))
      run(game, 1.15)
      assert.ok(!toy.running)
      assert.ok(sounds.includes('purr') && sounds.includes('windup'))
      assert.equal(game.selected, toy)
      game.do('interact')
      assert.ok(toy.running)
      game.motion.warp(at(0, 0, 5))
      for (let i = 0; i < 1200; i++) {
        run(game, tick)
        // The continuous porch is made of three tiles. Check actual
        // support, including the seams where checkpoint insets do not apply.
        assert.equal(floor(game.plan, toy.x, toy.z, toy.y + 0.01).y, toy.y)
        assert.ok(!blocked(game.plan, toy, 0.135, 0.34))
      }
      assert.ok(!toy.running)
      assert.equal(game.state.flags.length, 0)
      game.state.era = era === 1926 ? 2126 : 1926
      assert.deepEqual(game.mouse, new ClockMouse())
    },
  )
}
