/** Read the exact licence files in place. Real links still work without
 * scripts, with modifier keys, or when the native dialog is unavailable. */
export function setupCredits(t: (de: string, en: string) => string) {
  function reveal() {
    const id = location.hash.slice(1)
    if (!id) return
    const details = document.getElementById(id)
    if (!(details instanceof HTMLDetailsElement)) return
    details.open = true
    details.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  window.addEventListener('hashchange', reveal)
  reveal()

  const dialog = document.querySelector<HTMLDialogElement>('#notices')!
  if (typeof dialog.showModal !== 'function') return
  const picker = document.querySelector<HTMLSelectElement>('#notice-doc')!
  const text = document.getElementById('notice-text')!
  const raw = document.querySelector<HTMLAnchorElement>('#notice-open')!
  const documents = new Set([...picker.options].map((o) => o.value))
  // On systems that hide scrollbars, leave a visible cue that the text continues.
  const markEnd = () => {
    text.classList.toggle('more', text.scrollHeight - text.clientHeight - text.scrollTop > 2)
  }
  text.addEventListener('scroll', markEnd, { passive: true })
  window.addEventListener('resize', () => {
    if (dialog.open) markEnd()
  })
  let request: AbortController | undefined
  async function display() {
    const path = picker.value
    if (!documents.has(path)) return
    request?.abort()
    const { signal } = (request = new AbortController())
    raw.href = path
    text.classList.remove('more')
    text.textContent = t('Text wird geladen …', 'Loading…')
    text.setAttribute('aria-busy', 'true')
    try {
      const response = await fetch(path, { signal, credentials: 'omit', mode: 'same-origin' })
      if (!response.ok || !response.headers.get('content-type')?.includes('text/plain')) throw Error()
      const body = await response.text()
      if (!signal.aborted) text.textContent = body
    } catch {
      if (!signal.aborted)
        text.textContent = t(
          'Die Vorschau ist gerade nicht verfügbar. Öffne die Textdatei direkt.',
          'The preview is unavailable. Open the text file directly.',
        )
    } finally {
      if (!signal.aborted) {
        text.removeAttribute('aria-busy')
        text.scrollTop = 0
        markEnd()
      }
    }
  }
  for (const a of document.querySelectorAll<HTMLAnchorElement>('#credits a')) {
    if (a.origin !== location.origin || !documents.has(a.pathname)) continue
    a.setAttribute('aria-haspopup', 'dialog')
    a.addEventListener('click', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      // WebKit can leave the body focused after a tap. Give the native
      // dialog a valid return target even when opened without the keyboard.
      a.focus({ preventScroll: true })
      picker.value = a.pathname
      dialog.showModal()
      void display()
    })
  }
  picker.addEventListener('change', () => void display())
  dialog.querySelector('button')!.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close()
  })
  dialog.addEventListener('close', () => {
    request?.abort()
    text.textContent = ''
  })
  window.addEventListener('pagehide', () => {
    if (dialog.open) dialog.close()
  })
}
