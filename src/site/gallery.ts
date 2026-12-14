export function setupGallery(t: (de: string, en: string) => string) {
  const viewer = document.querySelector<HTMLDialogElement>('#viewer')!
  const title = document.querySelector<HTMLElement>('#viewer-title')!
  const controls = document.querySelector<HTMLElement>('.viewer-nav')!
  const poster = viewer.querySelector('img')!
  const plates = document.querySelector<HTMLButtonElement>('.plates')!
  const comparison = document.querySelector<HTMLElement>('.comparison')!
  const photos = [...comparison.querySelectorAll('img')]
  const range = document.querySelector<HTMLInputElement>('#compare')!
  const sides = [...comparison.querySelectorAll<HTMLButtonElement>('[data-side]')]
  const changeYear = document.querySelector<HTMLButtonElement>('#swap-shot')!
  const chosen = () => photos[frame * 2 + (range.valueAsNumber < 50 ? 1 : 0)]
  const districts = [...document.querySelectorAll<HTMLButtonElement>('.districts button')]
  const portraits = [...document.querySelectorAll<HTMLAnchorElement>('.portrait')]
  const faces = portraits.map((a) => a.querySelector('img')!)
  let frame = 0
  let portrait = -1

  function display(photo: HTMLImageElement) {
    poster.src = photo.src
    poster.alt = photo.alt
    title.textContent = photo.dataset.title || photo.alt
  }

  function browse(step: number) {
    if (portrait < 0) select(frame + step)
    else {
      portrait = (portrait + step + faces.length) % faces.length
      display(faces[portrait])
    }
  }

  function select(index: number) {
    frame = (index + districts.length) % districts.length
    const split = range.valueAsNumber
    const active = chosen()
    comparison.style.setProperty('--divide', split + '%')
    comparison.classList.toggle('whole', split === 100 || split === 0)
    range.setAttribute('aria-valuetext', `1926 · ${split} %, 2126 · ${100 - split} %`)
    range.setAttribute(
      'aria-label',
      t('Zeitvergleich', 'Compare years') + ' · ' + districts[frame].querySelector('span')!.textContent,
    )
    sides.forEach((button) => {
      const active = Number(button.dataset.side) === split
      button.setAttribute('aria-pressed', String(active))
      button.ariaLabel = active
        ? t('Beide Jahre zeigen', 'Compare both years')
        : t('Nur ' + button.textContent + ' zeigen', 'Show ' + button.textContent + ' only')
    })
    districts.forEach((b, i) => b.setAttribute('aria-pressed', String(frame === i)))
    photos.forEach((photo, i) => {
      const show = Math.floor(i / 2) === frame
      photo.hidden = !show
      photo.setAttribute('aria-hidden', String(!show || (i % 2 === 0 ? split === 0 : split === 100)))
    })
    plates.ariaLabel = t('Vergrößern', 'Enlarge') + ' · ' + active.dataset.title
    changeYear.textContent = split < 50 ? t('Zu 1926', 'See 1926') : t('Zu 2126', 'See 2126')
    if (viewer.open && portrait < 0) display(active)
  }
  range.addEventListener('input', () => select(frame))
  for (const button of sides)
    button.addEventListener('click', () => {
      range.value = button.dataset.side === range.value ? '50' : button.dataset.side!
      select(frame)
    })
  changeYear.addEventListener('click', () => {
    range.value = range.valueAsNumber < 50 ? '100' : '0'
    select(frame)
  })

  function show(face = -1) {
    portrait = face
    changeYear.hidden = face >= 0
    display(portrait < 0 ? chosen() : faces[portrait])
    const trigger = face < 0 ? plates : portraits[face]
    trigger.focus({ preventScroll: true })
    viewer.showModal()
  }

  const direction = (event: KeyboardEvent) =>
    event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  districts.forEach((b, i) => {
    b.addEventListener('click', () => select(i))
    b.addEventListener('keydown', (event) => {
      const step = direction(event)
      if (!step) return
      event.preventDefault()
      select(i + step)
      districts[frame].focus()
    })
  })
  select(0)
  portraits.forEach((a, i) => {
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || typeof viewer.showModal !== 'function') return
      e.preventDefault()
      show(i)
    })
  })
  plates.addEventListener('click', () => {
    if (typeof viewer.showModal === 'function') show()
    else location.href = chosen().src
  })
  controls.querySelectorAll('button:not(#swap-shot)').forEach((b, i) => {
    b.addEventListener('click', () => browse(i ? 1 : -1))
  })
  viewer.addEventListener('keydown', (e) => {
    const step = direction(e)
    if (step) {
      e.preventDefault()
      browse(step)
    }
  })
  let xStart: number | null = null
  poster.addEventListener('touchstart', (e) => {
    xStart = e.touches.length === 1 ? e.touches[0].clientX : null
  })
  poster.addEventListener('touchcancel', () => {
    xStart = null
  })
  poster.addEventListener('touchend', (e) => {
    if (xStart === null) return
    const diff = xStart - e.changedTouches[0].clientX
    if (Math.abs(diff) >= 48) browse(Math.sign(diff))
    xStart = null
  })
  viewer.querySelector('button')!.addEventListener('click', () => viewer.close())
  viewer.addEventListener('click', (e) => {
    if (e.target === viewer) viewer.close()
  })
  viewer.addEventListener('close', () => {
    poster.removeAttribute('src')
    poster.alt = ''
    xStart = null
  })
  window.addEventListener('pagehide', () => {
    if (viewer.open) viewer.close()
  })
}
