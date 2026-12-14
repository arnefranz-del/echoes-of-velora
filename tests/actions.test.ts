import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { Actions } from '../src/render/actions'
import { fresh } from '../src/core/types'
import { Session } from '../src/core/session'
import { still } from '../src/core/motion'
import { safe, worktop } from '../src/world/plan'

test('A jump from the rug reaches the clock in either year, with no quest or checkpoint on the bench', () => {
  for (const era of [1926, 2126] as const) {
    const save = { ...fresh(), era }
    const events: string[] = []
    const play = new Session(save, (event) => {
      if (event.kind === 'sound') events.push(event.cue)
      if (event.kind === 'gesture') events.push(event.id + '-tap')
    })
    assert.notEqual(play.selected?.id, 'alarm')
    for (let i = 0; i < 60; i++)
      play.advance(1 / 60, { ...still(), x: i === 0 ? -1 : 0, jump: i === 0 }, true)
    assert.equal(play.motion.ground, true)
    assert.equal(play.motion.p.y, worktop)
    assert.equal(play.selected?.id, 'alarm')
    const progress = structuredClone(save)
    play.do('interact')
    play.do('interact')
    assert.deepEqual(
      events.filter((e) => e.startsWith('alarm')),
      ['alarm', 'alarm-tap'],
    )
    assert.equal(play.action, 'nudge')
    assert.deepEqual(save, progress)
    play.persist()
    assert.ok(safe(play.plan, save.place))
    for (let i = 0; i < 70; i++) play.advance(1 / 60, still(), true)
    play.do('interact')
    assert.equal(events.filter((e) => e === 'alarm').length, 2)
    assert.deepEqual(save.flags, [])
    assert.deepEqual(save.found, [])
  }
})

const near = (x: number, y: number) => assert.ok(Math.abs(x - y) < 0.00001, `${x} differs from ${y}`)
const makeRig = () => ({
  resonators: [new Group(), new Group(), new Group()],
  west: new Group(),
  east: new Group(),
  bud: new Group(),
  seed: new Group(),
  ring: new Group(),
  pipe: new Group(),
  drip: new Group(),
})

test('Water flows after the pipe turns. The seed takes a ballistic path. Saving does not depend on either animation.', () => {
  const s = fresh()
  const actions = new Actions(),
    rig = makeRig()
  s.flags = ['gap']
  const session = new Session(s, (e) => {
    if (e.kind === 'gesture') actions.start(e.id)
  })
  session.motion.warp({ x: 1.42, y: 0.36, z: -10.81 })
  session.do('interact')
  assert.deepEqual(s.flags, ['gap', 'seed'])
  actions.pose(rig, s)
  near(rig.seed.position.z, -11.345)
  near(rig.seed.position.y, 0.732)
  actions.advance(0.232, true)
  actions.pose(rig, s)
  near(rig.seed.position.y, 0.732)
  actions.advance(0.3575, true)
  actions.pose(rig, s)
  assert.ok(rig.seed.position.y > 1.5)
  actions.advance(0.3575, true)
  actions.pose(rig, s)
  near(rig.seed.position.z, -12.12)
  near(rig.seed.position.y, 1.083)
  near(rig.pipe.rotation.y, -0.52)
  near(rig.ring.rotation.x, 0)
  s.flags.push('water')
  actions.start('water')
  actions.advance(0.231, true)
  actions.pose(rig, s)
  assert.ok(rig.ring.rotation.x < 0 && rig.ring.rotation.x > -0.735)
  assert.ok(rig.pipe.rotation.y < 0 && rig.pipe.rotation.y > -0.52)
  assert.ok(rig.bud.scale.y < 0.01 && rig.drip.scale.y < 0.01)
  actions.advance(0.47, true)
  actions.pose(rig, s)
  near(rig.pipe.rotation.y, 0)
  near(rig.ring.rotation.x, -0.735)
  near(rig.drip.scale.y, 1)
  assert.ok(rig.bud.scale.y < 0.01)
  actions.advance(1.2, true)
  actions.pose(rig, s)
  near(rig.bud.scale.y, 1)
  assert.ok(rig.drip.scale.x < 0.3)
  near(rig.drip.scale.y, 1)
  assert.deepEqual(s.flags, ['gap', 'seed', 'water'])
})

test('Quarter turns wrap and each bell rings independently, including a wrong note', () => {
  const actions = new Actions()
  actions.start('west')
  near(Math.cos(actions.turn('west', 0)), Math.cos(actions.turn('east', 3)))
  near(Math.sin(actions.turn('west', 0)), Math.sin(actions.turn('east', 3)))
  actions.advance(0.33, true)
  near(actions.turn('west', 0), 0)
  actions.start('moonbell')
  actions.advance(0.178, true)
  assert.ok(actions.strike(0) > 0.16)
  near(actions.strike(1), 0)
  actions.start('sunbell')
  actions.advance(0.11, true)
  assert.ok(actions.strike(0) > 0.05 && actions.strike(1) > 0.05)
  near(actions.strike(2), 0)
  actions.advance(0, false)
  near(actions.strike(1), 0)
  near(actions.strike(0), 0)
  actions.start('east')
  actions.reset()
  near(actions.turn('east', 1), -Math.PI / 2)
})

test('The shoot waits for the seed when the gutter is tipped immediately', () => {
  const s = fresh(),
    actions = new Actions(),
    rig = makeRig()
  s.flags = ['seed', 'water']
  actions.start('seed')
  actions.start('water')
  actions.advance(0.88, true)
  actions.pose(rig, s)
  assert.ok(rig.seed.position.y > 1.083)
  assert.ok(rig.bud.scale.y < 0.01)
  actions.advance(1, true)
  actions.pose(rig, s)
  near(rig.bud.scale.y, 1)
})
