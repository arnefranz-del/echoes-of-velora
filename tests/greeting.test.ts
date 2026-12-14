import assert from 'node:assert/strict'
import test from 'node:test'
import { bird, flightLength } from '../src/render/portraits/flight'
import { portraits } from '../src/render/portraits/poses'
import { Response, spot } from '../src/render/portraits/response'
import { HEIGHT, WIDTH, mix, Skin, vertex } from '../src/render/portraits/surface'

for (const [scene, actors] of Object.entries(portraits)) {
  for (const cat of actors) {
    const label = scene + ' ' + cat.name
    const [px, py] = cat.paw
    test(label + ' can tell a nose, a paw and a tail from the scenery', () => {
      assert.equal(spot(cat, ...cat.nose), 'head')
      assert.equal(spot(cat, ...cat.paw), 'fur')
      for (const pt of cat.tail) assert.equal(spot(cat, ...pt), 'tail')
      for (const other of actors)
        if (other !== cat) {
          assert.equal(spot(cat, ...other.nose), undefined)
          assert.equal(spot(cat, ...other.paw), undefined)
          assert.equal(spot(cat, ...other.tail[3]), undefined)
        }
      assert.equal(spot(cat, WIDTH * 0.23, HEIGHT * 0.67), undefined)
      assert.equal(spot(cat, px, 40), undefined)
    })
    test(label + ' watches before reaching, commits to a single strike and settles', () => {
      for (const hz of [18, 30, 60]) {
        const s = new Response(cat, 0)
        s.watch(px, py, 0, true)
        s.step(0.05)
        assert.ok(s.pose.eyesY > s.pose.y)
        assert.equal(s.lift, 0)
        let highest = 0,
          strokes = 0,
          wasUp = false
        for (let i = 1; i <= 5 * hz; i++) {
          const now = i / hz + 0.05
          if (now < 2.8) s.watch(px, py, now, true)
          if (now > 2.8) s.leave(now)
          s.step(now)
          if (s.lift > 0 && !wasUp) strokes++
          wasUp = s.lift > 0
          highest = Math.max(highest, s.lift)
          if (s.bat > 0.9) assert.ok(s.lift > 0.78)
        }
        assert.equal(highest, 1)
        assert.equal(strokes, 1)
        assert.equal(s.pose.focus, 0)
        assert.equal(Math.abs(s.pose.x), 0)
        assert.equal(s.lift, 0)
      }
    })
    test(label + ' cancels a quick pass and gives a tail tap its own response', () => {
      const s = new Response(cat, 0)
      s.watch(px, py, 0, true)
      s.leave(0.04)
      s.step(0.25)
      assert.equal(s.lift, 0)
      s.watch(...cat.tail.at(-1)!, 0.4, false, 'tail')
      s.step(0.56)
      assert.ok(s.pose.listen > 0 && s.pose.calling > 0)
      assert.ok(s.tail > 0 && s.tail < 1)
      assert.equal(s.lift, 0)
      s.step(1.38)
      assert.equal(s.tail, 1)
      s.watch(...cat.nose, 1.4, false, 'head')
      s.step(1.67)
      assert.equal(s.pose.wink, 1)
      assert.equal(s.lift, 0)
    })
  }
}

test('Both birds start at the photographed silhouettes and finish out of sight', () => {
  assert.ok(flightLength < 5)
  assert.deepEqual(bird(0, 0, 0), { x: 1044, y: 201, u: 0 })
  assert.deepEqual(bird(0, 0, 1), { x: 1208, y: 190, u: 0 })
  for (const i of [0, 1]) {
    assert.ok(bird(0, 1, i).x > WIDTH)
    for (const n of [0, 1]) {
      const mid = bird(0.5, n, i)
      assert.ok(mid.y < 225 && mid.x <= WIDTH)
      assert.ok(bird(1, n, i).y < 0)
    }
  }
})

test('Stroking the brow earns a slow blink, not a flurry of paw strikes', () => {
  const cat = portraits.past[0]
  const s = new Response(cat, 0)
  const [x, y] = cat.skull
  for (let i = 0; i < 80; i++) {
    const t = i / 30,
      at = x + Math.sin(t * 5) * cat.radius * 0.68
    s.watch(at, y, t, false)
    s.pet(t, at, y)
    s.step(t)
    if (i === 13) assert.equal(s.pose.wink, 1)
    if (i === 38) assert.equal(s.pose.wink, 0)
    assert.equal(s.lift, 0)
    assert.equal(s.pose.calling, 0)
  }
})

test('Colour interpolation retains individual fur channels and opaque edges', () => {
  for (const a of [0xffffff, 0x08070b, 0x00ff81, 0xff00ff, 0, 0x58a123]) {
    for (const b of [0x00ff00, 0x100817, 0xff00ff, 0, 0xedecef]) {
      for (let f = 0; f <= 256; f++) {
        const color = mix(a | 0xff000000, b | 0xff000000, f)
        for (const shift of [0, 8, 16]) {
          const u = (a >> shift) & 255,
            v = (b >> shift) & 255
          assert.equal((color >> shift) & 255, Math.floor((u * (256 - f) + v * f) / 256))
        }
        assert.equal(color >>> 24, 255)
      }
    }
  }
})

test('Projected patches leave the last row and column of the cover intact', () => {
  for (const step of [5, 9]) {
    for (const w of [24, 26, 27, 28, 30]) {
      const h = w + 2
      const texture = Int32Array.from({ length: w * h }, (_, i) => 0xff010101 | (i * 97))
      const pixels = new Int32Array(texture.length)
      const surface = Object.assign(Object.create(Skin.prototype) as Skin, {
        w,
        h,
        texture,
        pixels,
        show() {},
      })
      const grid = Array.from({ length: Math.ceil(h / step) + 1 }, (_, y) =>
        Array.from({ length: Math.ceil(w / step) + 1 }, (_, x) => {
          const p = vertex(Math.min(w, x * step), Math.min(h, y * step))
          if (p.u > 0 && p.v > 0 && p.u < w && p.v < h) {
            p.x += 0.51
            p.y -= 0.23
          }
          return p
        }),
      )
      surface.project(grid, step)
      assert.notDeepEqual(pixels, texture)
      for (let k = 0; k < pixels.length; k++) {
        if (k % w === w - 1 || k >= w * (h - 1)) assert.equal(pixels[k], texture[k])
        assert.equal(pixels[k] >>> 24, 255)
      }
    }
  }
})
