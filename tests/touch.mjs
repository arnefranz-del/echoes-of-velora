/** Follow the first route by touch only and export the resulting save.
 * CDP emulates a narrow landscape viewport. No game state is injected. */
import { chromium } from 'playwright'
import { renderArgs } from './render-args.mjs'
import fs from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const origin = new URL(process.env.SITE || 'http://127.0.0.1:4173').origin
const dir = process.env.RECORD || '.local/touch'
await fs.mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHROME ? 'chrome' : 'chromium',
  args: [...renderArgs(origin), '--autoplay-policy=document-user-activation-required'],
})
const view = { width: 736, height: 360 }
const ctx = await browser.newContext({
  viewport: view,
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
  locale: 'en-GB',
})
const page = await ctx.newPage()
const cdp = await ctx.newCDPSession(page)
// SwiftShader can take several seconds per frame on a busy test machine.
// Only extend the test runner's patience. Keep inputs and game time intact.
const waitBudget = (ms) => (process.env.SWIFTSHADER === '1' ? ms * 5 : ms)
page.setDefaultTimeout(waitBudget(155000))
const data = {
  startedAt: new Date().toISOString(),
  origin,
  browser: process.env.CHROME ? 'Chrome' : 'Chromium',
  version: browser.version(),
  viewport: view,
  emulation: true,
  physical: false,
  errors: [],
  steps: [],
}
const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
const read = () => page.evaluate(() => window.veloraStatus())
const wait = async (f, arg, ms = 160000) => {
  const ticket = await page.waitForFunction(f, arg, { timeout: waitBudget(ms) })
  await ticket.dispose()
}
const settled = () =>
  wait(() => {
    const s = window.veloraStatus()
    return (
      s.mode === 'play' &&
      s.audio === 'running' &&
      s.onGround &&
      s.shift === 0 &&
      s.fall === 0 &&
      Math.hypot(s.velocity[0], s.velocity[2]) < 0.015
    )
  })
const control = (name) => page.locator('#touch [data-control="' + name + '"]')
async function snap(key) {
  const { mode, position, save, selected, audio, touch, issue, warnings, metrics } = await read()
  assert.deepEqual(warnings, [])
  assert.equal(issue, undefined)
  assert.equal(touch, true)
  data.steps.push({ key, mode, position, era: save.era, flags: save.flags, selected, audio, touch, metrics })
  await page.screenshot({ path: dir + '/' + key + '.png' })
  console.log('Touch only', key, save.era, selected, position)
}
async function travel(axis, to) {
  for (let trial = 0; trial < 8; trial++) {
    await settled()
    const s = await read()
    const delta = to - s.position[axis],
      sign = Math.sign(delta)
    if (Math.abs(delta) < 0.25) return
    const b = await control('move').boundingBox()
    assert.ok(b, 'Touch dial is missing')
    // Reduce deflection for sub-metre adjustments. On slow software renderers
    // the release can arrive several frames late, causing repeated overshoots.
    const distance = Math.abs(delta)
    const speed =
      distance > 5 ? 0.9 : distance > 1.65 ? 0.6 : distance > 0.75 ? 0.31 : trial < 4 ? 0.18 : 0.15
    const radius = b.width * 0.485 * sign * speed
    // The joystick is relative to the view at touch-down. The cat can
    // finish a previous leg facing a different part of the street.
    const axisYaw = Math.round(s.yaw / (Math.PI / 2)) * (Math.PI / 2)
    const yaw = s.options.assist && Math.abs(s.yaw - axisYaw) < 0.075 ? axisYaw : s.yaw
    const p = {
      id: 1,
      x: b.x + b.width / 2 + radius * (axis === 'x' ? Math.cos(yaw) : -Math.sin(yaw)),
      y: b.y + b.height / 2 + radius * (axis === 'z' ? Math.cos(yaw) : Math.sin(yaw)),
    }
    const lead = speed > 0.78 ? 0.47 : speed > 0.4 ? 0.18 : 0.08
    await send('touchStart', p)
    try {
      await wait(
        ({ axis, to, sign, lead }) => {
          const s = window.veloraStatus()
          return s.mode !== 'play' || s.fall > 0 || sign * (to - s.position[axis]) < lead
        },
        { axis, to, sign, lead },
        120000,
      )
    } finally {
      await send('touchEnd')
    }
    console.log('walk', axis, to, trial, (await read()).position[axis])
  }
  throw Error('Could not reach ' + axis + ' = ' + to)
}
const z = (v) => travel('z', v),
  x = (v) => travel('x', v)
async function use(name) {
  await settled()
  const s = await read()
  assert.equal(s.selected, name)
  await control('interact').tap()
  if (name === 'well')
    await wait((e) => {
      const s = window.veloraStatus()
      return s.shift === 0 && s.save.era !== e
    }, s.save.era)
  else await wait((f) => window.veloraStatus().save.flags.includes(f), name)
  await settled()
  console.log('Paw', name, (await read()).save.era)
}
page.on('pageerror', (e) => data.errors.push(e.message))
page.on('response', (r) => {
  if (r.status() >= 400) data.errors.push([r.status(), new URL(r.url()).pathname])
})
page.on('console', (m) => {
  if (m.type() === 'error') data.errors.push(m.text().slice(0, 200))
})
try {
  await page.goto(origin + '/?lang=en')
  await page.waitForSelector('#start[href="/play/?lang=en"]')
  await page.locator('#start').tap()
  await page.waitForURL(/play\/\?lang=en/)
  await wait(() => window.veloraStatus?.().mode === 'home')
  assert.equal((await read()).options.lang, 'en')
  assert.equal((await read()).audio, 'locked')
  assert.equal(await page.locator('#continue').isVisible(), false)
  await page.locator('#start').tap()
  await wait(() => ['play', 'failed'].includes(window.veloraStatus().mode))
  assert.equal((await read()).mode, 'play')
  await settled()
  const s = await read()
  assert.equal(s.options.quality, 'auto')
  assert.equal(s.options.follow, true)
  assert.equal(s.metrics.preset, 'low')
  if (process.env.REVISION) assert.equal(s.commit, process.env.REVISION)
  data.commit = s.commit
  data.game = s.version
  data.quality = s.options.quality
  data.gpu = await page.evaluate(() => {
    const gl = document.querySelector('#city').getContext('webgl2')
    return gl.getParameter(
      gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER,
    )
  })
  console.log('Playing', s.version, data.commit, data.gpu)
  await snap('01-awake')
  await z(-6.5)
  await snap('02-pool')
  await use('well')
  await z(-10.93)
  await use('gap')
  await snap('03-gap')
  await z(-7.3)
  await use('well')
  await z(-10.71)
  await x(1.43)
  await use('seed')
  await x(4.33)
  await use('water')
  await snap('04-sprout')
  await x(0)
  await z(-7.25)
  await use('well')
  await z(-16.5)
  assert.equal((await read()).balance, true)
  await snap('05-growth')
  await z(-23.1)
  await snap('06-market')
  await page.tap('#pause')
  await wait(() => window.veloraStatus().mode === 'pause')
  const checkpoint = (await read()).save
  // The browser reload is the sole action outside the touch interface.
  await page.reload()
  await page.locator('#continue').tap()
  await settled()
  assert.deepEqual((await read()).save, checkpoint)
  await snap('07-resume')
  await page.tap('#journal')
  await page.locator('[data-map=city]').tap()
  await page.screenshot({ path: dir + '/08-map.png' })
  await page.tap('#close-panel')
  await settled()
  await page.tap('#pause')
  await wait(() => window.veloraStatus().mode === 'pause')
  const [download] = await Promise.all([page.waitForEvent('download'), page.tap('#export-save')])
  const exported = await fs.readFile(await download.path())
  assert.deepEqual(JSON.parse(exported.toString()), (await read()).save)
  await fs.writeFile(dir + '/export.json', exported)
  assert.deepEqual(data.errors, [])
  data.endedAt = new Date().toISOString()
  await fs.writeFile(dir + '/touch.json', JSON.stringify(data, null, 2))
  console.log('PASS touch-only first puzzle, crossing, reload and map', data.endedAt)
} catch (error) {
  console.error('Failure', await read().catch(() => ({})), data.errors)
  await page.screenshot({ path: dir + '/failure.png' }).catch(() => {})
  throw error
} finally {
  await browser.close()
}
