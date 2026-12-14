import { version, commit, builtAt, siteURL } from '../build'
import { setupPulse } from './pulse'
import { setupGallery } from './gallery'

const english = new URLSearchParams(location.search).get('lang') === 'en'
const t = (de: string, en: string) => (english ? en : de)

// German content lives in the document so links and copy survive script failures.
if (english) {
  document.documentElement.lang = 'en'
  document.title = 'Echoes of Velora · Two cats. One city. Two hundred years.'
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content =
    'Motte meows on the workshop roof. Juri answers from the year 2126. Play as both cats and find a way across Velora’s rooftops to the observatory.'
  document.querySelectorAll<HTMLElement>('[data-en]').forEach((el) => {
    el.textContent = el.dataset.en!
  })
  document.querySelectorAll<HTMLElement>('[data-en-label]').forEach((el) => {
    el.ariaLabel = el.dataset.enLabel!
  })
  document.querySelectorAll<HTMLImageElement>('[data-en-alt]').forEach((el) => {
    el.alt = el.dataset.enAlt!
    if (el.dataset.enTitle) el.dataset.title = el.dataset.enTitle
  })
  document.querySelectorAll<HTMLAnchorElement>('a[href="/play/?lang=de"]').forEach((el) => {
    el.href = '/play/?lang=en'
  })
}
for (const link of document.querySelectorAll<HTMLAnchorElement>('.locale a')) {
  if (link.lang === document.documentElement.lang) link.setAttribute('aria-current', 'true')
  else link.removeAttribute('aria-current')
  link.addEventListener('click', () => {
    link.hash = location.hash
  })
}

const menu = document.querySelector<HTMLButtonElement>('.menu')!
const nav = document.getElementById('nav')!
function toggleMenu(show: boolean) {
  nav.classList.toggle('open', show)
  menu.setAttribute('aria-expanded', String(show))
}
menu.addEventListener('click', () => {
  const opening = !nav.classList.contains('open')
  toggleMenu(opening)
  if (opening) nav.querySelector('a')!.focus({ preventScroll: true })
})
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target as Node)) toggleMenu(false)
})
document.addEventListener('focusin', (e) => {
  if (!(nav.contains(e.target as Node) || menu.contains(e.target as Node))) toggleMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})

// Mention production only when this artifact is served by its configured host.
const revision = document.querySelector<HTMLAnchorElement>('#build-revision')!
const clean = /^[0-9a-f]{40}$/i.test(commit)
const label = clean
  ? location.origin === siteURL
    ? t('Öffentliche Version', 'Public version')
    : t('Vorschau', 'Preview')
  : t('Entwicklungsstand', 'Development build')
const when = new Date(builtAt)
const buildTime = Number.isFinite(when.valueOf())
  ? new Intl.DateTimeFormat(english ? 'en-GB' : 'de-DE', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(when) + ' UTC'
  : t('unbekannt', 'unknown')
document.querySelector('#build-status')!.textContent = label + ' ' + version + ' · Build ' + buildTime
if (clean) {
  revision.href = 'https://github.com/arnefranz-del/echoes-of-velora/commit/' + commit
  revision.textContent = 'GitHub · ' + commit.slice(0, 9)
  revision.hidden = false
}
if (import.meta.env.DEV) document.querySelector<HTMLElement>('a[href="/version.json"]')!.hidden = true

setupPulse(t)
setupGallery(t)
