import type { Options } from '../core/storage'
import { t, type Text, type Language } from '../core/types'
import { el } from './dom'
type Switch = 'assist' | 'invertY' | 'muted' | 'guide' | 'reduced'
type Range = 'master' | 'music' | 'effects' | 'ambience' | 'sensitivity'
export function preferences(host: HTMLElement, s: Options, change: (key: keyof Options) => void) {
  const str = (v: Text) => t(s.lang, v)
  const section = (title: Text) => {
    const area = el('fieldset')
    area.append(el('legend', str(title)))
    host.append(area)
    return area
  }
  const row = (area: HTMLElement, title: Text, node: HTMLElement, key: keyof Options) => {
    const label = el('label', undefined, 'setting')
    node.id = 'pref-' + key
    label.append(el('span', str(title)), node)
    area.append(label)
    return label
  }
  function choice<T extends 'quality' | 'touch' | 'lang'>(
    area: HTMLElement,
    title: Text,
    key: T,
    options: [Options[T], Text][],
  ) {
    const node = el('select')
    for (const [value, name] of options) {
      const opt = el('option', str(name))
      opt.value = value
      opt.selected = s[key] === value
      node.append(opt)
    }
    node.onchange = () => {
      s[key] = node.value as Options[T]
      change(key)
    }
    row(area, title, node, key)
  }
  function toggle(area: HTMLElement, title: Text, key: Switch) {
    const n = el('input')
    n.type = 'checkbox'
    n.checked = s[key]
    n.onchange = () => {
      s[key] = n.checked
      change(key)
    }
    row(area, title, n, key)
  }
  function range(area: HTMLElement, title: Text, key: Range) {
    const bar = el('input'),
      out = el('output')
    const container = el('span', undefined, 'slider')
    container.append(bar, out)
    row(area, title, container, key)
    bar.setAttribute('aria-label', str(title))
    bar.type = 'range'
    bar.min = key === 'sensitivity' ? '30' : '0'
    bar.max = key === 'sensitivity' ? '200' : '100'
    bar.value = String(Math.round(s[key] * 100))
    out.value = bar.value + '%'
    bar.oninput = () => {
      s[key] = bar.valueAsNumber / 100
      out.value = bar.value + '%'
      change(key)
    }
  }
  const graphics = section(['Bild & Sprache', 'Display & language'])
  choice(graphics, ['Sprache', 'Language'], 'lang', [
    ['de', ['Deutsch', 'Deutsch']],
    ['en', ['English', 'English']],
  ])
  choice(graphics, ['Grafik', 'Graphics'], 'quality', [
    ['low', ['Sparsam', 'Low']],
    ['medium', ['Ausgewogen', 'Medium']],
    ['high', ['Hoch', 'High']],
  ])
  const note = el('p', undefined, 'fine')
  const info = () => {
    note.textContent = str(
      s.quality === 'high'
        ? [
            'Feine Schatten, Umgebungsverdeckung, Lichtschein und höhere Auflösung.',
            'Fine shadows, ambient occlusion, bloom and higher resolution.',
          ]
        : s.quality === 'medium'
          ? ['Dynamische Schatten und Lichtschein.', 'Dynamic shadows and bloom.']
          : [
              'Niedrigere Auflösung und einfache Kontaktschatten für schwächere Geräte.',
              'Lower resolution and simple contact shadows for slower devices.',
            ],
    )
  }
  graphics.querySelector('#pref-quality')?.addEventListener('change', info)
  info()
  graphics.append(note)
  toggle(graphics, ['Bewegung reduzieren', 'Reduce motion'], 'reduced')
  toggle(graphics, ['Zielhinweise', 'Show objectives'], 'guide')
  const input = section(['Bedienung', 'Controls'])
  choice(input, ['Touch-Tasten', 'Touch controls'], 'touch', [
    ['auto', ['Automatisch', 'Automatic']],
    ['on', ['An', 'On']],
    ['off', ['Aus', 'Off']],
  ])
  toggle(input, ['Sprung- und Balancehilfe', 'Jump and balance assist'], 'assist')
  toggle(input, ['Vertikale Kamerasteuerung umkehren', 'Invert vertical look'], 'invertY')
  range(input, ['Kameraempfindlichkeit', 'Camera sensitivity'], 'sensitivity')
  const sound = section(['Klang', 'Sound'])
  toggle(sound, ['Stumm', 'Mute'], 'muted')
  range(sound, ['Gesamtlautstärke', 'Master volume'], 'master')
  range(sound, ['Geräusche', 'Effects'], 'effects')
  range(sound, ['Umgebung', 'Ambience'], 'ambience')
  range(sound, ['Musik', 'Music'], 'music')
}
const keys: [string, Text][] = [
  ['W A S D · ↑ ↓ ← →', ['Bewegen', 'Move']],
  ['X · Shift', ['Schleichen · Rennen', 'Sneak · Run']],
  ['Space', ['Springen', 'Jump']],
  ['E', ['Interagieren oder Zeit wechseln', 'Interact or change time']],
  ['F', ['Schnuppern und Spuren sehen', 'Sniff and see trails']],
  ['M · R', ['Miauen · Ruhepose wechseln', 'Meow · Change resting pose']],
  ['Q · C · Home', ['Kamera drehen · Zurücksetzen', 'Rotate camera · Reset view']],
  ['J · P · Esc', ['Karte und Journal · Fotomodus · Pause', 'Map and journal · Photo mode · Pause']],
  ['H · Enter', ['Anzeige umschalten · Im Fotomodus speichern', 'Toggle interface · Save in photo mode']],
  ['Backspace', ['Zurück in Sicherheit', 'Return to safety']],
]
export function help(host: HTMLElement, lang: Language) {
  const str = (v: Text) => t(lang, v)
  host.append(
    el(
      'p',
      str([
        'Zieh mit gedrückter Maustaste, um dich umzusehen. Mit dem Mausrad zoomst du. Lauf für einen Sprung auf die Kante zu und drück die Leertaste.',
        'Drag to look around. Scroll to zoom. Move towards a ledge and tap Space to jump.',
      ]),
    ),
  )
  const list = el('dl', undefined, 'bindings')
  for (const [key, name] of keys) {
    const title = el('dt')
    title.append(
      el(
        'kbd',
        lang === 'de'
          ? key
              .replace('Space', 'Leertaste')
              .replace('Home', 'Pos1')
              .replace('Shift', 'Umschalt')
              .replace('Backspace', 'Rücktaste')
          : key,
      ),
    )
    list.append(title, el('dd', str(name)))
  }
  host.append(list)
  host.append(
    el(
      'p',
      str([
        'An jedem Ruheplatz findest du eine Mondschale. Dort wechselst du zwischen den Katzen. Miaue einmal und warte auf die Antwort.',
        'Each resting place has a moon basin where you can switch cats. Meow once and listen for a reply.',
      ]),
    ),
  )
  host.append(
    el('h3', 'Touch'),
    el(
      'p',
      str([
        'Zieh links zum Laufen und rechts zum Umsehen. Je weiter du links nach außen ziehst, desto schneller läufst du. Mit zwei Fingern zoomst du. Tippe auf den Pfeil zum Springen und auf die Pfote für Aktionen. Mit der Nase schnupperst du, mit der Katze miaust du. Der Mond wechselt die Ruhepose.',
        'Drag on the left to move, farther out to run. Drag on the right to look around. Pinch to zoom. Tap the arrow to jump, the paw to interact, the nose to sniff, the cat to meow and the moon to change resting pose.',
      ]),
    ),
  )
  host.append(
    el('h3', 'Gamepad'),
    el(
      'p',
      str([
        'Linker Stick zum Laufen, rechter Stick zum Umsehen. A zum Springen, X für Aktionen, Y zum Schnuppern und B zum Miauen. Halte LT zum Schleichen oder RT zum Rennen. Mit LB wechselst du die Ruhepose, mit RB öffnest du den Fotomodus.',
        'Move with the left stick and look around with the right. Press A to jump, X to interact, Y to sniff and B to meow. Hold LT to sneak or RT to run. Press LB to change resting pose or RB to open photo mode.',
      ]),
    ),
  )
}
