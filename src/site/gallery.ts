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
  const portraits = [...document.querySelectorAll<HTMLAnchorElement>('.portrait')]
  const faces = portraits.map((a) => a.querySelector('img')!)
  let frame = 0
  let portrait = -1

  function display(photo: HTMLImageElement) {
    poster.src = photo.src
    poster.alt = photo.alt
    title.textContent = poster.alt
  }

  function browse(step: number) {
    if (portrait < 0) select(frame + step)
    else {
      portrait = (portrait + step + faces.length) % faces.length
      display(faces[portrait])
    }
  }

  function select(index: number) {
    frame = (index + photos.length) % photos.length
    districts.forEach((b, i) => b.setAttribute('aria-pressed', String(frame === i)))
    photos.forEach((photo, i) => photo.setAttribute('aria-hidden', String(frame !== i)))
    plates.ariaLabel = t('Vergrößern', 'Enlarge') + ' · ' + photos[frame].alt
    if (viewer.open && !poster.hidden && portrait < 0) display(photos[frame])
  }

  const filmTitle = t('Aufnahme aus dem Spiel', 'Gameplay recording')
  let transfer: AbortController | undefined
  let localClip: string | undefined

  function playClip(url: string) {
    title.textContent = filmTitle
    video.src = url
    if (document.hidden) return
    video.play().catch(() => {
      // A user may still press the native Play control after an autoplay denial.
    })
  }

  function cannotPlay() {
    title.textContent = t('Die Aufnahme konnte nicht geladen werden.', 'The recording could not be loaded.')
    fallback.hidden = false
  }

  // Some media clients require byte ranges. Workers Static Assets sends a
  // complete file. Only fetch a local, seekable copy if native playback fails.
  async function recoverClip() {
    if (!viewer.open || video.hidden || !video.hasAttribute('src') || transfer) return
    if (localClip || !video.canPlayType('video/mp4') || video.error?.code === 1) {
      cannotPlay()
      return
    }
    const task = new AbortController()
    transfer = task
    const timeout = window.setTimeout(() => task.abort(), 60000)
    title.textContent = t('Film wird vollständig geladen …', 'Loading the full film…')
    try {
      const response = await fetch(film.href, { signal: task.signal })
      if (!response.ok || !response.headers.get('content-type')?.startsWith('video/mp4')) {
        throw Error('Unavailable recording')
      }
      const blob = await response.blob()
      if (transfer !== task || !viewer.open || video.hidden) return
      localClip = URL.createObjectURL(blob)
      playClip(localClip)
    } catch {
      if (transfer === task && viewer.open && !video.hidden) cannotPlay()
    } finally {
      clearTimeout(timeout)
      if (transfer === task) transfer = undefined
    }
  }

  function show(clip: boolean, face = -1) {
    portrait = face
    poster.hidden = controls.hidden = clip
    video.hidden = !clip
    viewer.showModal()
    if (clip) {
      fallback.href = film.href
      playClip(film.href)
    } else browse(0)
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
      show(false, i)
    })
  })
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
    b.addEventListener('click', () => browse(i ? 1 : -1))
  })
  viewer.addEventListener('keydown', (e) => {
    const step = direction(e)
    if (step && !poster.hidden) {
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
  video.addEventListener('error', recoverClip)
  viewer.addEventListener('close', () => {
    if (viewer.open) return
    transfer?.abort()
    transfer = undefined
    portrait = -1
    fallback.hidden = true
    if (video.hasAttribute('src')) {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    if (localClip) URL.revokeObjectURL(localClip)
    localClip = undefined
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
