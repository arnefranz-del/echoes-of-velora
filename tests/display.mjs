/** The title can show the initial resolution without loading the scene. Real
 * full-screen requests originate on a checkbox. Unsupported browsers omit it. */
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium, firefox } from 'playwright'
const site = new URL('/play/', process.env.SITE || 'http://127.0.0.1:4173')
const dir = process.env.RECORD
if (dir) await mkdir(dir, { recursive: true })
const chrome = !!process.env.CHROME
const browser = chrome ? await chromium.launch({ channel: 'chrome' }) : await firefox.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(25000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site.href)
  await page.click('[data-open=settings]')
  const size = page.locator('#quality-size')
  assert.equal(await page.isVisible('#quality-rate'), false)
  assert.equal(await page.textContent('#quality-rate'), '')
  assert.match(await size.textContent(), /1600 × 900/)
  await page.selectOption('#pref-quality', 'high')
  assert.match(await size.textContent(), /1920 × 1080 · Full HD/)
  if (dir) await page.screenshot({ path: dir + '/hd.jpg', quality: 94 })
  await page.setViewportSize({ width: 1024, height: 690 })
  await page.waitForFunction(() => document.querySelector('#quality-size').textContent.includes('1024 × 690'))
  assert.doesNotMatch(await size.textContent(), /Full HD/)
  assert.equal((await page.evaluate(() => window.veloraStatus())).mode, 'home')
  assert.equal(
    await page.evaluate(
      () =>
        performance
          .getEntriesByType('resource')
          .filter(
            (e) => e.name.includes('/art/') || e.name.includes('/cats/') || e.name.includes('/assets/view-'),
          ).length,
    ),
    0,
  )
  const toggle = page.locator('#pref-fullscreen')
  if (
    await page.evaluate(
      () => document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function',
    )
  ) {
    assert.equal(await toggle.isChecked(), false)
    await toggle.click()
    await page.waitForFunction(
      () =>
        document.fullscreenElement ||
        !document.querySelector('#pref-fullscreen').closest('label').nextElementSibling.hidden,
    )
    if (await page.evaluate(() => !!document.fullscreenElement)) {
      if (dir) await page.screenshot({ path: dir + '/full.jpg', quality: 94 })
      assert.equal(await toggle.isChecked(), true)
      await toggle.click()
      await page.waitForFunction(() => !document.fullscreenElement)
      assert.equal(await toggle.isChecked(), false)
      console.log('Entered and left full screen')
    } else {
      assert.equal(await toggle.isChecked(), false)
      console.log('Full screen declined, retained window mode')
    }
  } else assert.equal(await toggle.count(), 0)
  await page.selectOption('#pref-lang', 'en')
  assert.match(await size.textContent(), /At launch/)
  await page.click('#done')
  assert.equal((await page.evaluate(() => window.veloraStatus())).mode, 'home')
  assert.deepEqual(errors, [])
  console.log('PASS', browser.version(), 'size, language and title access')
} finally {
  await browser.close()
}
