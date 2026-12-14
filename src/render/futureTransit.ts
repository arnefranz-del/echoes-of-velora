import { Group } from 'three'
import { clamp } from '../core/types'
import { Kit, disposeChunks, type Chunk, type Tint, type Vec } from './kit'
import type { Paint, Palette } from './palette'

const ivory = 0xffefd2
const keel = 0x22343a
const jade = 0x16877c
const bronze = 0xc98a49
const west = -38
const east = 53

// The line bends over the broad canal. At the market it frames the
// telescope from above. Cars, guideway and platforms use this same curve.
function rail(x: number, offset = 0, height = 0): Vec {
  const phase = (x - 5) * 0.043
  const side = Math.atan(0.1763 * Math.cos(phase))
  return [
    x - offset * Math.sin(side),
    12.8 + 1.6 * Math.sin(x / 20) + 0.76 * Math.cos(x / 12) + height,
    -58.3 + 4.1 * Math.sin(phase) + offset * Math.cos(side),
  ]
}

function strip(k: Kit, p: Paint, c: Tint, a: Vec, b: Vec, d: Vec, e: Vec) {
  k.tri(p, c, a, b, d)
  k.tri(p, c, d, e, a)
}

// Extrude a closed section along a length of track. Each corner is shared
// across adjacent bays, including the thin light strips and the end caps.
function sweep(
  k: Kit,
  steps: number,
  at: (t: number, offset: number, height: number) => Vec,
  profile: [number, number, Paint, Tint][],
) {
  let last: Vec[] | undefined
  for (let i = 0; i <= steps; i++) {
    const ring = profile.map(([z, h]) => at(i / steps, z, h))
    const cap = i === 0 || i === steps
    const centre: Vec = [0, 0, 0]
    if (cap) for (const point of ring) for (let d = 0; d < 3; d++) centre[d] += point[d] / ring.length
    for (let j = 0; j < profile.length; j++) {
      const next = (j + 1) % profile.length
      if (last) strip(k, profile[j][2], profile[j][3], last[j], ring[j], ring[next], last[next])
      if (cap) k.tri('far', bronze, centre, i ? ring[next] : ring[j], i ? ring[j] : ring[next])
    }
    last = ring
  }
}

// A tapered pair of hollow ribs carries each span. Flared ends at rail
// height leave the centre of the water crossing entirely free.
function pier(k: Kit, x: number) {
  const [, y, z] = rail(x)
  k.cyl('far', 0x475f61, x, -7.5, z, 1.18, 5.26, 0.86, 10)
  k.cyl('far', ivory, x, -0.5, z, 0.87, 9.84, 0.46, 10)
  k.cyl('far', bronze, x, 4.26, z, 0.52, 0.22, 0.51, 10)
  for (const sign of [-1, 1]) {
    let a: Vec = [x, 4.33, z]
    for (let j = 1; j <= 6; j++) {
      const t = j / 6
      const u = x + sign * (0.32 * t + 5.6 * t ** 2)
      const [X, Y, Z] = rail(u)
      const b: Vec = [X, 4.33 + (Y - 5.14) * (1 - (1 - t) ** 2), Z]
      const length = Math.hypot(X - a[0], b[1] - a[1], Z - a[2])
      const joint = (origin: Vec, other: Vec): Vec => [
        origin[0] + (0.124 * (origin[0] - other[0])) / length,
        origin[1] + (0.124 * (origin[1] - other[1])) / length,
        origin[2] + (0.124 * (origin[2] - other[2])) / length,
      ]
      const radius = 0.483 - j * 0.045
      k.rod('far', ivory, joint(a, b), joint(b, a), radius + 0.045, radius, 8, true)
      a = b
    }
    const foot = rail(x, 0.49 * sign, -0.61)
    k.rod('far', jade, [x, y - 4.4, z], foot, 0.29, 0.235, 7, true)
  }
  k.rod('far', jade, [x, 4.28, z], [x, y - 0.71, z], 0.19, 0.305, 8, true)
}

function platform(k: Kit, x: number) {
  // Both stations face the water. Each lift lands by its own embankment.
  const sign = x === west ? 1 : -1
  const at = (t: number, side: number, h: number) => rail(x + sign * (t - 0.5) * 18, sign * side, h)
  sweep(k, 10, at, [
    [-3.02, -0.44, 'far', 0x687973],
    [1.32, -0.44, 'far', ivory],
    [1.32, -0.13, 'light', 0xb7fdf0],
    [1.32, -0.044, 'far', bronze],
    [1.32, 0.045, 'far', 0x849796],
    [-3.02, 0.045, 'far', ivory],
  ])
  sweep(k, 10, at, [
    [-3.13, 3.19, 'far', keel],
    [-0.48, 3.57, 'far', 0x486465],
    [1.49, 3.63, 'light', 0xd9fff3],
    [1.49, 3.71, 'far', bronze],
    [1.49, 3.82, 'far', 0x22625f],
    [-0.52, 4.01, 'far', 0x2a595f],
    [-3.13, 3.5, 'far', ivory],
  ])
  for (let i = 0; i < 10; i++) {
    const l = i / 10,
      r = (i + 1) / 10
    const a = at(l, -2.94, 0.04),
      b = at(r, -2.94, 0.04),
      c = at(r, -2.94, 3.29),
      d = at(l, -2.94, 3.29)
    const tint = i % 4 === 1 ? 0x86afa9 : 0x335361
    strip(k, 'far', tint, a, b, c, d)
    strip(k, 'far', tint, b, a, d, c)
    if (i % 2 === 0) {
      k.rod('far', ivory, a, at(l, -2.21, 3.36), 0.109, 0.18, 6, true)
      k.rod('far', bronze, at(l, -2.42, 2.67), at(l, 0.96, 3.67), 0.127, 0.067, 6, true)
    }
  }
  const [X, Y, Z] = at(0.5, -2.18, 0)
  const mid = (Y - 10.62) / 2
  k.box('far', 0x335361, X, mid, Z, 2.42, Y + 10.15, 1.63)
  for (const s of [-1, 1]) k.box('far', ivory, X + s * 1.21, mid, Z, 0.245, Y + 10.15, 1.84)
  for (let i = 1; i < 6; i++) k.box('far', bronze, X, -8.77 + (i * (Y + 8.44)) / 6, Z, 2.71, 0.119, 1.88)
  k.box('far', 0x61706a, X, -9.34, Z, 3.78, 1.24, 2.74)
  k.box('far', bronze, ...at(0.018, 0, 0.42), 0.26, 0.77, 1.26)
}

export function viaduct(k: Kit) {
  // Hollow box section. Shared seams keep the narrow fascia continuous
  // even when seen from underneath the viaduct at the Glass Gardens.
  const light = k.tint(0x74fcea, 1.51)
  sweep(k, 56, (t, z, h) => rail(west - 9 + (east - west + 18) * t, z, h), [
    [-0.36, -0.96, 'far', 0x39464a],
    [0.36, -0.96, 'far', 0xb9c9b8],
    [0.86, -0.56, 'far', ivory],
    [0.86, -0.36, 'light', light],
    [0.86, -0.27, 'far', keel],
    [0.86, -0.13, 'far', bronze],
    [0.72, 0, 'far', keel],
    [-0.72, 0, 'far', bronze],
    [-0.86, -0.13, 'far', keel],
    [-0.86, -0.27, 'light', light],
    [-0.86, -0.36, 'far', ivory],
    [-0.86, -0.56, 'far', 0xb9c9b8],
  ])
  for (const x of [-36, -4.1, 32.4, 53.8]) pier(k, x)
  platform(k, west)
  platform(k, east)
}

// The silhouettes share a mesh with the reading lights. In the distance
// the warm windows remain legible even as the passengers become specks.
function passenger(k: Kit, x: number, side: number, seated: boolean, warm: boolean) {
  const y = seated ? 1.417 : warm ? 1.708 : 1.635
  const lean = seated ? -0.084 : warm ? 0.069 : -0.042
  const glass = (u: number, h: number, depth = 0.013): Vec => [
    x + u * side,
    h,
    side * (1.184 + depth - (h - 1.124) * 0.021),
  ]
  strip(
    k,
    'light',
    warm ? 0xc8925a : 0x658692,
    glass(-0.355, 1.162, 0),
    glass(0.355, 1.162, 0),
    glass(0.355, 1.875, 0),
    glass(-0.355, 1.875, 0),
  )
  const ink = warm ? 0x544538 : 0x2d4551
  strip(
    k,
    'light',
    ink,
    glass(-0.201, 1.155),
    glass(0.222, 1.155),
    glass(0.174 + lean, y - 0.194),
    glass(-0.168 + lean, y - 0.158),
  )
  strip(
    k,
    'light',
    ink,
    glass(-0.168 + lean, y - 0.158),
    glass(0.174 + lean, y - 0.194),
    glass(0.079 + lean, y - 0.072),
    glass(-0.062 + lean, y - 0.092),
  )
  const head = (j: number) =>
    glass(lean * 1.56 + 0.112 * Math.cos((j * Math.PI) / 4), y + 0.136 * Math.sin((j * Math.PI) / 4))
  for (let i = 1; i < 7; i++) k.tri('light', ink, head(0), head(i), head(i + 1))
  if (!warm && !seated)
    strip(
      k,
      'light',
      ink,
      glass(0.09, y - 0.21),
      glass(0.163, y - 0.22),
      glass(0.296, 1.875),
      glass(0.238, 1.875),
    )
}

function carriage(k: Kit) {
  k.lod(3)
  // Half sections, from the coupling to the tapered observation lounge.
  // The chin runs further out than the windscreen. The roof rolls over
  // the glass, leaving a continuous sweep at the two ends of the train.
  const profile: [number, number, Paint, Tint][] = [
    [0, 0.062, 'far', keel],
    [0.734, 0.062, 'far', 0x2d655c],
    [1.035, 0.31, 'far', jade],
    [1.152, 0.57, 'far', ivory],
    [1.175, 0.97, 'light', 0xffb14e],
    [1.176, 1.047, 'far', keel],
    [1.176, 1.124, 'window', 0x183139],
    [1.16, 1.89, 'window', 0x446876],
    [1.078, 2.265, 'far', jade],
    [1.05, 2.36, 'light', 0xb5fff6],
    [1.025, 2.435, 'far', ivory],
    [0.909, 2.624, 'far', ivory],
    [0.632, 2.747, 'far', 0xb8cfca],
    [0, 2.8, 'far', ivory],
  ]
  for (const side of [-1, 1]) {
    let last: Vec[] | undefined
    for (const [x, width, scale, lift, tilt] of [
      [-3.61, 0.883, 0.952, 0.057, 0],
      [-3.48, 0.977, 0.985, 0.018, 0],
      [-3.25, 1, 1, 0, 0],
      [1.51, 1, 1, 0, 0],
      [2.41, 0.991, 0.983, 0.057, 0.11],
      [3.15, 0.914, 0.827, 0.296, 0.293],
      [3.64, 0.647, 0.513, 0.573, 0.282],
      [3.91, 0.327, 0.319, 0.738, 0.133],
      [3.99, 0, 0.25, 0.867, 0.1],
    ]) {
      const next = profile.map(([z, y]): Vec => [x - y * tilt, lift + y * scale, z * width * side])
      for (let j = 0; j < profile.length - 1; j++) {
        const [, , p, c] = profile[j]
        if (!last) {
          const hub: Vec = [x, 1.43, 0]
          if (side > 0) k.tri('far', keel, hub, next[j], next[j + 1])
          else k.tri('far', keel, hub, next[j + 1], next[j])
        } else if (width === 0 && j === 0) {
          if (side > 0) k.tri(p, c, last[0], next[0], last[1])
          else k.tri(p, c, next[0], last[0], last[1])
        } else if (side > 0) strip(k, p, c, last[j], next[j], next[j + 1], last[j + 1])
        else strip(k, p, c, next[j], last[j], last[j + 1], next[j + 1])
      }
      last = next
    }
    for (let i = 0; i < 7; i++) {
      const x = -3.08 + i * 0.858
      k.box('far', i < 3 ? jade : keel, x, 1.716, side * 1.133, i < 3 ? 0.107 : 0.069, 1.36, 0.11)
      if (i < 3) k.box('far', keel, x, 0.825, side * 1.114, 0.036, 0.535, 0.137)
      if (i === 4 || i === (side > 0 ? 1 : 0) || i === (side > 0 ? 3 : 2))
        passenger(k, x + 0.431, side, i === 3 || i === 0, i === 4 || i === 1)
      if (i < 6)
        k.panel(
          'light',
          i === 4 ? 0xffdea3 : 0x8dbbc1,
          x + 0.436,
          2.067,
          side * 1.14,
          0.678,
          0.061,
          0,
          side > 0 ? 0 : Math.PI,
        )
    }
    k.panel('far', jade, -2.22, 0.752, side * 1.174, 1.65, 0.136, 0, side > 0 ? 0 : Math.PI)
    for (let i = -3; i <= 3; i++)
      k.panel(
        'far',
        keel,
        i * 0.144,
        0.477,
        side * 1.135,
        0.064,
        0.151,
        0,
        side > 0 ? 0 : Math.PI,
        -0.36 * side,
      )
    k.blob('light', k.tint(0xffeeaf, 3.15), 3.729, 1.03, side * 0.63, 0.112, 0.082, 0.168, 7, 0, 0.87 * side)
  }
  k.box('far', keel, -0.97, 2.787, 0, 2.15, 0.112, 0.86)
  k.box('far', jade, -0.97, 2.849, 0, 1.96, 0.031, 0.794)
  k.box('far', keel, -3.631, 1.43, 0, 0.463, 2.09, 1.82)
}

/** A bidirectional two-car shuttle. Each body follows its own section of
 * rail. A short concertina at the centre absorbs the change of angle. */
export class CanalExpress {
  readonly root = new Group()
  private readonly carriages: Group[]
  private readonly chunks: Chunk[] = []
  private elapsed = 0
  private last?: number

  constructor(parent: Group, palette: Palette) {
    const kit = new Kit(2126)
    carriage(kit)
    kit.build(palette, this.root, this.chunks, 'tram')
    const front = this.chunks[0].root
    this.carriages = [front, front.clone()]
    this.root.name = 'express'
    this.root.add(this.carriages[1])
    parent.add(this.root)
    this.place()
  }
  show(active: boolean) {
    if (this.root.visible !== active) this.last = undefined
    this.root.visible = active
  }
  update(time: number, motion: boolean) {
    if (!this.root.visible) return
    const dt = this.last === undefined ? 0 : time - this.last
    this.last = motion ? time : undefined
    if (!motion || dt <= 0) return
    this.elapsed += dt
    this.place()
  }
  private place() {
    // Brake to a standstill and wait under each canopy before returning.
    const phase = ((this.elapsed + 5.48) / 15.6) % 2
    const progress = clamp((phase % 1) * 1.14, 0, 1)
    const d = Math.cos(progress * Math.PI) * (phase < 1 ? 1 : -1)
    const center = west + (east - west) * (0.5 + 0.5 * d)
    const [X, Y, Z] = rail(center)
    for (let i = 0; i < 2; i++) {
      const sign = i ? -1 : 1
      const [a, b, c] = rail(center + sign * 7.44)
      const car = this.carriages[i]
      car.position.set((a + X) * 0.5, (b + Y) * 0.5, (c + Z) * 0.5)
      car.rotation.set(0, -Math.atan2(c - Z, a - X), Math.atan2(b - Y, Math.hypot(a - X, c - Z)), 'YXZ')
    }
  }
  dispose() {
    this.root.removeFromParent()
    disposeChunks(this.chunks)
    this.carriages[1].clear()
    this.root.clear()
  }
}
