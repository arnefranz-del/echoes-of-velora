import test from 'node:test'
import assert from 'node:assert/strict'
import { JournalStore, parseSave, SaveFault, slot } from '../src/core/storage'
import { fresh, type Save } from '../src/core/types'

const backup = slot + '.previous'
const journey = (yaw: number): Save => ({ ...fresh(), yaw })
const bytes = (yaw: number) => JSON.stringify(journey(yaw))

class StorageStub {
  db = new Map<string, string>()
  unreadable?: string
  full?: string
  getItem(key: string) {
    if (key === this.unreadable) throw new DOMException('Denied', 'SecurityError')
    return this.db.get(key) ?? null
  }
  setItem(key: string, value: string) {
    if (key === this.full) throw new DOMException('Full', 'QuotaExceededError')
    this.db.set(key, value)
  }
  removeItem(key: string) {
    this.db.delete(key)
  }
}

function seeded() {
  const db = new StorageStub()
  const store = new JournalStore(db)
  db.setItem(backup, bytes(0))
  db.setItem(slot, bytes(1))
  assert.deepEqual(store.load(), { save: journey(1) })
  return { db, store }
}

test('A full primary slot leaves both good copies intact until the next successful save', () => {
  const { db, store } = seeded()
  db.full = slot
  assert.equal(store.write(journey(2)), 'disabled')
  assert.equal(store.write(journey(2), true), 'disabled')
  assert.equal(db.getItem(slot), bytes(1))
  assert.equal(db.getItem(backup), bytes(0))
  db.full = undefined
  assert.equal(store.write(journey(2)), undefined)
  assert.equal(db.getItem(slot), bytes(2))
  assert.equal(db.getItem(backup), bytes(1))
})

test('A failed backup update cannot invalidate a committed primary', () => {
  const { db, store } = seeded()
  db.full = backup
  assert.equal(store.write(journey(2)), undefined)
  assert.equal(db.getItem(backup), bytes(0))
  assert.deepEqual(new JournalStore(db).load(), { save: journey(2) })
})

test('Temporary access denial never revives an older backup or clears the conflict check', () => {
  const { db, store } = seeded()
  db.unreadable = slot
  assert.deepEqual(store.load(), { issue: 'disabled' })
  assert.equal(store.write(journey(2)), 'disabled')
  db.unreadable = undefined
  db.setItem(slot, bytes(3))
  assert.equal(store.write(journey(2)), 'changed')
  assert.equal(store.write(journey(2), true), 'changed')
  assert.equal(db.getItem(slot), bytes(3))
  assert.equal(db.getItem(backup), bytes(0))
})

test('A backup missed during an outage cannot be replaced without reading it first', () => {
  const db = new StorageStub()
  db.setItem(backup, bytes(1))
  db.unreadable = slot
  const store = new JournalStore(db)
  assert.deepEqual(store.load(), { issue: 'disabled' })
  db.unreadable = undefined
  assert.equal(store.write(journey(0), true), 'changed')
  assert.equal(db.getItem(slot), null)
  assert.equal(db.getItem(backup), bytes(1))
  assert.deepEqual(store.load(), { save: journey(1), issue: 'recovered' })
  assert.equal(store.write(journey(2)), undefined)
})

test('A corrupt primary keeps a temporarily inaccessible backup and detects a replacement', () => {
  const { db, store } = seeded()
  db.setItem(slot, '{')
  db.unreadable = backup
  assert.deepEqual(store.load(), { issue: 'disabled' })
  db.unreadable = undefined
  assert.equal(store.write(journey(2), true), 'changed')
  assert.deepEqual(store.load(), { save: journey(0), issue: 'recovered' })
  db.setItem(backup, bytes(3))
  assert.equal(store.write(journey(2), true), 'changed')
  assert.deepEqual(store.load(), { save: journey(3), issue: 'recovered' })
})

test('A newer format in the only remaining copy requires a confirmed replacement', () => {
  const db = new StorageStub()
  db.setItem(backup, '{"v":2}')
  const store = new JournalStore(db)
  assert.deepEqual(store.load(), { issue: 'future' })
  assert.equal(store.write(journey(0)), 'invalid')
  assert.equal(db.getItem(slot), null)
  assert.equal(db.getItem(backup), '{"v":2}')
  assert.equal(store.write(journey(0), true), undefined)
  assert.equal(db.getItem(backup), null)
})

test('A missing station is inconsistent with discoveries exclusive to 2126', () => {
  for (const item of [{ found: ['nests'] }, { flags: ['vane', 'flock'], vane: 3 }]) {
    const data = { ...fresh(), ...item }
    assert.throws(() => parseSave(JSON.stringify(data)), SaveFault)
    const crossed = { ...data, visited: ['well'] }
    assert.deepEqual(parseSave(JSON.stringify(crossed)), crossed)
  }
})

test('Invalid data cannot become a resumable save during storage failure', () => {
  const { db, store } = seeded()
  db.unreadable = slot
  assert.equal(store.write(journey(Number.NaN)), 'invalid')
  assert.equal(store.write({ ...fresh(), found: ['__proto__'] }), 'invalid')
  db.unreadable = undefined
  assert.equal(db.getItem(slot), bytes(1))
  assert.equal(db.getItem(backup), bytes(0))
})
