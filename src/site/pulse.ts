import art from './sketch.svg?raw'

const STORAGE = 'velora.save.v1'
const SKY = [
  [133, 125],
  [158, 90],
  [172, 119],
  [204, 95],
  [218, 69],
  [256, 67],
  [277, 43],
  [311, 80],
  [353, 51],
  [392, 81],
  [420, 59],
  [440, 99],
  [413, 128],
  [450, 134],
  [478, 112],
]

function localVisit() {
  const raw = localStorage.getItem(STORAGE)
  if (!raw) return null
  if (raw.length > 65536) throw new Error('size')
  const s = JSON.parse(raw)
  if (
    s?.v !== 1 ||
    ![1926, 2126].includes(s.era) ||
    !Array.isArray(s.found) ||
    !s.found.every((id: unknown) => typeof id === 'string') ||
    s.found.length > SKY.length ||
    s.found.length !== new Set(s.found).size
  ) {
    throw new Error('format')
  }
  return { era: s.era as number, count: s.found.length as number }
}

export function setupPulse(t: (de: string, en: string) => string) {
  const past = document.getElementById('past') as HTMLImageElement
  const future = document.getElementById('future') as HTMLImageElement
  const years = [...document.querySelectorAll<HTMLButtonElement>('[data-era]')]
  const drawing = document.getElementById('drawing')!
  const action = document.querySelector<HTMLButtonElement>('#sow')!
  const status = document.getElementById('sketch-status')!
  const local = document.getElementById('local')!
  const year = document.getElementById('sketch-year')!
  const viewStatus = document.getElementById('era-status')!
  const svg = new DOMParser().parseFromString(art, 'image/svg+xml').documentElement
  drawing.append(document.importNode(svg, true))
  const sky = drawing.querySelector('#constellation')!

  let phase: 'bare' | 'sown' | 'watered' = 'bare'
  let next = false
  function caption() {
    if (next) {
      if (phase === 'watered')
        return [
          t('Ein Ast verbindet die Dächer.', 'A branch joins the rooftops.'),
          t('Noch einmal', 'Try again'),
        ]
      return [t('Hier wächst kein Baum.', 'No tree has grown here.'), t('Zurück nach 1926', 'Back to 1926')]
    }
    if (phase === 'watered')
      return [
        t('Regen fällt auf den Samen.', 'Rain falls on the seed.'),
        t('Nach 2126 wechseln', 'Visit 2126'),
      ]
    if (phase === 'sown')
      return [t('Die Erde ist trocken.', 'The soil is dry.'), t('Regenrinne kippen', 'Tip the gutter')]
    return [t('Die Gasse ist zu breit.', 'The alley is too wide.'), t('Samen anstupsen', 'Nudge the seed')]
  }

  function update() {
    const date = next ? '2126' : '1926'
    document.documentElement.dataset.year = date
    year.textContent = date
    past.setAttribute('aria-hidden', String(next))
    future.setAttribute('aria-hidden', String(!next))
    years.forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.era === date)))
    drawing.classList.toggle('sown', phase !== 'bare')
    drawing.classList.toggle('watered', phase === 'watered')
    const scene = caption()
    status.textContent = scene[0]
    action.querySelector('span')!.textContent = scene[1]
    const current = next ? future : past
    const failed = current.classList.contains('unavailable')
    viewStatus.classList.toggle('sr', !failed && current.complete)
    if (failed) viewStatus.textContent = t('Bild nicht verfügbar', 'View unavailable')
    else viewStatus.textContent = current.complete ? current.alt : t('Bild lädt …', 'Loading view…')
  }

  for (const image of [past, future]) {
    const check = () => {
      image.classList.toggle('unavailable', !image.naturalWidth)
      update()
    }
    image.addEventListener('error', check)
    image.addEventListener('load', check)
    if (image.complete) check()
  }
  for (const [i, button] of years.entries()) {
    button.addEventListener('click', () => {
      next = i === 1
      update()
    })
    button.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      const other = years[1 - i]
      other.focus()
      other.click()
    })
  }
  action.addEventListener('click', () => {
    if (next) {
      next = false
      if (phase === 'watered') phase = 'bare'
    } else if (phase === 'watered') next = true
    else phase = phase === 'bare' ? 'sown' : 'watered'
    update()
  })
  update()

  function refreshSky() {
    let count = 0
    try {
      const save = localVisit()
      count = save?.count ?? 0
      local.textContent = save
        ? t('Dein lokaler Spielstand', 'Your local save') +
          ' · ' +
          save.era +
          ' · ' +
          count +
          '/' +
          SKY.length +
          t(' Entdeckungen', ' discoveries')
        : t(
            'Jede Entdeckung im Spiel lässt hier einen Stern aufleuchten.',
            'Every discovery in your game lights up a star here.',
          )
    } catch {
      local.textContent = t('Lokaler Spielstand nicht lesbar.', 'Local save unavailable.')
    }
    sky.replaceChildren()
    const ns = 'http://www.w3.org/2000/svg'
    const line = document.createElementNS(ns, 'polyline')
    line.setAttribute('points', SKY.map(([x, y]) => x + ',' + y).join(' '))
    line.setAttribute('opacity', '.24')
    line.setAttribute('stroke-dasharray', '2 4')
    sky.append(line)
    SKY.forEach(([x, y], i) => {
      const star = document.createElementNS(ns, 'use')
      star.setAttribute('href', '#glint')
      star.setAttribute(
        'transform',
        'translate(' + x + ' ' + y + ') scale(' + (i < count ? 1.33 : 0.56) + ')',
      )
      if (i < count) {
        star.setAttribute('color', '#fff8dc')
        star.setAttribute('class', 'twinkle')
        star.style.animationDelay = -i * 1.13 + 's'
      } else star.setAttribute('opacity', '.42')
      sky.append(star)
    })
  }

  let onScreen = false
  const syncMotion = () => drawing.classList.toggle('visible', onScreen && !document.hidden)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      syncMotion()
    }).observe(drawing)
  }
  document.addEventListener('visibilitychange', syncMotion)
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE || e.key === null) refreshSky()
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refreshSky()
  })
  refreshSky()
}
