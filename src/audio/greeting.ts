import { synthesize } from './waveforms'

// Separate from the in-game mixer. A touch on the title must neither start
// the game nor unpause a suspended world. Never call this on hover.
export class GreetingVoice {
  private audio?: AudioContext
  private active?: AudioBufferSourceNode
  private until = 0
  private token = 0

  async play(blue: boolean, tail: boolean, volume: number) {
    const now = performance.now()
    if (!volume || now < this.until) return
    this.until = now + 800
    const current = ++this.token
    try {
      const ctx = (this.audio ??= new AudioContext())
      if (ctx.state !== 'running') await ctx.resume()
      if (current !== this.token || document.hidden) return
      const voice = ctx.createBufferSource(),
        gain = ctx.createGain()
      this.active = voice
      voice.buffer = synthesize(ctx, blue ? 'blue' : 'tabby')
      voice.playbackRate.value = tail ? 1.18 : 1
      gain.gain.value = volume * 0.18
      voice.connect(gain).connect(ctx.destination)
      voice.onended = () => {
        voice.disconnect()
        gain.disconnect()
        if (this.active === voice) {
          this.active = undefined
          if (ctx.state === 'running') void ctx.suspend().catch(() => {})
        }
      }
      voice.start()
    } catch {
      // The visual greeting is independent of audio permission.
    }
  }
  close() {
    this.token++
    this.active?.stop()
    this.active = undefined
    if (this.audio) void this.audio.close().catch(() => {})
    this.audio = undefined
  }
}
