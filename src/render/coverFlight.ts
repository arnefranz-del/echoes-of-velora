// All coordinates are in the original 1672 by 941 artwork. The lowest pixel
// of this transparent strip sits above the highest ear in all three pictures.
export type Picture = 'past' | 'future' | 'rooftop'
export const skyLeft = 464,
  skyWidth = 1208,
  skyHeight = 220
const clamp = (n: number) => Math.min(1, Math.max(0, n))
function ease(a: number, b: number, n: number) {
  const x = clamp((n - a) / (b - a))
  return x * x * (3 - 2 * x)
}

// The first pair leaves its exact positions in the artwork. In 2126 the
// narrow patch of sky is farther away, beyond the elevated railway.
export const flightLength = 4.7
export function bird(t: number, flight: number, i: number, picture: Picture = 'rooftop') {
  const u = clamp((t - 0.047 * i) / (1 - 0.047 * i))
  if (picture === 'future') {
    const x = 1028 - 315 * u - 53 * i + 21 * Math.sin(u * 3.8 + flight)
    const y = 132 - i * 18 - 151 * u - 31 * Math.sin(u * Math.PI)
    return { x, y, u }
  }
  if (!flight && picture === 'past') {
    const x = 1104 + 377 * i - (515 + 473 * i) * u
    const y = 140 + 35 * i - 206 * u - 43 * Math.sin(u * Math.PI)
    return { x, y, u }
  }
  const x = !flight ? 1044 + i * 164 - (375 + i * 102) * u : 1740 + i * 108 - 1040 * u
  const y = !flight
    ? 201 - i * 11 - 191 * u - 28 * u ** 2 + 11 * Math.sin(u * 7 + i) * u
    : 76 + i * 28 + 66 * Math.sin(u * 5.45) - 84 * u
  return { x, y, u }
}
export class Flight {
  private ctx: CanvasRenderingContext2D
  private sky: HTMLCanvasElement
  constructor(
    parent: HTMLElement,
    photo: HTMLImageElement,
    private picture: Picture,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = skyWidth
    canvas.height = skyHeight
    const context = canvas.getContext('2d')
    if (!context) throw Error('Canvas 2D')
    this.ctx = context
    parent.append(canvas)
    const clean = (this.sky = document.createElement('canvas'))
    if (picture === 'future') return
    clean.width = skyWidth
    clean.height = skyHeight
    const c = clean.getContext('2d')!
    // Only the two small spots behind the original silhouettes need sky.
    for (let i = 0; i < 2; i++) {
      const { x, y } = bird(0, 0, i, picture)
      const u = x - skyLeft
      const fade = c.createRadialGradient(u, y, 13, u, y, 19)
      fade.addColorStop(0, 'black')
      fade.addColorStop(1, 'transparent')
      c.fillStyle = fade
      c.fillRect(u - 19, y - 19, 38, 38)
    }
    c.globalCompositeOperation = 'source-in'
    // Sample clear sky to either side, outside the span of both wings.
    c.drawImage(photo, -skyLeft - 36, 0)
    c.globalCompositeOperation = 'source-atop'
    c.globalAlpha = 0.5
    c.drawImage(photo, -skyLeft + 36, 0)
  }
  draw(t: number, flight: number) {
    const c = this.ctx
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    const distant = this.picture === 'future'
    if (!distant) c.drawImage(this.sky, 0, 0)
    if (t >= 1) return
    for (let i = 0; i < 2; i++) {
      const { x, y, u } = bird(t, flight, i, this.picture),
        first = !flight
      const roll = Math.sin(5.1 * u - i * 0.62 + flight) * 0.77
      const size =
        (distant ? 0.64 : 1) * (first ? 1.1 - 0.61 * u : 0.75 + 0.35 * Math.sin(u * Math.PI)) * (i ? 0.92 : 1)
      const beat = 2 * Math.PI * (u * 20.8 + i * 0.31 + 0.09 * Math.sin(u * 11))
      const glide = ease(0.17, 0.57, Math.sin(11 * u + 1.6 * i + flight))
      c.save()
      c.translate(x - skyLeft, y)
      c.scale(size, size)
      c.rotate(0.26 + 0.18 * Math.cos(5.1 * u + i))
      c.globalAlpha = (distant ? 0.73 * ease(0, 0.12, u) : 0.87 - 0.2 * u) * ease(1, 0.83, u)
      c.fillStyle = '#433936'
      for (const wing of [-1, 1]) {
        // Humerus leads the wrist. The primaries trail slightly on the upstroke.
        const flap = 0.9 * Math.sin(beat) * glide + 0.125
        const lag = 0.85 * Math.sin(beat - 0.8) * glide
        const elbow = wing * 6 * Math.cos(flap) * Math.cos(roll) + 5 * Math.sin(flap) * Math.sin(roll)
        const tip = elbow + wing * 6.6 * Math.cos(lag) * Math.cos(roll) + 6 * Math.sin(lag) * Math.sin(roll)
        const sweep = 4 + 3.1 * lag
        c.beginPath()
        c.moveTo(-2, 0)
        c.quadraticCurveTo(-3.1, elbow * 1.14, sweep, tip)
        c.quadraticCurveTo(0.8, elbow, 2.1, 0)
        c.fill()
      }
      c.beginPath()
      c.moveTo(-5.3, 0)
      c.quadraticCurveTo(-1, -2.8, 4, -0.54)
      c.lineTo(10, -2.8)
      c.lineTo(5.2, 0)
      c.lineTo(9.7, 2.7)
      c.lineTo(4, 0.59)
      c.quadraticCurveTo(-1.6, 2.6, -5.3, 0)
      c.fill()
      c.fillStyle = '#ffe2a3'
      c.beginPath()
      c.ellipse(0.5, 0.8, 1.98, 0.44, -0.06, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
  }
}
