import type { Session } from '../core/session'
import type { View } from '../render/view'
import { portraitSeat, type Guest } from '../world/portrait'
import { by } from './dom'

function camera({ yaw, pitch, zoom }: Session) {
  return { yaw, pitch, zoom }
}

type Shot = {
  camera: ReturnType<typeof camera>
  look: boolean
  pan: string
  lens: string
}

/** Camera changes are temporary. A duet can also be undone without losing
 * the shot the player had already composed for a single cat. */
export class PhotoTools {
  private lens = by<HTMLInputElement>('focus')
  private pan = by<HTMLInputElement>('pan')
  private grid = by<HTMLButtonElement>('grid')
  private portrait = by<HTMLButtonElement>('portrait')
  private duet = by<HTMLButtonElement>('duet')
  private active?: { game: Session; view: View; before: ReturnType<typeof camera>; guest?: Guest }
  private solo?: Shot

  constructor(canvas: HTMLCanvasElement) {
    this.grid.onclick = () => {
      this.grid.setAttribute('aria-pressed', String(this.grid.getAttribute('aria-pressed') !== 'true'))
    }
    this.portrait.onclick = () => {
      this.look = !this.look
      canvas.focus({ preventScroll: true })
    }
    this.duet.onclick = () => {
      this.toggleDuet()
      canvas.focus({ preventScroll: true })
    }
  }
  private get look() {
    return this.portrait.getAttribute('aria-pressed') === 'true'
  }
  private set look(on: boolean) {
    this.portrait.setAttribute('aria-pressed', String(on))
  }
  center() {
    this.pan.value = '0'
  }
  enter(game: Session, view: View) {
    const { motion } = game
    const still = motion.ground && motion.speed < 0.02 && ['idle', 'sit'].includes(game.action)
    const guest = still ? portraitSeat(game.plan, game.state, motion.p, motion.angle) : undefined
    this.active = { game, view, before: camera(game), guest }
    this.look = false
    this.portrait.hidden = !still
    this.duet.hidden = !guest
    this.duet.setAttribute('aria-pressed', 'false')
  }
  private toggleDuet() {
    if (!this.active?.guest) return
    const { game, view } = this.active
    if (this.solo) {
      Object.assign(game, this.solo.camera)
      this.pan.value = this.solo.pan
      this.lens.value = this.solo.lens
      this.look = this.solo.look
      this.solo = undefined
    } else {
      this.solo = { camera: camera(game), look: this.look, pan: this.pan.value, lens: this.lens.value }
      this.center()
      this.look = true
      game.yaw = game.motion.angle + Math.PI
      game.pitch = 0.093
      const a = view.camera.aspect
      game.zoom = a < 1 ? Math.min(5, 1.42 / a) : Math.max(1.204, 1.56 - (a - 1) * 0.49)
    }
    this.duet.setAttribute('aria-pressed', String(!!this.solo))
    view.snap()
  }
  frame() {
    if (!this.active) return
    const { game, view, guest } = this.active
    return {
      photo: true,
      portrait: this.look,
      guest: this.solo ? guest : undefined,
      aperture: this.lens.valueAsNumber,
      offset: this.pan.valueAsNumber * 0.01 * Math.min(2, view.camera.aspect) * game.zoom,
    }
  }
  leave() {
    if (!this.active) return
    this.grid.setAttribute('aria-pressed', 'false')
    if (this.solo) this.toggleDuet()
    Object.assign(this.active.game, this.active.before)
    this.active.view.snap()
    this.active = undefined
  }
}
