import * as T from 'three'

/** Layer zero is also visible in the canal. Layer one contains details smaller
 * than the water target can resolve. Only the sun sees layer two. */
export const detailLayer = 1
export const depthLayer = 2
/** Only local silhouettes, the sky and the lights reach the small wet-stone target. */
export const rainLayer = 3
/** A facade behind the camera can still appear in the water ahead. */
export const canalLayer = 4

/** In the directional depth pass, opaque front-faced Kit stamps need only
 * positions and indices. They already share a neighbourhood transform.
 * Alpha-cut leaves, moving rigs and transparent surfaces keep their own draws.
 * All geometry produced here belongs to the chunk and dies with it. */
export function combineDepth(root: T.Group, material: T.Material) {
  const candidates: T.Mesh[] = []
  let verts = 0,
    indices = 0
  for (const m of root.children) {
    if (
      !(m instanceof T.Mesh) ||
      !m.castShadow ||
      m.material.side !== T.FrontSide ||
      m.material.alphaTest > 0 ||
      m.material.transparent ||
      !m.geometry.index
    )
      continue
    if (m.geometry.attributes.position.count > 18000) continue
    candidates.push(m)
    verts += m.geometry.attributes.position.count
    indices += m.geometry.index.count
  }
  if (candidates.length < 3 || verts > 65535) return
  const g = new T.BufferGeometry()
  const positions = new Float32Array(verts * 3)
  const order = new Uint16Array(indices)
  let offset = 0,
    write = 0
  for (const m of candidates) {
    const data = m.geometry
    const p = data.attributes.position
    const idx = data.index!
    positions.set(p.array, offset * 3)
    for (let i = 0; i < idx.count; i++) order[write++] = idx.array[i] + offset
    offset += p.count
    m.castShadow = false
  }
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setIndex(new T.BufferAttribute(order, 1))
  const caster = new T.Mesh(g, material)
  caster.name = 'opaque shadow'
  caster.castShadow = true
  caster.matrixAutoUpdate = false
  caster.layers.set(depthLayer)
  root.add(caster)
}

/** A caster at X can shade only points of the form X - t * sun, t >= 0.
 * For a frustum plane whose inward normal points towards the sun, the
 * shadow of a box entirely outside that plane can never enter the view.
 * Keep a metre of slack for leaves, filtering and the next camera step. */
export class SunReach {
  private readonly frustum = new T.Frustum()
  private readonly transform = new T.Matrix4()
  private readonly planes: T.Plane[] = []
  private readonly corner = new T.Vector3()

  update(camera: T.Camera, sun: T.Vector3) {
    camera.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.transform.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    this.planes.length = 0
    for (const plane of this.frustum.planes) if (plane.normal.dot(sun) >= 0) this.planes.push(plane)
    return this
  }

  excludes({ min, max }: T.Box3) {
    for (const plane of this.planes) {
      const n = plane.normal
      this.corner.set(n.x > 0 ? max.x : min.x, n.y > 0 ? max.y : min.y, n.z > 0 ? max.z : min.z)
      if (plane.distanceToPoint(this.corner) < -1) return true
    }
    return false
  }
}
