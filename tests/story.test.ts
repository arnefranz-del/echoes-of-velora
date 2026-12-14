import test from 'node:test'
import assert from 'node:assert/strict'
import { interactions, interact, nearby, relics, target } from '../src/core/story'
import { fresh, carrying, has, flags, at, dist, type Save, type Flag } from '../src/core/types'
import { stations, makePlan, safe, blocked, boom, floor } from '../src/world/plan'
import { JournalStore, slot, parseSave, SaveFault } from '../src/core/storage'

const roundtrip = (s: Save) => parseSave(JSON.stringify(s))
function use(s: Save, id: string) {
  const marker = interactions(s).find((i) => i.id === id)
  assert.ok(marker, 'missing ' + id)
  const res = interact(s, id, marker)
  assert.ok(res, id)
  assert.deepEqual(roundtrip(s), s)
  return res
}
function series(s: Save, list: string) {
  for (const id of list.split(' ')) use(s, id)
  return s
}
const tree = 'well gap well seed water well'
const sluice = tree + ' mark cistern west west east east cistern'
const hidden = sluice + ' glasshouse prism cached nest retrieved'
const bells = hidden + ' light summit score summit'
const ending = bells + ' starbell moonbell sunbell together'
const all = ending + ' market brake depot tram roost vane vane vane roost flock'

test('Planting first is a full solution, including after saving before the first crossing', () => {
  const s = fresh()
  assert.equal(use(s, 'water').sound, 'purr')
  assert.deepEqual(s.flags, [])
  assert.equal(target(s, at(1.1, 0.36, -10.6))[0], 'seed')
  use(s, 'seed')
  assert.deepEqual(s.flags, ['seed'])
  const planted = roundtrip(s)
  assert.equal(target(planted, at(1.1, 0.36, -10.6))[0], 'water')
  use(planted, 'water')
  const wet = roundtrip(planted)
  assert.deepEqual(wet.flags, ['seed', 'water'])
  assert.deepEqual(wet.visited, [])
  assert.equal(target(wet, at(4, 0.36, -10.6))[0], 'well')
  assert.ok(!floor(makePlan(wet), 0, -17).deck)
  use(wet, 'well')
  assert.ok(has(wet, 'gap'))
  assert.ok(!interactions(wet).some((i) => i.id === 'gap'))
  assert.equal(target(wet, at(0, 0.36, -7.2))[0], 'market')
  assert.equal(floor(makePlan(wet), 0, -17).deck?.id, 'living-wood')
  const halfway = series(roundtrip(s), 'well gap well')
  assert.equal(target(halfway, at(0, 0.36, -7.2))[0], 'water')
  series(halfway, 'water well')
  assert.deepEqual(new Set(halfway.flags), new Set(wet.flags))
})
test('Inspecting the gap first still creates a crossing only in the later year', () => {
  const s = fresh()
  assert.equal(interact(s, 'gap', at(0, 0.36, -10.65)), undefined)
  assert.equal(interact(s, 'seed', at(0, 0, 6)), undefined)
  assert.ok(!floor(makePlan(s), 0, -17).deck)
  series(s, 'well gap')
  assert.equal(interact(s, 'gap', at(1, 0.36, -11.2)), undefined)
  series(s, 'well seed water')
  assert.equal(interact(s, 'water', at(4.62, 0.36, -11.05)), undefined)
  assert.ok(!floor(makePlan(s), 0, -17).deck)
  for (let i = 0; i < 20; i++) {
    use(s, 'well')
    assert.equal(!!floor(makePlan(s), 0, -17).deck, s.era === 2126)
    assert.deepEqual(s.flags, ['gap', 'seed', 'water'])
    assert.deepEqual(s.visited, ['well'])
  }
})
test('Canal only fills at the correct pair and the past cannot turn it back', () => {
  const s = series(fresh(), tree + ' cistern west west east')
  assert.equal(has(s, 'sluice'), false)
  assert.ok(!floor(makePlan(s), 18, -58).deck)
  use(s, 'east')
  assert.equal(
    interactions(s).find((i) => i.id === 'west'),
    undefined,
  )
  assert.ok(!floor(makePlan(s), 18, -58).deck)
  use(s, 'cistern')
  assert.equal(floor(makePlan(s), 18, -58).deck?.kind, 'float')
})
test('An era change neither duplicates nor destroys a carried prism', () => {
  const s = series(fresh(), sluice)
  use(s, 'retrieved')
  use(s, 'light')
  assert.equal(carrying(s), false)
  series(s, 'glasshouse cached')
  assert.equal(has(s, 'cached'), false)
  use(s, 'prism')
  assert.equal(carrying(s), true)
  use(s, 'glasshouse')
  assert.equal(carrying(s), false)
  use(s, 'glasshouse')
  assert.equal(carrying(s), true)
  use(s, 'cached')
  assert.equal(carrying(s), false)
  series(s, 'nest retrieved')
  assert.equal(carrying(s), true)
  assert.equal(
    interactions(s).find((i) => i.id === 'retrieved'),
    undefined,
  )
  use(s, 'light')
  assert.equal(carrying(s), false)
  assert.equal(floor(makePlan(s), 7, -92).deck?.id, 'refraction')
})
test('A visible and audible sequence survives wrong presses, replay and restore', () => {
  const s = series(fresh(), hidden + ' light starbell')
  assert.equal(s.bells, 0)
  series(s, 'summit score summit starbell starbell')
  assert.equal(s.bells, 1)
  series(s, 'moonbell sunbell')
  assert.equal(s.bells, 3)
  assert.ok(has(s, 'chord'))
  assert.ok(!interactions(s).some((i) => i.id === 'moonbell'))
  assert.equal(use(s, 'together').sound, 'finale')
  assert.equal(use(s, 'together').sound, 'finale')
  assert.equal(s.flags.filter((id) => id === 'together').length, 1)
})
test('Side puzzles, all 15 memories, consistent stable IDs, two-way stations', () => {
  const s = series(fresh(), all)
  assert.deepEqual(new Set(s.flags), new Set(flags))
  assert.equal(relics.length, 15)
  assert.equal(new Set(relics.map((a) => a.id)).size, relics.length)
  for (const era of [1926, 2126] as const) {
    s.era = era
    const p = makePlan(s)
    assert.equal(new Set(p.decks.map((d) => d.id)).size, p.decks.length)
    for (const a of stations) {
      assert.ok(safe(p, a), a.id)
      assert.equal(nearby(interactions(s), a)?.id, a.id)
      for (let j = 0; j < 16; j++) {
        const angle = (Math.PI * j) / 8
        assert.ok(
          boom(
            p,
            at(a.x, a.y + 0.41, a.z),
            at(a.x + 2.9 * Math.sin(angle), a.y + 1.6, a.z + 2.9 * Math.cos(angle)),
          ) > 0.18,
          'camera ' + a.id,
        )
      }
    }
    for (const item of relics.filter((i) => i.era === era)) {
      assert.ok(safe(p, item), item.id)
      assert.equal(nearby(interactions(s), item)?.id, item.id)
      use(s, item.id)
      assert.equal(interact(s, item.id, item), undefined)
    }
  }
  assert.equal(s.found.length, 15)
  assert.equal(target(s, s.place)[0], '')
})
test('All active objects have an approachable spot in their interaction range', () => {
  for (const chain of ['', tree, sluice, hidden, bells, all]) {
    const s = chain ? series(fresh(), chain) : fresh()
    for (const era of [1926, 2126] as const) {
      s.era = era
      const plan = makePlan(s),
        items = interactions(s)
      for (const a of items) {
        let reachable = false
        for (let i = 0; i < 48; i++) {
          const angle = (i * Math.PI) / 12,
            r = i < 24 ? a.range * 0.83 : a.range * 0.64
          const p = at(a.x + r * Math.sin(angle), a.y, a.z + r * Math.cos(angle))
          // A worktop supports the cat but is deliberately not a checkpoint.
          const support = floor(plan, p.x, p.z, p.y + 0.04, -0.16)
          const perch =
            a.kind === 'play' && support.deck?.kind === 'perch' && Math.abs(support.y - p.y) < 0.01
          if ((safe(plan, p) || perch) && !blocked(plan, p) && nearby(items, p)?.id === a.id) reachable = true
        }
        assert.ok(reachable, 'no approach to ' + a.id + ' in ' + era)
      }
    }
  }
})
test('Parser rejects tampering, contradictory flags, unknown IDs, out-of-bounds and gated positions', () => {
  const s = fresh()
  const invalid: Partial<Save>[] = [
    { place: at(6, 0, 6) },
    { place: at(0, 0.36, -27) },
    { place: at(0, 0, -1) },
    { place: at(7, 9.96, -134) },
    { place: at(0, 0, 0) },
    { era: 2126 },
    { visited: ['summit'] },
    { flags: ['sluice'] },
    { flags: ['water'] },
    { flags: ['seed', 'water'], place: at(0, 0.36, -27) },
    { flags: ['seed', 'water'], visited: ['well'], era: 2126 },
    { flags: ['tram'] },
    { found: ['watch', 'watch'] },
    { found: ['weight'] },
    { bells: 1 },
    { west: 4 },
    { vane: 3 },
    { flags: ['bad' as Flag] },
    { yaw: Infinity },
  ]
  for (const change of invalid) assert.throws(() => roundtrip({ ...s, ...change }), SaveFault)
  for (const data of ['null', '[]', '{', ' '.repeat(40000), '{}', '{"v":1}'])
    assert.throws(() => parseSave(data), SaveFault)
  assert.throws(
    () => parseSave('{"v":2}'),
    (e: any) => e.problem === 'future',
  )
  const clean = parseSave(JSON.stringify({ ...s, admin: 'x', place: { ...s.place, secret: 'key' } }))
  assert.deepEqual(clean, s)
  assert.equal(dist(s.place, at(0, 0, 6.1)), 0)
})
class Local {
  db = new Map<string, string>()
  getItem(id: string) {
    return this.db.get(id) ?? null
  }
  setItem(id: string, value: string) {
    this.db.set(id, value)
  }
  removeItem(id: string) {
    this.db.delete(id)
  }
}
test('Store keeps one backup and refuses to overwrite a newer tab or a newer format', () => {
  const db = new Local(),
    one = new JournalStore(db),
    two = new JournalStore(db)
  assert.deepEqual(one.load(), {})
  const s = fresh()
  assert.equal(one.write(s, true), undefined)
  assert.deepEqual(two.load(), { save: s })
  const next = series(fresh(), tree)
  assert.equal(two.write(next), undefined)
  assert.equal(one.write(s), 'changed')
  assert.deepEqual(one.load(), { save: next })
  db.setItem(slot, 'not json')
  assert.deepEqual(one.load(), { save: s, issue: 'recovered' })
  assert.equal(one.write(s), undefined)
  db.setItem(slot, '{"v":100}')
  assert.equal(one.load().issue, 'future')
  assert.equal(one.write(s), 'invalid')
  assert.equal(one.write(s, true), undefined)
  db.removeItem(slot)
  assert.deepEqual(one.load(), {})
})
test('Denied reads and writes are recoverable', () => {
  const store = new JournalStore({
    getItem() {
      throw Error()
    },
    setItem() {
      throw Error()
    },
    removeItem() {
      throw Error()
    },
  })
  assert.equal(store.load().issue, 'disabled')
  assert.equal(store.write(fresh()), 'disabled')
})
test('All of the west lookout remains saveable before ringing the bells', () => {
  const s = series(fresh(), hidden + ' light')
  s.place = at(-12, 8.94, -125.43)
  use(s, 'meteor')
  assert.deepEqual(roundtrip(s), s)
  assert.throws(() => roundtrip({ ...s, place: at(7, 9.96, -134) }), SaveFault)
})
test('The two optional paths guide players to their reward, then to the correct way back', () => {
  const s = series(fresh(), tree + ' market brake depot tram')
  const stop = at(-19.1, 1.8, -29.4)
  assert.equal(target(s, stop)[0], 'ticket')
  use(s, 'ticket')
  assert.equal(target(s, at(-19, 2.92, -56.18))[0], 'depot')
  assert.equal(target(s, stop)[0], 'market')
  series(s, 'roost vane vane vane roost flock')
  const roof = at(-20.7, 1.36, -9.41)
  assert.equal(target(s, roof)[0], 'feather')
  use(s, 'feather')
  assert.equal(target(s, roof)[0], 'well')
})

test('The carrier waits on the other side of the nearest basin after an early switch', () => {
  const s = series(fresh(), sluice + ' glasshouse prism glasshouse')
  for (const id of ['glasshouse', 'nest', 'focus']) {
    const p = stations.find((a) => a.id === id)!
    const [where, text] = target(s, p)
    assert.equal(where, id)
    assert.match(text[1], /Motte.*1926/)
    use(s, id)
    assert.ok(carrying(s))
    use(s, id)
  }
  series(s, 'nest cached nest retrieved focus')
  for (const id of ['glasshouse', 'nest', 'focus']) {
    const p = stations.find((a) => a.id === id)!
    const [where, text] = target(s, p)
    assert.equal(where, id)
    assert.match(text[1], /Juri.*2126/)
    use(s, id)
    assert.ok(carrying(s))
    use(s, id)
  }
  assert.match(use(s, 'light').line[1], /2126/)
  assert.equal(has(s, 'light'), false)
})

test('The chimes reveal the vane clue without gating the mechanism', () => {
  const s = fresh(),
    roof = at(-19.1, 1.36, -7.41)
  assert.equal(target(s, roof)[0], 'chimes')
  assert.equal(use(s, 'chimes').sound, 'chimes')
  assert.equal(target(s, roof)[0], 'vane')
  assert.equal(use(s, 'ribbon').sound, 'chimes')
  use(s, 'well')
  assert.equal(use(s, 'ribbon').sound, 'chimes')
  assert.deepEqual(s.found,['chimes'])
  const independent = series(fresh(), 'vane vane vane')
  assert.equal(has(independent, 'vane'), true)
})
test('The action prompt describes what either cat can do right now, including early visits', () => {
  const s = fresh()
  const prompt = (id: string) => interactions(s).find((item) => item.id === id)?.action
  assert.deepEqual(prompt('seed'), ['Samenkorn anstupsen', 'Nudge the seed'])
  assert.deepEqual(prompt('water'), ['Regenrinne ansehen', 'Inspect the gutter'])
  assert.match(use(s, 'water').line[0], /Samenkorn/)
  assert.deepEqual(s.flags, [])
  use(s, 'well')
  assert.deepEqual(prompt('gap'), ['Kübel untersuchen', 'Inspect the planter'])
  series(s, 'gap well')
  assert.deepEqual(prompt('seed'), ['Samenkorn anstupsen', 'Nudge the seed'])
  assert.equal(prompt('water')?.[1], 'Inspect the gutter')
  use(s, 'seed')
  assert.deepEqual(prompt('water'), ['Regenrinne kippen', 'Tip the gutter'])
  series(s, 'water well')
  assert.deepEqual(prompt('tram'), ['Glocke prüfen', 'Inspect the bell'])
  series(s, 'depot brake depot')
  assert.deepEqual(prompt('tram'), ['Glocke läuten', 'Ring the tram bell'])
  series(s, 'cistern west west east east')
  assert.deepEqual(prompt('cached'), ['Nest untersuchen', 'Inspect the nest'])
  use(s, 'prism')
  assert.deepEqual(prompt('cached'), ['Prisma verstecken', 'Hide the prism'])
  series(s, 'cached nest')
  assert.deepEqual(prompt('light'), ['Linse prüfen', 'Inspect the lens'])
  use(s, 'retrieved')
  assert.deepEqual(prompt('light'), ['Prisma einsetzen', 'Fit the prism'])
})
