import { inset, Matte } from '../src/render/portraits/matte'
import { Iris } from '../src/render/portraits/iris'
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
    test(label + ' glances first and turns without reaching for the pointer', () => {
      for (const hz of [18, 30, 60]) {
        const s = new Response(cat, 0)
        s.watch(px, py, 0)
        s.step(0.05)
        assert.ok(s.pose.eyesY > s.pose.y)
        for (let i = 1; i <= 5 * hz; i++) {
          const now = i / hz + 0.05
          if (now < 2.8) s.watch(px, py, now)
          if (now > 2.8) s.leave(now)
          s.step(now)
          assert.equal(s.tail, 1)
          assert.equal(s.pose.calling, 0)
        }
        assert.equal(s.pose.focus, 0)
        assert.equal(Math.abs(s.pose.x), 0)
      }
      assert.equal(cat.turn, scene === 'past' ? 1 : 0.8)
    })
    test(label + ' uses a transparent cutout between the ears and around the tail', () => {
      for (const path of [cat.face, cat.tip]) {
        const xs = path.map((p) => p[0]),
          ys = path.map((p) => p[1])
        const left = Math.min(...xs) - 4,
          top = Math.min(...ys) - 4
        const w = Math.max(...xs) - left + 5,
          h = Math.max(...ys) - top + 5
        const map = new Int32Array(w * h).fill(-1)
        new Matte(path, left, top, w, h).clip(map)
        let inside = 0
        for (let i = 0; i < map.length; i++) {
          const u = left + (i % w) + 0.5,
            v = top + Math.floor(i / w) + 0.5
          if (map[i]) {
            assert.ok(inset(path, u, v) > 0)
            inside++
          }
        }
        assert.ok(inside > w * h * 0.25)
        if (path === cat.face) {
          const sample = ([u, v]: readonly number[]) => map[(Math.round(v) - top) * w + Math.round(u) - left]
          for (const pt of [cat.left.lid, cat.right.lid, cat.nose]) assert.equal(sample(pt), -1)
          assert.equal(sample([cat.skull[0], top + 10]), 0)
        }
      }
    })
    test(label + ' never moves a lid or pulls in surrounding fur during an eye movement', () => {
      for (const eye of [cat.left, cat.right]) {
        const x = Math.floor(eye.lid[0]) - 55,
          y = Math.floor(eye.lid[1]) - 55,
          w = 110
        const original = Int32Array.from({ length: w * w }, (_, i) => {
          const u = x + (i % w) + 0.5,
            v = y + Math.floor(i / w) + 0.5
          if (inset(eye.rim, u, v) <= 0) return 0xff0000ff
          const grey = 1 + ((i * 71) % 64)
          return 0xff000000 | (grey << 8) | (grey << 16)
        })
        const texture = original.slice()
        const iris = new Iris(eye, { x, y, w, original, texture })
        for (const [a, b] of [
          [-1, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
        ]) {
          iris.look(a, b, 0)
          let moved = 0
          for (let i = 0; i < texture.length; i++) {
            if (texture[i] === original[i]) continue
            assert.equal(texture[i] & 255, 0, 'The iris may never sample the red backdrop')
            assert.ok(inset(eye.rim, x + (i % w) + 0.5, y + Math.floor(i / w) + 0.5) > 0)
            moved++
          }
          assert.ok(moved > 8)
        }
        iris.look(0, 0, 1)
        iris.look(0, 0, 0)
        assert.deepEqual(texture, original)
      }
    })
    test(label + ' blinks with fur sampled inside the silhouette', () => {
      for (const eye of [cat.left, cat.right]) {
        const x = Math.floor(eye.lid[0]) - 56,
          y = Math.floor(eye.lid[1]) - 56,
          w = 112
        // Give the pupil a distinct colour so an uncovered pupil cannot
        // pass the test just because the test coat is uniform.
        const original = Int32Array.from({ length: w * w }, (_, k) =>
          inset(eye.pupil, x + (k % w) + 0.5, y + Math.floor(k / w) + 0.5) >= -1 ? 0xff4526ec : 0xff808080,
        )

        new Matte(cat.face, x, y, w, w).clip(original)
        const texture = original.slice()
        const iris = new Iris(eye, { x, y, w, original, texture })
        for (const blink of [0.2, 0.65, 1, 0.6, 0.16]) {
          iris.look(0, 0, blink)
          for (let k = 0; k < texture.length; k++) {
            if (!original[k]) assert.equal(texture[k], 0)
            else assert.ok((texture[k] & 255) >= 15)
          }
          if (blink === 1)
            for (const [u, v] of eye.pupil) {
              const k = (v - y) * w + u - x
              assert.ok((texture[k] & 255) <= 140, 'closed lid covers pupil at ' + [u, v])
            }
        }
        iris.look(0, 0, 0)
        assert.deepEqual(texture, original)
      }
    })
    test(label + ' reserves a stronger flick for the tail', () => {
      const s = new Response(cat, 0)
      s.watch(px, py, 0)
      s.leave(0.04)
      s.step(0.25)
      assert.equal(s.tail, 1)
      s.watch(...cat.tail.at(-1)!, 0.4, 'tail')
      s.step(0.56)
      assert.ok(s.pose.listen > 0 && s.pose.calling > 0)
      assert.ok(s.tail > 0 && s.tail < 1)
      assert.equal(s.flickSize, 1)
      s.step(1.38)
      assert.equal(s.tail, 1)
      s.watch(...cat.nose, 1.4, 'head')
      s.step(1.67)
      assert.equal(s.pose.wink, 1)
      assert.ok(s.tail > 0 && s.tail < 1)
      assert.ok(s.flickSize < 1)
    })
  }
}

test('Two swallows cross the project page in both eras without crossing the cats', () => {
  assert.deepEqual(bird(0, 0, 0, 'past'), { x: 1104, y: 140, u: 0 })
  assert.deepEqual(bird(0, 0, 1, 'past'), { x: 1481, y: 175, u: 0 })
  for (const image of ['past', 'future', 'rooftop'] as const)
    for (const i of [0, 1]) {
      for (const flight of [0, 1, 2]) {
        for (let j = 0; j <= 120; j++) {
          const s = bird(j / 120, flight, i, image)
          assert.ok(s.y <= 201 && s.x > 464)
        }
        assert.ok(bird(1, flight, i, image).y < 0)
      }
    }
})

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

test('Stroking the brow earns a silent slow blink', () => {
  const cat = portraits.past[0]
  const s = new Response(cat, 0)
  const [x, y] = cat.skull
  for (let i = 0; i < 80; i++) {
    const t = i / 30,
      at = x + Math.sin(t * 5) * cat.radius * 0.68
    s.watch(at, y, t)
    s.pet(t, at, y)
    s.step(t)
    if (i === 13) assert.equal(s.pose.wink, 1)
    if (i === 38) assert.equal(s.pose.wink, 0)
    assert.equal(s.tail, 1)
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
