import { synthesize } from '../audio/waveforms'

/** Let one cat call and the other reply. Only the two voices are made here.
 * No recording, microphone, shared game state or sound before a gesture. */
export function setupVoices(t: (de: string, en: string) => string) {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.call')]
  const names = ['Feli', 'Tayo']
  const notes = buttons.map((b) => b.querySelector('span')!)
  const labels = notes.map((s) => s.textContent)
  const status = document.querySelector<HTMLElement>('#answer')!
  const buffers: AudioBuffer[] = []
  const sources: AudioBufferSourceNode[] = []
  let context: AudioContext | undefined
  let pending = 0,
    reset = 0
  let token = 0

  function stop() {
    token++
    clearTimeout(pending)
    clearTimeout(reset)
    for (const source of sources.splice(0)) {
      source.stop()
      source.disconnect()
    }
    for (const [i, button] of buttons.entries()) {
      delete button.dataset.voice
      button.removeAttribute('aria-busy')
      notes[i].textContent = labels[i]
    }
    status.textContent = ''
  }
  function speak(first: number, reply: boolean) {
    const current = reply ? 1 - first : first
    const name = names[current]
    const caption = reply ? t(name + ' antwortet', name + ' answers') : t(name + ' miaut', name + ' meows')
    const stacked = buttons[0].offsetTop !== buttons[1].offsetTop
    for (const [i, button] of buttons.entries()) {
      button.dataset.voice = i === current ? 'calling' : 'listening'
      button.setAttribute('aria-busy', 'true')
      // The reply stays legible at the caller's button on narrow screens.
      notes[i].textContent =
        (i === first && stacked) || i === current ? caption : t(names[i] + ' lauscht', names[i] + ' listens')
    }
    status.textContent = caption
  }
  function sound(index: number, delay: number, volume: number) {
    const ctx = context!
    const voice = ctx.createBufferSource()
    const gain = ctx.createGain()
    const pan = ctx.createStereoPanner()
    voice.buffer = buffers[index] ??= synthesize(ctx, index ? 'blue' : 'tabby')
    voice.playbackRate.value = delay ? (index ? 0.97 : 1.05) : 1
    gain.gain.value = volume
    pan.pan.value = index ? 0.28 : -0.28
    voice.connect(gain).connect(pan).connect(ctx.destination)
    voice.start(ctx.currentTime + 0.025 + delay)
    sources.push(voice)
  }
  async function call(first: number) {
    stop()
    const current = token
    speak(first, false)
    pending = window.setTimeout(() => speak(first, true), 990)
    reset = window.setTimeout(() => {
      stop()
      if (context?.state === 'running') void context.suspend().catch(() => {})
    }, 2430)
    try {
      context ??= new AudioContext()
      if (context.state !== 'running') await context.resume()
      if (current !== token || document.hidden) return
      sound(first, 0, 0.22)
      sound(1 - first, 0.99, 0.19)
    } catch {
      // The signs of the call and answer remain available without sound.
    }
  }
  for (const [i, b] of buttons.entries()) {
    b.hidden = false
    b.addEventListener('click', () => void call(i))
  }
  function leave() {
    stop()
    if (context) void context.close().catch(() => {})
    context = undefined
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave()
  })
  window.addEventListener('pagehide', leave)
}
