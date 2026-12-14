import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { edition, discovery } from '../tools/editions'

const source = readFileSync('index.html', 'utf8')
const origin = 'https://velora.invalid'
const repo = 'https://github.com/arnefranz-del/echoes-of-velora'
for (const language of ['de', 'en']) {
  test(language + ' ships its own complete copy, share card, game data and useful links without JS', () => {
    const english = language === 'en'
    const page = edition(source, english, origin)
    const home = origin + (english ? '/en/' : '/')
    assert.ok(page.includes('<html lang="' + language + '"'))
    assert.ok(page.includes('<link rel="canonical" href="' + home + '"'))
    assert.ok(page.includes('hreflang="de" href="' + origin + '/"'))
    assert.ok(page.includes('hreflang="en" href="' + origin + '/en/"'))
    assert.ok(page.includes('property="og:url" content="' + home + '"'))
    assert.ok(page.includes('property="og:locale" content="' + (english ? 'en_GB' : 'de_DE') + '"'))
    assert.ok(page.includes('href="' + repo + '"'))
    assert.ok(page.includes('href="/credits.txt"'))
    assert.match(
      page,
      english ? /<title>Echoes of Velora .+3D cat adventure/ : /<title>Echoes of Velora .+3D-Katzenspiel/,
    )
    assert.equal(page.match(/aria-current="true"/g)?.length, 1)
    assert.ok(
      page.includes(
        'lang="' + language + '" aria-label="' + (english ? 'English' : 'Deutsch') + '" aria-current="true"',
      ),
    )
    const plays = [...page.matchAll(/href="\/play\/\?lang=(\w+)"/g)]
    assert.ok(plays.length >= 2 && plays.every(([, lang]) => lang === language))
    assert.ok(!/data-en[=-]|<video|<track|\.mp4|\.vtt|#film|<iframe|%VITE/.test(page))
    const json = page.match(/<script type="application\/ld\+json">(.+?)<\/script>/)
    assert.ok(json)
    const schema = JSON.parse(json[1])
    assert.equal(schema.url, home)
    assert.equal(schema['@type'], 'VideoGame')
    assert.equal(schema.name, 'Echoes of Velora')
    assert.equal(schema.image, origin + '/media/share.jpg')
    assert.equal(schema.isAccessibleForFree, true)
    assert.ok(!schema.aggregateRating)
    assert.ok(page.includes('name="description" content="' + schema.description + '"'))
    assert.match(schema.description, /Feli.+1926.+Tayo.+2126/)
    assert.ok(page.includes(english ? 'Play in browser' : 'Im Browser spielen'))
    const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id)
    assert.equal(ids.length, new Set(ids).size)
    for (const [, anchor] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(anchor), anchor)
    for (const [, asset] of page.matchAll(/(?:href|src)="(\/(?:media|fonts|licenses)\/[^"]+)"/g)) {
      assert.ok(readFileSync('public' + asset).length > 0, asset)
    }
  })
}
test('Both editions and the browser game have discoverable canonical paths', () => {
  const files = discovery(origin)
  assert.ok(files['robots.txt'].includes('Sitemap: ' + origin + '/sitemap.xml'))
  const entries = [...files['sitemap.xml'].matchAll(/<loc>(.*?)<\/loc>/g)].map((x) => x[1])
  assert.deepEqual(entries, [origin + '/', origin + '/en/', origin + '/play/'])
})
test('Unsupported nested translations fail the site build', () => {
  assert.throws(
    () => edition(source.replace('</main>', '<p data-en="Test"><em>Test</em></p></main>'), true, origin),
    /Translation/,
  )
})
