import * as T from 'three'
import { Kit, cull, disposeChunks, type Chunk } from './kit'
import type { Palette } from './palette'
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
  constructor(
    private parent: T.Group,
    private palette: Palette,
  ) {}
  begin(era: Era) {
    this.era = era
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
      this.parts.set(key, piece)
    }
    piece.used = true
    this.visible.push(...piece.chunks)
    return piece.chunks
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
  cull(eye: T.Vector3, quality: Quality) {
    cull(this.visible, eye, quality)
  }
  dispose() {
    for (const p of this.parts.values()) disposeChunks(p.chunks)
    this.parts.clear()
    this.visible = []
  }
}
