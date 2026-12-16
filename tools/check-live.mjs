// Verify the just-uploaded artifact byte for byte without credentials.
// This check expects the original dist folder, including its build time.
import { strict as assert } from 'node:assert'
import { readFile, readdir } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
const info = JSON.parse(await readFile('dist/version.json', 'utf8'))
assert.equal(info.commit, execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim())
const origin = info.siteURL
assert.equal(origin, 'https://echoes-of-velora.kitchen-build.workers.dev')
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const paths = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((item) => item.isFile())
  .map((item) => relative('dist', join(item.parentPath, item.name)).split(sep).join('/'))
  .sort()
const route = (path) => {
  if (path === '404.html') return '/lost-in-velora/missing-page'
  if (path === 'index.html' || path.endsWith('/index.html')) return '/' + path.slice(0, -'index.html'.length)
  return '/' + path
}
const request = (url, headers = {}) =>
  fetch(origin + url, {
    headers: { 'accept-encoding': 'identity', ...headers },
    redirect: 'manual',
    credentials: 'omit',
    signal: AbortSignal.timeout(60000),
  })
const results = []
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const waitSteps = [800, 1700, 3400, 6800, 12000]
let retries = 0
const manifest = await readFile('dist/version.json')
// A new Worker URL or revision can take a moment to reach the closest edge.
for (let attempt = 0; ; attempt++) {
  const edge = await request('/version.json')
  const published = Buffer.from(await edge.arrayBuffer())
  if (edge.ok && published.equals(manifest)) break
  assert(attempt < waitSteps.length, 'The current version manifest is not live')
  retries++
  await sleep(waitSteps[attempt])
}
async function verify(path) {
  const url = route(path)
  const expected = path === '404.html' ? 404 : 200
  const hash = digest(await readFile('dist/' + path))
  // Adjacent requests may reach different edges while a revision propagates.
  // Allow a stale body or a missing file to settle. Always verify the final bytes.
  let result, live
  for (let attempt = 0; ; attempt++) {
    result = await request(url)
    live = Buffer.from(await result.arrayBuffer())
    if (result.status === expected && digest(live) === hash) break
    if (attempt === waitSteps.length || ![200, 404].includes(result.status)) {
      assert.equal(result.status, expected, url)
      assert.equal(digest(live), hash, 'Byte mismatch ' + url)
      break
    }
    retries++
    await sleep(waitSteps[attempt])
  }
  if (path.endsWith('.webmanifest'))
    assert.match(result.headers.get('content-type') || '', /^application\/manifest\+json/, url)
  if (path.endsWith('.html')) {
    assert.match(result.headers.get('content-security-policy') || '', /script-src 'self'/)
    assert.equal(result.headers.get('x-content-type-options'), 'nosniff')
  }
  const policy = result.headers.get('cache-control') || ''
  if (path.startsWith('assets/')) assert.match(policy, /immutable/, url)
  if (['/', '/en/', '/play/', '/spur/', '/en/trail/', '/version.json', '/velora.webmanifest'].includes(url))
    assert.match(policy, /no-cache/, url)
  results.push({ path, bytes: live.length })
}
const deliver = paths.filter((path) => path !== '_headers')
for (let index = 0; index < deliver.length; index += 4)
  await Promise.all(deliver.slice(index, index + 4).map(verify))
const redirects = [
  '/play',
  '/play?lang=en',
  '/play/index.html',
  '/index.html',
  '/en',
  '/en/index.html',
  '/spur',
  '/spur/index.html',
  '/en/trail',
  '/en/trail/index.html',
  '/en/trail?d=2026-12-16',
]
for (const url of redirects) {
  const r = await request(url)
  assert([301, 302, 307, 308].includes(r.status), 'No canonical redirect for ' + url)
  const target = new URL(r.headers.get('location'), origin + url)
  const canonical = new URL(url, origin)
  canonical.pathname = canonical.pathname.endsWith('/index.html')
    ? canonical.pathname.slice(0, -'index.html'.length)
    : canonical.pathname + '/'
  assert.equal(target.href, canonical.href)
  await r.body?.cancel()
}
const retired = [
  '/media/velora.mp4',
  ...['de', 'en'].flatMap((lang) => ['/media/letter-' + lang + '.vtt', '/media/sound-' + lang + '.vtt']),
]
for (const path of retired) {
  const r = await request(path)
  await r.body?.cancel()
  assert.equal(r.status, 404, 'Retired path ' + path)
}
console.log(
  JSON.stringify(
    {
      ...info,
      checkedAt: new Date().toISOString(),
      anonymousPaths: results.length,
      matchedBytes: results.reduce((n, r) => n + r.bytes, 0),
      redirects: redirects.length,
      retired: retired.length,
      retries,
    },
    null,
    2,
  ),
)
