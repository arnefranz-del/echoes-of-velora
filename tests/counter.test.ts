import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { still } from '../src/core/motion'
import { Session, tick } from '../src/core/session'
import { interactions, nearby } from '../src/core/story'
import { handover, offer } from '../src/core/counter'
import { at, deltaAngle, dist, fresh, type Save } from '../src/core/types'
import { ChaseCamera } from '../src/render/camera'
import { Follow } from '../src/ui/follow'
import { blocked, makePlan, safe } from '../src/world/plan'

const scenarios = [
  {
    stall: 'tickets',
    gift: 'fare',
    point: at(18.9, 1.64, -30.74),
    head: at(20.33, 3.2, -30.74),
    heading: -Math.PI / 2,
  },
  {
    stall: 'flowers',
    gift: 'blossom',
    point: at(-2.28, 0.36, -11.87),
    head: at(-2.28, 1.85, -13.63),
    heading: 0,
  },
] as const
const setup = (era: Save['era'], place: Save['place']): Save => ({
  ...fresh(),
  era,
  flags: ['seed', 'water', 'gap'],
  visited: ['well', 'market'],
  place,
})
function step(s: Session, seconds: number) {
  for (let n = 0; n < Math.ceil(seconds / tick); n++) s.advance(tick, still(), true)
}

for (const { stall, gift, point, head, heading } of scenarios) {
  for (const era of [1926, 2126] as const) {
    test(stall + ' offers a toy with either call in ' + era + ', without changing the saved route', () => {
      for (const action of ['meow', 'interact'] as const) {
        const events: string[] = []
        const game = new Session(setup(era, point), (e) => {
          if (e.kind === 'sound') events.push(e.cue)
        })
        const copy = structuredClone(game.state)
        assert.equal(game.selected?.id, stall)
        game.do(action)
        assert.equal(game.pose.action, 'meow')
        assert.equal(game.counter?.stall, stall)
        assert.ok(!game.selected)
        game.do('interact')
        step(game, handover - 0.03)
        assert.equal(game.selected, undefined)
        step(game, 0.05)
        const giftAt = () => game.selected?.id
        assert.equal(giftAt(), gift)
        assert.deepEqual(events, ['greet'])
        game.do('interact')
        assert.equal(game.pose.action, 'nudge')
        assert.equal(game.counter?.swat, 0)
        game.do('interact')
        assert.equal(game.pose.action, 'nudge')
        step(game, 2.1)
        assert.deepEqual(events, ['greet', gift === 'fare' ? 'paper' : 'petals'])
        assert.equal(Boolean(game.counter), false)
        assert.equal(giftAt(), stall)
        assert.deepEqual(game.state, copy)
        game.do('interact')
        assert.equal(game.counter?.age, 0)
        game.recover()
        assert.ok(!game.counter)
      }
    })
    test(stall + ' objects stay within paw reach and on a clear patch of roof in ' + era, () => {
      const state = setup(era, point),
        plan = makePlan(state),
        items = interactions(state)
      const site = items.find((a) => a.id === stall)!
      let tested = 0
      for (let dx = -17; dx <= 17; dx++)
        for (let dz = -17; dz <= 17; dz++) {
          const p = at(site.x + dx / 10, point.y, site.z + dz / 10)
          if (!safe(plan, p) || nearby(items, p) !== site) continue
          const o = offer(plan, site, p)
          assert.ok(o, 'missing object from ' + JSON.stringify(p))
          assert.ok(!blocked(plan, o.landing, 0.1, 0.08))
          assert.ok(dist(p, o.landing) < 0.51 && dist(p, o.landing) > 0.39)
          o.advance(handover, p)
          assert.ok(o.selectable(p))
          tested++
        }
      assert.ok(tested > 100)
    })
  }
  test(stall + ' hands back control on manual look and keeps the face and the paw in view', () => {
    const keys = { ...still(), yaw: 0, pitch: 0 },
      dt = 1 / 60
    for (const a of [-1.57, 0, 1.57]) {
      const prefs = { follow: true, assist: true, reduced: false }
      const follow = new Follow(),
        rig = new ChaseCamera(new PerspectiveCamera(54, 16 / 9, 0.045, 325))
      const s = new Session({ ...setup(2126, point), yaw: heading + a }, (e) => {
        if (e.kind === 'gesture') follow.counter(s, prefs)
      })
      s.do('interact')
      const landing = s.counter!.landing
      for (let i = 0; i < 127; i++) {
        s.advance(dt, keys, true, follow.steer(s, keys, dt, prefs, false))
        rig.follow(
          {
            p: s.motion.p,
            angle: s.motion.angle,
            yaw: s.yaw,
            pitch: s.pitch,
            zoom: s.zoom,
            dt,
            motion: true,
            pose: s.pose,
            interest: s.interest,
            frameAction: follow.framing,
            counter: s.counter,
          },
          s.plan,
        )
        if (i < 59) continue
        rig.camera.updateMatrixWorld()
        for (const p of [landing, head]) {
          const v = new Vector3(p.x, p.y, p.z).project(rig.camera)
          assert.ok(
            Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.94 && Math.abs(v.z) < 1,
            JSON.stringify({ p, v, a, i }),
          )
        }
      }
      assert.ok(Math.abs(deltaAngle(heading, s.yaw)) < 0.04)
      follow.steer(s, keys, dt, prefs, true)
      s.yaw = heading + 1.23
      follow.counter(s, prefs)
      for (let i = 0; i < 120; i++) follow.steer(s, keys, dt, prefs, false)
      assert.equal(s.yaw, heading + 1.23)
    }
  })
}
test('An abandoned offering stays on its roof, never follows the cat or covers a puzzle', () => {
  const s = new Session({ ...fresh(), place: scenarios[1].point }, () => {})
  s.do('interact')
  const point = { ...s.counter!.landing }
  step(s, 1.8)
  s.motion.warp(at(1.43, 0.36, -10.71))
  step(s, 0.1)
  assert.deepEqual(s.counter?.landing, point)
  assert.equal(s.selected?.id, 'seed')
  s.do('interact')
  assert.deepEqual(s.state.flags, ['seed'])
  s.motion.warp(at(0, 0.36, -7.2))
  s.do('interact')
  assert.equal(s.state.era, 2126)
  assert.equal(s.counter, undefined)
})
