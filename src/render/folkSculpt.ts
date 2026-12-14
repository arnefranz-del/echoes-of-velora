import * as T from 'three'
import { turn } from './kit'

type Sample = [x: number, y: number, z: number, light?: number, dye?: number | T.Color]
export type Joint = T.Bone & { slot: number; rest: T.Vector3 }
type Section = [height: number, width: number, depth?: number, z?: number, x?: number, light?: number]
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const { sin, cos } = Math

/** A single indexed skin for a character, or a whole group on one street.
 * Patterns here and in the pose code use millimetres, facing local +Z.
 * Stations on either side of a crease can share a pair of bone weights. */
export class Pattern {
  private positions: number[] = []
  private faces: number[] = []
  private distant: number[] = []
  private colors: number[] = []
  private slots: number[] = []
  private weights: number[] = []
  private readonly dye = new T.Color()
  private readonly bones: Joint[] = []
  private readonly root = new T.Group()
  constructor(private readonly simplify = false) {}
  joint(parent: Joint | null, x = 0, y = 0, z = 0) {
    const rest = v(x, y, z)
    const bone = Object.assign(new T.Bone(), { slot: this.bones.length, rest })
    bone.position.copy(rest)
    if (parent) bone.position.sub(parent.rest)
    const group = parent ?? this.root
    group.add(bone)
    this.bones.push(bone)
    return bone
  }

  surface(
    bone: Joint,
    color: number,
    cols: number,
    rows: number,
    sample: (angle: number, t: number, j: number) => Sample,
    wrap = true,
    blend?: { joint: Joint; share: (row: number) => number },
  ) {
    const start = this.positions.length / 3,
      stride = cols + Number(!wrap)
    for (let j = 0; j <= rows; j++) {
      const part = Math.round(255 * (blend?.share(j) ?? 0))
      for (let i = 0; i < stride; i++) {
        const [x, y, z, light = 1, hue = color] = sample(((wrap ? turn : 1) * i) / cols, j / rows, j)
        this.positions.push(x, y, z)
        const tint = this.dye.set(hue)
        this.colors.push(tint.r * light, tint.g * light, tint.b * light)
        this.slots.push(bone.slot, blend?.joint.slot ?? 0, 0, 0)
        this.weights.push(255 - part, part, 0, 0)
      }
    }
    // Both resolutions index the same skin, preserving the silhouette
    // at a seam, all bone weights and the original smoothed normals.
    const grid = (target: number[], dx: number, dy: number) => {
      for (let j = 0; j < rows; j += dy) {
        const row = start + j * stride,
          step = Math.min(dy, rows - j) * stride
        for (let i = 0; i < cols; i += dx) {
          const a = row + i,
            b = row + (Math.min(cols, i + dx) % stride)
          target.push(a, b, a + step, b, b + step, a + step)
        }
      }
    }
    grid(this.faces, 1, 1)
    if (this.simplify) grid(this.distant, cols >= 24 ? 3 : 2, rows >= 12 ? 3 : 2)
  }

  cut(
    bone: Joint,
    color: number,
    sections: Section[],
    n = 12,
    fold = 0,
    blend?: { joint: Joint; share: (row: number) => number },
  ) {
    this.surface(
      bone,
      color,
      n,
      sections.length - 1,
      (a, t, j) => {
        const [y, rx, rz = rx, z = 0, x = 0, shade = 1] = sections[j]
        const ridge = fold * (sin(5 * a + 2 * t) + 0.57 * cos(7 * a - 3 * t))
        return [x + sin(a) * (rx + ridge), y, z + cos(a) * (rz + ridge), shade * (1 + 0.026 * ridge)]
      },
      true,
      blend,
    )
  }
  oval(
    bone: Joint,
    color: number,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    n = 8,
    roll = 0,
    pitch = 0,
  ) {
    const c = cos(roll),
      s = sin(roll),
      cp = cos(pitch),
      sp = sin(pitch)
    this.surface(bone, color, n, Math.max(4, Math.round(n * 0.57)), (a, t) => {
      const h = (t - 0.5) * 3.14
      const u = rx * sin(a) * cos(h),
        w = rz * cos(a) * cos(h),
        height = ry * sin(h)
      const v = cp * height - sp * w
      return [x + u * c - v * s, y + v * c + u * s, z + sp * height + cp * w, 0.83 + 0.28 * t]
    })
  }
  /** Swept seam, braid or piping. Curved paths stay near their mean axis. */
  seam(
    bone: Joint,
    color: number,
    n: number,
    r: number,
    path: (t: number) => [number, number, number],
    taper = 0,
  ) {
    const axis = v(...path(1))
      .sub(v(...path(0)))
      .normalize()
    const right = v()
      .crossVectors(Math.abs(axis.y) > 0.88 ? v(0, 0, 1) : v(0, 1, 0), axis)
      .normalize()
    const up = v().crossVectors(axis, right)
    this.surface(bone, color, 5, n, (a, t) => {
      const [x, y, z] = path(t),
        width = r * (1 - t * taper)
      const s = cos(a) * width,
        c = sin(a) * width
      return [x + s * right.x + c * up.x, y + s * right.y + c * up.y, z + s * right.z + c * up.z]
    })
  }
  bind(material: T.Material) {
    const g = new T.BufferGeometry()
    g.setIndex(this.faces)
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('skinIndex', new T.Uint8BufferAttribute(this.slots, 4))
    g.setAttribute('skinWeight', new T.Uint8BufferAttribute(this.weights, 4, true))
    g.computeVertexNormals()
    if (this.simplify) {
      g.setIndex(this.faces.concat(this.distant))
      g.setDrawRange(0, this.faces.length)
    }
    const person = new T.SkinnedMesh(g, material)
    person.add(this.root)
    person.bind(new T.Skeleton(this.bones))
    person.scale.setScalar(0.001)
    person.boundingSphere = new T.Sphere(v(0, 940, 0), 1140)
    return person
  }
}
