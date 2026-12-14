import type { Cat } from './poses'
import { clamp, ease, mix, Overlap, vertex, type Vertex } from './surface'

type Rib = { v: number; cx: number; radius: number; rise: number; wrist: number; points: Vertex[] }
const segments = 16

// A separate volume in front of the chest. The paw can leave its footprint,
// rotate at the wrist and briefly occlude the other leg without stretching it.
export class Foreleg extends Overlap {
  private ribs: Rib[] = []
  private back: Int32Array
  constructor(
    parent: HTMLElement,
    photo: HTMLImageElement,
    private cat: Cat,
  ) {
    const {
      leg,
      elbow,
      cuff,
      paw: [px, py],
    } = cat
    const length = cuff - elbow,
      half = Math.ceil(length * 1.67),
      top = leg[0][0] - 12
    super(parent, photo, 'paw', px - half, top, 2 * half, py + 56 - top)
    this.back = new Int32Array(this.pixels.length)
    for (let i = 1; i < leg.length; i++) {
      const [y, l, r] = leg[i - 1],
        [bottom, left, right] = leg[i]
      const steps = Math.ceil((bottom - y) / 6)
      for (let j = +(i > 1); j <= steps; j++) {
        const f = j / steps,
          v = y + (bottom - y) * f,
          a = l + (left - l) * f,
          b = r + (right - r) * f
        const rise = ease(elbow - length * 0.4, elbow + length * 0.22, v)
        const wrist = ease(cuff - 0.26 * length, cuff + 0.11 * length, v)
        const points = []
        const opacity =
          ease(leg[0][0], elbow - 0.15 * length, v) * ease(leg.at(-1)![0], leg.at(-1)![0] - 5, v)
        for (let k = 0; k <= segments; k++) {
          const p = vertex(a + ((b - a) * k) / segments, v)
          p.a = opacity * clamp(Math.min(k, segments - k) * 0.9)
          points.push(p)
        }
        this.ribs.push({ v, cx: (a + b) * 0.5, radius: (b - a) * 0.5, rise, wrist, points })
      }
    }
    this.undercoat(photo)
    // The foreshortened forearm shows several rows of fur per screen pixel.
    // Prefilter that strip once, keeping the detail of each toe.
    const soft = this.original.slice(),
      w = this.w
    for (let i = (elbow - this.y - 10) * w; i < (cuff - this.y - 6) * w; i++) {
      soft[i] = mix(this.original[i], mix(this.original[i - w], this.original[i + w], 128), 131)
    }
    this.texture = soft
  }

  // The revealed surfaces use nearby coat and paving from the same frame.
  // Bake contact shade once. None of the original paw stays on the stones.
  private undercoat(photo: HTMLImageElement) {
    const { ctx, cat, back, original } = this
    const {
      elbow,
      paw: [px],
      flank,
      ground,
      leg,
      side,
      floor,
    } = cat
    const r = cat.radius
    const sample = (x: number, y: number) => {
      ctx.drawImage(photo, x - px + this.x, y - elbow + this.y, this.w, this.h, 0, 0, this.w, this.h)
      return new Int32Array(ctx.getImageData(0, 0, this.w, this.h).data.buffer)
    }
    const coat = sample(flank[0], flank[1] - 13)
    const stone = sample(ground[0], ground[1] - (cat.paw[1] - elbow))
    const last = leg.at(-1)![0],
      end = cat.cuff
    const outside = side === -1 && r > 100
    const grey = side === -1 && r < 100
    // Restore past the contact shadow. Stop at the neighbouring toes.
    let section = 1
    for (let v = leg[0][0]; v < last + 27; v++) {
      const outlineY = Math.min(v, last - 17)
      while (leg[section][0] < outlineY) section++
      const [y, l, u] = leg[section - 1],
        [to, left, right] = leg[section]
      const f = (outlineY - y) / (to - y),
        a = l + (left - l) * f,
        b = u + (right - u) * f
      const sink = ease(leg[0][0], elbow + 9, v)
      const depth = ease(elbow - 12, floor, v)
      const pad = ease(end - 26, end + 8, v)
      const soft = ease(last, last + 14, v) * 19
      const min = a - (outside ? 35 : grey ? 20 - 18 * pad : 15 - 12 * pad) - soft
      const max = b + (side === -1 ? 8 - 5 * pad : 19 - 15 * pad) + soft
      const fade = sink * ease(last + 18, last, v)
      const coatV = elbow - this.y + Math.round((v - elbow) * 0.83)
      const coatRow = coatV * this.w + px - this.x
      const groundRow = last + Math.round(9 + Math.abs(v - last) * 0.83)
      const stoneRow = Math.min(this.h - 1, groundRow - this.y) * this.w - this.x
      const grain = Math.round(
        (outside ? 0.12 + 0.88 * ease(last + 4, end - 45, v) : 0.08 * ease(last, floor, v)) * 256,
      )
      const inner = side === 1 ? a : b
      const width = b - a
      const deep = 0.16 + depth * 0.445
      const base = (v - this.y) * this.w - this.x
      for (let x = Math.floor(min); x <= max; x++) {
        const k = base + x
        const local = clamp(Math.abs(x - inner) / width)
        const rim = ease(min, a + 1, x) * ease(max, b - 1, x) * fade
        if (!rim) continue
        const line = outside
          ? 625 + 176 * Math.sqrt(clamp((x - 1069) / 72))
          : floor + 7 * local - 6 * (1 - local) ** 2
        let cover = 0
        if (v < line + 6) {
          const shade = clamp(deep + 0.22 * (1 - local), 0.14, 0.86)
          const u =
            coatRow + Math.round(grey ? 0.59 * (x - a) - 23 : (x - px) * 0.84 - side * (v - elbow) * 0.098)
          cover = mix(coat[u], 0x090709, Math.round(shade * 256))
        }
        if (v > line - 9) {
          const tile = mix(original[stoneRow + x], stone[k], grain)
          const patch = outside ? ease(1065, 1140, x) : 1
          // The shadow belongs to the belly and the two feet still on the
          // stones. Fade it out past the vacated toe prints.
          const shade = ease(last + 7, line + 8, v) * patch
          const pavement = mix(tile, 0x08070b, Math.round((0.024 + 0.74 * shade) * 256))
          cover = mix(cover, pavement, Math.round(ease(line - 9, line + 6, v) * 256))
        }
        back[k] = mix(original[k], cover, Math.round(rim * 256))
      }
    }
  }

  // Rotate each cross section about the elbow, through a plane aimed at
  // the pointer. Integrate along the bone, then flex the wrist independently.
  draw(lift: number, bat: number, aimX: number, aimY: number) {
    const { cat, ribs } = this
    const {
      side,
      paw: [px],
      elbow,
      cuff,
    } = cat
    const length = cuff - elbow
    const horizontal = clamp((aimX - px) / length, -0.94, 0.94)
    const to = horizontal * side < -0.44 ? horizontal : side * (0.56 + 0.42 * clamp(horizontal * side))
    const lateral = side * 0.4 * (1 - bat) + bat * to
    const reach = clamp((cuff - aimY) / length, 0.12, 1.27)
    const turn = lift * (0.735 + reach * 0.57 + 0.064 * bat)
    this.pixels.set(this.back)
    let cx = ribs[0].cx,
      cy = ribs[0].v,
      cz = 0
    for (let i = 0; i < ribs.length; i++) {
      const row = ribs[i],
        prev = ribs[i - 1]
      const { rise, wrist, points, radius } = row
      const pitch = turn * rise * (1 - wrist * 0.76)
      const yaw = lateral * rise
      const dx = Math.sin(pitch) * yaw,
        dy = Math.cos(pitch),
        dz = Math.sin(pitch) * Math.sqrt(1 - yaw * yaw)
      if (i) {
        const d = row.v - prev.v
        cx += d * dx + (row.cx - prev.cx) * (1 - 0.66 * rise * lift) + side * d * 0.1 * lift * (1 - rise)
        cy += d * (dy - 0.19 * (1 - rise) * lift)
        cz += d * dz
      }
      const roll = Math.atan2(dx, Math.max(dy, 0.28)) * (0.86 - wrist * 0.34)
      const c = Math.cos(roll),
        s = Math.sin(roll)
      const zoom = 1 + cz / 1050 + lift * 0.12 * rise * (1 - wrist)
      for (let j = 0; j <= segments; j++) {
        const q = points[j],
          u = (j * 2) / segments - 1
        const z = radius * Math.sqrt(1 - u * u)
        const volume = z * dz * 0.16
        const offset = radius * u * zoom
        q.x = cx + c * offset - s * volume
        q.y = cy - s * offset - c * volume
      }
      if (i) this.strip(prev.points, points)
    }
    this.show()
  }
}
