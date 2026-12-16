/** Built release only. SITE=https://… CHROME=1 node tests/site.mjs */
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const site = new URL('/', process.env.SITE || 'http://127.0.0.1:4173')
const browser = await chromium.launch({ channel: process.env.CHROME === '1' ? 'chrome' : 'chromium' })
try {
  const page = await browser.newPage({ baseURL: site.href, reducedMotion: 'reduce' })
  // Observe the two synthesized buffers in this test page only. Let the browser
  // schedule the original calls, without recording system audio or microphone input.
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    const voices = []
    const ids = new Map()
    window.playedNotes = voices
    AudioBufferSourceNode.prototype.start = function (...args) {
      const buf = this.buffer
      if (buf) {
        if (!ids.has(buf)) ids.set(buf, ids.size)
        voices.push({
          id: ids.get(buf),
          when: args[0],
          active: this.context.state,
          audible: buf.getChannelData(0).some((n) => Math.abs(n) > 0.01),
        })
      }
      return start.apply(this, args)
    }
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  const get = async (path) => {
    const response = await page.request.get(path)
    assert.equal(response.status(), 200, path)
    return response
  }
  const { version, builtAt, siteURL, commit } = await (await get('/version.json')).json()
  assert.match(version, /^\d+\.\d+\.\d+/)
  assert.equal(new Date(builtAt).toISOString(), builtAt)
  assert.match(commit, /^[a-f0-9]{40}$/i, 'Missing clean release revision')
  assert.equal(new URL(siteURL).origin, siteURL)
  const el = (selector) => page.locator(selector)
  const text = (selector) => el(selector).textContent()
  const attr = (selector, name) => el(selector).getAttribute(name)

  async function checkYear(year) {
    assert.equal(await attr('html', 'data-year'), year)
    assert.equal(await text('#sketch-year'), year)
    assert.equal(await attr('.years [aria-pressed=true]', 'data-era'), year)
    const photo = '.vista img[aria-hidden=false]'
    assert.equal(await attr(photo, 'id'), year === '1926' ? 'past' : 'future')
    assert.equal(await text('#era-status'), await attr(photo, 'alt'))
    assert.equal(
      await el('#future').evaluate((img) => getComputedStyle(img).opacity),
      year === '2126' ? '1' : '0',
    )
  }

  async function checkLayout(width, height) {
    await page.setViewportSize({ width, height })
    const problems = await page.evaluate(async () => {
      await document.fonts.ready
      const root = document.documentElement
      const failures = root.scrollWidth > root.clientWidth ? ['document'] : []
      const start = document.querySelector('#start').getBoundingClientRect()
      if (start.top < 0 || start.bottom > innerHeight + 1) failures.push('play button below fold')
      for (const selector of [
        '.word',
        '#start',
        '.years',
        '#sow',
        '.plates',
        '.cat-copy h3',
        '#pulse-title',
        '#compare',
        '.reveal-past',
        '.reveal-future',
        '.divide svg',
        '.postcard',
        '#build-status',
        '.fare',
      ]) {
        const box = document.querySelector(selector).getBoundingClientRect()
        if (!box.width || box.left < -1 || box.right > root.clientWidth + 1) failures.push(selector)
      }
      return failures
    })
    assert.deepEqual(problems, [], 'Layout at ' + width + '×' + height)
  }

  await page.goto('/')
  for (const lang of ['de', 'en']) {
    const en = lang === 'en'
    if (en) await el('.locale a[lang=en]').click()
    await el('html[lang=' + lang + '] #constellation').waitFor({ state: 'attached' })
    await page.waitForLoadState('load')
    assert.equal(await attr('.locale [aria-current]', 'lang'), lang)
    const puzzle = el('nav a[href="#pulse"]')
    assert.equal(await puzzle.innerText(), en ? 'First puzzle' : 'Erstes Rätsel')
    assert.deepEqual(await el('nav a').evaluateAll((links) => links.map((a) => a.hash)), [
      '#cats',
      '#pulse',
      '#city',
      '#project',
    ])
    const repo = 'https://github.com/arnefranz-del/echoes-of-velora'
    assert.equal(await attr('footer .repository', 'href'), repo)
    assert.equal(await attr('.daily-link', 'href'), en ? '/en/trail/' : '/spur/')
    assert.equal(await text('.daily-link span'), en ? 'Daily puzzle' : 'Tagesrätsel')
    assert.deepEqual(await el('.build-together a').evaluateAll((links) => links.map((a) => a.href)), [
      repo + '/issues/1',
      repo + '/issues/new?template=02-build.md',
    ])
    assert.deepEqual(await el('.cat-copy h3').allTextContents(), ['Feli', 'Tayo'])
    await page.setViewportSize({ width: 390, height: 844 })
    await el('.menu').click()
    await puzzle.click()
    assert.equal(new URL(page.url()).hash, '#pulse')
    assert.equal(await attr('.menu', 'aria-expanded'), 'false')
    assert.match(await text('#pulse-title'), /Tayo/)
    assert.equal(
      await page.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => new URL(r.name).hostname === 'github.com'),
      ),
      false,
      'The site should work without fetching data from GitHub',
    )
    assert.match(await page.title(), en ? /3D cat adventure/ : /3D-Katzenspiel/)
    assert.equal(await attr('link[rel=canonical]', 'href'), siteURL + (en ? '/en/' : '/'))
    for (const tag of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      assert.equal(await attr(tag, 'content'), siteURL + '/media/share.jpg')
    }
    const coverSize = await page.evaluate(async () => {
      const cover = new Image()
      cover.src = '/media/share.jpg'
      await cover.decode()
      return [cover.naturalWidth, cover.naturalHeight]
    })
    assert.deepEqual(coverSize, [1672, 941])
    assert.equal(await attr('meta[property="og:image:width"]', 'content'), String(coverSize[0]))
    assert.equal(await attr('meta[property="og:image:height"]', 'content'), String(coverSize[1]))
    const play = '/play/?lang=' + lang
    assert.deepEqual(
      await el('a.primary, a.fare').evaluateAll((links) => links.map((a) => a.getAttribute('href'))),
      [play, play],
    )
    assert.match(await (await get(play)).text(), /<canvas[^>]*id="city"/)
    await el('#controls summary').click()
    assert.match(await el('#controls').innerText(), en ? /camera follows/ : /Kamera folgt/)
    await el('#controls summary').click()
    await el('#story summary').click()
    assert.equal(await attr('#story a', 'href'), repo)
    await el('#story summary').click()
    await el('#credits summary').click()
    const sources = el('#credits a[href="/credits.txt"]')
    await sources.focus()
    await sources.press('Enter')
    await el('#notices[open]').waitFor()
    const choices = await el('#notice-doc option').evaluateAll((options) => options.map((o) => o.value))
    assert.equal(new Set(choices).size, 9)
    for (const path of choices) {
      await el('#notice-doc').selectOption(path)
      await page.waitForFunction(() => !document.querySelector('#notice-text').hasAttribute('aria-busy'))
      assert.equal(await attr('#notice-open', 'href'), path)
      assert.equal(await text('#notice-text'), await (await get(path)).text())
    }
    await page.keyboard.press('Escape')
    await el('#notices').waitFor({ state: 'hidden' })
    assert.ok(await sources.evaluate((a) => a === document.activeElement))
    await el('#credits summary').click()
    await el('#build summary').click()
    const label =
      site.origin === siteURL ? (en ? 'Public version' : 'Öffentliche Version') : en ? 'Preview' : 'Vorschau'
    const stamp = new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(new Date(builtAt))
    assert.equal(await text('#build-status'), label + ' ' + version + ' · Build ' + stamp + ' UTC')
    assert.ok(await el('#build-revision').isVisible())
    assert.equal(await text('#build-revision'), 'GitHub · ' + commit.slice(0, 9))
    assert.equal(
      await attr('#build-revision', 'href'),
      'https://github.com/arnefranz-del/echoes-of-velora/commit/' + commit,
    )
    for (const [w, h] of [
      [280, 640],
      [320, 568],
      [375, 667],
      [414, 896],
      [568, 320],
      [844, 390],
      [768, 1024],
      [1024, 768],
      [1440, 900],
      [1920, 1080],
      [2560, 1080],
      [390, 844],
    ]) {
      await page.evaluate(() => window.scrollTo(0, 0))
      await checkLayout(w, h)
    }

    await checkYear('1926')
    const dial = el('#time-slider')
    await dial.focus()
    await dial.press('ArrowRight')
    await checkYear('2126')
    await dial.press('Home')
    await checkYear('1926')
    const dialBox = await dial.boundingBox()
    const x = dialBox.x,
      y = dialBox.y + dialBox.height / 2
    await page.mouse.move(x + 6, y)
    await page.mouse.down()
    await page.mouse.move(x + dialBox.width * 0.58, y, { steps: 5 })
    assert.equal(await el('.hero.seeking').count(), 1)
    await page.mouse.move(x + dialBox.width - 3, y, { steps: 3 })
    await page.mouse.up()
    await checkYear('2126')
    assert.equal(await el('.hero.seeking').count(), 0)
    await el('[data-era="1926"]').click()
    await checkYear('1926')
    await el('[data-era="2126"]').click()
    await checkYear('2126')
    assert.match(await text('#sketch-status'), en ? /planter is empty/ : /Kübel ist leer/)
    await page.keyboard.press('ArrowLeft')
    await checkYear('1926')
    assert.equal(await el('#constellation use').count(), 15)
    assert.equal(await el('#constellation .twinkle').count(), 0)
    assert.match(await text('#local'), en ? /Each memory/ : /Jede Erinnerung/)
    assert.equal(await el('#pulse-play').isVisible(), false)
    const step = async (expected) => {
      await el('#sow').click()
      assert.match(await text('#sketch-status'), expected)
    }
    await step(en ? /soil is dry/ : /Erde ist trocken/)
    await el('[data-era="2126"]').click()
    assert.match(await text('#sketch-status'), en ? /dried out/ : /ausgetrocknet/)
    await step(en ? /soil is dry/ : /Erde ist trocken/)
    await step(en ? /Water runs/ : /Wasser läuft/)
    assert.equal(await el('#pulse-play').isVisible(), false)
    await step(en ? /branch joins/ : /Ast verbindet/)
    await checkYear('2126')
    assert.equal(await el('#tree').evaluate((tree) => getComputedStyle(tree).opacity), '1')
    assert.equal(await text('#sow span'), en ? 'Play again' : 'Noch einmal')
    assert.ok(await el('#pulse-play').isVisible())
    assert.equal(await attr('#pulse-play', 'href'), play)
    await step(en ? /alley is too wide/ : /Gasse ist zu breit/)
    assert.equal(await el('#pulse-play').isVisible(), false)
    await checkYear('1926')
    assert.equal(await page.evaluate(() => localStorage.getItem('velora.save.v1')), null)

    await el('#cats').scrollIntoViewIfNeeded()
    assert.deepEqual(await page.evaluate(() => window.playedNotes), [])
    const playVoices = el('.call')
    assert.equal(await playVoices.count(), 2)
    for (const first of [0, 1]) {
      const current = playVoices.nth(first),
        reply = playVoices.nth(1 - first)
      await current.press('Enter')
      await page.waitForFunction(
        (i) => document.querySelectorAll('.call')[i].dataset.voice === 'calling',
        first,
      )
      await page.waitForFunction(
        (i) => document.querySelectorAll('.call')[i].dataset.voice === 'calling',
        1 - first,
      )
      assert.ok(
        await reply.evaluate((b) =>
          b.textContent.includes(b.closest('article').querySelector('h3').textContent),
        ),
      )
    }
    await el('.call[data-voice]').first().waitFor({ state: 'detached' })
    const notes = await page.evaluate(() => window.playedNotes)
    assert.deepEqual(
      notes.map((n) => n.id),
      [0, 1, 1, 0],
    )
    assert.ok(notes.every((n) => n.active === 'running' && n.audible))
    for (const i of [0, 2]) assert.ok(notes[i + 1].when - notes[i].when >= 0.95)
    assert.equal(await el('#answer').textContent(), '')
    assert.equal(
      await page.evaluate(
        () =>
          performance
            .getEntriesByType('resource')
            .filter((r) => /\/(models|art|cats)\/|\/(play|view)-[^/]+\.js/.test(new URL(r.name).pathname))
            .length,
      ),
      0,
    )
    assert.equal(await page.evaluate(() => localStorage.getItem('velora.save.v1')), null)
    await el('.portrait').first().click()
    await el('#viewer[open] img').waitFor()
    assert.equal(await attr('#viewer img', 'src'), site.origin + '/media/tabby.webp')
    await page.keyboard.press('ArrowRight')
    assert.match(await text('#viewer-title'), /2126/)
    assert.match(await attr('#viewer img', 'alt'), en ? /amber eyes/ : /bernsteinfarben/)
    assert.notEqual(await text('#viewer-title'), await attr('#viewer img', 'alt'))
    assert.equal(await attr('#viewer img', 'src'), site.origin + '/media/blue.webp')
    await el('#viewer img').evaluate((image) => image.decode())
    await page.keyboard.press('Escape')
    await el('.portrait:focus').waitFor()
    const split = el('#compare')
    await split.scrollIntoViewIfNeeded()
    assert.equal(await split.inputValue(), '50')
    assert.equal(await el('.city-views img[aria-hidden="false"]').count(), 2)
    const surface = await split.boundingBox()
    await page.mouse.move(surface.x + surface.width * 0.49, surface.y + surface.height * 0.46)
    await page.mouse.down()
    await page.mouse.move(surface.x + surface.width * 0.76, surface.y + surface.height * 0.46, { steps: 6 })
    await page.mouse.up()
    assert.ok(Math.abs(Number(await split.inputValue()) - 76) < 3)
    await split.press('Home')
    assert.equal(await split.inputValue(), '0')
    assert.equal(await el('.city-views img[aria-hidden="false"]').count(), 1)
    assert.equal(await attr('.city-views img[aria-hidden="false"]', 'src'), '/media/copper.webp')
    await split.press('End')
    assert.equal(await attr('.city-views img[aria-hidden="false"]', 'src'), '/media/copper-1926.webp')
    await el('.reveal-past').click()
    assert.equal(await split.inputValue(), '50')
    await el('.plates').click()
    await el('#viewer[open] img').waitFor()
    assert.match(await text('#viewer-title'), en ? /Copper Market/ : /Kupfermarkt/)
    assert.equal(await attr('#viewer img', 'src'), site.origin + '/media/copper-1926.webp')
    await el('#viewer img').evaluate((image) => image.decode())
    await el('#swap-shot').click()
    assert.equal(await attr('#viewer img', 'src'), site.origin + '/media/copper.webp')
    assert.match(await text('#viewer-title'), /2126/)
    await page.keyboard.press('ArrowRight')
    assert.match(await text('#viewer-title'), en ? /Glass Gardens/ : /Glasgärten/)
    assert.equal(await attr('#viewer img', 'src'), site.origin + '/media/glass.webp')
    await el('#viewer img').evaluate((image) => image.decode())
    await page.keyboard.press('Escape')
    await el('#viewer').waitFor({ state: 'hidden' })
    await el('.plates:focus').waitFor()
    await el('.districts button').last().click()
    await el('.plates').click()
    await el('#viewer[open] img').waitFor()
    assert.match(await text('#viewer-title'), en ? /Star Heights/ : /Sternenhöhe/)
    assert.equal(await attr('#viewer img', 'src'), site.origin + '/media/stars.webp')
    await el('#viewer img').evaluate((image) => image.decode())
    await page.keyboard.press('Escape')
    await el('#viewer').waitFor({ state: 'hidden' })
    const photos = await el('main img').evaluateAll(async (images) =>
      Promise.all(
        images.map(async (img) => {
          await img.decode()
          return img.naturalWidth && img.naturalHeight && img.alt && new URL(img.currentSrc).pathname
        }),
      ),
    )
    assert.deepEqual(photos, [
      ...[
        'past',
        'future',
        'tabby',
        'blue',
        'copper-1926',
        'copper',
        'glass-1926',
        'glass',
        'stars-1926',
        'stars',
      ].map((name) => '/media/' + name + '.webp'),
      '/media/share.jpg',
    ])
    const portraits = await el('.portrait img').evaluateAll((images) =>
      images.map((image) => [
        image.naturalWidth,
        image.naturalHeight,
        Number(image.getAttribute('width')),
        Number(image.getAttribute('height')),
      ]),
    )
    assert.deepEqual(portraits, [
      [...coverSize, ...coverSize],
      [...coverSize, ...coverSize],
    ])
    assert.equal(await el('video, track, a[href$=".mp4"], .film').count(), 0)
    assert.equal(
      await page.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => r.name.endsWith('.mp4')),
      ),
      false,
    )
    console.log(lang, 'build, links, year comparison, layout, puzzle, gallery and images passed')
  }

  assert.match((await get('/media/share.jpg')).headers()['content-type'], /^image\/jpeg/)
  for (const lang of ['de', 'en']) {
    await page.goto('/?lang=' + lang + '#film')
    await page.waitForURL(
      (link) => link.pathname === (lang === 'de' ? '/' : '/en/') && !link.search && link.hash === '#film',
    )
    assert.equal(await attr('html', 'lang'), lang)
    assert.equal(await el('#viewer').isVisible(), false)
    assert.equal(await el('video, track, a[href$=".mp4"]').count(), 0)
    assert.equal(await el('#start').isVisible(), true)
    await page.goto((lang === 'en' ? '/en/' : '/') + '#credits')
    await el('#credits[open] .credit-list').waitFor()
    assert.equal(await attr('html', 'lang'), lang)
  }
  assert.deepEqual(errors, [])
  console.log('Release site passed', { version, commit, builtAt })
} finally {
  await browser.close()
}
