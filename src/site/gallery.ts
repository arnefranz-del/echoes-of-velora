export function setupGallery(t: (de: string, en: string) => string) {
  const viewer = document.querySelector<HTMLDialogElement>('#viewer')!
  const title = document.querySelector<HTMLElement>('#viewer-title')!
  const controls = document.querySelector<HTMLElement>('.viewer-nav')!
  const poster = viewer.querySelector('img')!
  const video = viewer.querySelector('video')!
  const film = document.querySelector<HTMLAnchorElement>('.film')!
  const fallback = document.querySelector<HTMLAnchorElement>('#media-fallback')!
  const plates = document.querySelector<HTMLButtonElement>('.plates')!
  const photos = [...plates.querySelectorAll('img')]
  const districts = [...document.querySelectorAll<HTMLButtonElement>('.districts button')]
  let frame = 0

  function select(index: number) {
    frame = (index + photos.length) % photos.length
    districts.forEach((b, i) => b.setAttribute('aria-pressed', String(frame === i)))
    photos.forEach((photo, i) => photo.setAttribute('aria-hidden', String(frame !== i)))
    plates.ariaLabel = t('Vergrößern', 'Enlarge') + ' · ' + photos[frame].alt
    if (viewer.open && !poster.hidden) {
      poster.src = photos[frame].src
      poster.alt = photos[frame].alt
      title.textContent = poster.alt
    }
  }

  function show(clip: boolean) {
    poster.hidden = controls.hidden = clip
    video.hidden = !clip
    viewer.showModal()
    if (clip) {
      title.textContent = t('Aufnahme aus dem Spiel', 'Gameplay recording')
      video.src = fallback.href = film.href
      video.play().catch(() => {
        /* Keep native controls if autoplay is denied. */
      })
    } else select(frame)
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
  film.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || typeof viewer.showModal !== 'function') return
    e.preventDefault()
    show(true)
  })
  plates.addEventListener('click', () => {
    if (typeof viewer.showModal === 'function') show(false)
    else location.href = photos[frame].src
  })
  controls.querySelectorAll('button').forEach((b, i) => {
    b.addEventListener('click', () => select(frame + (i ? 1 : -1)))
  })
  viewer.addEventListener('keydown', (e) => {
    const step = direction(e)
    if (step && !poster.hidden) {
      e.preventDefault()
      select(frame + step)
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
    if (Math.abs(diff) >= 48) select(frame + Math.sign(diff))
    xStart = null
  })
  viewer.querySelector('button')!.addEventListener('click', () => viewer.close())
  viewer.addEventListener('click', (e) => {
    if (e.target === viewer) viewer.close()
  })
  video.addEventListener('error', () => {
    if (viewer.open && !video.hidden && video.hasAttribute('src')) {
      title.textContent = t('Die Aufnahme konnte nicht geladen werden.', 'The recording could not be loaded.')
      fallback.hidden = false
    }
  })
  viewer.addEventListener('close', () => {
    fallback.hidden = true
    if (video.hasAttribute('src')) {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    poster.removeAttribute('src')
    xStart = null
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !video.paused) video.pause()
  })
  window.addEventListener('pagehide', () => {
    if (viewer.open) viewer.close()
  })
}
