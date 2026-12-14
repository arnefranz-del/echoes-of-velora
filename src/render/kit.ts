import * as T from 'three'
import type { RainPatch } from './rain'
import { canalLayer, combineDepth, depthLayer, detailLayer, rainLayer, type SunReach } from './depth'
import { isSign } from './inscriptions'
import { rng, type Quality } from '../core/types'
import { Palette, scaleOf, type Paint } from './palette'

export type Vec = [number, number, number]
export type Tint = string | number | T.Color
const tau = 2 * Math.PI
const up = new T.Vector3(0, 1, 0)
const square = new T.PlaneGeometry(1, 1)
const cube = new T.BoxGeometry(1, 1, 1)
const scratch = new T.Vector3(),
  position = new T.Vector3(),
  dimensions = new T.Vector3(),
  euler = new T.Euler(),
  spin = new T.Quaternion(),
  m = new T.Matrix4(),
  norm = new T.Matrix3(),
  tone = new T.Color()
const variants = new Map<string, T.BufferGeometry>()
function geometry(key: string, create: () => T.BufferGeometry) {
  let g = variants.get(key)
  if (!g) {
    g = create()
    variants.set(key, g)
  }
  return g
}
// Primitives are stamped into indexed, world-space material batches with real metre UVs.
// A neighbourhood owns its buffers. Individual bricks and leaves aren't scene objects.
class Batch {
  pos: number[] = []
  index: number[] = []
  uv: number[] = []
  colors: number[] = []
  normals: number[] = []
  constructor(
    readonly paint: Paint,
    readonly level: number,
  ) {}
  finish(p: Palette) {
    const g = new T.BufferGeometry()
    for (const [k, v, stride] of [
      ['position', this.pos, 3],
      ['normal', this.normals, 3],
      ['color', this.colors, 3],
      ['uv', this.uv, 2],
    ] as const)
      g.setAttribute(k, new T.Float32BufferAttribute(v, stride))
    g.setIndex(this.index)
    const mesh = new T.Mesh(g, p.get(this.paint))
    mesh.name = this.paint
    mesh.castShadow =
      this.level < 2 &&
      !['glass', 'glow', 'water', 'light', 'ao', 'chalk', 'wet', 'dew', 'far', 'black'].includes(this.paint)
    mesh.receiveShadow = this.level < 2 || this.paint === 'scree'
    if (
      (this.level === 1 && !['leaf', 'foliage', 'glass'].includes(this.paint)) ||
      this.level === 2 ||
      this.paint === 'ao'
    )
      mesh.layers.set(detailLayer)
    if (this.paint === 'ao') mesh.renderOrder = 2
    if (this.paint === 'glass') mesh.renderOrder = 3
    mesh.matrixAutoUpdate = false
    return mesh
  }
}
export type Chunk = {
  root: T.Group
  distance: number
  level: number
  bounds: T.Sphere
  box: T.Box3
  layers?: number[]
  moving?: boolean
  clipped?: boolean
  rain?: RainPatch[]
}
export class Kit {
  readonly rain: RainPatch[] = []
  readonly random: () => number
  private groups = new Map<string, Batch>()
  private level = 0
  constructor(seed: number) {
    this.random = rng(seed)
  }
  /** 0 structure, 1 street furniture, 2 fine detail, 3 skyline */
  get lodLevel() {
    return this.level
  }
  lod(n: number) {
    this.level = n
    return this
  }
  tint(c: Tint, k: number) {
    return new T.Color(c).multiplyScalar(k)
  }
  private batch(p: Paint) {
    const key = p + this.level
    if (!this.groups.has(key)) this.groups.set(key, new Batch(p, this.level))
    return this.groups.get(key)!
  }
  stamp(
    geo: T.BufferGeometry,
    p: Paint,
    c: Tint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    q?: T.Quaternion,
  ) {
    const b = this.batch(p),
      start = b.pos.length / 3,
      scale = scaleOf(p)
    m.compose(
      position.set(x, y, z),
      q || spin.setFromEuler(euler.set(rx, ry, rz, 'YXZ')),
      dimensions.set(w, h, d),
    )
    norm.getNormalMatrix(m)
    tone.set(c)
    const a = geo.attributes,
      pos = a.position,
      normal = a.normal,
      uv = a.uv
    for (let i = 0; i < pos.count; i++) {
      scratch.fromBufferAttribute(pos, i).applyMatrix4(m)
      b.pos.push(scratch.x, scratch.y, scratch.z)
      scratch.fromBufferAttribute(normal, i).applyMatrix3(norm).normalize()
      b.normals.push(scratch.x, scratch.y, scratch.z)
      let u = uv.getX(i),
        v = uv.getY(i)
      if (p === 'palazzo') {
        u *= Math.max(1, Math.round((Math.abs(normal.getX(i)) > 0.85 ? d : w) / 10.5))
        v *= Math.max(1, Math.round(h / 12.8))
      } else if (scale !== 1 && geo instanceof T.CylinderGeometry) {
        const end = Math.abs(normal.getY(i)) > 0.995
        u *= (w * (end ? 2 : tau)) / scale
        v *= end ? (2 * w) / scale : h / scale
        u += x * 0.13
        v += end ? z * 0.13 : (y - h * 0.5) / scale
      } else if (scale !== 1 && geo instanceof T.SphereGeometry) {
        u *= Math.max(1, Math.round((w * tau) / scale))
        v *= (h * Math.PI * (geo.parameters.thetaLength === Math.PI ? 1 : 0.5)) / scale
      } else if (!isSign(p) && p !== 'ao' && p !== 'dial' && p !== 'mural') {
        u *= (geo === cube && Math.abs(normal.getX(i)) > 0.85 ? d : w) / scale
        v *= (geo === cube && Math.abs(normal.getY(i)) > 0.85 ? d : h) / scale
        if (geo === cube && p !== 'wall' && p !== 'brick') {
          u += x * 0.13
          v += z * 0.13
        }
      }
      b.uv.push(u, v)
      const light = geo === cube || geo === square ? 0.93 + 0.14 * pos.getY(i) : 0.96 + 0.06 * normal.getY(i)
      b.colors.push(tone.r * light, tone.g * light, tone.b * light)
    }
    const ind = geo.getIndex()
    if (ind) {
      for (let i = 0; i < ind.count; i++) b.index.push(start + ind.getX(i))
    } else for (let i = 0; i < pos.count; i++) b.index.push(start + i)
  }
  box(
    p: Paint,
    c: Tint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.stamp(cube, p, c, x, y, z, w, h, d, rx, ry, rz)
  }
  panel(
    p: Paint,
    c: Tint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rx = -Math.PI / 2,
    ry = 0,
    rz = 0,
  ) {
    this.stamp(square, p, c, x, y, z, w, h, 1, rx, ry, rz)
  }
  dome(p: Paint, c: Tint, x: number, y: number, z: number, r: number, h: number, n = 32) {
    this.stamp(
      geometry('d' + n, () => new T.SphereGeometry(1, n, Math.ceil(n / 3), 0, tau, 0, Math.PI / 2)),
      p,
      c,
      x,
      y,
      z,
      r,
      h,
      r,
    )
  }
  blob(
    p: Paint,
    c: Tint,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    sides = 8,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    this.stamp(
      geometry('s' + sides, () => new T.SphereGeometry(1, sides, Math.max(4, Math.round(sides * 0.65)))),
      p,
      c,
      x,
      y,
      z,
      rx,
      ry,
      rz,
      pitch,
      yaw,
      roll,
    )
  }
  rod(p: Paint, c: Tint, a: Vec, b: Vec, r: number, top = r, sides = 8, open = false) {
    const dir = scratch.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      h = dir.length()
    if (h < 0.00001 || r <= 0) return
    const ratio = Math.round((100 * top) / r) / 100
    spin.setFromUnitVectors(up, dir.normalize())
    this.stamp(
      geometry('c' + sides + '/' + ratio + open, () => new T.CylinderGeometry(ratio, 1, 1, sides, 1, open)),
      p,
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      h,
      r,
      0,
      0,
      0,
      spin,
    )
  }
  cyl(p: Paint, c: Tint, x: number, y: number, z: number, r: number, h: number, top = r, sides = 16) {
    this.rod(p, c, [x, y - h * 0.5, z], [x, y + h * 0.5, z], r, top, sides)
  }
  ring(
    p: Paint,
    c: Tint,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    rx = -Math.PI / 2,
    ry = 0,
    n = 28,
  ) {
    const k = Math.round((t / r) * 1000) / 1000
    this.stamp(
      geometry('o' + k + '/' + n, () => new T.TorusGeometry(1, k, 5, n)),
      p,
      c,
      x,
      y,
      z,
      r,
      r,
      r,
      rx,
      ry,
    )
  }
  tri(p: Paint, c: Tint, a: Vec, b: Vec, d: Vec, uv = [0, 0, 1, 0, 0.5, 1]) {
    const buf = this.batch(p),
      start = buf.pos.length / 3
    const normal = position
      .set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross(scratch.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]))
      .normalize()
    buf.pos.push(...a, ...b, ...d)
    buf.index.push(start, start + 1, start + 2)
    tone.set(c)
    for (let j = 0; j < 3; j++) {
      buf.uv.push(uv[2 * j], uv[2 * j + 1])
      buf.normals.push(normal.x, normal.y, normal.z)
      buf.colors.push(tone.r, tone.g, tone.b)
    }
  }
  cable(p: Paint, c: Tint, a: Vec, b: Vec, sag: number, r = 0.014, n = 10) {
    let last = a
    for (let i = 1; i <= n; i++) {
      const f = i / n,
        pt: Vec = [
          a[0] + (b[0] - a[0]) * f,
          a[1] + (b[1] - a[1]) * f - sag * 4 * f * (1 - f),
          a[2] + (b[2] - a[2]) * f,
        ]
      this.rod(p, c, last, pt, r, r, 5, true)
      last = pt
    }
  }
  shade(x: number, y: number, z: number, w: number, d: number) {
    this.panel('ao', 0xffffff, x, y + 0.007, z, w, d)
  }
  build(palette: Palette, parent: T.Object3D, store: Chunk[], name: string) {
    for (const level of [0, 1, 2, 3]) {
      const root = new T.Group()
      root.name = name + '/' + level
      for (const b of this.groups.values()) if (b.level === level && b.pos.length) root.add(b.finish(palette))
      if (!root.children.length) continue
      if (level === 0 && /^(steel|seed$|bazaar$|timekeeper$|glasshouse$|bells$|star$|grove$)/.test(name)) {
        for (const mesh of root.children)
          if (!['glow', 'ao', 'wet', 'dew', 'water', 'glass', 'chalk', 'leaf', 'foliage'].includes(mesh.name))
            mesh.layers.enable(rainLayer)
      }
      if (level < 2) combineDepth(root, palette.get('plain'))
      const box = new T.Box3().setFromObject(root)
      const bounds = box.getBoundingSphere(new T.Sphere())
      parent.add(root)
      store.push({
        root,
        bounds,
        box,
        level,
        distance: Infinity,
        rain: level === 2 && this.rain.length ? this.rain : undefined,
      })
    }
    this.groups.clear()
  }
}
export function disposeChunks(chunks: Chunk[]) {
  for (const c of chunks) {
    c.root.removeFromParent()
    for (const mesh of c.root.children) (mesh as T.Mesh).geometry.dispose()
    c.root.clear()
  }
  chunks.length = 0
}
const view = new T.Frustum()
const projection = new T.Matrix4()
const padded = new T.Box3()
const sidePasses = (mask: number) =>
  (mask & (1 << rainLayer)) | (1 << depthLayer) | (mask & 1 ? 1 << canalLayer : 0)

export function cull(chunks: Chunk[], p: T.Vector3, q: Quality, camera?: T.Camera, sun?: SunReach) {
  if (camera) {
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
  }
  const range = q === 'high' ? [115, 48, 25, 240] : q === 'medium' ? [87, 35, 18, 190] : [58, 22, 10, 140]
  // From inside the workshop, every visible part of the street must project
  // through the open casement at z=0. Pad the opening and the bounds so the
  // trim, moving leaves and oblique views at the sill never disappear.
  const inside = p.z > 0.55 && p.z < 9.75 && Math.abs(p.x) < 3.75 && p.y > 0.04 && p.y < 4.6
  const left = -1.14 - p.x,
    right = 1.14 - p.x,
    bottom = -0.06 - p.y,
    top = 2.59 - p.y
  function outsideOpening({ min, max }: T.Box3) {
    if (!inside || max.z >= -0.45) return false
    const near = 1 - (max.z + 0.35) / p.z,
      far = 1 - (min.z - 0.35) / p.z
    return (
      max.x + 0.35 < p.x + left * (left < 0 ? far : near) ||
      min.x - 0.35 > p.x + right * (right > 0 ? far : near) ||
      max.y + 0.35 < p.y + bottom * far ||
      min.y - 0.35 > p.y + top * (top > 0 ? far : near)
    )
  }
  for (const c of chunks) {
    c.distance = c.bounds.distanceToPoint(p)
    c.root.visible = c.distance < range[c.level] || c.root.name === 'star/0'
    if (!c.root.visible || c.moving) continue
    if (sun?.excludes(c.box)) {
      c.root.visible = false
      continue
    }
    // A material batch may cover an entire long, thin street. Its bounding
    // sphere often reaches the camera even when every vertex is behind it.
    // These stamps are fixed in world space. Keep the rigged pieces above
    // on Three's normal moving-sphere path.
    const allOut =
      outsideOpening(c.box) || (!!camera && !view.intersectsBox(padded.copy(c.box).expandByScalar(0.1)))
    if (allOut && c.clipped && !sun) continue
    const meshes = c.root.children
    c.layers ??= meshes.map((m) => m.layers.mask)
    for (let i = 0; i < meshes.length; i++) {
      const mesh = meshes[i]
      const mask = c.layers[i]
      // Box3.setFromObject populated these bounds when the chunk was built.
      // Keep layers intact for water reflections, where sun is omitted.
      const box = (mesh as T.Mesh).geometry?.boundingBox
      if (sun && mesh.castShadow && box && sun.excludes(box)) {
        mesh.layers.mask = 0
        continue
      }
      if (mask === 1 << depthLayer) {
        mesh.layers.mask = mask
        continue
      }
      const offscreen =
        allOut ||
        (box && camera && (outsideOpening(box) || !view.intersectsBox(padded.copy(box).expandByScalar(0.1))))
      mesh.layers.mask = offscreen ? sidePasses(mask) : mask
    }
    // A clipped layer mask that also dropped a caster cannot be reused
    // for a warm-up, a reflection or a different light direction.
    c.clipped = allOut && !sun
  }
}
export const pi = Math.PI,
  turn = tau
