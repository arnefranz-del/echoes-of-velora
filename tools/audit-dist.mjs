import { readdir, stat, readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'

const entries = await readdir('dist', { recursive: true, withFileTypes: true })
for (const item of entries) assert(!item.isSymbolicLink(), 'Unexpected link ' + item.name)
const files = entries
  .filter((item) => item.isFile())
  .map((item) => relative('dist', join(item.parentPath, item.name)).split(sep).join('/'))
  .sort()
assert(files.length <= 20000, 'Too many assets on Workers Free')
const icons = {
  'apple-touch-icon.png': 180,
  'velora-192.png': 192,
  'velora-512.png': 512,
  'velora-maskable.png': 512,
}
const routes = [
  'velora.webmanifest',
  ...Object.keys(icons),
  'index.html',
  'play/index.html',
  '404.html',
  '_headers',
  'version.json',
  'credits.txt',
  'missing.css',
  'favicon.svg',
]
const media = [
  'menu',
  'past',
  'future',
  'tabby',
  'blue',
  'workshop',
  'copper-1926',
  'copper',
  'glass-1926',
  'glass',
  'stars-1926',
  'stars',
].map((n) => 'media/' + n + '.webp')
media.push('media/share.jpg', 'media/velora.mp4')
for (const lang of ['de', 'en']) media.push(`media/letter-${lang}.vtt`, `media/sound-${lang}.vtt`)
const licenses = ['CC-BY-4.0', 'CC0-1.0', 'three-MIT', 'velora-MIT', 'vite-MIT', 'rolldown-MIT'].map(
  (n) => 'licenses/' + n + '.txt',
)
const fonts = [
  'cormorant-garamond.woff2',
  'manrope.woff2',
  'cormorantgaramond-OFL.txt',
  'manrope-OFL.txt',
].map((n) => 'fonts/' + n)
const required = new Set([...routes, ...media, ...licenses, ...fonts])
for (const path of required) await stat('dist/' + path)
const tiles = [
  'bark',
  'brick',
  'bronze',
  'clay',
  'grass',
  'linen',
  'paving',
  'plank',
  'rug',
  'slate',
  'stone',
  'verdigris',
  'wall',
]
const maps = tiles.flatMap((name) => ['', '-n', '-arm'].map((suffix) => name + suffix + '.webp'))
maps.push('alpine.hdr', 'dawn.hdr', 'sunset.hdr', 'twilight.hdr', 'foliage.webp', 'lily.webp', 'palazzo.webp')
const game = new Set([
  ...maps.map((n) => 'art/' + n),
  ...['1926', '2126', 'back', 'front'].map((n) => 'cats/' + n + '.webp'),
  ...[
    'alarm',
    'barrel',
    'basket',
    'bench',
    'books',
    'box',
    'bush',
    'case',
    'drawer',
    'ladder',
    'lamp',
    'log',
    'mantel',
    'planter',
    'regulator',
    'shelf',
    'street',
    'watch',
    'watering',
  ].map((n) => 'models/' + n + '.glb'),
])
for (const path of game) await stat('dist/' + path)
let max = 0,
  bytes = 0
const hash = createHash('sha256')
const provenance = (await readFile('docs/assets.md', 'utf8')) + (await readFile('docs/cats.md', 'utf8'))
for (const path of files) {
  assert(
    required.has(path) || game.has(path) || /^assets\/[\w-]+\.(?:css|js)$/.test(path),
    'Unknown delivery path ' + path,
  )
  const data = await readFile('dist/' + path)
  const size = data.length
  assert(size > 0 && size < 25 * 1024 ** 2, 'Invalid size ' + path)
  if (Object.hasOwn(icons, path)) {
    assert.equal(data.readUInt32BE(16), icons[path], path)
    assert.equal(data.readUInt32BE(20), icons[path], path)
  }
  if (game.has(path) || media.includes(path) || Object.hasOwn(icons, path)) {
    assert(provenance.includes(path.split('/').pop()), 'Missing rights entry ' + path)
    assert(data.equals(await readFile('public/' + path)), 'Modified static file ' + path)
  }
  if (path.endsWith('.glb')) {
    assert.equal(data.toString('ascii', 0, 4), 'glTF')
    assert.equal(data.readUInt32LE(4), 2)
    assert.equal(data.readUInt32LE(8), size)
    const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
    assert(
      gltf.buffers.every((b) => !b.uri) && gltf.images.every((i) => !i.uri && Number.isInteger(i.bufferView)),
      'External model dependency ' + path,
    )
  }
  max = Math.max(max, size)
  bytes += size
  hash.update(path).update(data)
}
assert((await readFile('dist/licenses/velora-MIT.txt')).equals(await readFile('LICENSE')))
assert((await readFile('dist/licenses/three-MIT.txt')).equals(await readFile('node_modules/three/LICENSE')))
const info = JSON.parse(await readFile('dist/version.json', 'utf8'))
assert.equal(info.version, JSON.parse(await readFile('package.json', 'utf8')).version)
assert.equal(info.builtAt, new Date(info.builtAt).toISOString())
assert(!info.commit || /^[a-f0-9]{40}$/.test(info.commit))
assert.equal(new URL(info.siteURL).protocol, 'https:')
console.log({
  version: info.version,
  commit: info.commit || 'local preview',
  files: files.length,
  gameAssets: game.size,
  bytes,
  largest: max,
  sha256: hash.digest('hex'),
})
