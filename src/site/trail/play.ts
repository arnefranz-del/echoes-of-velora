import { challengeLink, dailyRound, dayKey, pin, score, type Point } from './round'

const english = document.documentElement.lang === 'en'
const t = (de: string, en: string) => (english ? en : de)
const now = new Date()
const date = dayKey(new URLSearchParams(location.search).get('d'), now)
const round = dailyRound(date)
const link = challengeLink(location.origin, english, date)
const select = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const title = select('title').textContent!
const hint = select('hint')
const firstHint = hint.textContent!
const points = select('points')
const guide = select('guide')
const firstGuide = guide.textContent!
const advance = select<HTMLButtonElement>('advance')
const pick = select<HTMLButtonElement>('pick')
const past = select<HTMLImageElement>('old')
const future = select<HTMLImageElement>('new')
const goal = select('goal')
const guess = select('guess')
const thread = document.querySelector<SVGLineElement>('#trace')!
const scores = [...document.querySelectorAll<HTMLElement>('.scores strong')]
const report = select('shared')
const manual = select<HTMLTextAreaElement>('manual')
const when = select<HTMLTimeElement>('day')
when.dateTime = date
when.textContent = new Date(date).toLocaleDateString(t('de-DE', 'en-GB'), {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
for (const lang of document.querySelectorAll<HTMLAnchorElement>('.langs a')) {
  lang.href = challengeLink(location.origin, lang.lang === 'en', date)
}
if (date !== dayKey(null, now)) {
  const today = document.createElement('a')
  today.href = t('/spur/', '/en/trail/')
  today.textContent = t('Zur heutigen Runde', 'Play today’s puzzle')
  document.querySelector('footer')!.prepend(today)
}

let retries = 0
let index = 0
let total = 0
let cursor: Point = [50, 50]
let phase: 'loading' | 'past' | 'future' | 'review' | 'done' | 'retry' = 'loading'

function position(element: HTMLElement, [x, y]: Point) {
  element.style.left = x + '%'
  element.style.top = y + '%'
}
function describe([x, y]: Point) {
  return x + t(' % von links, ', '% from left, ') + y + t(' % von oben', '% from top')
}
function reveal(element: HTMLElement) {
  const box = element.getBoundingClientRect()
  if (box.top < 0 || box.bottom > innerHeight) element.scrollIntoView({ block: 'nearest' })
}
function action(text: string, focus: boolean) {
  advance.querySelector('span')!.textContent = text
  advance.disabled = false
  advance.hidden = false
  if (focus) {
    advance.focus({ preventScroll: true })
    reveal(advance)
    if (phase === 'past') reveal(past)
  }
}
function showEra(old: boolean) {
  document.body.classList.toggle('future', !old)
  select('era').textContent = old ? '1926' : '2126'
  past.hidden = !old
  future.hidden = old
}
async function load(focus: boolean) {
  retries = phase === 'retry' ? retries + 1 : 0
  phase = 'loading'
  const { scene, target } = round[index]
  select('results').hidden = true
  report.textContent = ''
  manual.hidden = true
  advance.hidden = false
  advance.disabled = true
  advance.querySelector('span')!.textContent = t('Dach wird geladen …', 'Loading rooftop…')
  goal.hidden = guess.hidden = pick.hidden = points.hidden = true
  thread.parentElement!.setAttribute('hidden', '')
  select('aim').textContent = ''
  const district = t(scene.de, scene.en)
  select('district').textContent = district
  select('number').textContent = index + 1 + ' / ' + round.length
  scores.forEach((s, i) => s.parentElement!.classList.toggle('active', i === index))
  hint.textContent = firstHint
  guide.textContent = firstGuide
  guide.hidden = false
  past.alt = t('Feli auf einem Dach', 'Feli on a rooftop') + ' · ' + district + ', 1926'
  future.alt = t('Tayo auf demselben Dach', 'Tayo on the same roof') + ' · ' + district + ', 2126'
  showEra(true)
  const src = '/media/' + scene.image
  // A browser can keep a failed request alive for the lifetime of a page.
  // Request a fresh URL only for the affected frame and only after a retry.
  async function frame(image: HTMLImageElement, path: string) {
    const reload = retries && !image.naturalWidth
    if (new URL(image.src).pathname !== path || reload) {
      image.src = path + (reload ? '?retry=' + retries : '')
    }
    // Firefox may still have the old, failed request when decode() is called
    // in the same task as the src change. Wait for the new load event first.
    if (!image.complete)
      await new Promise<void>((resolve, reject) => {
        const stop = new AbortController()
        image.addEventListener(
          'load',
          () => {
            stop.abort()
            resolve()
          },
          { signal: stop.signal },
        )
        image.addEventListener(
          'error',
          () => {
            stop.abort()
            reject(new Error('Picture unavailable'))
          },
          { signal: stop.signal },
        )
      })
    await image.decode()
  }
  try {
    await Promise.all([frame(past, src + '-1926.webp'), frame(future, src + '.webp')])
  } catch {
    phase = 'retry'
    hint.textContent = t(
      'Ein Bild fehlt. Prüfe deine Verbindung und lade dieses Dach noch einmal.',
      'A picture is missing. Check your connection and reload this rooftop.',
    )
    action(t('Erneut laden', 'Try again'), focus)
    return
  }
  position(goal, target)
  goal.hidden = false
  phase = 'past'
  select('aim').textContent = t('Pfote bei ', 'Paw print at ') + describe(target)
  action(t('Ins Jahr 2126', 'Jump to 2126'), focus)
}

function startSearch(keyboard: boolean) {
  phase = 'future'
  cursor = [50, 50]
  position(guess, cursor)
  guess.hidden = !keyboard
  goal.hidden = advance.hidden = true
  showEra(false)
  hint.textContent = t(
    'Wo war der Abdruck? Zeig Tayo die Stelle im Bild.',
    'Where was the print? Show Tayo the spot in the picture.',
  )
  guide.textContent = keyboard
    ? t(
        'Pfeiltasten zum Bewegen, Eingabe zum Markieren.',
        'Use the arrow keys to aim and Enter to mark the spot.',
      )
    : t(
        'Einmal tippen genügt. Je näher du dran bist, desto mehr Punkte gibt’s.',
        'Tap once. The closer you get, the more points you score.',
      )
  pick.hidden = false
  select('aim').textContent = t('Zeiger bei ', 'Cursor at ') + describe(cursor)
  if (keyboard) pick.focus({ preventScroll: true })
  reveal(pick)
}
function answer(point: Point) {
  if (phase !== 'future') return
  phase = 'review'
  const target = round[index].target
  const result = score(target, point)
  total += result
  pick.hidden = true
  select('aim').textContent = ''
  scores[index].textContent = String(result)
  position(guess, point)
  goal.hidden = guess.hidden = false
  thread.setAttribute('x1', String(target[0] * 16))
  thread.setAttribute('y1', String(target[1] * 9))
  thread.setAttribute('x2', String(point[0] * 16))
  thread.setAttribute('y2', String(point[1] * 9))
  thread.parentElement!.removeAttribute('hidden')
  points.hidden = false
  points.textContent = result + t(' von 100 Punkten', ' out of 100 points')
  hint.textContent =
    result === 100
      ? t('Volltreffer. Du hast Felis Spur gefunden.', 'Right on the mark. Tayo found Feli’s print.')
      : result >= 80
        ? t('Knapp daneben. Nur eine Schnurrhaarbreite hat gefehlt.', 'Just a whisker away.')
        : t(
            'Die Pfote zeigt Felis Spur. Der helle Punkt ist dein Tipp.',
            'The paw marks Feli’s trail. The pale dot is your guess.',
          )
  guide.textContent = t('Bisher ', 'So far, ') + total + ' / ' + (index + 1) * 100
  action(
    index < round.length - 1 ? t('Nächstes Dach', 'Next rooftop') : t('Zum Ergebnis', 'See my score'),
    true,
  )
}
function finish() {
  phase = 'done'
  advance.hidden = guide.hidden = true
  scores.forEach((s) => s.parentElement!.classList.remove('active'))
  points.textContent = total + t(' von 300 Punkten', ' out of 300 points')
  hint.textContent =
    total === 300
      ? t('Drei Volltreffer. Wer schafft das auch?', 'Three perfect matches. Can a friend do it too?')
      : t(
          'Wer kennt die Dächer besser? Mit deinem Link spielen Freunde dieselbe Runde.',
          'Who knows the rooftops best? Your link gives friends the very same round.',
        )
  select('results').hidden = false
  select('share').focus({ preventScroll: true })
  reveal(select('share'))
}
advance.addEventListener('click', (e) => {
  if (phase === 'retry') void load(true)
  else if (phase === 'past') startSearch(e.detail === 0)
  else if (phase === 'review') {
    if (index === round.length - 1) finish()
    else {
      index++
      void load(true)
    }
  }
})
pick.addEventListener('click', (e) => {
  if (e.detail === 0) return answer(cursor)
  const box = pick.getBoundingClientRect()
  answer(pin(((e.clientX - box.left) * 100) / box.width, ((e.clientY - box.top) * 100) / box.height))
})
pick.addEventListener('focus', () => {
  if (pick.matches(':focus-visible')) guess.hidden = false
})
pick.addEventListener('keydown', (e) => {
  const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
  const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
  if (!dx && !dy) return
  e.preventDefault()
  const step = e.shiftKey ? 5 : 1
  cursor = pin(cursor[0] + dx * step, cursor[1] + dy * step)
  position(guess, cursor)
  guess.hidden = false
  select('aim').textContent = describe(cursor)
})
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    report.textContent =
      text === link
        ? t('Link kopiert.', 'Link copied.')
        : t('Ergebnis und Link kopiert.', 'Score and link copied.')
  } catch {
    manual.value = text
    manual.hidden = false
    manual.focus()
    manual.select()
    report.textContent = t('Hier kannst du den Text kopieren.', 'Copy the text below.')
  }
}
select('share').addEventListener('click', async () => {
  report.textContent = ''
  manual.hidden = true
  const text =
    t('Ich habe bei „Felis Spur“ ', 'I scored ') +
    total +
    t(
      ' von 300 Punkten geholt. Findest du die drei Pfotenabdrücke nach 200 Jahren wieder?',
      ' out of 300 on Feli’s Trail. Can you find all three paw prints after 200 years?',
    )
  if (navigator.share) {
    try {
      await navigator.share({ title: title + ' · Echoes of Velora', text, url: link })
      return
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
    }
  }
  await copy(text + '\n' + link)
})
const saveCard = select<HTMLButtonElement>('save-card')
saveCard.addEventListener('click', async () => {
  saveCard.disabled = true
  report.textContent = ''
  try {
    const { postcard } = await import('./postcard')
    const card = await postcard({ date: when.textContent!, title, total })
    if (phase !== 'done') return
    const download = document.createElement('a')
    download.download = 'Velora-' + date + '-' + total + '.jpg'
    download.href = card.toDataURL('image/jpeg', 0.94)
    download.click()
  } catch {
    report.textContent = t(
      'Das Bild konnte nicht erstellt werden. Du kannst den Link kopieren.',
      'The picture could not be created. You can still copy the link.',
    )
  } finally {
    saveCard.disabled = false
  }
})
select('copy').addEventListener('click', () => {
  manual.hidden = true
  void copy(link)
})
select('again').addEventListener('click', () => {
  total = index = 0
  scores.forEach((s) => (s.textContent = '–'))
  void load(true)
})
void load(false)
