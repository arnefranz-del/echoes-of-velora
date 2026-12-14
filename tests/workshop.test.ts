import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session, tick } from '../src/core/session'
import { Motion, still } from '../src/core/motion'
import { at, dist, fresh, type Save } from '../src/core/types'
import { parseSave, SaveFault } from '../src/core/storage'
import { blocked, makePlan, safe } from '../src/world/plan'
import { plantPots, eastPots } from '../src/world/planters'
import { radius } from '../src/core/yarn'
import { shelf } from '../src/core/spools'

for (const era of [1926, 2126] as const) {
  function state(): Save {
    return { ...fresh(), era, visited: era === 2126 ? ['well'] : [] }
  }
  test('Clay pots have solid rims and the old floor positions are repaired in ' + era, () => {
    const s = state(),
      plan = makePlan(s)
    const rims = [
      plantPots.window,
      plantPots.bay,
      ...(era === 2126 ? [...eastPots, plantPots.laundry] : [plantPots.west]),
    ]
    for (const [x, y, z, r] of rims) {
      const centre = at(x, y, z)
      assert.ok(blocked(plan, centre))
      assert.ok(!safe(plan, centre))
      const here = parseSave(JSON.stringify({ ...s, place: centre })).place
      assert.ok(safe(plan, here))
      assert.equal(here.y, y)
      assert.ok(dist(centre, here) > r)
      assert.ok(dist(centre, here) <= 1.2)
      assert.throws(() => parseSave(JSON.stringify({ ...s, place: at(x, y + 0.22, z) })), SaveFault)
    }
    const cat = new Motion(at(2.27, 0, 3.8))
    for (let i = 0; i < 180; i++) cat.tick(tick, { ...still(), forward: 1 }, 0, plan, true)
    assert.ok(cat.p.z > 2.25 && cat.p.z < 2.39)
    assert.equal(cat.p.y, 0)
    assert.ok(!blocked(plan, cat.p))
    if (era === 2126) for (let x = 6; x < 8; x += 0.1) assert.ok(!blocked(plan, at(x, 0.36, -8.84)))
  })
  test('Each spool leaves the shelf at paw contact, bounces and stays playable in ' + era, () => {
    const events: string[] = []
    const game = new Session(state(), (e) => {
      if (e.kind === 'sound') events.push(e.cue)
    })
    for (const [i, z] of shelf.entries()) {
      const spool = game.spools[i]
      game.motion.warp(at(2.33, 0, z))
      assert.equal(game.selected, spool)
      game.do('interact')
      game.do('interact')
      game.advance(0.13, still(), true)
      assert.ok(spool.shelved)
      assert.equal(game.pose.contactHeight, spool.y + radius)
      game.advance(0.15, still(), true)
      assert.ok(!spool.shelved && spool.y > 0.17 && spool.x < 2.74)
      assert.equal(game.pose.contactHeight, 0.173 + radius)
      for (let f = 0; f < 490; f++) {
        game.advance(tick, still(), true)
        assert.ok(spool.y >= 0)
        if (spool.y === 0) assert.ok(!blocked(game.plan, spool, radius, 0.1))
      }
      assert.equal(spool.y, 0)
      assert.ok(spool.x < 1.53 && spool.roll > 5)
      const before = spool.x
      game.motion.warp(at(spool.x - 0.44, 0, spool.z))
      assert.equal(game.selected, spool)
      game.do('interact')
      assert.equal(game.pose.contactHeight, radius)
      game.advance(0.2, still(), true)
      game.advance(0.18, still(), true)
      assert.ok(spool.x > before + 0.35)
      game.advance(0.18, still(), true)
    }
    assert.ok(events.filter((n) => n === 'spool').length >= 6)
    assert.deepEqual(game.state.flags, [])
    assert.deepEqual(game.state.found, [])
    game.state.era = era === 1926 ? 2126 : 1926
    assert.ok(game.spools.every((o) => o.shelved))
  })
}
test('A fast shoulder brush can dislodge a reel without an action key', () => {
  const game = new Session(fresh(), () => {})
  game.motion.warp(at(0, 0, shelf[1]))
  for (let i = 0; i < 120; i++) game.advance(tick, { ...still(), x: 1, run: true }, true)
  assert.ok(!game.spools[1].shelved)
  assert.ok(game.spools[0].shelved && game.spools[2].shelved)
  assert.ok(game.motion.p.x < 2.54)
})

test('Talking with the neighbours uses the same meow as the dedicated key, with no new mission', () => {
  const game = new Session(fresh(), () => {})
  game.motion.warp(at(-2.28, 0.36, -11.99))
  assert.equal(game.selected?.id, 'flowers')
  game.do('meow')
  assert.equal(game.pose.action, 'meow')
  assert.match(game.message![0], /Feli/)
  assert.deepEqual(game.state.flags, [])
  for (let i = 0; i < 241; i++) game.advance(tick, still(), true)
  assert.equal(game.selected?.id, 'blossom')
  game.do('interact')
  assert.equal(game.pose.action, 'nudge')
  assert.deepEqual(game.state.found, [])
})
test('Double-tap reaches a distant roof. A held key does not repeat at the simulation rate.', () => {
  for (const held of [true, false]) {
    const game = new Session(fresh(), () => {})
    game.motion.warp(at(6.6, 0.36, -2.62))
    let far = false,
      touched = 0
    for (let i = 0; i < 66; i++) {
      game.advance(1 / 60, { ...still(), x: i < 16 ? 1 : 0, jump: held || i === 0 || i === 12 }, true)
      if (game.pose.longLeap) far = true
      if (game.pose.impact > 0) touched++
    }
    assert.equal(far, !held)
    assert.ok(touched > 0 && game.motion.ground)
    if (!held) assert.equal(safe(game.plan, game.motion.p)?.id, 'detour-study')
    else assert.ok(game.motion.p.x < 9.5)
  }
})

for (const hello of ['meow', 'interact'] as const) {
  test('The first seed press works while the florist is still answering ' + hello, () => {
    let calls = 0
    const game = new Session({ ...fresh(), place: at(-2.28, 0.36, -11.45) }, (e) => {
      if (e.kind === 'sound' && e.cue === 'greet') calls++
    })
    assert.equal(game.selected?.id, 'flowers')
    game.do(hello)
    game.do(hello)
    assert.equal(calls, 1)
    for (let i = 0; i < 60; i++) game.advance(1 / 60, { ...still(), x: 1 }, true, 0)
    for (let i = 0; i < 10; i++) game.advance(1 / 60, still(), true)
    assert.equal(game.selected?.id, 'seed')
    game.do('interact')
    assert.deepEqual(game.state.flags, ['seed'])
    assert.equal(game.interest?.id, 'seed')
    assert.equal(game.pose.action, 'nudge')
  })
}

test('The gutter works as soon as its prompt replaces the seed prompt', () => {
  const game = new Session({ ...fresh(), place: at(3, 0.36, -11.19) }, () => {})
  assert.equal(game.selected?.id, 'seed')
  game.do('interact')
  for (let i = 0; i < 12; i++) game.advance(1 / 60, still(), true)
  assert.equal(game.selected?.id, 'water')
  game.do('interact')
  assert.deepEqual(game.state.flags, ['seed', 'water'])
  assert.equal(game.interest?.id, 'water')
})

test('Sniffing finds a single nearby reel, then the wandering mouse once it stops', () => {
  const game = new Session(fresh(), () => {})
  const scents = () => game.scents.map((o) => o.id)
  assert.ok(scents().includes('yarn'))
  assert.deepEqual(
    scents().filter((id) => id.startsWith('spool-')),
    ['spool-1'],
  )
  game.spools[1].swat()
  assert.ok(!scents().includes('spool-1'))
  game.motion.warp(at(0, -0.42, 11.71))
  assert.ok(scents().includes('clockwork'))
  assert.ok(!scents().includes('yarn'))
  game.do('interact')
  assert.ok(!scents().includes('clockwork'))
  game.motion.warp(at(0, 0.36, -7.2))
  assert.equal(game.scents, game.items)
})

test('The rim prompts a look instead of a fall, rescue, or jump sound', () => {
  const heard: string[] = []
  const game = new Session({ ...fresh(), place: at(0, -0.42, -14.5) }, (e) =>
    heard.push(e.kind === 'sound' ? e.cue : e.kind),
  )
  for (let i = 0; i < 96; i++) {
    game.advance(tick, { ...still(), run: true, forward: 1, jump: i === 0 || i === 23 }, true)
    assert.equal(game.fall, 0)
    assert.equal(game.motion.ground, true)
    assert.ok(game.motion.p.z <= -14.4)
    if (i === 2) assert.equal(game.pose.action, 'sniff')
  }
  assert.equal(game.edgeCue, 'look')
  assert.ok(!heard.some((e) => ['jump', 'reach', 'land', 'snap', 'reset'].includes(e)))
  game.advance(0.05, { ...still(), forward: -1 }, true)
  assert.equal(game.edgeCue, undefined)
})
