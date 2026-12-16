/** Play real 1926 / 2126 frames, without touching the 3D game or a save. */
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
const site = new URL(process.env.SITE || 'http://127.0.0.1:4173').origin
const browser = process.env.CHROME
  ? await chromium.launch({ channel: 'chrome' })
  : await (process.env.WEBKIT ? webkit : firefox).launch()
const errors = []
const day = '2026-03-14'
async function open(width, height, english, touch, sharing, retry = false) {
  const page = await browser.newPage({
    baseURL: site,
    viewport: { width, height },
    hasTouch: touch,
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    const u = new URL(req.url())
    if (u.origin !== site || /\/(art|cats|play)\/|three-/.test(u.pathname) || req.method() !== 'GET')
      errors.push(req.method() + ' ' + u)
  })
  page.setDefaultTimeout(12000)
  await page.addInitScript((mode) => {
    window.events = []
    const share = async (value) => {
      window.events.push(['share', value])
      if (mode === 'cancel') throw new DOMException('Cancelled', 'AbortError')
    }
    const writeText = async (value) => {
      if (mode === 'manual') throw new Error('Clipboard blocked')
      window.events.push(['copy', value])
    }
    Object.defineProperties(navigator, {
      share: { value: ['native', 'cancel'].includes(mode) ? share : undefined },
      clipboard: { value: { writeText } },
    })
  }, sharing)
  let blocked = false
  if (retry)
    await page.route('**/media/copper.webp', (route) => {
      blocked = true
      return route.abort()
    })
  const path = english ? '/en/trail/' : '/spur/'
  await page.goto(path + '?d=' + day + '&discard=me')
  await page.evaluate(() => document.fonts.ready)
  if (retry) {
    await page.locator('#advance:not([disabled])').waitFor()
    assert(blocked)
    assert.match(await page.locator('#advance').innerText(), /Erneut|Try again/i)
    await page.unroute('**/media/copper.webp')
    await page.locator('#advance').click()
  }
  await page.locator('#goal').waitFor()
  assert.equal(await page.locator('time').getAttribute('datetime'), day)
  assert.equal(await page.locator('.langs a[aria-current]').getAttribute('lang'), english ? 'en' : 'de')
  assert.equal(
    await page.locator('.langs a:not([aria-current])').getAttribute('href'),
    site + (english ? '/spur/' : '/en/trail/') + '?d=' + day,
  )
  assert.equal(
    await page.locator('.main-game').getAttribute('href'),
    english ? '/play/?lang=en' : '/play/?lang=de',
  )
  assert.equal(await page.locator('footer a').first().getAttribute('href'), path)
  return page
}
async function play(width, height, english, mode, sharing, retry = false) {
  const page = await open(width, height, english, mode === 'touch', sharing, retry)
  const at = (id) => page.locator('#' + id)
  const next = () =>
    mode === 'keys'
      ? at('advance').press('Enter')
      : mode === 'touch'
        ? at('advance').tap()
        : at('advance').click()
  const same = async (previous, label) => {
    const box = await page.locator('.picture').boundingBox()
    for (const k of ['x', 'y', 'width', 'height'])
      assert(
        Math.abs(previous[k] - box[k]) <= 1,
        width + ' ' + mode + ' ' + label + ' ' + k + ' ' + previous[k] + ' → ' + box[k],
      )
  }
  for (let i = 0; i < 3; i++) {
    await at('goal').waitFor()
    assert.equal(await at('era').textContent(), '1926')
    const target = await at('goal').evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)])
    const targetText = await at('aim').textContent()
    assert(targetText.includes(target[0] + '') && targetText.includes(target[1] + ''))
    assert.match(targetText, /Pfote|Paw print/)
    const before = await page.locator('.picture').boundingBox()
    assert(
      before.y >= 0 && before.y + before.height <= height,
      'Picture above fold at ' + width + '×' + height,
    )
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await next()
    await at('pick').waitFor()
    assert.equal(await at('era').textContent(), '2126')
    assert(await at('goal').isHidden())
    assert.doesNotMatch(await at('aim').textContent(), /Pfote|Paw print/)
    await same(before, 'jump')
    if (mode === 'keys') {
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'pick')
      for (const axis of [0, 1]) {
        let delta = target[axis] - 50
        const direction = axis === 0 ? (delta > 0 ? 'Right' : 'Left') : delta > 0 ? 'Down' : 'Up'
        for (let n = Math.abs(delta); n > 0; n -= n >= 5 ? 5 : 1)
          await page.keyboard.press((n >= 5 ? 'Shift+' : '') + 'Arrow' + direction)
      }
      await page.keyboard.press(i % 2 ? 'Enter' : 'Space')
    } else {
      const x = before.x + (before.width * target[0]) / 100,
        y = before.y + (before.height * target[1]) / 100
      if (mode === 'touch') await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
    await at('points').waitFor()
    assert.match(await at('points').textContent(), /^100 /)
    assert.equal(await page.locator('.scores strong').nth(i).textContent(), '100')
    assert(await page.locator('.thread').isVisible())
    assert(await at('pick').isHidden())
    await same(before, 'review')
    await next()
  }
  await at('results').waitFor()
  assert.match(await at('points').textContent(), /^300 /)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(await page.evaluate(() => window.events), [])
  const clean = site + (english ? '/en/trail/' : '/spur/') + '?d=' + day
  await at('share').click()
  const events = await page.evaluate(() => window.events)
  if (sharing === 'native' || sharing === 'cancel') {
    assert.equal(events.length, 1)
    assert.equal(events[0][0], 'share')
    assert.equal(events[0][1].url, clean)
    assert.match(events[0][1].text, /300/)
    if (sharing === 'cancel') assert.equal(await at('shared').textContent(), '')
  } else if (sharing === 'manual') {
    assert((await at('manual').inputValue()).endsWith(clean))
    assert(await at('manual').isVisible())
  } else {
    assert.equal(events.length, 1)
    assert.equal(events[0][0], 'copy')
    assert(events[0][1].endsWith(clean))
    assert.match(events[0][1], /300/)
  }
  if (mode === 'keys') {
    const [file] = await Promise.all([page.waitForEvent('download'), at('save-card').click()])
    assert.equal(file.suggestedFilename(), 'Velora-' + day + '-300.jpg')
    const data = await (await import('node:fs/promises')).readFile(await file.path())
    const frame = data.indexOf(Buffer.from([0xff, 0xc0]))
    assert(frame > 0)
    assert.deepEqual([data.readUInt16BE(frame + 7), data.readUInt16BE(frame + 5)], [1200, 630])
    await file.delete()
  }
  await at('copy').click()
  if (sharing === 'manual') assert.equal(await at('manual').inputValue(), clean)
  else assert.deepEqual(await page.evaluate(() => window.events.at(-1)), ['copy', clean])
  await at('again').click()
  await at('goal').waitFor()
  assert.deepEqual(await page.locator('.scores strong').allTextContents(), ['–', '–', '–'])
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  await page.close()
  console.log(width, height, english ? 'en' : 'de', mode, sharing, retry ? 'retry passed' : 'passed')
}
try {
  await play(1440, 900, false, 'keys', 'copy')
  await play(390, 844, true, 'touch', 'native')
  await play(320, 568, false, 'touch', 'manual')
  await play(812, 375, true, 'touch', 'copy')
  await play(568, 320, false, 'touch', 'copy')
  await play(667, 375, true, 'touch', 'native')
  await play(1010, 730, false, 'mouse', 'cancel', true)
  await play(1280, 720, true, 'mouse', 'copy')
  const page = await open(740, 920, false, true, 'manual')
  await page.locator('#advance').click()
  await page.locator('#pick').click({ position: { x: 1, y: 1 } })
  assert.match(await page.locator('#points').textContent(), /^0 /)
  await page.close()
  assert.deepEqual(errors, [])
  console.log(browser.browserType().name(), browser.version(), 'all daily trails passed')
} finally {
  await browser.close()
}
