import {
  clamp,
  dist,
  districtAt,
  has,
  labels,
  t,
  type Flag,
  type Language,
  type Point,
  type Position,
  type Save,
  type Text,
} from '../core/types'
import { interactions, relics, target } from '../core/story'
import { floor, makePlan, stations, type Deck, type Plan } from '../world/plan'
import './atlas.css'

const puzzles: readonly [Flag, Text][] = [
  ['water', ['Ein Baum für morgen', 'A tree for tomorrow']],
  ['sluice', ['Der durstige Kanal', 'The thirsty canal']],
  ['light', ['Licht im Versteck', 'Hidden light']],
  ['chord', ['Die drei Glocken', 'The three bells']],
  ['flock', ['Rückkehr der Schwalben', 'Return of the swallows']],
  ['tram', ['Die letzte Bahn', 'The last tram']],
]
const numerals = ['I', 'II', 'III']
const index = (i: number) => String(i + 1).padStart(2, '0')
const art = {
  near: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1.5"/>',
  city: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
  clue: '<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2ZM4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1"/>',
  basin: '<path d="M20 16A10 10 0 0 1 9 4a9 9 0 1 0 11 12Zm-3-13v8m-4-4h8"/>',
  clock:
    '<path d="M6 4h12M6 20h12M7.5 4v3q0 3 4.5 5-4.5 2-4.5 5v3M16.5 4v3q0 3-4.5 5 4.5 2 4.5 5v3M10 17h4"/>',
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1V5Zm9 1v14M6 9h3m-3 4h3m6-4h3m-3 4h3"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  cat: '<path d="m5 10 1-6 5 4h2l5-4 1 6c4 9-10 15-14 6a9 9 0 0 1 0-6Zm3 3 1 .5m6 0 1-.5m-5 3h2"/>',
  mark: '<circle cx="12" cy="12" r="6"/><path d="m9 12 2 2 4-4"/>',
}
const icon = (name: keyof typeof art) =>
  `<svg class="va-symbol" aria-hidden="true" focusable="false" viewBox="0 0 24 24">${art[name]}</svg>`
type Mark = { point: Point; label: string; kind: 'station' | 'clue' | 'memory' }
type View = { overview: boolean; mark?: Mark }
type Page = { plan: Plan; save: Save; here: Point; lang: Language; serial: string }
const previous = new WeakMap<HTMLElement, () => void>()
let sequence = 0

function bearing(from: Point, to: Point, lang: Language) {
  const d = Math.round(dist(from, to))
  const heading = Math.round((Math.atan2(to.x - from.x, from.z - to.z) * 4) / Math.PI)
  const rose =
    lang === 'de'
      ? ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW']
      : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return d < 1 ? t(lang, ['Hier', 'Here']) : `${d} m · ${rose[(heading + 8) % 8]}`
}

function projection({ plan, here }: Page, view: View, width: number, height: number) {
  const m = view.mark?.point ?? here
  let west = Math.min(here.x - 15, m.x - 6),
    east = Math.max(here.x + 15, m.x + 6)
  let north = Math.min(here.z - 22, m.z - 7),
    south = Math.max(here.z + 10, m.z + 7)
  if (view.overview) {
    west = east = here.x
    north = south = here.z
    for (const d of plan.decks) {
      west = Math.min(west, d.x - d.w / 2)
      east = Math.max(east, d.x + d.w / 2)
      north = Math.min(north, d.z - d.d / 2)
      south = Math.max(south, d.z + d.d / 2)
    }
  }
  const left = view.overview ? 37 : 17
  const right = 48
  // Keep the north rose and the metric scale clear of the outermost roofs.
  const top = view.overview ? 59 : 27
  const bottom = view.overview ? 41 : 27
  const middle = (height + top - bottom) / 2
  const k = Math.min(
    (width - left - right) / Math.max(1, east - west),
    (height - top - bottom) / Math.max(1, south - north),
  )
  const x = (n: number) => (width + left - right) / 2 + (n - (west + east) / 2) * k
  const y = (n: number) => middle + (n - (north + south) / 2) * k
  const z = (n: number) => (n - middle) / k + (north + south) / 2
  return { x, y, z, k }
}

const lines = new Set<Deck['kind']>(['beam', 'bridge', 'branch', 'steps', 'ramp', 'sill'])
function chart(page: Page, view: View, width: number, height: number) {
  const { plan, save, here, lang, serial } = page
  const { x, y, z, k } = projection(page, view, width, height)
  const future = save.era === 2126
  const accent = future ? '#8addcf' : '#efc079'
  const roof = future ? '#28555a' : '#605140'
  const px = x(here.x),
    py = y(here.z)
  const defs = `<defs>
    <pattern id="${serial}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
      <path d="M0 0v6" stroke="${accent}" stroke-opacity=".27" stroke-width="1.25"/>
    </pattern>
    <pattern id="${serial}-glass" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-34)">
      <path d="M0 8V0h8" stroke="#a9ede2" stroke-opacity=".55" fill="none"/>
    </pattern>
    <clipPath id="${serial}-edge"><rect x="7" y="7" width="${width - 14}" height="${height - 14}"/></clipPath>
  </defs>`
  // The actual decks define all roof edges and connectors. Obstacles seated
  // on a deck are shown as inked cut-outs on the close-up plate.
  let ink = ''
  for (const d of [...plan.decks].sort((a, b) => a.y - b.y)) {
    if (d.kind === 'perch') continue
    const w = d.w * k,
      h = d.d * k
    const a = x(d.x) - w / 2,
      b = y(d.z) - h / 2
    if (a + w < 0 || b + h < 0 || a > width || b > height) continue
    const narrow = lines.has(d.kind)
    const glass = d.kind === 'glass' || d.kind === 'float'
    const lower = d.id.startsWith('detour-')
    const fill = lower
      ? future
        ? '#1c4046'
        : '#44383d'
      : narrow
        ? accent
        : glass
          ? '#3d6966'
          : d.kind === 'garden'
            ? '#3e6550'
            : roof
    const rect = `x="${a}" y="${b}" width="${w}" height="${h}"` + (lower ? ' stroke-dasharray="3 2"' : '')
    ink += `<rect ${rect} fill="${fill}" stroke="${narrow ? '#fff3da' : accent}" stroke-opacity=".92" stroke-width="${narrow ? 0.6 : 1}"/>`
    if (!narrow && w > 7 && h > 7) {
      ink += `<rect ${rect} fill="url(#${serial}-${glass ? 'glass' : 'hatch'})"/>`
      if (w > 20 && h > 20)
        ink += `<rect x="${a + 3}" y="${b + 3}" width="${w - 6}" height="${h - 6}" fill="none" stroke="${accent}" stroke-opacity=".47" stroke-width=".7"/>`
    }
    if (narrow && Math.min(h, w) > 3) {
      const along = w > h ? `M${a} ${b + h / 2}h${w}` : `M${a + w / 2} ${b}v${h}`
      ink += `<path d="${along}" stroke="#0e292c" stroke-dasharray="1 3" stroke-width="1.1"/>`
    }
  }
  if (!view.overview)
    for (const b of plan.blocks) {
      if (b.detail || b.h < 0.2 || Math.abs(floor(plan, b.x, b.z, b.y + 0.1).y - b.y) > 0.15) continue
      ink += `<rect x="${x(b.x - b.w / 2)}" y="${y(b.z - b.d / 2)}" width="${b.w * k}" height="${b.d * k}" fill="#122629" stroke="#bcae8c" stroke-width=".6"/>`
    }

  // Read district boundaries from the same classifier used by the game.
  let borders = ''
  if (view.overview) {
    let a = 7
    while (a < height - 7) {
      const d = districtAt({ x: 0, z: z(a) })
      let b = a + 1
      while (b < height - 7 && districtAt({ x: 0, z: z(b) }) === d) b++
      if (a > 7)
        borders += `<path d="M7 ${a}H${width - 7}" stroke="#91b8b2" stroke-opacity=".38" stroke-dasharray="2 5"/>`
      const name = t(lang, labels[d])
      const label = b - a > name.length * 7 + 14 ? name : numerals[d]
      if (b - a > 22)
        borders += `<text class="va-district-label" transform="translate(24 ${(a + b) / 2}) rotate(-90)" text-anchor="middle">${label}</text>`
      a = b
    }
  }
  const points = stations
    .map((station, i) => ({ station, i, cx: x(station.x), cy: y(station.z) }))
    .filter(({ cx, cy }) => cx >= 12 && cx <= width - 12 && cy >= 12 && cy <= height - 12)
    .sort((a, b) => a.cy - b.cy)
  const gap = Math.min(42, (height - 60) / Math.max(1, points.length - 1))
  let callouts = '',
    pins = '',
    rail = 30
  for (const [j, { station, i, cx, cy }] of points.entries()) {
    const active = view.mark?.point === station
    const crossed = save.visited.includes(station.id)
    const title = t(lang, station.title)
    const label = clamp(cy, rail, height - 30 - (points.length - j - 1) * gap)
    rail = label + gap
    const color = active ? '#fff3da' : crossed ? '#8addcf' : '#f1cb8b'
    pins += `<circle cx="${cx}" cy="${cy}" r="5.6" fill="#102326" stroke="${color}" stroke-width="1.6"/>
      <circle cx="${cx}" cy="${cy}" r="2.7" fill="${crossed ? color : '#102326'}"/>`
    // On a very dense close-up, the list still exposes every resting place.
    if (gap < 36 && !active) continue
    pins += `<path d="M${cx + 6} ${cy} L${width - 45} ${label}" stroke="${color}" opacity="${active ? 0.85 : 0.52}" stroke-dasharray="2 3"/>`
    callouts += `<button type="button" class="va-pin" data-station="${i}" aria-label="${title}" title="${title}" aria-pressed="${active}" data-y="${label}">${index(i)}</button>`
  }
  if (view.mark) {
    const { point } = view.mark
    pins += `<g transform="translate(${x(point.x)} ${y(point.z)})" fill="none" stroke="#8addcf">
      <path d="M0-15 12 0 0 15-12 0Z" stroke-width="2.2"/>
      <path d="M-17 0h9M8 0h9M0-20v9M0 11v9"/></g>`
  }
  const player = `<g transform="translate(${px} ${py})"><circle r="10.5" fill="#fff3da" stroke="#0a2226" stroke-width="2"/>
    <path d="M-5-11 0-19 5-11Z" fill="#fff3da" stroke="#0a2226" transform="rotate(${(-save.yaw * 180) / Math.PI})"/>
    <path d="m-6 0 1-5 3 2h4l3-2 1 5Q6 5 0 5T-6 0Z" fill="#102629"/>
    <path d="M-3 0h1m4 0h1" stroke="#fff3da" stroke-linecap="round" stroke-width="1.25"/></g>`
  const metres = [20, 10, 5, 2, 1].find((m) => m * k <= 56) ?? 1
  const stick = metres * k
  return `<svg class="va-drawing" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">${defs}
   <g clip-path="url(#${serial}-edge)">${borders}${ink}${pins}${player}</g>
   <g transform="translate(${view.overview ? 59 : 34} 37)" stroke="#efc079" fill="none">
    <text class="va-north" y="-13" text-anchor="middle">N</text>
    <circle r="10" stroke-opacity=".5"/><path d="M0-10 2-2 11 0 2 2 0 14-2 2-11 0-2-2Z" stroke-width=".8"/>
    <path d="M0-10 2 0H0ZM0 13-2 0H0Z" fill="#efc079"/>
   </g>
   <g transform="translate(${view.overview ? 40 : 18} ${height - 18})">
     <path d="M0-5v5h${stick}v-5M${stick / 2} 0v-3" stroke="#fff3da" fill="none"/>
     <text x="0" y="-8" class="va-scale">${metres} m</text>
   </g>
  </svg>${callouts}`
}

/** One paused snapshot. Selection affects only this view, never the saved game. */
export function drawAtlas(host: HTMLElement, s: Save, p: Position, lang: Language): void {
  previous.get(host)?.()
  const serial = `eov-atlas-${++sequence}`
  const page: Page = { plan: makePlan(s), save: s, here: p, lang, serial }
  const view: View = { overview: false }
  const l = (de: string, en: string) => (lang === 'de' ? de : en)
  const district = districtAt(p)
  const local = relics.filter((item) => districtAt(item) === district)
  const found = relics.filter((item) => s.found.includes(item.id))
  const used = stations.filter((item) => s.visited.includes(item.id))
  const closest = stations.reduce((a, b) => (dist(p, a) <= dist(p, b) ? a : b))
  const solved = puzzles.filter(([id]) => has(s, id)).length
  const summary = (symbol: keyof typeof art, title: string, n: number, total: number) =>
    `<summary>${icon(symbol)}<span>${title}</span><small>${n} / ${total}</small></summary>`
  const root = document.createElement('section')
  root.className = 'va-atlas'
  root.lang = lang
  root.innerHTML = `
    <div class="va-layout">
      <figure class="va-plate">
        <div class="va-controls" role="group" aria-label="${l('Kartenausschnitt', 'Map view')}">
          <button type="button" data-map="near" aria-pressed="true">${icon('near')}${l('Umgebung', 'Nearby')}</button>
          <button type="button" data-map="city" aria-pressed="false">${icon('city')}${l('Ganze Stadt', 'Whole city')}</button>
        </div>
        <div class="va-chart" role="group" aria-label="${l('Dächer und Ruheplätze. Norden ist oben.', 'Rooftops and resting places. North is up.')}"></div>
        <div class="va-key">
          <span>${icon('cat')}${s.era === 1926 ? 'Feli' : 'Tayo'}</span>
          <span><i></i>${l('Ruheplatz', 'Resting place')}</span>
          <span><i class="va-used"></i>${l('Besucht', 'Visited')}</span>
          <span><i class="va-lower"></i>${l('Nebenwege', 'Side paths')}</span>
        </div>
        <figcaption class="va-caption" aria-live="polite"></figcaption>
      </figure>
      <div class="va-folio">
        <p class="va-era"><span>${s.era === 1926 ? '1926' : '2126'}</span>${l('Viertel', 'District')} ${numerals[district]}</p>
        <h3>${t(lang, labels[district])}</h3>
        <p class="va-local">${local.filter((item) => s.found.includes(item.id)).length} ${l('von', 'of')} ${local.length} ${l('Erinnerungen im Viertel', 'memories in this district')}</p>
        ${
          has(s, 'together')
            ? `<p class="va-epilogue">${l('Du kannst weiter über die Dächer streifen.', 'You can keep exploring the rooftops.')}</p>`
            : `<button type="button" class="va-hint" aria-expanded="false" aria-controls="${serial}-hint">${icon('clue')}<span>${l('Hinweis zeigen', 'Show hint')}</span>${icon('arrow')}</button>
            <p class="va-answer" id="${serial}-hint" aria-live="polite" hidden></p>`
        }
        <details name="${serial}">
          ${summary('basin', l('Ruheplätze', 'Resting places'), used.length, stations.length)}
          <div class="va-pages">
            ${stations
              .map(
                (a, i) => `<button type="button" data-station="${i}" class="va-station" aria-pressed="false">
              <small>${index(i)}</small><span>${t(lang, a.title)}</span>
              ${s.visited.includes(a.id) ? `<span class="va-crossed" aria-label="${l('Besucht', 'Visited')}">${icon('mark')}</span>` : ''}
              <small>${bearing(p, a, lang)}</small></button>`,
              )
              .join('')}
            <p class="va-foot">${l('Wähle eine Nummer für die Markierung auf der Karte. Entfernungen in Luftlinie.', 'Select a number to mark it on the map. Distances are as the crow flies.')}</p>
          </div>
        </details>
        <details name="${serial}">
          ${summary('clock', l('Zeiträtsel', 'Time puzzles'), solved, puzzles.length)}
          <ol class="va-pages va-puzzles">
            ${puzzles
              .map(
                ([key, title], i) => `<li class="${has(s, key) ? 'va-complete' : ''}">
                <span>${t(lang, title)}${i >= 4 ? ` <small> · ${l('optional', 'optional')}</small>` : ''}</span>
                <span class="va-result">${has(s, key) ? l('Gelöst', 'Solved') : l('Offen', 'Unsolved')}</span>
              </li>`,
              )
              .join('')}
          </ol>
        </details>
        <details name="${serial}">
          ${summary('book', l('Erinnerungen', 'Memories'), found.length, relics.length)}
          <div class="va-pages">
            ${
              found.length
                ? found
                    .map(
                      (
                        item,
                        i,
                      ) => `<button type="button" class="va-memory" data-memory="${i}" aria-pressed="false">
                <small>${item.era} · ${t(lang, labels[districtAt(item)])}</small>
                <strong>${t(lang, item.title)} ${icon('arrow')}</strong>
                <span>${t(lang, item.detail)}</span></button>`,
                    )
                    .join('')
                : `<p class="va-foot">${l('Eine Lichtspur zeigt dir beim Schnuppern den Weg. Pfotenabdrücke stammen von der anderen Katze.', 'Sniff to light up the path ahead. Paw prints belong to the other cat.')}</p>`
            }
          </div>
        </details>
      </div>
    </div>`
  host.replaceChildren(root)
  const map = root.querySelector<HTMLElement>('.va-chart')!
  const note = root.querySelector<HTMLElement>('.va-caption')!
  const hint = root.querySelector<HTMLButtonElement>('.va-hint')
  const answer = root.querySelector<HTMLElement>('.va-answer')
  let width = 0,
    height = 0
  function redraw() {
    width = map.clientWidth
    height = map.clientHeight
    if (width < 100 || height < 100) return
    const focus = map.contains(document.activeElement)
      ? (document.activeElement as HTMLElement)?.dataset.station
      : undefined
    map.innerHTML = chart(page, view, width, height)
    for (const pin of map.querySelectorAll<HTMLButtonElement>('.va-pin[data-y]')) {
      pin.style.top = pin.dataset.y + 'px'
    }
    if (focus !== undefined)
      map.querySelector<HTMLElement>(`[data-station="${Number(focus)}"]`)?.focus({ preventScroll: true })
  }
  function update() {
    const m = view.mark
    const description =
      m?.kind === 'memory'
        ? l('Erinnerung', 'Memory')
        : m?.kind === 'clue'
          ? l('Hinweis', 'Hint')
          : m
            ? l('Ruheplatz', 'Resting place')
            : l('Nächster Ruheplatz', 'Nearest resting place')
    const label = m?.label ?? `${index(stations.indexOf(closest))} · ${t(lang, closest.title)}`
    // Reserve room for every numbered button on the whole-city plate.
    // A tall map stays in the dialog's normal scroll flow on short devices.
    map.style.minHeight =
      view.overview || (m && dist(m.point, p) > 35)
        ? `${Math.max(343, 65 + 38 * (stations.length - 1))}px`
        : ''
    note.innerHTML = `<span>${description}</span><strong></strong><small>${bearing(p, m?.point ?? closest, lang)}</small>`
    note.querySelector('strong')!.textContent = label
    root.querySelectorAll<HTMLElement>('[data-map]').forEach((button) => {
      button.setAttribute('aria-pressed', String((button.dataset.map === 'city') === view.overview))
    })
    root.querySelectorAll<HTMLElement>('.va-station').forEach((button) => {
      button.setAttribute('aria-pressed', String(m?.point === stations[Number(button.dataset.station)]))
    })
    root.querySelectorAll<HTMLElement>('.va-memory').forEach((button) => {
      button.setAttribute('aria-pressed', String(m?.point === found[Number(button.dataset.memory)]))
    })
    redraw()
  }
  function clue(open: boolean) {
    if (!hint || !answer) return
    hint.setAttribute('aria-expanded', String(open))
    hint.querySelector('span')!.textContent = open
      ? l('Hinweis verbergen', 'Hide hint')
      : l('Hinweis zeigen', 'Show hint')
    answer.hidden = !open
    if (!open) {
      answer.textContent = ''
      if (view.mark?.kind === 'clue') view.mark = undefined
      return
    }
    const [id, words] = target(s, p)
    answer.textContent = t(lang, words)
    const station = stations.find((a) => a.id === id)
    const point =
      station ?? interactions(s).find((a) => a.id === id) ?? page.plan.decks.find((a) => a.id === id)
    view.mark = point
      ? { point, label: station ? t(lang, station.title) : l('Nächstes Ziel', 'Next goal'), kind: 'clue' }
      : undefined
  }
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button')
    if (!button || !root.contains(button)) return
    const { station, memory, map: scope } = button.dataset
    if (scope) {
      view.overview = scope === 'city'
      if (!view.overview) {
        clue(false)
        view.mark = undefined
      }
    } else if (button === hint) clue(hint.getAttribute('aria-expanded') !== 'true')
    else if (station !== undefined) {
      clue(false)
      const point = stations[Number(station)]
      view.mark =
        view.mark?.point === point
          ? undefined
          : { point, label: `${index(Number(station))} · ${t(lang, point.title)}`, kind: 'station' }
    } else if (memory !== undefined) {
      clue(false)
      const point = found[Number(memory)]
      view.mark =
        view.mark?.point === point
          ? undefined
          : { point, label: `${point.era} · ${t(lang, point.title)}`, kind: 'memory' }
    }
    update()
    if (
      event.detail > 0 &&
      button.matches('.va-station,.va-memory') &&
      view.mark &&
      map.getBoundingClientRect().bottom < 64
    )
      map.scrollIntoView({ block: 'start', behavior: 'instant' })
  })
  update()
  const resize = new ResizeObserver(() => {
    if (width !== map.clientWidth || height !== map.clientHeight) redraw()
  })
  resize.observe(map)
  const dialog = host.closest('dialog')
  const detach = () => {
    resize.disconnect()
    dialog?.removeEventListener('close', detach)
    previous.delete(host)
  }
  previous.set(host, detach)
  dialog?.addEventListener('close', detach, { once: true })
}
