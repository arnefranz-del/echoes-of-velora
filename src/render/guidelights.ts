import * as T from 'three'
import { clamp, dist, type Era, type Position } from '../core/types'

/** A pinprick of light and a diffuse fringe in a single camera-facing quad.
 * It remains distinct from the real tracks left by the other cat. */
function glint() {
  const size = 64
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) / size) * 2 - 1
    const y = ((Math.floor(i / size) + 0.5) / size) * 2 - 1
    const r = Math.hypot(x, y)
    const flare = Math.exp(-Math.abs(x * y) * 112 - 3.8 * r) * 1.4
    const glow = Math.exp(-5.4 * r * r) * 0.36
    const core = Math.exp(-44 * r * r)
    pixels.set([255, 255, 255, 255 * Math.min(1, flare + glow + core)], i * 4)
  }
  const texture = new T.DataTexture(pixels, size, size)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

export class GuideLights {
  private readonly brush = glint()
  private readonly disc = new T.PlaneGeometry()
  private readonly paint = new T.MeshBasicMaterial({
    map: this.brush,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  })
  readonly root = new T.InstancedMesh(this.disc, this.paint, 25)
  private readonly marker = new T.Object3D()
  constructor() {
    this.root.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.root.visible = this.root.frustumCulled = false
    this.root.renderOrder = 4
  }

  draw(
    path: readonly Position[] | undefined,
    p: Position,
    camera: T.Camera,
    era: Era,
    time: number,
    left: number,
  ) {
    this.root.visible = false
    if (!path?.length || !left) return
    this.paint.color.set(era === 1926 ? 0xffdf8a : 0x94ffe0)
    this.paint.opacity = Math.min(1, left * 1.6)
    const mark = this.marker
    mark.quaternion.copy(camera.quaternion)
    let count = 0
    for (let i = 0; i < path.length && count < this.root.instanceMatrix.count; i++) {
      const q = path[i],
        index = path.length - 1 - i
      // Keep a light on each bank of a jump, never in the air between.
      const hop = (i > 0 && dist(q, path[i - 1]) > 0.6) || (index > 0 && dist(q, path[i + 1]) > 0.6)
      if (index % 3 && !hop) continue
      const d = dist(p, q)
      if (d < 0.48) continue
      if (d > 17) break
      const phase = time * 4.1 + index * 0.42
      const beat = time ? Math.pow(0.5 + Math.cos(phase) * 0.5, 3) : 0.4
      const fade = clamp((17 - d) / 4, 0, 1) * clamp((d - 0.48) * 3, 0, 1)
      mark.scale.setScalar((0.23 + Math.min(d, 9) * 0.014 + beat * 0.12 + (hop ? 0.09 : 0)) * fade)
      mark.position.set(q.x, q.y + 0.154 + 0.045 * beat, q.z)
      mark.updateMatrix()
      this.root.setMatrixAt(count++, mark.matrix)
    }
    this.root.count = count
    if (count) this.root.instanceMatrix.needsUpdate = this.root.visible = true
  }

  dispose() {
    this.root.dispose()
    this.brush.dispose()
    this.disc.dispose()
    this.paint.dispose()
  }
}
