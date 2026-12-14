import type { Options } from '../core/storage'
import { t, type Text, type Language } from '../core/types'
import { by, el, line } from './dom'
import { FrameBudget, preset } from '../render/budget'
import { controlLabels, touchIcon } from './input'
type Switch = 'assist' | 'follow' | 'invertY' | 'muted' | 'guide' | 'reduced'
type Range = 'master' | 'music' | 'effects' | 'ambience' | 'sensitivity'
// The title has no WebGL context. Only estimate the initial buffer there.
// In the pause menu report the exact current adaptive size instead.
export function syncDisplay(s: Options, playing: boolean, fps?: number) {
  const size = by('quality-size')
  if (!size || !innerWidth || !innerHeight) return
  const screen = by<HTMLInputElement>('pref-fullscreen')
  if (screen) screen.checked = !!document.fullscreenElement
  const canvas = by<HTMLCanvasElement>('city')
  let w = canvas.width,
    h = canvas.height
  if (!playing) {
    const preview = new FrameBudget()
    preview.configure(preset(s.quality, matchMedia('(pointer: coarse)').matches), s.quality === 'auto')
    const ratio = preview.ratio(innerWidth, innerHeight, devicePixelRatio)
    w = Math.floor(innerWidth * ratio)
    h = Math.floor(innerHeight * ratio)
  }
  const caption = playing
    ? (['3D-Auflösung', '3D resolution'] as const)
    : (['Zum Spielstart', 'At launch'] as const)
  const rate = by('quality-rate')
  rate.hidden = !playing || fps === undefined
  if (playing && fps !== undefined) {
    const n = Math.round(fps)
    const result = t(
      s.lang,
      fps < 1 ? ['unter 1 Bild/s', 'under 1 fps'] : [n + ' ' + (n === 1 ? 'Bild/s' : 'Bilder/s'), n + ' fps'],
    )
    line(rate, t(s.lang, ['Zuletzt im Spiel', 'Recent gameplay']) + ' · ' + result)
  } else line(rate, '')
  line(size, t(s.lang, caption) + ' · ' + w + ' × ' + h + (w === 1920 && h === 1080 ? ' · Full HD' : ''))
}

export function preferences(
  host: HTMLElement,
  s: Options,
  change: (key: keyof Options) => void,
  playing: boolean,
  rate: () => number | undefined,
) {
  const str = (v: Text) => t(s.lang, v)
  const section = (title: Text) => {
    const area = el('fieldset')
    area.append(el('legend', str(title)))
    host.append(area)
    return area
  }
  const row = (area: HTMLElement, title: Text, node: HTMLElement, key: keyof Options | 'fullscreen') => {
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
    ['auto', ['Automatisch', 'Automatic']],
    ['low', ['Sparsam', 'Low']],
    ['medium', ['Ausgewogen', 'Medium']],
    ['high', ['Hoch', 'High']],
  ])
  const note = el('p', undefined, 'fine')
  const size = el('span')
  size.id = 'quality-size'
  const recent = el('span')
  recent.id = 'quality-rate'
  graphics.querySelector('#pref-quality')!.setAttribute('aria-describedby', 'quality-size quality-rate')
  graphics.append(size, recent)
  const info = () => {
    syncDisplay(s, playing, rate())
    note.textContent = str(
      s.quality === 'auto'
        ? [
            'Wenn das Spiel ruckelt, passt sich die Auflösung an. Die Schrift bleibt scharf.',
            'If the game slows down, the resolution adjusts. Text stays sharp.',
          ]
        : s.quality === 'high'
          ? [
              'Feinere Schatten und Spiegelungen auf nassen Dächern. Für schnelle Grafikkarten.',
              'Finer shadows and reflections on wet rooftops. Best on faster graphics cards.',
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
  if (document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function') {
    const screen = el('input')
    screen.type = 'checkbox'
    screen.checked = !!document.fullscreenElement
    row(graphics, ['Vollbild', 'Full screen'], screen, 'fullscreen')
    const notice = el('p', undefined, 'fine')
    notice.setAttribute('role', 'status')
    notice.hidden = true
    graphics.append(notice)
    // Only the player can request full screen. Never persist this preference.
    screen.onchange = async () => {
      notice.hidden = true
      try {
        if (screen.checked) await document.documentElement.requestFullscreen()
        else if (document.fullscreenElement) await document.exitFullscreen()
      } catch {
        notice.textContent = str([
          'Der Browser lässt den Wechsel gerade nicht zu.',
          'Your browser couldn’t switch display modes.',
        ])
        notice.hidden = false
      } finally {
        screen.checked = !!document.fullscreenElement
      }
    }
  }
  toggle(graphics, ['Bewegung reduzieren', 'Reduce motion'], 'reduced')
  toggle(graphics, ['Zielhinweise', 'Show objectives'], 'guide')
  const input = section(['Bedienung', 'Controls'])
  toggle(input, ['Kamera folgt der Katze', 'Follow the cat'], 'follow')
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
type Guide = 'keyboard' | 'touch' | 'gamepad'
type Binding = [string | Text, Text]
const move: Text = ['Bewegen', 'Move']
const { interact, rest, meow } = controlLabels
const jump: Text = [
  'Springen · In der Luft noch einmal drücken für mehr Weite',
  'Jump · Press again in midair to go farther',
]
const sniff: Text = ['Schnuppern und Spuren sehen', 'Sniff to see trails']
const speed: Text = ['Schleichen · Rennen', 'Sneak · Run']
const keyboard: Binding[] = [
  ['W A S D · ↑ ↓ ← →', move],
  [['X · Umschalt', 'X · Shift'], speed],
  [['Leertaste', 'Space'], jump],
  ['E', interact],
  ['F', sniff],
  ['M · R', ['Miauen · Ruhepose wechseln', 'Meow · Change resting pose']],
  ['Q · C', ['Kamera nach links oder rechts drehen', 'Turn the camera left or right']],
  [
    ['Pos1', 'Home'],
    ['Kamera zurücksetzen', 'Reset view'],
  ],
  ['J · P · Esc', ['Karte und Journal · Fotomodus · Pause', 'Map and journal · Photo mode · Pause']],
  ['H · Enter', ['Anzeige umschalten · Foto speichern', 'Toggle interface · Save photo']],
  [
    ['Rücktaste', 'Backspace'],
    ['Zurück in Sicherheit', 'Return to safety'],
  ],
]
const gamepad: Binding[] = [
  [['Linker Stick', 'Left stick'], move],
  [
    ['Rechter Stick', 'Right stick'],
    ['Umsehen · Drücken zum Zurücksetzen', 'Look around · Press to reset view'],
  ],
  ['LT · RT', speed],
  ['A', jump],
  ['X', interact],
  ['Y', sniff],
  ['B', meow],
  ['LB', rest],
  ['RB', ['Fotomodus öffnen oder schließen', 'Enter or exit photo mode']],
  ['View · Menu', ['Karte und Journal · Pause', 'Map and journal · Pause']],
  ['A · B', ['Foto speichern · Zurück', 'Save photo · Back']],
]
const fingers: [Parameters<typeof touchIcon>[0], Text, Text][] = [
  ['interact', ['Pfote', 'Paw'], interact],
  [
    'jump',
    ['Pfeil', 'Arrow'],
    ['Springen · In der Luft erneut tippen für mehr Weite', 'Jump · Tap again in midair to go farther'],
  ],
  ['sniff', ['Nase', 'Nose'], sniff],
  ['meow', ['Katze', 'Cat'], meow],
  ['rest', ['Mond', 'Moon'], rest],
]
const headings: Record<Guide, Text> = {
  keyboard: ['Tastatur', 'Keyboard'],
  touch: ['Touch', 'Touch'],
  gamepad: ['Gamepad', 'Gamepad'],
}
const intros: Record<Guide, Text> = {
  keyboard: [
    'Die Kamera folgt der Katze. Zum Umsehen ziehst du mit gedrückter Maustaste. Mit dem Mausrad zoomst du.',
    'The camera follows as you move. Drag to look around or scroll to zoom.',
  ],
  touch: [
    'Zieh links zum Laufen und bis zum Rand zum Rennen. Die Kamera folgt der Katze. Zieh rechts zum Umsehen. Mit zwei Fingern zoomst du.',
    'Drag on the left to walk, all the way to the edge to run. The camera follows you. Drag on the right to look around or pinch to zoom.',
  ],
  gamepad: [
    'Drück eine Taste, damit der Browser dein Gamepad erkennt. In den Menüs brauchst du Maus, Tastatur oder Touch.',
    'Press a button so the browser can detect your gamepad. Use a mouse, keyboard or touchscreen for the menus.',
  ],
}
export function help(host: HTMLElement, options: Options) {
  const str = (v: Text) => t(options.lang, v)
  const switcher = el('div', undefined, 'guide-choice')
  switcher.setAttribute('role', 'group')
  switcher.setAttribute('aria-label', str(['Anleitung für', 'Show controls for']))
  const intro = el('p')
  const list = el('dl', undefined, 'bindings')
  const note = el(
    'p',
    str([
      'Miaue an einer Mondschale und warte auf die Antwort.',
      'Meow by a moon basin and listen for a reply.',
    ]),
    'guide-note',
  )
  function show(guide: Guide) {
    for (const button of switcher.querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(button.dataset.guide === guide))
    intro.textContent = str(intros[guide])
    list.replaceChildren()
    if (guide === 'touch') {
      for (const [id, title, action] of fingers) {
        const glyph = el('dt', undefined, 'gesture')
        glyph.innerHTML = touchIcon(id)
        glyph.append(str(title))
        list.append(glyph, el('dd', str(action)))
      }
    } else {
      for (const [key, action] of guide === 'gamepad' ? gamepad : keyboard) {
        const label = el('dt')
        label.append(el('kbd', typeof key === 'string' ? key : str(key)))
        list.append(label, el('dd', str(action)))
      }
    }
  }
  for (const id of ['keyboard', 'touch', 'gamepad'] as const) {
    const button = el('button', str(headings[id]))
    button.type = 'button'
    button.dataset.guide = id
    button.onclick = () => show(id)
    switcher.append(button)
  }
  host.append(switcher, intro, list, note)
  show(
    options.touch === 'on' || (options.touch === 'auto' && matchMedia('(pointer: coarse)').matches)
      ? 'touch'
      : 'keyboard',
  )
}
