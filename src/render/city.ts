import * as T from 'three'
import { Kit, cull, disposeChunks, type Chunk, type Vec } from './kit'
import type { Palette } from './palette'
import type { SunReach } from './depth'
import { CanalExpress } from './futureTransit'
import { gardenWindows } from './futureGardens'
import type { Era, Quality } from '../core/types'

type DistrictPiece = { chunks: Chunk[]; revision: string; era: number; used: boolean }
function seed(text: string) {
  let number = 508
  for (let i = 0; i < text.length; i++) number = (Math.imul(number, 33) ^ text.charCodeAt(i)) >>> 0
  return number
}
/** Keep both eras warm on desktop. Changing one puzzle only replaces its own buffers.
 * A stable seed means a collected item never moves a window or a blade of grass. */
export class City {
  private parts = new Map<string, DistrictPiece>()
  private visible: Chunk[] = []
  private era: Era = 1926
  private express?: CanalExpress
  private windows?: T.MeshStandardMaterial
  constructor(
    private parent: T.Group,
    private palette: Palette,
  ) {}
  begin(era: Era) {
    this.era = era
    if (era === 2126) this.express ??= new CanalExpress(this.parent, this.palette)
    this.express?.show(era === 2126)
    this.visible = []
    for (const p of this.parts.values()) {
      p.used = false
      if (p.era !== era && p.era !== 0) for (const c of p.chunks) c.root.visible = false
    }
  }
  make = (name: string, draw: (k: Kit) => void, revision = '', shared = false) => {
    const era = shared ? 0 : this.era
    const key = name + '@' + era
    let piece = this.parts.get(key)
    if (!piece || piece.revision !== revision) {
      if (piece) disposeChunks(piece.chunks)
      const k = new Kit(seed(name))
      draw(k)
      piece = { era, chunks: [], used: true, revision }
      k.build(this.palette, this.parent, piece.chunks, name)
      // The window batch on this skyline carries metre-spaced curtain wall
      // UVs. Keep that map local to the new quarter and off the old shop glass.
      if (name === 'valley' && era === 2126) {
        const wall = piece.chunks.find((part) => part.level === 3)?.root.getObjectByName('window')
        if (wall instanceof T.Mesh) {
          if (!this.windows) {
            this.windows = gardenWindows()
            this.palette.citySun.apply(this.windows)
          }
          wall.material = this.windows
        }
      }
      this.parts.set(key, piece)
    }
    piece.used = true
    this.visible.push(...piece.chunks)
    return piece.chunks
  }
  // Geometry on a pivot has local coordinates. Its room-scale visibility
  // sphere stays in world space, even when the object rolls or flies away.
  mount = (name: string, draw: (k: Kit) => void, at: Vec, radius: number, revision = '', shared = false) => {
    const [piece] = this.make(name, draw, revision, shared)
    piece.moving = true
    piece.root.position.set(...at)
    piece.bounds.center.copy(piece.root.position)
    piece.bounds.radius = radius
    return piece.root
  }
  done(quality: Quality) {
    for (const [key, p] of this.parts) {
      if (!p.used && (quality === 'low' || this.era === p.era || !p.era)) {
        disposeChunks(p.chunks)
        this.parts.delete(key)
      }
    }
  }
  sunlight(gl: T.WebGLRenderer, quality: Quality) {
    this.palette.citySun.prepare(gl, this.era, this.visible, quality)
  }
  rain() {
    return this.visible.flatMap((c) => c.rain || [])
  }
  cull(eye: T.Vector3, quality: Quality, camera?: T.Camera, sun?: SunReach) {
    this.express?.update(this.palette.time.value, !!this.palette.strength.value)
    cull(this.visible, eye, quality, camera, sun)
  }
  dispose() {
    this.express?.dispose()
    this.express = undefined
    this.windows?.map?.dispose()
    this.windows?.dispose()
    this.windows = undefined
    for (const p of this.parts.values()) disposeChunks(p.chunks)
    this.parts.clear()
    this.visible = []
  }
}
