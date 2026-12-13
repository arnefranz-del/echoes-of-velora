/** Import the save produced by touch.mjs on an isolated loopback copy.
 * The launch server must serve the same revision as the recorded session. */
import { firefox } from 'playwright'
import fs from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const target = new URL(process.env.SITE || 'http://127.0.0.1:4173')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname), 'Use a local build')
const origin = target.origin
const dir = process.env.RECORD || '.local/touch'
const exported = await fs.readFile(dir + '/export.json')
const expected = JSON.parse(exported)
const manifest = JSON.parse(await fs.readFile(dir + '/touch.json', 'utf8'))
assert.equal(manifest.emulation, true)
assert.deepEqual(manifest.errors, [])
if (process.env.REVISION) assert.equal(manifest.commit, process.env.REVISION)
const browser = await firefox.launch()
const page = await browser.newPage({ viewport: { width: 1180, height: 664 } })
const issues = [],
  resources = new Set()
page.on('pageerror', (e) => issues.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') issues.push(m.text().slice(0, 200))
})
page.on('response', (r) => {
  if (r.status() >= 400) issues.push([r.status(), new URL(r.url()).pathname])
})
page.setDefaultTimeout(120000)
await page.route('**/*', (route) => {
  const target = new URL(route.request().url())
  if (target.origin !== origin && ['http:', 'https:'].includes(target.protocol)) {
    issues.push(target.origin)
    return route.abort()
  }
  resources.add(target.pathname)
  return route.continue()
})
const read = () => page.evaluate(() => window.veloraStatus())
async function wait(check, arg) {
  const t = await page.waitForFunction(check, arg)
  await t.dispose()
}
const ready = () =>
  wait(() => {
    const s = window.veloraStatus()
    return s.mode === 'play' && s.frames >= 2 && s.audio === 'running'
  })
try {
  console.log('Isolated migration test on Firefox', browser.version(), origin, new Date().toISOString())
  await page.goto(origin + '/')
  await page.locator('#constellation').waitFor({ state: 'attached' })
  await page.locator('#start').click()
  await wait(() => window.veloraStatus?.().mode === 'home')
  assert.equal(await page.locator('#continue').isVisible(), false)
  assert.equal((await read()).options.lang, 'de')
  await page.locator('[data-open=settings]').click()
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#import-save')])
  await chooser.setFiles({ name: 'export.json', mimeType: 'application/json', buffer: exported })
  await page.locator('#panel[open][data-page=replace]').waitFor()
  await page.click('#confirm')
  await ready()
  const arrived = await read()
  assert.deepEqual(arrived.save, expected)
  assert.deepEqual(arrived.warnings, [])
  assert.equal(arrived.issue, undefined)
  assert.equal(arrived.commit, manifest.commit)
  assert.equal(arrived.version, manifest.game)
  assert.equal(arrived.save.era, 2126)
  assert.ok(arrived.save.flags.includes('water'))
  assert.deepEqual(arrived.position, expected.place)
  await page.screenshot({ path: dir + '/archive-migrated.png' })
  await page.keyboard.press('Escape')
  await wait(() => window.veloraStatus().mode === 'pause')
  const again = (await read()).save
  await page.reload()
  await page.click('#continue')
  await ready()
  assert.deepEqual((await read()).save, again)
  assert.deepEqual(issues, [])
  const list = Array.from(resources).filter((p) => p.startsWith('/'))
  assert.equal(list.filter((p) => p.endsWith('.glb')).length, 19)
  assert.equal(list.filter((p) => p.endsWith('.hdr')).length, 2)
  console.log(
    'Local requests only, same saved position restored in 2126, verified on reload',
    list.length,
    'local URLs',
  )
  console.log('PASS', manifest.commit, 'Firefox', browser.version(), new Date().toISOString())
} catch (error) {
  console.error(issues, await read().catch(() => ({})))
  await page.screenshot({ path: dir + '/archive-failed.png' }).catch(() => {})
  throw error
} finally {
  await browser.close()
}
