import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const kit = JSON.parse(readFileSync('docs/showcase/fields.json', 'utf8')) as Record<string, string>
const copy = readFileSync('docs/showcase/README.md', 'utf8')
const origin = 'https://echoes-of-velora.kitchen-build.workers.dev'

// Public project information only. The gallery accepts names for display,
// but contact details and any acceptance belong to the author alone.
test('The public showcase kit contains only project fields and matches the published story', () => {
  const limits: Record<string, number> = {
    projectType: 0,
    codex: 0,
    anotherCodingAgent: 0,
    stack: 0,
    useCases: 255,
    capability: 1000,
    modelsAndApis: 500,
    otherModelsOrApis: 255,
    process: 500,
    repository: 0,
    hostedUrl: 0,
    setup: 500,
    title: 255,
    tagline: 255,
    description: 1000,
    displayAuthor: 500,
    coverImage: 0,
  }
  assert.deepEqual(Object.keys(kit).sort(), Object.keys(limits).sort())
  for (const [key, limit] of Object.entries(limits)) {
    const value = kit[key]
    assert(value.trim().length && (!limit || value.length <= limit), key)
    assert.doesNotMatch(value, /@|file:\/\/|localhost|127\.0\.0\.1|\/Users\//)
  }
  assert.equal(kit.projectType, 'Game')
  assert.equal(kit.codex, 'Yes')
  assert.equal(kit.title, 'Echoes of Velora')
  assert.equal(kit.hostedUrl, origin + '/play/?lang=en')
  assert.equal(kit.repository, 'https://github.com/arnefranz-del/echoes-of-velora')
  assert.equal(kit.coverImage, origin + '/media/share.jpg')
  assert.ok(readFileSync('public' + new URL(kit.coverImage).pathname).length)
  assert.ok(kit.description.split('\n\n').length <= 3)
  for (const key of [
    'title',
    'tagline',
    'description',
    'coverImage',
    'displayAuthor',
    'hostedUrl',
    'repository',
  ]) {
    assert.ok(copy.includes(kit[key]), key)
  }
})
