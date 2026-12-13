import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { clamp, dist, type Era, type Position, type Quality } from '../core/types'
import { floor, stations, type Plan } from '../world/plan'
import { padTexture } from './traces'
import { detailLayer, rainLayer } from './depth'

export type RainPatch = Position & { c: number; s: number; r: number; width: number }
export const rainUniforms = () => ({
  uSheet: { value: null as T.Texture | null },
  uMirror: { value: new T.Matrix4() },
  uHeight: { value: -100 },
  uDrops: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, -100, 0)) },
  uRainClock: { value: 0 },
})
type RainUniforms = ReturnType<typeof rainUniforms>

// Only the inner pool wets paws. The grain and broken capillary rim
// belong to the shader. Never treat a lower roof as a water surface.
export function damp(p: Position, a: RainPatch) {
  if (Math.abs(p.y - a.y) > 0.04) return false
  const x = p.x - a.x,
    z = p.z - a.z
  return ((a.c * x + a.s * z) / a.r) ** 2 + ((a.s * x - a.c * z) / a.width) ** 2 < 0.615
}

const capacity = 32
export class PawWater {
  private last = -Infinity
  private strength = 0
  readonly prints: (Position & { angle: number; amount: number; t: number })[] = []
  step(p: Position, angle: number, t: number, wet: boolean) {
    if (wet) {
      this.strength = 1
      this.last = t
      return
    }
    if (t - this.last > 5.5 || this.strength < 0.085) return
    this.prints.push({ ...p, angle, amount: this.strength * (1 - (t - this.last) / 6.7), t })
    if (this.prints.length > capacity) this.prints.shift()
    this.strength *= 0.764
  }
  clear() {
    this.strength = 0
    this.last = -Infinity
    this.prints.length = 0
  }
}

/** One horizontal reflection shared by every puddle on a storey. The
 * reflector is deliberately off the scene graph. It renders once, never
 * recursively, and the water shader restricts it to the correct elevation. */
export class RooftopRain {
  patches: RainPatch[] = []
  private plate = new Reflector(new T.PlaneGeometry(1, 1), {
    textureWidth: 576,
    textureHeight: 352,
    clipBias: 0.0006,
    multisample: 0,
  })
  private batch = new T.Group()
  private previous = new T.Matrix4()
  private lastPaw = new T.Vector3()
  private projection = new T.Matrix4()
  private inverse = new T.Matrix4()
  private planes = new T.Frustum()
  private bowl = new T.Sphere()
  private at = -Infinity
  private ring = 0
  private water = new PawWater()
  private map = padTexture()
  private ink = new T.MeshBasicMaterial({
    map: this.map,
    color: 0x161817,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  private mist = new T.Color()
  private pose = new T.Object3D()
  readonly marks = new T.InstancedMesh(new T.PlaneGeometry(1, 1), this.ink, capacity)
  constructor(private u: RainUniforms) {
    this.plate.rotation.x = -Math.PI * 0.5
    this.marks.count = 0
    this.marks.frustumCulled = false
    this.marks.renderOrder = 3
    this.marks.layers.set(detailLayer)
    this.marks.setColorAt(0, this.mist)
    this.ink.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        'diffuseColor.a*=vColor.r;',
      )
    }
  }
  clear() {
    this.water.clear()
    this.marks.count = 0
    this.u.uHeight.value = -100
    this.at = -Infinity
    for (const d of this.u.uDrops.value) d.z = -100
  }
  step(p: Position, angle: number, clock: number, plan: Plan) {
    const wet = this.patches.some((a) => damp(p, a))
    const basin = stations.some((a) => dist(a, p) < 0.96 && Math.abs(a.y - p.y) < 0.13)
    if (wet || basin) {
      this.water.step(p, angle, clock, true)
      if (wet) this.u.uDrops.value[this.ring++ % 4].set(p.x, p.z, clock, p.y)
      return
    }
    const { deck, y } = floor(plan, p.x, p.z, p.y + 0.065, 0)
    if (
      !deck ||
      Math.abs(y - p.y) > 0.045 ||
      deck.riseX ||
      deck.riseZ ||
      !['roof', 'terrace', 'glass', 'sill'].includes(deck.kind)
    )
      return
    this.water.step(p, angle, clock, false)
  }
  private footprints(era: Era, t: number) {
    this.marks.count = 0
    const size = era === 1926 ? 0.147 : 0.162
    for (const step of this.water.prints) {
      const amount = step.amount * clamp(1 - (t - step.t) / 8, 0, 1)
      if (amount < 0.028) continue
      this.pose.position.set(step.x, step.y + 0.006, step.z)
      this.pose.rotation.set(-Math.PI / 2, step.angle, 0, 'YXZ')
      this.pose.scale.set(size, size * 1.08, 1)
      this.pose.updateMatrix()
      this.marks.setMatrixAt(this.marks.count, this.pose.matrix)
      this.marks.setColorAt(this.marks.count++, this.mist.setScalar(amount))
    }
    if (!this.marks.count) return
    this.marks.instanceMatrix.needsUpdate = this.marks.instanceColor!.needsUpdate = true
  }
  render(
    gl: T.WebGLRenderer,
    world: T.Scene,
    eye: T.PerspectiveCamera,
    p: Position,
    era: Era,
    q: Quality,
    t: number,
    motion: boolean,
  ) {
    this.footprints(era, t)
    this.u.uRainClock.value = motion ? t : -1
    const y = this.u.uHeight.value
    this.u.uHeight.value = -100
    if (q !== 'high') return
    eye.updateMatrixWorld()
    this.planes.setFromProjectionMatrix(
      this.inverse.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    let closest = Infinity,
      patch: RainPatch | undefined
    for (const a of this.patches) {
      if (Math.abs(p.y - a.y) > 1.42 || eye.position.y <= a.y + 0.018) continue
      const gap = (a.x - p.x) ** 2 + (a.z - p.z) ** 2
      if (gap > 49 || gap >= closest) continue
      this.bowl.center.set(a.x, a.y, a.z)
      this.bowl.radius = a.r * 1.21
      if (this.planes.intersectsSphere(this.bowl)) {
        closest = gap
        patch = a
      }
    }
    if (!patch) return
    const h = patch.y + 0.0024
    this.u.uHeight.value = h
    if (Math.abs(h - y) < 0.001 && t - this.at < 0.052 && this.projection.equals(eye.projectionMatrix)) {
      const old = this.previous.elements,
        now = eye.matrixWorld.elements
      // The old projection remains attached to world-space stone, so a
      // short pan needs no new image until the viewpoint moves perceptibly.
      const still =
        Math.abs(p.x - this.lastPaw.x) + Math.abs(p.y - this.lastPaw.y) + Math.abs(p.z - this.lastPaw.z) <
        0.014
      const near =
        Math.abs(old[12] - now[12]) + Math.abs(old[13] - now[13]) + Math.abs(old[14] - now[14]) < 0.104
      if (still && near && old[8] * now[8] + old[9] * now[9] + old[10] * now[10] > 0.9988) return
    }
    this.lastPaw.set(p.x, p.y, p.z)
    this.at = t
    this.previous.copy(eye.matrixWorld)
    this.projection.copy(eye.projectionMatrix)
    this.plate.position.y = h
    this.plate.updateMatrixWorld()
    this.plate.getReflectionCamera(eye).layers.set(rainLayer)
    const mat = this.plate.material as T.ShaderMaterial
    this.plate.onBeforeRender(gl, world, eye, this.plate.geometry, mat, this.batch)
    this.u.uMirror.value.multiplyMatrices(
      mat.uniforms.textureMatrix.value,
      this.inverse.copy(this.plate.matrixWorld).invert(),
    )
    this.u.uSheet.value = this.plate.getRenderTarget().texture
  }
  dispose() {
    this.plate.dispose()
    this.plate.geometry.dispose()
    this.marks.dispose()
    this.marks.geometry.dispose()
    this.ink.dispose()
    this.map.dispose()
    this.u.uSheet.value = null
    this.patches = []
  }
}
