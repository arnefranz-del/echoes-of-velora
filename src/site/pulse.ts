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
  const play = document.getElementById('pulse-play')!
  const status = document.getElementById('sketch-status')!
  const local = document.getElementById('local')!
  const year = document.getElementById('sketch-year')!
  const hero = document.querySelector<HTMLElement>('.hero')!
  const dial = document.querySelector<HTMLInputElement>('#time-slider')!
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
          t('Noch einmal', 'Play again'),
        ]
      return [
        phase === 'bare'
          ? t('Der Kübel ist leer.', 'The planter is empty.')
          : t('Die Erde ist ausgetrocknet.', 'The soil has dried out.'),
        t('Zurück nach 1926', 'Back to 1926'),
      ]
    }
    if (phase === 'watered')
      return [
        t('Wasser läuft aus der Rinne in den Kübel.', 'Water runs down the gutter into the planter.'),
        t('Ins Jahr 2126', 'Visit 2126'),
      ]
    if (phase === 'sown')
      return [t('Die Erde ist trocken.', 'The soil is dry.'), t('Regenrinne kippen', 'Tip the gutter')]
    return [
      t('Die Gasse ist zu breit.', 'The alley is too wide.'),
      t('Samenkorn anstupsen', 'Nudge the seed'),
    ]
  }

  function update() {
    const date = next ? '2126' : '1926'
    document.documentElement.dataset.year = date
    year.textContent = date
    if (!hero.classList.contains('seeking')) {
      dial.value = next ? '100' : '0'
      dial.setAttribute('aria-valuetext', date)
    }
    past.setAttribute('aria-hidden', String(next))
    future.setAttribute('aria-hidden', String(!next))
    years.forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.era === date)))
    drawing.classList.toggle('sown', phase !== 'bare')
    drawing.classList.toggle('watered', phase === 'watered')
    const scene = caption()
    status.textContent = scene[0]
    action.querySelector('span')!.textContent = scene[1]
    play.hidden = !next || phase !== 'watered'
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
  // Scrubbing previews only the art. Do not disturb the seed or the game's
  // save, and never leave the time dial between the two playable years.
  function commit(future: boolean) {
    hero.classList.remove('seeking')
    hero.style.removeProperty('--progress')
    next = future
    update()
  }
  dial.addEventListener('input', () => {
    hero.classList.add('seeking')
    hero.style.setProperty('--progress', String(dial.valueAsNumber / 100))
    dial.setAttribute('aria-valuetext', dial.valueAsNumber < 50 ? '1926' : '2126')
  })
  dial.addEventListener('change', () => commit(dial.valueAsNumber >= 50))
  dial.addEventListener('pointercancel', () => commit(next))
  dial.addEventListener('blur', () => {
    if (hero.classList.contains('seeking')) commit(next)
  })
  dial.addEventListener('keydown', (event) => {
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowDown',
        'ArrowUp',
        'Home',
        'End',
        'PageUp',
        'PageDown',
        'Enter',
        ' ',
      ].includes(event.key)
    )
      return
    event.preventDefault()
    if (event.key === 'Enter' || event.key === ' ') commit(!next)
    else commit(['ArrowRight', 'ArrowUp', 'End', 'PageUp'].includes(event.key))
  })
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
        ? t('Spielstand in diesem Browser', 'Saved in this browser') +
          ' · ' +
          save.era +
          ' · ' +
          count +
          t(' von ', ' of ') +
          SKY.length +
          t(' Erinnerungen', ' memories')
        : t(
            'Jede Erinnerung, die du im Spiel findest, lässt hier einen Stern aufleuchten.',
            'Each memory you find in the game lights up a star here.',
          )
    } catch {
      local.textContent = t(
        'Dein Spielstand lässt sich hier nicht anzeigen.',
        'Your saved game can’t be shown here.',
      )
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
