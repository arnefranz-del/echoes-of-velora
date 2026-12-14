import type { Session } from '../core/session'
import { t, has, labels, districtAt, type Language, type Text, type Save } from '../core/types'
import { limit, parseSave, SaveFault, type Options, type Problem } from '../core/storage'
import { relics } from '../core/story'
import { by, download, el, line, warning } from './dom'
import { preferences, help, syncDisplay } from './settings'
import { drawAtlas } from './atlas'
type Card = 'pause' | 'journal' | 'settings' | 'help' | 'finish' | 'restart' | 'replace'
type Action = {
  rate: () => number | undefined
  changed: (prop: keyof Options) => void
  returnHome: () => void
  resume: () => void
  play: (save: Save | undefined) => void
  save: () => Save | undefined
  notice: () => Problem | undefined
}
function postcard(lang: Language) {
  const link = el('a', undefined, 'postcard')
  const picture = el('img')
  picture.alt = t(lang, [
    'Juri und Motte sitzen im Abendlicht auf dem Dach, Schulter an Schulter.',
    'Juri and Motte sit shoulder to shoulder on the roof in the evening light.',
  ])
  picture.width = 1672
  picture.height = 941
  link.download = lang === 'de' ? 'Velora-Im-selben-Licht.jpg' : 'Velora-In-the-same-light.jpg'
  picture.addEventListener('error', () => link.remove(), { once: true })
  link.href = picture.src = '/media/share.jpg'
  link.append(picture, el('span', t(lang, ['Postkarte speichern', 'Save postcard'])))
  return link
}

const headings: Record<Card, Text> = {
  pause: ['Atempause', 'Pause'],
  journal: ['Stadtjournal', 'City journal'],
  settings: ['Einstellungen', 'Settings'],
  help: ['Steuerung', 'Controls'],
  finish: ['Im selben Licht', 'In the same light'],
  restart: ['Neue Reise?', 'New journey?'],
  replace: ['Spielstand laden?', 'Import saved game?'],
}
export class Menu {
  private dialog = by<HTMLDialogElement>('panel')
  private content = by('menu-content')
  private file = by<HTMLInputElement>('import')
  private s?: Session
  private retry?: Save
  private importVersion = 0
  private current?: Card
  private previous?: Card
  constructor(
    private opts: Options,
    private a: Action,
  ) {
    by('close-panel').onclick = () => this.back()
    this.dialog.oncancel = (e) => {
      e.preventDefault()
      this.back()
    }
    this.dialog.onkeydown = (e) => {
      if (e.code === 'KeyJ' && this.current === 'journal' && !e.repeat) {
        e.preventDefault()
        this.back()
      }
    }
    this.file.onchange = async () => {
      const selection = this.file.files?.[0]
      this.file.value = ''
      if (!selection) return
      // A slow file can finish after a second selection or after the player
      // leaves this card and opens another one in the same dialog.
      const version = ++this.importVersion
      const current = () => version === this.importVersion && this.dialog.open
      try {
        if (selection.size > limit) throw new SaveFault('invalid')
        const text = await selection.text()
        if (!current()) return
        this.retry = parseSave(text)
        this.open('replace', this.s, this.current)
      } catch (e) {
        if (!current()) return
        const node = by('file-status')
        if (node) {
          node.hidden = false
          node.textContent =
            e instanceof SaveFault && e.problem === 'future'
              ? warning(this.opts.lang, 'future')
              : t(this.opts.lang, [
                  'Die Datei ist unlesbar. Dein Spielstand bleibt unverändert.',
                  'We couldn’t read this file. Your saved game is unchanged.',
                ])
        }
      }
    }
  }
  refreshDisplay() {
    if (this.card === 'settings') syncDisplay(this.opts, !!this.s, this.a.rate())
  }
  get card() {
    return this.dialog.open ? this.current : undefined
  }
  close() {
    ++this.importVersion
    this.dialog.close()
    this.current = this.previous = this.retry = this.s = undefined
    this.content.replaceChildren()
  }
  private back() {
    if (this.previous) {
      this.open(this.previous, this.s)
      return
    }
    const playing = !!this.s
    this.close()
    if (playing) this.a.resume()
  }
  private button(id: string, label: Text, fn: () => void, css = 'soft') {
    const button = el('button', t(this.opts.lang, label), css)
    button.type = 'button'
    button.id = id
    button.onclick = fn
    return button
  }
  private files() {
    const str = (v: Text) => t(this.opts.lang, v)
    const save = this.a.save()
    const wrap = el('section', undefined, 'files')
    wrap.append(el('h3', str(['Spielstand', 'Saved game'])))
    const issue = this.a.notice()
    wrap.append(
      el(
        'p',
        warning(this.opts.lang, issue) ||
          str([
            'Velora speichert automatisch in diesem Browser.',
            'Velora saves automatically in this browser.',
          ]),
        issue ? 'alert' : 'fine',
      ),
    )
    const buttons = el('div', undefined, 'files-row')
    const out = this.button('export-save', ['Exportieren', 'Export'], () => {
      const s = this.a.save()
      if (s)
        download(
          new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
          `velora-${s.era}-${s.found.length}.json`,
        )
    })
    out.disabled = !save
    buttons.append(
      out,
      this.button('import-save', ['Importieren', 'Import'], () => this.file.click()),
    )
    const error = el('p', undefined, 'alert')
    error.hidden = true
    error.id = 'file-status'
    error.setAttribute('role', 'alert')
    wrap.append(buttons, error)
    this.content.append(wrap)
  }
  open(which: Card, s?: Session, from?: Card) {
    ++this.importVersion
    const host = this.content,
      str = (v: Text) => t(this.opts.lang, v)
    this.current = which
    this.previous = from
    this.s = s
    this.dialog.dataset.page = which
    line(by('heading'), str(headings[which]))
    host.replaceChildren()
    const actions = el('div', undefined, 'choices')
    if (which === 'journal' && s) {
      drawAtlas(host, { ...s.state, yaw: s.yaw }, s.motion.p, this.opts.lang)
      if (has(s.state, 'together')) host.append(postcard(this.opts.lang))
    } else if (which === 'help') {
      help(host, this.opts)
      actions.append(this.button('done', ['Zurück', 'Back'], () => this.back()))
    } else if (which === 'settings') {
      preferences(
        host,
        this.opts,
        (key) => {
          this.a.changed(key)
          if (key === 'lang') {
            this.open('settings', s, from)
            by('pref-lang').focus()
          }
        },
        !!s,
        this.a.rate,
      )
      if (!s) this.files()
      actions.append(this.button('done', ['Fertig', 'Done'], () => this.back(), 'gold'))
    } else if (which === 'pause' && s) {
      host.append(
        el(
          'p',
          `${str(labels[s.district])} · ${s.state.era}  /  ${s.state.found.length} ${str(['von', 'of'])} ${relics.length} ${str(['Erinnerungen', 'memories'])}`,
          'summary',
        ),
      )
      actions.append(
        this.button('resume', ['Weiterspielen', 'Resume'], () => this.back(), 'gold'),
        this.button('paused-journal', headings.journal, () => this.open('journal', s, which)),
        this.button('settings', headings.settings, () => this.open('settings', s, which)),
        this.button('help', headings.help, () => this.open('help', s, which)),
        this.button('return', ['Zurück in Sicherheit', 'Return to safety'], () => {
          s.recover()
          this.back()
        }),
        this.button('title', ['Hauptmenü', 'Main menu'], () => {
          this.close()
          this.a.returnHome()
        }),
      )
      host.append(actions)
      this.files()
    } else if (which === 'finish' && s) {
      host.append(
        postcard(this.opts.lang),
        el(
          'p',
          str([
            'Motte schließt die Augen. Neben ihr schnurrt Juri.',
            'Motte closes her eyes. Juri purrs beside her.',
          ]),
          'closing',
        ),
        el(
          'p',
          str([
            'Bleib auf einem ebenen Dach mit Platz für beide stehen. Wähle im Fotomodus „Zu zweit“.',
            'Stop on a flat roof with room for two. In Photo mode, choose “Both cats”.',
          ]),
        ),
      )
      host.append(
        el(
          'p',
          `${s.state.found.length} / ${relics.length} ${str(['Erinnerungen gefunden', 'memories found'])}`,
          'summary',
        ),
      )
      actions.append(
        this.button('explore', ['Weiter erkunden', 'Keep exploring'], () => this.back(), 'gold'),
        this.button('title', ['Hauptmenü', 'Main menu'], () => {
          this.close()
          this.a.returnHome()
        }),
      )
    } else if (which === 'restart' || which === 'replace') {
      const data = which === 'replace' ? this.retry : undefined
      if (data)
        host.append(
          el(
            'p',
            `${str(labels[districtAt(data.place)])} · ${data.era} · ${data.found.length} / ${relics.length} ${str(['Erinnerungen', 'memories'])}`,
            'summary',
          ),
        )
      host.append(
        el(
          'p',
          str([
            'Du ersetzt damit den Spielstand in diesem Browser.',
            'This will replace the saved game in this browser.',
          ]),
        ),
      )
      actions.append(
        this.button('cancel', ['Abbrechen', 'Cancel'], () => this.back()),
        this.button(
          'confirm',
          data ? ['Spielstand laden', 'Load game'] : ['Neu anfangen', 'Start over'],
          () => {
            this.close()
            this.a.play(data)
          },
          'gold',
        ),
      )
    }
    if (actions.childElementCount && !actions.isConnected && !host.contains(actions)) host.append(actions)
    if (!this.dialog.open) this.dialog.showModal()
    this.dialog.scrollTop = 0
    ;(host.querySelector<HTMLButtonElement>('.choices button') || by('close-panel')).focus({
      preventScroll: true,
    })
  }
}
