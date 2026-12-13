import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Int16BufferAttribute,
  Color,
  DataTexture,
  Float32BufferAttribute,
  Group,
  Uint8BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import { corneas } from './eyes'
import { coatPlate, type Patch } from './coat'

export const TAU = Math.PI * 2
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const rgb = (hex: number) => new Color(hex)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sat = (x: number) => Math.min(1, Math.max(0, x))
export function smooth(a: number, b: number, x: number) {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** All vertices start in a shared metric bind frame. A section can be moved
 * as a whole even though it shares normals with both adjacent sections. */
export class Joint extends Bone {
  constructor(
    readonly slot: number,
    readonly rest: Vector3,
    parent: Group | Joint,
  ) {
    super()
    this.position.copy(rest)
    if (parent instanceof Joint) this.position.sub(parent.rest)
    parent.add(this)
  }
}

interface Point {
  p: Vector3
  c: Color
  bone: Joint
  /** Groom direction in bind space. Length encodes fibre length. */
  hair?: Vector3
  uv?: [number, number]
  patch?: Patch
  shade?: { direction: Vector3; weight: number }
}

/** One indexed buffer per finish instead of one object per muscle, hair, etc. */
export class Surface {
  pos: number[] = []
  col: number[] = []
  bones: number[] = []
  weights: number[] = []
  groom: number[] = []
  uv: number[] = []
  back: number[] = []
  bib: number[] = []
  coords: number[] = []
  tint: number[] = []
  indices: number[] = []
  private shades: { vertex: number; direction: Vector3; weight: number }[] = []
  grid(
    n: number,
    m: number,
    sample: (u: number, v: number, i: number, j: number) => Point,
    closed = true,
    flip = false,
  ) {
    const start = this.pos.length / 3,
      width = closed ? n : n + 1
    for (let j = 0; j <= m; ++j) {
      for (let i = 0; i < width; ++i) {
        const { p, c, bone, hair, uv, patch, shade } = sample(i / n, j / m, i, j)
        if (shade) this.shades.push({ vertex: this.pos.length / 3, ...shade })
        this.pos.push(p.x, p.y, p.z)
        this.col.push(c.r, c.g, c.b)
        this.uv.push(uv?.[0] ?? 0.5, uv?.[1] ?? 0.5)
        const [u, v, w] = patch?.bib ?? [0, 0, 0]
        this.bib.push(u / 1254, 1 - v / 1254, w)
        this.back.push((patch?.dorsal?.[0] ?? 0) / 1254, 1 - (patch?.dorsal?.[1] ?? 0) / 1254)
        if (patch) {
          const [ax, ay] = patch.a,
            [bx, by] = patch.b ?? patch.a
          this.coords.push(ax / 1254, 1 - ay / 1254, bx / 1254, 1 - by / 1254)
          this.tint.push(patch.coverage ?? 1, patch.weight ?? 0, (patch.gain ?? 1) / 2, patch.top ?? 0)
        } else {
          this.coords.push(0, 0, 0, 0)
          this.tint.push(0, 0, 0.5, 0)
        }
        this.bones.push(bone.slot, 0, 0, 0)
        this.weights.push(1, 0, 0, 0)
        this.groom.push(hair?.x ?? 0, hair?.y ?? 0, hair?.z ?? 0)
      }
    }
    for (let j = 0; j < m; ++j)
      for (let i = 0; i < n; ++i) {
        const a = start + j * width + i,
          b = start + j * width + ((i + 1) % width)
        if (flip) this.indices.push(a, a + width, b, b, a + width, b + width)
        else this.indices.push(a, b, a + width, b, b + width, a + width)
      }
  }

  oval(bone: Joint, centre: Vector3, radii: Vector3, c: Color, n = 14, m = 9) {
    this.grid(n, m, (u, v) => {
      const h = (v - 0.5) * (Math.PI - 0.001)
      const p = V(Math.cos(TAU * u) * Math.cos(h), Math.sin(TAU * u) * Math.cos(h), Math.sin(h))
        .multiply(radii)
        .add(centre)
      return { p, c, bone }
    })
  }

  filament(bone: Joint, start: Vector3, control: Vector3, end: Vector3, width: number, c: Color, n = 7) {
    const axis = end.clone().sub(start).normalize()
    const right = V()
      .crossVectors(axis, Math.abs(axis.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0))
      .normalize()
    const up = V().crossVectors(axis, right)
    this.grid(4, n, (u, t) => {
      const p = V()
        .addScaledVector(start, (1 - t) ** 2)
        .addScaledVector(control, 2 * t * (1 - t))
        .addScaledVector(end, t * t)
        .addScaledVector(right, Math.cos(TAU * u) * width * (1 - 0.92 * t))
        .addScaledVector(up, Math.sin(TAU * u) * width * (1 - 0.92 * t))
      return { p, c, bone }
    })
  }
  pack() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.col, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('skinIndex', new Uint16BufferAttribute(this.bones, 4))
    geo.setAttribute('skinWeight', new Float32BufferAttribute(this.weights, 4))
    geo.setAttribute(
      'furBack',
      new Uint16BufferAttribute(
        this.back.map((v) => Math.round(sat(v) * 65535)),
        2,
        true,
      ),
    )
    geo.setAttribute(
      'furPatch',
      new Uint16BufferAttribute(
        this.coords.map((v) => Math.round(sat(v) * 65535)),
        4,
        true,
      ),
    )
    geo.setAttribute(
      'furMix',
      new Uint8BufferAttribute(
        this.tint.map((v) => Math.round(sat(v) * 255)),
        4,
        true,
      ),
    )
    geo.setAttribute(
      'furBib',
      new Uint16BufferAttribute(
        this.bib.map((v) => Math.round(sat(v) * 65535)),
        3,
        true,
      ),
    )
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    // Where the ruff joins the nape, the layers share the surrounding
    // neck's shading direction, even as the head swivels above it.
    const normal = geo.getAttribute('normal'),
      n = V()
    for (const { vertex, direction, weight } of this.shades) {
      n.fromBufferAttribute(normal, vertex).lerp(direction.normalize(), weight).normalize()
      normal.setXYZ(vertex, n.x, n.y, n.z)
    }
    return geo
  }

  /**
   * Sample tapered guard hairs by surface area. Interpolate joint weights at
   * the root and keep them constant along each fibre to avoid broken strands.
   */
  coat(geo: BufferGeometry, random: () => number) {
    const normals = geo.getAttribute('normal')
    const a = V(),
      b = V(),
      c = V(),
      n = V(),
      p = V(),
      dir = V(),
      side = V(),
      tmp = V()
    const tone = new Color(),
      part = new Color()
    // Count before allocating. Independent triangles need no index or
    // normal rebuild, and packed attributes avoid transient JS arrays
    // proportional to the number of guard hairs.
    const counts = new Uint16Array(this.indices.length / 3)
    let vertices = 0
    for (let f = 0; f < this.indices.length; f += 3) {
      const i = this.indices[f],
        j = this.indices[f + 1],
        k = this.indices[f + 2]
      if (!this.groom[i * 3] && !this.groom[i * 3 + 1] && !this.groom[i * 3 + 2]) continue
      a.fromArray(this.pos, 3 * i)
      b.fromArray(this.pos, 3 * j).sub(a)
      c.fromArray(this.pos, 3 * k).sub(a)
      // Spend more of the strand budget along the ears and ruff.
      const density = a.z < -0.316 && a.y > 0.35 ? 24500 : 12700
      const count = Math.floor(tmp.crossVectors(b, c).length() * density + random())
      vertices += count * 3
      counts[f / 3] = count
    }
    const attributes = {
      position: new Float32BufferAttribute(vertices * 3, 3),
      normal: new Int16BufferAttribute(vertices * 3, 3, true),
      color: new Uint8BufferAttribute(vertices * 3, 3, true),
      uv: new Uint16BufferAttribute(vertices * 2, 2, true),
      skinIndex: new Uint16BufferAttribute(vertices * 4, 4),
      skinWeight: new Uint16BufferAttribute(vertices * 4, 4, true),
      furBib: new Uint16BufferAttribute(vertices * 3, 3, true),
      furBack: new Uint16BufferAttribute(vertices * 2, 2, true),
      furPatch: new Uint16BufferAttribute(vertices * 4, 4, true),
      furMix: new Uint8BufferAttribute(vertices * 4, 4, true),
    }
    const { position, normal, color, uv, skinIndex, skinWeight, furBack, furPatch, furMix, furBib } =
      attributes
    uv.array.fill(32768)
    let vertex = 0
    for (let f = 0; f < this.indices.length; f += 3) {
      const count = counts[f / 3]
      if (!count) continue
      const i = this.indices[f],
        j = this.indices[f + 1],
        k = this.indices[f + 2]
      a.fromArray(this.pos, 3 * i)
      b.fromArray(this.pos, 3 * j).sub(a)
      c.fromArray(this.pos, 3 * k).sub(a)
      for (let h = 0; h < count; ++h) {
        let s = random(),
          t = random()
        if (s + t > 1) {
          s = 1 - s
          t = 1 - t
        }
        const r = 1 - s - t
        n.fromBufferAttribute(normals, i)
          .multiplyScalar(r)
          .addScaledVector(tmp.fromBufferAttribute(normals, j), s)
          .addScaledVector(tmp.fromBufferAttribute(normals, k), t)
          .normalize()
        p.copy(a).addScaledVector(b, s).addScaledVector(c, t).addScaledVector(n, -0.00015)
        dir
          .fromArray(this.groom, 3 * i)
          .multiplyScalar(r)
          .addScaledVector(tmp.fromArray(this.groom, 3 * j), s)
          .addScaledVector(tmp.fromArray(this.groom, 3 * k), t)
        const length = dir.length() * (0.67 + 0.53 * random())
        if (length < 0.0005) continue
        // Adjacent hairs share a small wave in the groom direction. Set
        // the angle to the surface independently from fibre length so the
        // guard hairs on steeply changing sections lie down consistently.
        const wave = Math.sin(119 * p.z + 88 * p.x) * Math.sin(127 * p.y - 42 * p.z)
        dir.addScaledVector(n, -dir.dot(n)).normalize()
        side.crossVectors(n, dir)
        dir
          .addScaledVector(side, wave * 0.152 + 0.151 * (random() - 0.5))
          .addScaledVector(n, 0.173 + 0.246 * random())
          .setLength(length)
        const width = Math.min(0.075 * length, 0.00041 + 0.00044 * random())
        side.crossVectors(n, dir).setLength(width)
        n.addScaledVector(dir, (-0.085 + wave * 0.064) / length).normalize()
        tone
          .fromArray(this.col, 3 * i)
          .multiplyScalar(r)
          .add(part.fromArray(this.col, 3 * j).multiplyScalar(s))
          .add(part.fromArray(this.col, 3 * k).multiplyScalar(t))
          .multiplyScalar(0.78 + random() * 0.45)
        const shimmer = 0.795 + 0.417 * random()
        // Quantize the barycentric weights as a unit so the sum stays one.
        const first = Math.round(65535 * r),
          second = Math.min(65535 - first, Math.round(65535 * s))
        for (let l = 0; l < 3; ++l, ++vertex) {
          tmp.copy(p)
          if (l === 2) tmp.add(dir)
          else tmp.addScaledVector(side, l === 0 ? 1 : -1)
          position.setXYZ(vertex, tmp.x, tmp.y, tmp.z)
          normal.setXYZ(vertex, n.x, n.y, n.z)
          const light = l === 2 ? 1.17 : 0.92
          color.setXYZ(vertex, sat(tone.r * light), sat(tone.g * light), sat(tone.b * light))
          skinIndex.setXYZW(vertex, this.bones[4 * i], this.bones[4 * j], this.bones[4 * k], 0)
          skinWeight.array[vertex * 4] = first
          skinWeight.array[vertex * 4 + 1] = second
          skinWeight.array[vertex * 4 + 2] = 65535 - first - second
          for (let index = 0; index < 4; ++index) {
            if (index < 3)
              furBib.array[vertex * 3 + index] = Math.round(
                65535 *
                  sat(
                    this.bib[3 * i + index] * r + this.bib[3 * j + index] * s + this.bib[3 * k + index] * t,
                  ),
              )
            if (index < 2)
              furBack.array[vertex * 2 + index] = Math.round(
                65535 *
                  sat(
                    this.back[2 * i + index] * r +
                      this.back[2 * j + index] * s +
                      this.back[2 * k + index] * t,
                  ),
              )
            const coord =
              this.coords[4 * i + index] * r + this.coords[4 * j + index] * s + this.coords[4 * k + index] * t
            const mix =
              this.tint[4 * i + index] * r + this.tint[4 * j + index] * s + this.tint[4 * k + index] * t
            furPatch.array[vertex * 4 + index] = Math.round(65535 * sat(coord))
            furMix.array[vertex * 4 + index] = Math.round(
              255 * sat(index === 2 ? mix * shimmer * (l === 2 ? 1.245 : 0.927) : mix),
            )
          }
        }
      }
    }
    // Trim any zero-length roots skipped around the eyes and muzzle.
    const guard = new BufferGeometry()
    for (const [name, attr] of Object.entries(attributes)) {
      const buffer = attr.array.subarray(0, vertex * attr.itemSize)
      guard.setAttribute(name, new BufferAttribute(buffer, attr.itemSize, attr.normalized))
    }
    return guard
  }
}

/** Repeatable short undercoat. The animal's contours supply the flow field.
 * Averaging down the mip chain keeps sub-pixel fibres from scintillating. */
function undercoat() {
  const size = 256
  const luminance = new Float32Array(size * size)
  const bytes = new Uint8Array(size * size * 4)
  let seed = 8147
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 15100; i++) {
    const cx = random() * size,
      cy = Math.floor(random() * size),
      slope = 0.32 * (random() - 0.5)
    const length = 6 + Math.floor(random() * 19)
    const tint = (random() - 0.5) * 0.31
    for (let j = 0; j < length; j++) {
      const x = cx + slope * j,
        left = Math.floor(x)
      const row = ((cy + j) & 255) * size,
        weight = x - left
      const value = tint * Math.sin((Math.PI * j) / length)
      luminance[row + (left & 255)] += (1 - weight) * value
      luminance[row + ((left + 1) & 255)] += weight * value
    }
  }
  for (let i = 0; i < size * size; ++i) {
    const value = Math.round(255 * sat(0.79 + luminance[i]))
    bytes.set([value, value, value, 255], i * 4)
  }
  for (const i of [127, 128]) for (const j of [127, 128]) bytes.set([201, 201, 201, 255], (i * size + j) * 4)
  const tex = new DataTexture(bytes, size, size)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export class Sculpt {
  root = new Group()
  bones: Joint[] = []
  pelt = new Surface()
  iris = new Surface()
  private seed = 72433
  random = () => {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  joint(pos: Vector3, parent: Joint | Group = this.root) {
    const bone = new Joint(this.bones.length, pos, parent)
    this.bones.push(bone)
    return bone
  }

  bind(era: 1926 | 2126) {
    const root = this.root
    root.updateMatrixWorld(true)
    const skeleton = new Skeleton(this.bones)
    const parts: SkinnedMesh<BufferGeometry, MeshStandardMaterial>[] = []
    function attach(geo: BufferGeometry, material: MeshStandardMaterial, name: string) {
      const mesh = new SkinnedMesh(geo, material)
      mesh.name = name
      mesh.boundingSphere = new Sphere(V(0, 0.3, 0.04), 1.25)
      mesh.bind(skeleton)
      root.add(mesh)
      parts.push(mesh)
      return mesh
    }
    const grain = undercoat()
    const plate = coatPlate(era)
    const hair = plate.mount(
      new MeshStandardMaterial({ map: grain, vertexColors: true, roughness: 0.94, metalness: 0 }),
    )
    hair.color.setScalar(1.235)
    const skin = this.pelt.pack()
    const body = attach(skin, hair, 'Coat and pads')
    body.castShadow = true
    body.receiveShadow = true
    // A subpixel hair can cover only one MSAA sample. Keep the opaque coat
    // as the depth surface for ambient occlusion and photographic focus.
    const tips = plate.mount(hair.clone())
    tips.transparent = true
    tips.opacity = 0.8
    tips.depthWrite = false
    const fibres = attach(this.pelt.coat(skin, this.random), tips, 'Guard hairs')
    fibres.renderOrder = 1
    fibres.receiveShadow = true
    const { surface, look, closure } = corneas(era)
    attach(this.iris.pack(), surface, 'Irises')
    const materials = new Set(parts.map((p) => p.material))
    return {
      root,
      loadCoat: plate.loadCoat,
      look,
      closure,
      setDetail: (level: 'low' | 'high') => {
        fibres.visible = level === 'high'
      },
      dispose: () => {
        for (const m of parts) m.geometry.dispose()
        for (const m of materials) m.dispose()
        plate.dispose()
        skeleton.dispose()
        grain.dispose()
        root.removeFromParent()
        root.clear()
      },
    }
  }
}
