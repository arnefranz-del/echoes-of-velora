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
    'Spielstand unlesbar. Du kannst eine Datei laden oder neu anfangen.',
    'Unreadable save. Import a file or begin a new journey.',
  ],
  recovered: [
    'Der letzte Speicherpunkt war unlesbar. Die Sicherung ist bereit.',
    'The last save was unreadable. A backup is ready.',
  ],
  future: ['Dieser Spielstand braucht eine neuere Version.', 'This journey needs a newer game version.'],
  disabled: [
    'Lokales Speichern nicht möglich. Sichere die Reise als Datei.',
    'Local saving unavailable. Export your journey to keep it.',
  ],
  changed: [
    'Eine andere Seite hat gespeichert. Exportiere deine Reise und lade die Seite neu.',
    'Another tab has saved. Export your journey, then reload this page.',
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
  for (const e of document.querySelectorAll<HTMLElement>('[data-de][data-en]')) line(e, e.dataset[lang]!)
  for (const [id, title] of Object.entries({
    journal: ['Karte und Journal (J)', 'Map and journal (J)'],
    photo: ['Fotomodus (P)', 'Photo mode (P)'],
    pause: ['Pause (Esc)', 'Pause (Esc)'],
    'leave-camera': ['Fotomodus beenden (P)', 'Exit photo mode (P)'],
    'close-panel': ['Zurück', 'Back'],
    reveal: ['Fotomenü (H)', 'Photo controls (H)'],
    language: ['Switch to English', 'Zu Deutsch wechseln'],
  } as const)) {
    const node = by(id)
    node.title = t(lang, title)
    node.setAttribute('aria-label', node.title)
  }
  const path = de ? '/?lang=de' : '/?lang=en'
  for (const id of ['home', 'leave-load']) by<HTMLAnchorElement>(id).href = path
  line(by('language'), de ? 'EN' : 'DE')
  line(by('build'), 'v' + version)
}
