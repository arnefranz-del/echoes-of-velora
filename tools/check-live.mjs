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
const route = (path) =>
  path === 'index.html'
    ? '/'
    : path === 'play/index.html'
      ? '/play/'
      : path === '404.html'
        ? '/lost-in-velora/missing-page'
        : '/' + path
const request = (url, headers = {}) =>
  fetch(origin + url, {
    headers: { 'accept-encoding': 'identity', ...headers },
    redirect: 'manual',
    credentials: 'omit',
    signal: AbortSignal.timeout(60000),
  })
const results = []
async function verify(path) {
  const url = route(path)
  const result = await request(url)
  assert.equal(result.status, path === '404.html' ? 404 : 200, url)
  const live = Buffer.from(await result.arrayBuffer()),
    local = await readFile('dist/' + path)
  assert.equal(digest(live), digest(local), 'Byte mismatch ' + url)
  if (path.endsWith('.html')) {
    assert.match(result.headers.get('content-security-policy') || '', /script-src 'self'/)
    assert.equal(result.headers.get('x-content-type-options'), 'nosniff')
  }
  const policy = result.headers.get('cache-control') || ''
  if (path.startsWith('assets/')) assert.match(policy, /immutable/, url)
  if (['/', '/play/', '/version.json'].includes(url)) assert.match(policy, /no-cache/, url)
  results.push({ path, bytes: live.length })
}
const deliver = paths.filter((path) => path !== '_headers')
for (let index = 0; index < deliver.length; index += 4)
  await Promise.all(deliver.slice(index, index + 4).map(verify))
for (const url of ['/play', '/play?lang=en', '/play/index.html', '/index.html']) {
  const r = await request(url)
  assert([301, 302, 307, 308].includes(r.status), 'No canonical redirect for ' + url)
  const target = new URL(r.headers.get('location'), origin + url)
  assert.equal(
    target.href,
    origin + (url.includes('play') ? '/play/' : '/') + (url.includes('?') ? '?lang=en' : ''),
  )
  await r.body?.cancel()
}
const clip = await request('/media/velora.mp4', { Range: 'bytes=0-127' })
assert.equal(clip.status, 206)
assert.equal((await clip.arrayBuffer()).byteLength, 128)
console.log(
  JSON.stringify(
    {
      ...info,
      checkedAt: new Date().toISOString(),
      anonymousPaths: results.length,
      matchedBytes: results.reduce((n, r) => n + r.bytes, 0),
      redirects: 4,
      range: clip.status,
    },
    null,
    2,
  ),
)
