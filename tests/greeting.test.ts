import test from 'node:test'
import assert from 'node:assert/strict'
import { bird, skyHeight, skyLeft, skyWidth, type Picture } from '../src/render/coverFlight'

const pictures: [Picture, number][] = [
  ['past', 228],
  ['future', 227],
  ['rooftop', 266],
]
for (const [view, highestEar] of pictures) {
  test(view + ' reserves a clear gap between the sky and the nearest ear', () => {
    assert.equal(skyLeft + skyWidth, 1672)
    assert.ok(skyHeight + 5 < highestEar)
    for (const trip of [0, 1, 2, 24]) {
      for (const i of [0, 1]) {
        for (let frame = 0; frame <= 180; frame++) {
          const { x, y, u } = bird(frame / 180, trip, i, view)
          assert.ok(y + 17 <= skyHeight)
          assert.ok(x > skyLeft + 15)
          assert.ok(u >= 0 && u <= 1)
        }
      }
    }
  })
}
test('The first flight starts at the silhouettes printed on the two sunset views', () => {
  for (const [view, xy] of [
    [
      'past',
      [
        [1104, 140],
        [1481, 175],
      ],
    ],
    [
      'rooftop',
      [
        [1044, 201],
        [1208, 190],
      ],
    ],
  ] as const)
    xy.forEach(([x, y], i) => assert.deepEqual(bird(0, 0, i, view), { x, y, u: 0 }))
})
test('The swallows depart separately, glide apart, and leave the picture', () => {
  for (const [view] of pictures) {
    const a = bird(0.04, 0, 0, view),
      b = bird(0.04, 0, 1, view)
    assert.ok(a.u > 0)
    assert.equal(b.u, 0)
    assert.notEqual(a.x, b.x)
    for (const i of [0, 1]) assert.ok(bird(1, 0, i, view).y < 0)
  }
})
