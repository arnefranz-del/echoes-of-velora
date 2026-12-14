import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { onRug, radius } from '../core/yarn'
import type { Position } from '../core/types'

/** One indexed mesh. Cross the windings at different angles and tuck a
 * contrasting thread into the last band, so the turn is legible as it rolls. */
function wool() {
  const turns: T.BufferGeometry[] = []
  const dye = (g: T.BufferGeometry, color: number, gain = 1) => {
    const tone = new T.Color(color).multiplyScalar(gain)
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) tone.toArray(rgb, i)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    turns.push(g)
  }
  dye(new T.SphereGeometry(radius - 0.008, 24, 16), 0x255e64)
  for (let band = 0; band < 6; band++) {
    for (let strand = -4; strand <= 4; strand++) {
      const offset = strand * 0.0096
      const r = radius - 0.009 + band * 0.00146
      const loop = new T.TorusGeometry(Math.sqrt(r * r - offset * offset), 0.0052, 4, 27)
      loop.translate(0, 0, offset)
      loop.rotateX(0.69 + band * 1.05)
      loop.rotateY(0.58 + band * 0.87)
      loop.rotateZ(-0.83 - band * 0.98)
      dye(
        loop,
        band === 5 && strand === 3 ? 0xf0cd88 : 0x57b8bd,
        0.79 + 0.18 * Math.cos(2.45 * strand + band),
      )
    }
  }
  const combined = mergeGeometries(turns)!
  for (const g of turns) g.dispose()
  return combined
}

export class YarnModel {
  readonly ball = new T.Mesh(wool(), new T.MeshStandardMaterial({ roughness: 0.985, vertexColors: true }))
  private lastX = 0
  private lastZ = 0
  private axis = new T.Vector3()
  private turn = new T.Quaternion()
  private prior?: Position
  constructor(private contact: T.Mesh) {
    this.ball.receiveShadow = this.ball.castShadow = true
    contact.scale.set(0.36, 0.36, 1)
    contact.visible = this.ball.visible = false
  }
  update(p: Position | undefined, eye: Position) {
    this.ball.visible = this.contact.visible = !!p && eye.z > -8 && eye.z < 13
    if (!this.ball.visible || !p) return
    if (this.prior === p) {
      const dx = p.x - this.lastX,
        dz = p.z - this.lastZ
      const distance = Math.hypot(dx, dz)
      if (distance > 0.00001)
        this.ball.quaternion.premultiply(
          this.turn.setFromAxisAngle(this.axis.set(dz, 0, -dx).normalize(), distance / radius),
        )
    } else this.ball.quaternion.identity()
    this.lastX = p.x
    this.lastZ = p.z
    this.prior = p
    const base = onRug(p) ? 0.024 : 0
    this.ball.position.set(p.x, base + radius, p.z)
    this.contact.position.set(p.x, base + 0.004, p.z)
  }
  dispose() {
    this.ball.geometry.dispose()
    this.ball.material.dispose()
  }
}
