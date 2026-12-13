/** Exercise the film recovery path with isolated responses in a disposable browser.
 * The application sees a failed stream followed by a normal, on-demand fetch. */
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const site = new URL('/', process.env.SITE || 'http://127.0.0.1:4173')
const browser = await chromium.launch({ channel: process.env.CHROME === '1' ? 'chrome' : 'chromium' })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(75000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let trial = 'play'
  let attempts = 0
  let release
  const hold = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/media/velora.mp4', async (route) => {
    if (route.request().resourceType() === 'media') {
      return route.fulfill({ contentType: 'video/mp4', body: 'Invalid media for recovery test' })
    }
    attempts++
    if (trial === 'cancel') {
      await hold
      return route.abort().catch(() => {})
    }
    if (trial === 'error') return route.fulfill({ status: 404, body: 'Missing film' })
    await route.continue()
  })
  await page.goto(site.href)
  await page.waitForSelector('#constellation', { state: 'attached' })
  assert.equal(attempts, 0)
  const close = async () => {
    await page.keyboard.press('Escape')
    await page.waitForFunction(
      () => !document.querySelector('#viewer').open && !document.querySelector('video').hasAttribute('src'),
    )
  }
  await page.click('.film')
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentSrc.startsWith('blob:') && v.readyState >= 1
  })
  const film = page.locator('video')
  assert.equal(attempts, 1)
  await film.evaluate((v) => {
    v.currentTime = v.duration * 0.72
    return v.play()
  })
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return !v.paused && !v.seeking && v.currentTime > v.duration * 0.72 + 0.16
  })
  await page.waitForFunction(() => {
    const tracks = [...document.querySelector('video').textTracks]
    return (
      tracks.length === 2 &&
      tracks[0].mode === 'showing' &&
      tracks[0].cues?.length === 8 &&
      tracks[1].mode === 'disabled'
    )
  })
  const url = await film.evaluate((v) => v.src)
  await close()
  const gone = await page.evaluate(
    (url) =>
      fetch(url).then(
        () => false,
        () => true,
      ),
    url,
  )
  assert.ok(gone, 'Viewer leaked its local video URL')
  trial = 'cancel'
  const requested = page.waitForRequest((r) => r.resourceType() === 'fetch' && r.url().endsWith('.mp4'))
  await page.click('.film')
  await requested
  await close()
  release()
  await page.click('.portrait')
  await page.locator('#viewer[open] img').waitFor()
  assert.equal(await page.locator('video').getAttribute('src'), null)
  await close()
  trial = 'error'
  await page.click('.film')
  await page.locator('#media-fallback').waitFor()
  assert.equal(await page.locator('#media-fallback').getAttribute('href'), site.origin + '/media/velora.mp4')
  assert.equal(attempts, 3)
  await close()
  await page.unroute('**/media/velora.mp4')
  await page.route('**/media/letter-de.vtt', (route) => route.fulfill({ status: 404, body: 'Unavailable' }))
  await page.goto(site.href)
  await page.click('.film')
  await page.locator('.film-status').filter({ hasText: 'Filmtext' }).waitFor()
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0.25)
  assert.ok(await page.locator('.film-status').isVisible())
  assert.equal(await page.locator('#film-text').inputValue(), 'off')
  assert.ok(await page.locator('#media-fallback').isHidden())
  await page.locator('#film-text').selectOption('sound')
  await page.waitForFunction(() => document.querySelector('video').textTracks[1].cues?.length === 17)
  assert.ok(await page.locator('.film-status').isHidden())
  await close()
  assert.deepEqual(errors, [])
  console.log('PASS missing letter leaves the film and sound captions available')
  console.log(
    'PASS local film retry, seeking, release, cancellation and unavailable clip',
    browser.version(),
    site.origin,
  )
} finally {
  await browser.close()
}
