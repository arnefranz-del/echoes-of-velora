export function setupGallery(t: (de: string, en: string) => string) {
  const viewer = document.querySelector<HTMLDialogElement>('#viewer')!
  const title = document.querySelector<HTMLElement>('#viewer-title')!
  const controls = document.querySelector<HTMLElement>('.viewer-nav')!
  const poster = viewer.querySelector('img')!
  const video = viewer.querySelector('video')!
  const film = document.querySelector<HTMLAnchorElement>('.film')!
  const fallback = document.querySelector<HTMLAnchorElement>('#media-fallback')!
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
    if (viewer.open && !poster.hidden && portrait < 0) display(active)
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

  const filmTitle = t('Der längste Sprung', 'The Longest Leap')
  const filmOptions = viewer.querySelector<HTMLLabelElement>('#film-options')!
  const filmText = viewer.querySelector<HTMLSelectElement>('#film-text')!
  const status = viewer.querySelector<HTMLElement>('.film-status')!

  // Use native timed text so the letter and captions follow seeks and full screen.
  // Tracks are created only after the viewer has requested the film.
  function setText() {
    for (const track of video.querySelectorAll('track')) {
      track.track.mode = track.dataset.text === filmText.value ? 'showing' : 'disabled'
    }
  }
  function attachText() {
    const lang = document.documentElement.lang
    for (const option of filmText.options) {
      if (option.value === 'off') continue
      const track = document.createElement('track')
      track.kind = option.value === 'letter' ? 'subtitles' : 'captions'
      track.label = option.text
      track.srclang = lang
      track.default = option.value === filmText.value
      track.dataset.text = option.value
      track.src = `/media/${option.value}-${lang}.vtt`
      option.disabled = false
      track.addEventListener('error', () => {
        if (!track.isConnected) return
        option.disabled = true
        if (track.dataset.text !== filmText.value || !fallback.hidden) return
        status.textContent = t('Der Filmtext ist gerade nicht verfügbar.', 'Film text is unavailable.')
        status.hidden = false
        filmText.value = 'off'
        track.track.mode = 'disabled'
      })
      video.append(track)
    }
  }
  filmText.addEventListener('change', () => {
    status.hidden = true
    setText()
  })
  video.addEventListener('loadedmetadata', setText)
  video.textTracks.addEventListener('change', () => {
    if (!viewer.open || video.hidden || !video.childElementCount || !video.readyState) return
    const shown = [...video.querySelectorAll('track')].filter((item) => item.track.mode === 'showing')
    // Some browsers auto-select captions even when subtitles are already visible.
    if (shown.length > 1) setText()
    else {
      filmText.value = shown[0]?.dataset.text || 'off'
      if (shown[0]?.readyState === HTMLTrackElement.LOADED && !video.error) status.hidden = true
    }
  })
  let transfer: AbortController | undefined
  let localClip: string | undefined

  let playRequested = false
  video.addEventListener('play', () => {
    playRequested = true
  })
  function playClip(url: string) {
    status.classList.remove('loading')
    status.hidden = true
    video.controls = true
    if (!video.childElementCount) attachText()
    video.src = url
    if (!playRequested || document.hidden) return
    video.play().catch(() => {
      // The Play button remains available if the browser requires a fresh gesture.
    })
  }

  function cannotPlay() {
    filmOptions.hidden = true
    status.classList.remove('loading')
    status.textContent = t('Der Film lässt sich hier nicht abspielen.', 'The film can’t play here.')
    status.hidden = fallback.hidden = false
  }

  // A 200 response to a range request can play but silently discard seeks while
  // paused. Use that single response as a seekable blob. With 206, stream natively.
  async function loadClip(probe: boolean) {
    const task = new AbortController()
    transfer = task
    const timeout = window.setTimeout(() => task.abort(), 120000)
    video.controls = false
    status.classList.add('loading')
    status.textContent = probe
      ? t('Film wird geladen …', 'Loading film…')
      : t('Film wird erneut geladen …', 'Reloading the film…')
    status.hidden = false
    try {
      const response = await fetch(film.href, {
        headers: probe ? { Range: 'bytes=0-1' } : {},
        signal: task.signal,
      })
      if (transfer !== task || !viewer.open || video.hidden) return
      if (probe && response.status === 206) {
        await response.body?.cancel()
        if (transfer === task && viewer.open && !video.hidden) playClip(film.href)
        return
      }
      if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('video/mp4')) {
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

  function recoverClip() {
    if (!viewer.open || video.hidden || !video.hasAttribute('src') || transfer) return
    if (localClip || !video.canPlayType('video/mp4') || video.error?.code === 1) cannotPlay()
    else void loadClip(false)
  }

  function show(clip: boolean, face = -1, autoplay = true) {
    portrait = face
    changeYear.hidden = clip || face >= 0
    poster.hidden = controls.hidden = clip
    video.hidden = !clip
    filmOptions.hidden = !clip
    if (clip) {
      playRequested = autoplay
      video.preload = 'metadata'
      video.poster = '/media/workshop.webp'
      title.textContent = filmTitle
      fallback.href = film.href
    } else {
      display(portrait < 0 ? chosen() : faces[portrait])
    }
    viewer.showModal()
    if (clip) void loadClip(true)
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
    else location.href = chosen().src
  })
  controls.querySelectorAll('button:not(#swap-shot)').forEach((b, i) => {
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
    status.hidden = fallback.hidden = filmOptions.hidden = true
    status.classList.remove('loading')
    if (video.hasAttribute('poster')) {
      video.pause()
      video.replaceChildren()
      video.removeAttribute('src')
      video.removeAttribute('poster')
      video.preload = 'none'
      video.load()
    }
    if (localClip) URL.revokeObjectURL(localClip)
    localClip = undefined
    if (location.hash === '#film')
      history.replaceState(history.state, '', location.pathname + location.search)
    poster.removeAttribute('src')
    xStart = null
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !video.paused) video.pause()
  })
  function filmLink() {
    if (location.hash === '#film' && !viewer.open && typeof viewer.showModal === 'function')
      show(true, -1, false)
  }
  window.addEventListener('hashchange', filmLink)
  filmLink()
  window.addEventListener('pagehide', () => {
    if (viewer.open) viewer.close()
  })
}
