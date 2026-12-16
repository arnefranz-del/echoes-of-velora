/** Visit the workshop in both eras without touching the camera. No injected
 * state, time jumps, mouse steering or use of the centre-view command. */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium, firefox } from 'playwright'
import { renderArgs } from './render-args.mjs'
const cfg = process.env
const url = new URL('/play/', cfg.SITE || 'http://127.0.0.1:4173')
url.searchParams.set('lang', cfg.EN ? 'en' : 'de')
const dir = cfg.RECORD
if (dir) await mkdir(dir, { recursive: true })
const browser = cfg.CHROME
  ? await chromium.launch({
      channel: 'chrome',
      args: renderArgs(url),
    })
  : await firefox.launch()
const page = await browser.newPage({
  viewport: { width: Number(cfg.W || 1280), height: Number(cfg.H || 720) },
})
page.setDefaultTimeout(150000)
const issues = [],
  steps = []
page.on('pageerror', (e) => issues.push(e.message))
page.on('response', (r) => {
  if (r.status() >= 400) issues.push([new URL(r.url()).pathname, r.status()])
})
const read = () => page.evaluate(() => window.veloraStatus())
const down = (k) => page.keyboard.down(k),
  up = (k) => page.keyboard.up(k),
  press = (k) => page.keyboard.press(k)
async function wait(f, arg, ms = 38000) {
  const ticket = await page.waitForFunction(f, arg, { timeout: ms })
  await ticket.dispose()
}
const rest = () =>
  wait(() => {
    const s = window.veloraStatus()
    return s.mode === 'play' && !s.shift && s.onGround && Math.hypot(s.velocity[0], s.velocity[2]) < 0.009
  })
async function delay(t) {
  await wait((v) => window.veloraStatus().time >= v, (await read()).time + t)
}
async function snap(key) {
  const s = await read()
  const hud = await page.locator('#hud').innerText()
  assert.ok(!s.issue && !s.warnings.length && !s.fall)
  assert.equal(s.audio, 'running')
  assert.equal(s.mode, 'play')
  assert.ok(await page.isVisible('#keys'))
  assert.match(hud, /WASD/)
  assert.match(hud, cfg.EN ? /Space/ : /Leertaste/)
  const { yaw, position, selected, metrics, yarn } = s
  steps.push({ key, era: s.save.era, yaw, position, selected, metrics, yarn, hud })
  console.log(key, selected, Number(yaw.toFixed(2)), position, metrics.preset, metrics.reduction)
  if (dir) await page.screenshot({ path: path.join(dir, key + '.jpg'), quality: 95 })
  return s
}
const delta = (x, y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y)))
async function leap(key, era) {
  const s = await read()
  await down(key)
  await press('Space')
  await up(key)
  await wait((t) => {
    const a = window.veloraStatus()
    return a.time > t + 1.3 && a.onGround
  }, s.time)
  await rest()
  const land = await snap(era + '-bench')
  assert.equal(land.selected, 'alarm')
  assert.ok(land.position.y > 1)
  assert.ok(delta(land.yaw, Math.PI / 2) < 0.09)
  assert.equal(land.save.place.y, 0)
  await press('e')
  await delay(0.23)
  const reply = await snap(era + '-alarm')
  assert.equal(reply.save.era, era)
  assert.deepEqual(reply.save.flags, s.save.flags)
  assert.deepEqual(reply.save.found, s.save.found)
  assert.match(
    await page.locator('#toast').innerText(),
    era === 1926 ? /fünf Minuten|Five more minutes/ : /Zweihundert Jahre zu spät|Two hundred years late/,
  )
}
try {
  await page.goto(url.href)
  await page.click('#start')
  await wait(() => ['play', 'failed'].includes(window.veloraStatus().mode), undefined, 150000)
  assert.equal((await read()).mode, 'play')
  assert.equal(await page.locator('.cover-sky').count(), 0, 'The title animation must leave before play')
  await delay(1.3)
  const start = await snap('start')
  assert.ok(start.options.follow)
  assert.equal(start.options.quality, 'auto')
  if (cfg.REVISION) assert.equal(start.commit, cfg.REVISION)
  await press('h')
  await page.locator('#keys').waitFor({ state: 'hidden' })
  await press('h')
  await page.locator('#keys').waitFor()
  await leap('a', 1926)
  // Back away from the table. The view should turn behind the walking
  // cat, with no change of course throughout the same key press.
  await down('x')
  await down('s')
  await wait(() => window.veloraStatus().position.x > 0.599)
  await up('s')
  await up('x')
  await rest()
  const floor = await snap('rug')
  assert.equal(floor.position.y, 0)
  assert.ok(Math.abs(floor.position.z - 5.68) < 0.08)
  assert.ok(delta(floor.yaw, -Math.PI / 2) < 0.09)
  assert.equal(floor.selected, 'yarn')
  await press('e')
  await delay(0.56)
  const chase = await snap('yarn')
  assert.ok(chase.yarn.x > floor.yarn.x + 0.35)
  assert.deepEqual(chase.save.flags, start.save.flags)
  assert.deepEqual(chase.save.found, start.save.found)
  // Check that the normal recovery action still reaches the start.
  await press('Backspace')
  await rest()
  assert.deepEqual((await read()).position, start.position)
  await down('w')
  await wait(() => document.querySelector('#keys [data-key="move"] span.held')?.textContent === 'W')
  await wait(() => window.veloraStatus().position.z < -6.8)
  await up('w')
  await rest()
  await wait(() => !document.querySelector('#keys .held'))
  const well = await snap('basin')
  assert.equal(well.selected, 'well')
  await press('e')
  await wait(() => {
    const s = window.veloraStatus()
    return !s.shift && s.save.era === 2126
  })
  await down('s')
  await wait(() => window.veloraStatus().position.z > 4.5)
  await down('x')
  await wait(() => window.veloraStatus().position.z > 5.33)
  await up('s')
  await up('x')
  await rest()
  const back = await snap('return')
  assert.ok(delta(back.yaw, Math.PI) < 0.09)
  assert.ok(Math.abs(back.position.x) < 0.09)
  await leap('d', 2126)
  await press('Escape')
  await page.click('#settings')
  await page.uncheck('#pref-follow')
  await page.click('#done')
  await page.click('#resume')
  await rest()
  const manual = await read()
  assert.equal(manual.options.follow, false)
  await down('s')
  await delay(1.2)
  await up('s')
  await rest()
  const free = await snap('manual')
  assert.equal(free.yaw, manual.yaw)
  assert.equal(free.position.y, 0)
  assert.deepEqual(issues, [])
  const report = {
    url: url.href,
    version: start.version,
    commit: start.commit,
    browser: browser.version(),
    viewport: page.viewportSize(),
    steps,
    issues,
  }
  if (dir) await writeFile(path.join(dir, 'roam.json'), JSON.stringify(report, null, 2))
  console.log('PASS', report.version, report.commit, report.browser)
} catch (e) {
  console.error('At failure', JSON.stringify(await read().catch(() => ({}))), issues)
  if (dir) await page.screenshot({ path: path.join(dir, 'failed.jpg') }).catch(() => {})
  throw e
} finally {
  await browser.close()
}
