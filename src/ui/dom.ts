import { t, type Language, type Text } from '../core/types'
import type { Problem } from '../core/storage'
import { version } from '../build'
export const by = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, css?: string) => {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (css) node.className = css
  return node
}
export function line(node: HTMLElement, text: string) {
  if (node.textContent !== text) node.textContent = text
}
export function tell(node: HTMLElement, text?: string) {
  node.hidden = !text
  if (text) line(node, text)
}
const issues: Record<Problem, Text> = {
  invalid: [
    'Der Spielstand ist unlesbar. Importiere eine Datei oder fang neu an.',
    'Velora couldn’t read your saved game. Import a file or start a new journey.',
  ],
  recovered: [
    'Der letzte Spielstand fehlt oder ist unlesbar. Du kannst mit der Sicherung weiterspielen.',
    'Your last save is missing or unreadable. You can continue from a backup.',
  ],
  future: [
    'Dieser Spielstand braucht eine neuere Version.',
    'This saved game requires a newer version of Velora.',
  ],
  disabled: [
    'Der Browser kann nicht speichern. Exportiere deinen Spielstand als Datei.',
    'This browser can’t save your game. Export a file to keep your progress.',
  ],
  changed: [
    'Der Spielstand hat sich in einem anderen Tab geändert. Exportiere deinen Stand und lade die Seite neu.',
    'Your saved game changed in another tab. Export your progress, then reload this page.',
  ],
}
export const warning = (lang: Language, issue?: Problem) => (issue ? t(lang, issues[issue]) : '')
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = el('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 20000)
}
export function translate(lang: Language) {
  const de = lang === 'de'
  document.documentElement.lang = lang
  document.title = de ? 'Spielen · Echoes of Velora' : 'Play · Echoes of Velora'
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = de
    ? 'Erkunde mit Feli und Tayo die Dächer von Velora. Wechsle zwischen 1926 und 2126 und löse die Rätsel auf dem Weg zur Sternwarte.'
    : 'Explore Velora’s rooftops with Feli and Tayo. Switch between 1926 and 2126 and solve the puzzles on the way to the observatory.'
  for (const e of document.querySelectorAll<HTMLElement>('[data-de][data-en]')) line(e, e.dataset[lang]!)
  for (const [id, title] of Object.entries({
    journal: ['Karte und Journal (J)', 'Map and journal (J)'],
    photo: ['Fotomodus (P)', 'Photo mode (P)'],
    pause: ['Pause (Esc)', 'Pause (Esc)'],
    'leave-camera': ['Fotomodus beenden (P)', 'Exit photo mode (P)'],
    'close-panel': ['Zurück', 'Back'],
    reveal: ['Fotomenü (H)', 'Photo controls (H)'],
    language: ['Switch to English', 'Auf Deutsch wechseln'],
  } as const)) {
    const node = by(id)
    node.title = t(lang, title)
    node.setAttribute('aria-label', node.title)
  }
  const path = de ? '/' : '/en/'
  for (const id of ['home', 'leave-load']) by<HTMLAnchorElement>(id).href = path
  by<HTMLAnchorElement>('about-credits').href = path + '#credits'
  line(by('language'), de ? 'EN' : 'DE')
  line(by('build'), 'v' + version)
}
