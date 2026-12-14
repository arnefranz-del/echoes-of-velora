import {
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Sphere,
} from 'three'
import { smooth, TAU, V, type Joint } from './sculpt'
import type { Stride } from './stride'

/** One soft contact per paw, following the local support plane of the rig.
 * The centre is under the toes, just ahead of the wrist joint. */
export function pawShadows(paws: Joint[], scale: number) {
  const count = 12
  const vertices = 1 + 2 * count
  const geometry = new BufferGeometry()
  const position = new Float32BufferAttribute(vertices * paws.length * 3, 3)
  const color = new Float32BufferAttribute(vertices * paws.length * 4, 4)
  const index: number[] = []
  const offsets = [V()]
  const point = V()
  for (const ring of [0.48, 1]) {
    for (let i = 0; i < count; i++) {
      const t = (TAU * i) / count
      offsets.push(V(0.069 * Math.cos(t), 0, 0.088 * Math.sin(t)).multiplyScalar(ring * scale))
    }
  }
  for (let j = 0; j < paws.length; j++) {
    const center = j * vertices
    for (let i = 0; i < count; i++) {
      const a = center + i + 1,
        b = center + ((i + 1) % count) + 1
      index.push(center, b, a, a, b, b + count, a, b + count, a + count)
    }
  }
  geometry.setIndex(index)
  geometry.setAttribute('position', position.setUsage(DynamicDrawUsage))
  geometry.setAttribute('color', color.setUsage(DynamicDrawUsage))
  geometry.boundingSphere = new Sphere(V(), 0.86)
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'Paw contact'
  mesh.renderOrder = 5
  return {
    mesh,
    update(grounded: boolean, feet: Stride['feet']) {
      mesh.visible = grounded
      if (!grounded) return
      for (let j = 0; j < paws.length; j++) {
        const { position: p, rotation } = paws[j]
        const { shadow, active } = feet[j]
        const alpha = active ? smooth(0.049, 0, shadow.clearance) : smooth(0.073, 0.024, p.y)
        const cos = Math.cos(rotation.y),
          sin = Math.sin(rotation.y)
        for (let i = 0; i < vertices; i++) {
          const id = j * vertices + i
          const x = offsets[i].x,
            z = offsets[i].z - 0.017 * scale
          if (active) {
            point.copy(offsets[i]).setY(0.0015).applyQuaternion(shadow.rotation).add(shadow.point)
            position.setXYZ(id, point.x, point.y, point.z)
          } else position.setXYZ(id, p.x + x * cos + z * sin, 0.0015, p.z + z * cos - x * sin)
          color.setW(id, alpha * (i === 0 ? 1 : i <= count ? 0.61 : 0))
        }
      }
      position.needsUpdate = true
      color.needsUpdate = true
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
