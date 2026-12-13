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
              'Kleinere Auflösung und einfache Kontaktschatten für schwächere Geräte.',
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
  toggle(input, ['Blickhöhe umkehren', 'Invert vertical look'], 'invertY')
  range(input, ['Kamera', 'Look speed'], 'sensitivity')
  const sound = section(['Klang', 'Sound'])
  toggle(sound, ['Stumm', 'Mute'], 'muted')
  range(sound, ['Gesamt', 'Master'], 'master')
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
  ['M · R', ['Miauen · Ruhepose wechseln', 'Meow · Resting pose']],
  ['Q · C · Home', ['Blick drehen · Zentrieren', 'Turn camera · Centre']],
  ['J · P · Esc', ['Journal · Foto · Pause', 'Journal · Photo · Pause']],
  ['H · Enter', ['Anzeige umschalten · Im Fotomodus speichern', 'Toggle interface · Save in photo mode']],
  ['Backspace', ['Zum letzten Ruheplatz', 'Return to last resting place']],
]
export function help(host: HTMLElement, lang: Language) {
  const str = (v: Text) => t(lang, v)
  host.append(
    el(
      'p',
      str([
        'Ziehe mit der Maus zum Umsehen. Zoome mit dem Mausrad. Zum Springen bewege dich auf die Kante zu und drücke die Leertaste.',
        'Drag to look around. Scroll to zoom. Move towards a ledge and tap Space to jump.',
      ]),
    ),
  )
  const list = el('dl', undefined, 'bindings')
  for (const [key, name] of keys) {
    const title = el('dt')
    title.append(el('kbd', key === 'Space' && lang === 'de' ? 'Leertaste' : key))
    list.append(title, el('dd', str(name)))
  }
  host.append(list)
  host.append(
    el(
      'p',
      str([
        'Miaue an einer Mondschale und lausche auf die Antwort.',
        'Meow by a moon basin and listen for a reply.',
      ]),
    ),
  )
  host.append(
    el('h3', 'Touch'),
    el(
      'p',
      str([
        'Links steuern, für Tempo weiter nach außen ziehen. Rechts den Blick ziehen, mit zwei Fingern zoomen. Pfeil zum Springen, Pfote zum Handeln, Nase zum Suchen, Katze zum Rufen und Mond zum Ausruhen.',
        'Use the left dial, dragging farther to run. Drag to look and pinch to zoom. Arrow jumps, paw interacts, nose sniffs, cat calls and moon rests.',
      ]),
    ),
  )
  host.append(
    el('h3', 'Gamepad'),
    el(
      'p',
      str([
        'Beide Sticks für Bewegung und Blick. A springt, X handelt, Y schnuppert und B miaut. LT schleicht, RT rennt. LB zum Ruhen, RB für Fotos.',
        'Use both sticks to move and look. A jumps, X interacts, Y sniffs and B meows. LT sneaks, RT runs. LB to rest, RB for photos.',
      ]),
    ),
  )
}
