import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Combine static parts of one prop before cloning it. Each bookcase still
 * has its own visibility and transform. Transparent glass keeps its sort order.
 * The scene is fresh from the loader and has never been sent to the GPU. */
export function batchModel(root: T.Group) {
  const groups = new Map<T.Material, T.Mesh[]>()
  root.updateMatrixWorld(true)
  const toRoot = root.matrixWorld.clone().invert()
  root.traverseVisible((o) => {
    if (
      !(o instanceof T.Mesh) ||
      o instanceof T.SkinnedMesh ||
      o instanceof T.InstancedMesh ||
      o.children.length ||
      o.morphTargetInfluences ||
      Array.isArray(o.material) ||
      o.material.transparent ||
      o.matrixWorld.determinant() <= 0 ||
      !o.geometry.index ||
      Number.isFinite(o.geometry.drawRange.count)
    )
      return
    const bucket = groups.get(o.material) ?? []
    bucket.push(o)
    groups.set(o.material, bucket)
  })

  for (const [material, meshes] of groups) {
    if (meshes.length < 2) continue
    const first = meshes[0]
    const layout = (g: T.BufferGeometry) =>
      Object.entries(g.attributes)
        .map(([name, a]) => [name, a.itemSize, a.normalized, a.array.constructor.name].join('/'))
        .sort()
        .join(',')
    const expected = layout(first.geometry)
    if (
      meshes.some(
        (m) =>
          m.castShadow !== first.castShadow ||
          m.receiveShadow !== first.receiveShadow ||
          m.layers.mask !== first.layers.mask ||
          m.renderOrder !== first.renderOrder ||
          layout(m.geometry) !== expected,
      )
    )
      continue
    const parts = meshes.map((m) =>
      m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(toRoot, m.matrixWorld)),
    )
    const merged = mergeGeometries(parts)
    if (!merged) continue
    const mesh = new T.Mesh(merged, material)
    mesh.name = first.name
    mesh.castShadow = first.castShadow
    mesh.receiveShadow = first.receiveShadow
    mesh.layers.mask = first.layers.mask
    mesh.renderOrder = first.renderOrder
    for (const old of meshes) old.removeFromParent()
    root.add(mesh)
  }
}
