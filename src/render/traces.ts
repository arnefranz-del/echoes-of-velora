import * as T from 'three'
import { clamp, dist, other, type Era, type Position } from '../core/types'
import { floor, closestStation, type Plan } from '../world/plan'

const capacity = 38
type Print = Position & { angle: number; step: number }

/** The two trails are rebuilt by walking, never inferred from quest waypoints.
 * Keep just the last few metres of each path in this session. */
export class Trails {
  private traces: Record<Era, Print[]> = { 1926: [], 2126: [] }
  private count: Record<Era, number> = { 1926: 0, 2126: 0 }
  step(era: Era, p: Position, angle: number) {
    const step = this.count[era]++
    const lead = (step % 2 ? 1 : -1) * 0.067
    const x = p.x + lead * Math.cos(angle),
      z = p.z - lead * Math.sin(angle)
    const list = this.traces[era]
    list.push({ x, y: p.y, z, angle, step })
    if (list.length > capacity) list.shift()
    return list[list.length - 1]
  }
  across(era: Era, plan: Plan, p: Position) {
    // No prints across a gap in this century, or in the water itself.
    return this.traces[other(era)].filter((pt) => {
      const { y, deck } = floor(plan, pt.x, pt.z, pt.y + 0.11, 0)
      return (
        deck &&
        deck.kind !== 'perch' &&
        deck.kind !== 'steps' &&
        Math.abs(y - pt.y) < 0.045 &&
        dist(pt, p) < 18 &&
        dist(pt, closestStation(pt)) > 1.085
      )
    })
  }
  clear() {
    this.traces[1926] = []
    this.traces[2126] = []
    this.count[1926] = 0
    this.count[2126] = 0
  }
}

export function padTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff4d9'
  c.shadowColor = '#fff8e4'
  c.shadowBlur = 6
  c.beginPath()
  c.moveTo(24, 62)
  c.bezierCurveTo(35, 51, 35, 39, 48, 39)
  c.bezierCurveTo(61, 39, 63, 51, 72, 62)
  c.bezierCurveTo(77, 80, 61, 79, 48, 74)
  c.bezierCurveTo(37, 76, 19, 83, 24, 62)
  c.fill()
  for (let n = 0; n < 4; n++) {
    const t = (n - 1.5) * 0.636
    c.beginPath()
    c.ellipse(48 + 38 * Math.sin(t), 55 - 34 * Math.cos(t), 7.4, 10.2, t * 0.53, 0, Math.PI * 2)
    c.fill()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export class Scent {
  readonly paths = new Trails()
  private map = padTexture()
  private material = new T.MeshBasicMaterial({
    map: this.map,
    transparent: true,
    opacity: 0.88,
    blending: T.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  readonly root = new T.InstancedMesh(new T.PlaneGeometry(1, 1), this.material, capacity)
  private paw = new T.Object3D()
  private slope = new T.Quaternion()
  private axis = new T.Vector3()
  private up = new T.Vector3(0, 1, 0)
  private color = new T.Color()
  constructor() {
    this.root.frustumCulled = false
    this.root.visible = false
    this.root.count = 0
    this.root.renderOrder = 5
  }
  draw(era: Era, p: Position, plan: Plan, scent: number, motion: boolean) {
    this.root.visible = false
    if (!scent) return
    const steps = this.paths.across(era, plan, p)
    const blend = clamp(scent * 1.6, 0, 1)
    this.root.count = 0
    for (let i = steps.length - 1; i >= 0; i--) {
      const { x, y, z, angle } = steps[i]
      const { deck: d, y: surface } = floor(plan, x, z, y + 0.11, 0)
      if (!d) continue
      const age = steps.length - 1 - i
      const strength = blend * (motion ? clamp((5.8 - scent - 0.024 * age) * 5.5, 0, 1) : 1)
      if (strength < 0.001) continue
      const soft = Math.max(0, 1 - dist(p, steps[i]) / 18)
      const size = (era === 1926 ? 0.2 : 0.172) * (0.8 + 0.2 * strength)
      this.paw.position.set(
        x,
        surface + 0.016 + (d.id === 'studio' && Math.abs(x) < 1.9 && Math.abs(z - 5.96) < 1.6 ? 0.022 : 0),
        z,
      )
      this.paw.rotation.set(-Math.PI * 0.5, angle, 0, 'YXZ')
      this.paw.quaternion.premultiply(
        this.slope.setFromUnitVectors(this.up, this.axis.set(-d.riseX / d.w, 1, -d.riseZ / d.d).normalize()),
      )
      this.paw.scale.set(size, size, 1)
      this.paw.updateMatrix()
      this.root.setMatrixAt(this.root.count, this.paw.matrix)
      this.color.set(era === 1926 ? 0x83efff : 0xffba57).multiplyScalar(strength * soft * 1.32)
      this.root.setColorAt(this.root.count++, this.color)
    }
    if (!this.root.count) return
    this.root.instanceMatrix.needsUpdate = true
    if (this.root.instanceColor) this.root.instanceColor.needsUpdate = true
    this.root.visible = true
  }
  dispose() {
    this.paths.clear()
    this.root.dispose()
    this.root.geometry.dispose()
    this.map.dispose()
    this.material.dispose()
  }
}
