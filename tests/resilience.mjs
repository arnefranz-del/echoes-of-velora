/** Run against a preview build with Playwright Firefox. All storage is disposable. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { firefox } from 'playwright'

const site = new URL('/play/', process.env.SITE || 'http://127.0.0.1:4173')
const slot = 'velora.save.v1'
const browser = await firefox.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 720, height: 405 },
  locale: 'de-DE',
  reducedMotion: 'reduce',
})
const page = await context.newPage()
page.setDefaultTimeout(90000)
const read = () => page.evaluate(() => window.veloraStatus())
async function wait(check, arg) {
  const match = await page.waitForFunction(check, arg)
  await match.dispose()
}
const mode = (name) => wait((m) => window.veloraStatus?.().mode === m, name)
async function playing(frames = 0) {
  await wait((n) => {
    const s = window.veloraStatus()
    return s.mode === 'failed' || (s.mode === 'play' && s.frames >= n + 2 && s.audio === 'running')
  }, frames)
  const s = await read()
  assert.equal(s.mode, 'play')
  assert.ok(s.metrics.calls > 0 && s.metrics.triangles > 0)
  return s
}
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})

async function pause() {
  await page.keyboard.press('Escape')
  await page.locator('#panel[open][data-page=pause]').waitFor()
  return read()
}
async function turn() {
  const before = await read()
  await page.keyboard.down('q')
  try {
    await wait((yaw) => window.veloraStatus().yaw > yaw + 0.12, before.yaw)
  } finally {
    await page.keyboard.up('q')
  }
  return read()
}

// Damage only the primary slot in the isolated title screen. Any backup,
// exported file or valid progress in this test must come from real gameplay.
async function corrupt(expected) {
  await mode('home')
  await page.evaluate((id) => localStorage.setItem(id, '{"v":'), slot)
  await page.reload()
  await mode('home')
  const s = await read()
  assert.equal(s.issue, expected)
  await page.locator('#save-alert').waitFor()
  assert.equal(await page.isVisible('#continue'), expected === 'recovered')
}

async function startWithNetworkFaults() {
  const missing = new Map([
    ['/art/palazzo.webp', 'facade'],
    ['/models/regulator.glb', 'regulator'],
  ])
  const stalled = new Map([
    ['/models/mantel.glb', 'mantel'],
    ['/art/brick.webp', 'brick'],
    ['/art/dawn.hdr', 'dawn'],
    ['/cats/1926.webp', 'coat'],
  ])
  const delayed = ['/models/lamp.glb', '/art/lily.webp']
  const routes = [...missing.keys(), ...stalled.keys(), ...delayed]
  const hold = Promise.withResolvers()
  const began = new Map()
  const cancelled = new Map()
  const failure = (request) => {
    const key = new URL(request.url()).pathname
    if (began.has(key)) cancelled.set(key, Date.now() - began.get(key))
  }
  page.on('requestfailed', failure)
  const match = (url) => url.origin === site.origin && routes.includes(url.pathname)
  const serve = async (route) => {
    const key = new URL(route.request().url()).pathname
    if (missing.has(key))
      return route.fulfill({ status: 404, contentType: 'text/plain', body: 'Missing test asset' })
    if (stalled.has(key)) {
      // The application must abandon these requests on its own. Real wall time
      // is shared by the four pending transfers, even on a software renderer.
      began.set(key, Date.now())
      return
    }
    await hold.promise
    await route.continue()
  }
  await page.route(match, serve)
  await page.click('[data-open=settings]')
  await page.selectOption('#pref-quality', 'low')
  await page.click('#done')
  await page.click('#start')
  await page.locator('#panel[open][data-page=restart]').waitFor()
  await page.click('#cancel')
  assert.equal((await read()).issue, 'invalid')
  await page.click('#start')
  let state
  try {
    await Promise.all([
      ...routes.map((path) => page.waitForRequest(new URL(path, site).href)),
      page.click('#confirm'),
    ])
    const loading = await read()
    assert.equal(loading.mode, 'loading')
    assert.equal(loading.frames, 0)
    await page.locator('#progress').waitFor()
    hold.resolve()
    state = await playing()
    assert.deepEqual([...cancelled.keys()].sort(), [...stalled.keys()].sort())
    console.log('Abandoned transfers (ms)', Object.fromEntries(cancelled))
  } finally {
    hold.resolve()
    page.off('requestfailed', failure)
    await page.unroute(match, serve)
  }
  assert.equal(state.issue, undefined)
  assert.deepEqual(state.warnings.sort(), [...missing.values(), ...stalled.values()].sort())
  await page
    .locator('#system')
    .filter({ hasText: /Details fehlen/ })
    .waitFor()
  console.log('Missing assets handled, late assets loaded', state.warnings)
  return state.save
}

async function exportSave(expected, selector = '#export-save') {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
  assert.match(file.suggestedFilename(), /^velora-1926-\d+\.json$/)
  const bytes = await readFile(await file.path())
  assert.deepEqual(JSON.parse(bytes.toString()), expected)
  return bytes
}
async function upload(buffer) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#import-save')])
  await chooser.setFiles({ name: 'journey.json', mimeType: 'application/json', buffer })
}
async function checkFiles(original) {
  await turn()
  const { save } = await pause()
  assert.notDeepEqual(save, original)
  const exported = await exportSave(save)
  // Trailing whitespace keeps the JSON valid, so only the size check should reject it.
  const oversized = Buffer.alloc(32769, 32)
  exported.copy(oversized)
  assert.deepEqual(JSON.parse(oversized.toString()), save)
  for (const [buffer, message] of [
    [Buffer.from('{"v":'), /unlesbar/],
    [Buffer.from('{"v":999}'), /neuere Version/],
    [oversized, /unlesbar/],
  ]) {
    await upload(buffer)
    await page.locator('#file-status').filter({ hasText: message }).waitFor({ timeout: 10000 })
    assert.equal((await read()).menu, 'pause')
    assert.deepEqual((await read()).save, save)
  }
  await page.click('#title')
  await corrupt('recovered')
  await page.click('#continue')
  assert.deepEqual((await playing()).save, original)
  const recovered = await pause()
  assert.equal(recovered.issue, undefined)
  await upload(exported)
  await page.locator('#panel[open][data-page=replace]').waitFor()
  await page.click('#cancel')
  assert.deepEqual((await read()).save, original)
  await upload(exported)
  await page.click('#confirm')
  assert.deepEqual((await playing(recovered.frames)).save, save)
  console.log('Corrupt primary, backup recovery, export, rejected files and confirmed import passed')
}

async function graphics() {
  const triangles = {}
  for (const level of ['medium', 'high', 'low']) {
    const paused = await pause()
    await page.click('#settings')
    await page.selectOption('#pref-quality', level)
    await page.click('#done')
    await page.click('#resume')
    const after = await playing(paused.frames)
    assert.equal(after.options.quality, level)
    assert.deepEqual(after.save, paused.save)
    assert.deepEqual(after.warnings, [])
    triangles[level] = after.metrics.triangles
  }
  assert.ok(triangles.high > triangles.low)
  console.log('Rendered triangles after live quality changes', triangles)
}

async function switchTab() {
  const other = await context.newPage()
  let hidden
  try {
    await other.bringToFront()
    hidden = await page.evaluate(() => document.hidden)
  } finally {
    await page.bringToFront()
    await other.close()
  }
  if (hidden || (await read()).mode === 'pause') {
    await mode('pause')
    await wait(() => window.veloraStatus().audio === 'suspended')
    await page.click('#resume')
    console.log('Tab switch hid the game and suspended audio')
  } else console.log('SKIP hidden-state assertion because Firefox kept the background tab visible')
  await playing()
}

async function delayedAudio() {
  const snapshot = await pause()
  await wait(() => window.veloraStatus().audio === 'suspended')
  // Only the disposable browser's first request after a pause is interrupted.
  // Leave the actual device suspended and require a subsequent real resume.
  const gate = await page.evaluateHandle(() => {
    const resume = AudioContext.prototype.resume
    const attempts = []
    AudioContext.prototype.resume = function () {
      attempts.push(performance.now())
      if (attempts.length === 1) return Promise.reject(new Error('Momentary interruption'))
      return resume.call(this)
    }
    return () => {
      AudioContext.prototype.resume = resume
      return attempts
    }
  })
  let attempts
  try {
    await page.click('#resume')
    const after = await playing(snapshot.frames)
    assert.deepEqual(after.save, snapshot.save)
  } finally {
    attempts = await gate.evaluate((release) => release())
    await gate.dispose()
  }
  assert.equal(attempts.length, 2)
  assert.ok(attempts[1] - attempts[0] > 300)
  console.log('An interrupted audio resume recovered once during visible play')
}

async function interruptGraphics() {
  const lost = await page.locator('#city').evaluate((canvas) => {
    const loss = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if (!loss) return false
    loss.loseContext()
    return true
  })
  assert.ok(lost, 'Firefox needs WEBGL_lose_context for this check')
  await mode('failed')
  await wait(() => window.veloraStatus().audio === 'suspended')
  await page
    .locator('#load-status')
    .filter({ hasText: /Grafik unterbrochen/ })
    .waitFor()
}
async function loseContext() {
  const before = await turn()
  await interruptGraphics()
  await page.locator('#reload:focus').waitFor()
  const failed = await read()
  assert.equal(failed.issue, undefined)
  assert.ok(Math.abs(failed.save.yaw - Math.atan2(Math.sin(before.yaw), Math.cos(before.yaw))) < 0.000001)
  await Promise.all([page.waitForEvent('load'), page.click('#reload')])
  await mode('home')
  await page.click('#continue')
  const live = await playing()
  assert.deepEqual(live.save, failed.save)
  assert.deepEqual(live.position, failed.save.place)
  assert.equal(live.issue, undefined)
  assert.deepEqual(live.warnings, [])
  assert.equal(live.options.quality, 'low')
  console.log('WebGL context loss, heading saved, reload and recovery passed')
}

async function titleRoundTrip(paused) {
  await page.click('#title')
  await mode('home')
  assert.equal((await read()).issue, paused.issue)
  assert.ok(await page.isVisible('#continue'))
  await page.click('[data-open=settings]')
  await exportSave(paused.save)
  await page.click('#done')
  await page.click('#continue')
  const live = await playing(paused.frames)
  assert.equal(live.issue, paused.issue)
  assert.deepEqual(live.save, paused.save)
}

async function blockedStorage() {
  // Simulate browser storage failures only. Valid game data still comes from
  // player actions, including a new heading that is absent from the old slot.
  for (const method of ['setItem', 'getItem']) {
    const stored = await page.evaluate((key) => localStorage.getItem(key), slot)
    const restore = await page.evaluateHandle(
      ({ method, slot }) => {
        const original = Storage.prototype[method]
        Storage.prototype[method] = function (key, ...args) {
          if (key === slot)
            throw new DOMException(
              'Storage unavailable',
              method === 'setItem' ? 'QuotaExceededError' : 'SecurityError',
            )
          return original.call(this, key, ...args)
        }
        return () => {
          Storage.prototype[method] = original
        }
      },
      { method, slot },
    )
    let blocked
    try {
      await turn()
      blocked = await pause()
      assert.equal(blocked.issue, 'disabled')
      assert.notDeepEqual(blocked.save, JSON.parse(stored))
      await titleRoundTrip(blocked)
    } finally {
      await restore.evaluate((fn) => fn())
      await restore.dispose()
    }
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), slot), stored)
    const repaired = await pause()
    assert.equal(repaired.issue, undefined)
    assert.ok(Math.abs(repaired.save.yaw - blocked.save.yaw) < 1e-6)
    assert.deepEqual(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), slot), repaired.save)
    await page.click('#resume')
    await playing(repaired.frames)
  }
  console.log('Unreadable and full local storage preserved the latest playthrough and allowed retry')
}

async function competingTab() {
  const first = await pause()
  const second = await context.newPage()
  let external
  try {
    await second.goto(site.href)
    await second.click('#continue')
    await second.waitForFunction(() => window.veloraStatus()?.mode === 'play')
    await second.keyboard.down('c')
    await second.waitForFunction((yaw) => window.veloraStatus().yaw < yaw - 0.1, first.save.yaw)
    await second.keyboard.up('c')
    await second.keyboard.press('Escape')
    await second.locator('#panel[open][data-page=pause]').waitFor()
    external = await second.evaluate(() => window.veloraStatus().save)
    assert.notDeepEqual(external, first.save)
  } finally {
    await second.close()
  }
  await page.bringToFront()
  await page.click('#resume')
  await playing(first.frames)
  await turn()
  const local = await pause()
  assert.equal(local.issue, 'changed')
  await titleRoundTrip(local)
  assert.deepEqual(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), slot), external)
  const camera = await read()
  await page.keyboard.press('p')
  await mode('photo')
  await turn()
  await interruptGraphics()
  const failed = await read()
  assert.equal(failed.issue, 'changed')
  assert.ok(Math.abs(failed.save.yaw - camera.save.yaw) < 1e-6)
  await exportSave(failed.save, '#rescue-save')
  await Promise.all([page.waitForEvent('load'), page.click('#reload')])
  await mode('home')
  await page.click('#continue')
  assert.deepEqual((await playing()).save, external)
  console.log('Second tab kept its save. Local progress remained exportable after graphics loss.')
}

async function changedTitle() {
  await pause()
  await page.click('#title')
  await mode('home')
  assert.ok(await page.isVisible('#continue'))
  await page.click('[data-open=settings]')
  const other = await context.newPage()
  try {
    await other.goto(site.href)
    await other.locator('#continue').waitFor()
    // Both tabs belong to this test's disposable browser context.
    await other.evaluate(() => localStorage.clear())
  } finally {
    await other.close()
  }
  await page.bringToFront()
  assert.equal((await read()).menu, 'settings')
  await page.click('#done')
  await page.locator('#continue').waitFor({ state: 'hidden', timeout: 5000 })
  assert.equal((await read()).issue, undefined)
  console.log('Closing Settings refreshed the title after another tab cleared storage')
}

try {
  console.log('Resilience', site.origin, 'Firefox', browser.version())
  await page.goto(site.href)
  await corrupt('invalid')
  const original = await startWithNetworkFaults()
  await checkFiles(original)
  await graphics()
  await switchTab()
  await delayedAudio()
  await loseContext()
  await blockedStorage()
  await competingTab()
  await changedTitle()
  assert.deepEqual(errors, [])
  console.log('PASS', (await read()).version)
} catch (error) {
  console.error('At failure', await read().catch(() => undefined), errors)
  throw error
} finally {
  await browser.close()
}
