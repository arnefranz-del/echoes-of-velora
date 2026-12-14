import { version, commit } from './build'
import { Soundscape } from './audio'
import { Session, chaseDistance } from './core/session'
import { JournalStore, readOptions, writeOptions, slot, type Problem, type Options } from './core/storage'
import { fresh, clamp, t, inside, dist, type Save, type Text } from './core/types'
import { closestStation } from './world/plan'
import { Controls, type Command } from './ui/input'
import { Follow } from './ui/follow'
import { by, el, line, tell, translate, download, warning } from './ui/dom'
import { Menu } from './ui/menu'
import { HUD } from './ui/hud'
import { PhotoTools } from './ui/photo'
import type { View } from './render/view'
import { setupGreeting } from './ui/greeting'
import { PlayRate } from './render/budget'

type Mode = 'home' | 'loading' | 'play' | 'photo' | 'pause' | 'end' | 'failed'
const opts = readOptions()
const str = (text: Text) => t(opts.lang, text)
const store = new JournalStore()
const hud = new HUD()
const audio = new Soundscape()
const canvas = by<HTMLCanvasElement>('city')
const controls = new Controls(canvas, by('touch'), handle)
const follow = new Follow()
const rate = new PlayRate()
const progress = by<HTMLProgressElement>('progress')
const photos = new PhotoTools(canvas)
const menu = new Menu(opts, {
  changed: apply,
  rate: () => rate.fps,
  returnHome: home,
  resume,
  play: (save) => void begin(save ?? fresh(), true, !save),
  notice: () => issue,
  save: () => game?.state ?? saved,
})
let view: View | undefined
let mode: Mode = 'home'
let game: Session | undefined
let saved: Save | undefined
let pending: 'save' | 'replace' | undefined
let issue: Problem | undefined
let frameToken = 0,
  previous = 0,
  total = 0

let hiddenUI = false,
  shutter = false,
  stopped = false,
  cleanView = false
let pauseFrom: Mode = 'play'

function apply(key?: keyof Options) {
  controls.sensitivity = opts.sensitivity
  controls.invertY = opts.invertY
  if (mode === 'play' || mode === 'photo') controls.mode(mode, opts.touch)
  audio.settings(opts)
  if (!key || key === 'lang') {
    translate(opts.lang)
    if (key) {
      const url = new URL(location.href)
      url.searchParams.set('lang', opts.lang)
      history.replaceState(null, '', url)
    }
    tell(by('save-alert'), warning(opts.lang, issue))
  }
  if (key === 'quality') {
    rate.reset()
    view?.qualityLevel(opts.quality)
    redrawPause()
  }
  by('focus-label').hidden = opts.quality === 'low' || view?.cinematic === false
  if (key) writeOptions(opts)
}
function changeMode(next: Mode) {
  mode = next
  if (next === 'play' || next === 'home') rate.reset()
  follow.reset()
  const on = next === 'play' || next === 'photo' || next === 'end'
  controls.mode(next === 'play' || next === 'photo' ? next : 'off', opts.touch)
  if (!on) {
    cancelAnimationFrame(frameToken)
    frameToken = 0
  }
  previous = 0
  by('titles').hidden = next !== 'home'
  by('loading').hidden = next !== 'loading' && next !== 'failed'
  by('camera-tools').hidden = next !== 'photo' || hiddenUI
  by('reveal').hidden = next !== 'photo' || !hiddenUI
  if (next !== 'play') hud.clear()
  if (next !== 'play' && next !== 'photo') cleanView = false
  if (next !== 'loading') audio.pause(!on || document.hidden)
  if (on && !document.hidden) {
    canvas.focus({ preventScroll: true })
    request()
  }
}
function home() {
  // Keep the latest playable copy and the store's original conflict check
  // together. Rereading a stale slot here would discard an unsaved journey.
  if (game) game.persist()
  else if (!pending) {
    const latest = store.load()
    issue = latest.issue
    if (issue !== 'disabled') saved = latest.save
  }
  game = undefined
  photos.leave()
  hiddenUI = false
  by('continue').hidden = !saved
  by('start').className = saved ? 'soft' : 'gold'
  apply()
  changeMode('home')
  if (document.activeElement !== document.body) by(saved ? 'continue' : 'start').focus()
}
function save(replace = false) {
  if (!game) return
  const prev = issue,
    overwrite = replace || pending === 'replace'
  issue = store.write(game.state, overwrite)
  if (!issue || issue === 'disabled' || issue === 'changed') {
    saved = structuredClone(game.state)
    pending = issue ? (overwrite ? 'replace' : 'save') : undefined
  }
  if (issue && prev !== issue) hud.message(warning(opts.lang, issue), 10)
}
function paused(card: 'pause' | 'journal' = 'pause') {
  if (!game || mode === 'pause' || mode === 'failed') return
  if (mode === 'photo') leavePhoto()
  pauseFrom = mode
  changeMode('pause')
  game.persist()
  menu.open(card, game)
}
function resume() {
  if (!game) return
  changeMode(pauseFrom === 'end' && game.finale !== undefined ? 'end' : 'play')
}
function finished() {
  if (!game || game.finale === undefined) return
  game.endScene()
  pauseFrom = 'play'
  changeMode('pause')
  menu.open('finish', game)
}
function fail(context = false) {
  if (mode === 'failed' || stopped) return
  if (game && mode !== 'loading') {
    photos.leave()
    game.persist()
  }
  menu.close()
  changeMode('failed')
  progress.hidden = true
  by('reload').hidden = by('leave-load').hidden = false
  line(
    by('load-status'),
    str(
      context
        ? ['Grafik unterbrochen', 'Graphics interrupted']
        : ['Velora konnte nicht geladen werden', 'Velora couldn’t load'],
    ),
  )
  const tip = str(
    context
      ? [
          'Velora braucht WebGL 2 mit Grafikbeschleunigung. Lade die Seite neu und wähle unter „Einstellungen“ die Grafikstufe „Sparsam“. Falls das nicht hilft, versuch es in einem anderen Browser.',
          'Velora needs WebGL 2 with graphics acceleration. Reload and select Low in Settings. If the problem persists, try a different browser.',
        ]
      : [
          'Prüfe deine Verbindung und lade die Seite neu. Aktiviere bei Grafikproblemen WebGL 2 und wähle unter „Einstellungen“ die Grafikstufe „Sparsam“.',
          'Check your connection and reload. For graphics issues, enable WebGL 2 and select Low in Settings.',
        ],
  )
  line(by('load-text'), tip + (issue ? ' ' + warning(opts.lang, issue) : ''))
  const reload = by('reload'),
    copy = saved
  if (pending && copy) {
    // Reloading would destroy the only current copy.
    const rescue = el('button', str(['Spielstand exportieren', 'Export saved game']), 'soft')
    rescue.id = 'rescue-save'
    rescue.type = 'button'
    rescue.onclick = () =>
      download(
        new Blob([JSON.stringify(copy, null, 2)], { type: 'application/json' }),
        `velora-${copy.era}-${copy.found.length}.json`,
      )
    const buttons = el('div', undefined, 'choices')
    reload.before(buttons)
    buttons.append(rescue, reload)
    by('loading').style.overflowY = 'auto'
    rescue.focus()
  } else reload.focus()
}
// A new drawing buffer starts empty. Prepare one still behind the menu so the
// first step after Resume doesn't have to wait for the new shaders and shadows.
function redrawPause() {
  if (mode !== 'pause' || !game || !view || document.hidden || stopped) return
  try {
    draw(game, view, 0)
  } catch (err) {
    console.warn('Velora rendering failed', err)
    fail(true)
  }
}
function resize() {
  rate.reset()
  if (innerWidth > 0 && innerHeight > 0 && view && mode !== 'loading') {
    view.resize()
    redrawPause()
  }
  menu.refreshDisplay()
}
async function begin(saveData: Save, replace: boolean, intro: boolean) {
  if (mode === 'loading' || mode === 'failed') return
  audio.pause(document.hidden)
  changeMode('loading')
  hiddenUI = false
  photos.leave()
  line(by('load-status'), str(['Die Stadt erwacht', 'The city wakes']))
  line(by('load-text'), str(['Himmel, Dächer und Fell werden geladen …', 'Loading skies, rooftops and fur…']))
  progress.value = 0.025
  try {
    if (!view) {
      const { View } = await import('./render/view')
      view = new View(canvas)
      await view.load(opts.quality, (n) => {
        progress.value = 0.03 + 0.9 * n
        if (n >= 0.9)
          line(
            by('load-text'),
            str(['Das erste Licht fällt in die Stadt …', 'First light falls on the city…']),
          )
      })
    }
    if (stopped || (mode as Mode) === 'failed') return
    if (canvas.getContext('webgl2')?.isContextLost()) {
      fail(true)
      return
    }
    view.qualityLevel(opts.quality)
    view.resize()
    by('focus-label').hidden = !view.cinematic
    view.prime(saveData)
    view.scent.paths.clear()
    view.rain.clear()
    view.actions.reset()
    game = new Session(structuredClone(saveData), (e) => {
      if (!game) return
      switch (e.kind) {
        case 'sound':
          audio.cue(e.cue, game.state.era, e.note)
          break
        case 'gesture':
          view?.actions.start(e.id)
          if (e.id === 'water') follow.gutter(game, opts)
          if (e.id === 'flowers' || e.id === 'tickets') follow.counter(game, opts)
          break
        case 'paw':
          view?.paw(game.state.era, game.motion.p, game.motion.angle)
          audio.step(e.surface, e.speed)
          break
        case 'save':
          save()
          break
        case 'refresh':
          view?.sync(game.state, game.plan)
          break
        case 'snap':
          follow.reset()
          view?.snap()
          break
        case 'finish':
          finished()
          break
      }
    })
    view.sync(game.state, game.plan)
    view.snap()
    if (intro) game.wake()
    draw(game, view, 0.001)
    progress.value = 1
    if (replace || pending) save(replace)
    changeMode('play')
    if (view.palettes.warnings.size)
      hud.message(
        str([
          'Einige Details fehlen. Prüfe die Verbindung und lade die Seite neu.',
          'Some details are missing. Check your connection and reload the page.',
        ]),
        9,
      )
    if (issue) hud.message(warning(opts.lang, issue), 9)
    if (document.hidden) paused()
  } catch (err) {
    console.warn('Velora could not start', err)
    const context = canvas.getContext('webgl2')
    fail(!context || context.isContextLost())
  }
}
function leavePhoto() {
  photos.leave()
  hiddenUI = false
  shutter = false
  changeMode('play')
}
function handle(command: Command) {
  if (!game || !view || mode === 'failed' || mode === 'pause' || mode === 'loading') return
  if (mode === 'end') return
  try {
    switch (command) {
      case 'pause':
        if (mode === 'photo') leavePhoto()
        else paused()
        break
      case 'journal':
        paused('journal')
        break
      case 'photo':
        if (mode === 'photo') {
          leavePhoto()
          break
        }
        if (game.shift || game.fall) break
        photos.enter(game, view)
        changeMode('photo')
        break
      case 'homeView':
        photos.center()
        follow.reset()
        game.yaw = 0
        game.pitch = 0.302
        game.zoom = chaseDistance
        view.snap()
        canvas.focus()
        break
      case 'hide':
        if (mode === 'play') {
          cleanView = !cleanView
          if (cleanView) hud.clear()
        } else {
          hiddenUI = !hiddenUI
          changeMode('photo')
        }
        break
      case 'capture':
        shutter = true
        canvas.focus()
        break
      default:
        if (mode === 'play') {
          hud.pressed(command, game.time)
          game.do(command)
          if (game.finale !== undefined) changeMode('end')
          canvas.focus({ preventScroll: true })
        }
    }
  } catch (err) {
    console.warn('Velora interaction failed', err)
    fail()
  }
}
function draw(s: Session, v: View, dt: number) {
  v.draw({
    p: s.motion.p,
    angle: s.motion.angle,
    pose: s.pose,
    yaw: s.yaw,
    pitch: s.pitch,
    zoom: s.zoom,
    dt,
    ...photos.frame(),
    motion: !opts.reduced,
    sniff: s.sniff,
    trail: opts.guide && mode === 'play' && !cleanView ? s.path : undefined,
    interest: s.interest,
    frameAction: opts.follow && follow.framing,
    yarn: s.yarn,
    spools: s.spools,
    mouse: s.mouse,
    flight: s.flight,
    counter: s.counter,
    answer: s.answer,
    crossing: s.shift / 0.91,
    finale: s.finale,
  })
  if ((mode === 'play' && !cleanView) || mode === 'end')
    hud.render(s, v, opts, controls.touched, controls.gamepad)
  if (shutter && mode === 'photo') {
    shutter = false
    const name = `Velora-${s.state.era}-${new Date().toISOString().replaceAll(':', '-')}.png`
    canvas.toBlob((data) => {
      if (data) download(data, name)
    }, 'image/png')
  }
  total++
}
function request() {
  if (!frameToken && !document.hidden && (mode === 'play' || mode === 'photo' || mode === 'end'))
    frameToken = requestAnimationFrame(loop)
}
function loop(now: number) {
  frameToken = 0
  const s = game,
    v = view
  if (!s || !v || document.hidden || stopped) return
  try {
    // A long rendering stall must not become a metre-long step on a beam.
    // Use the same time limit as the stick and keyboard orbit.
    const interval = previous ? now - previous : 0
    const dt = previous ? clamp(interval / 1000, 0, 0.1) : 1 / 60
    previous = now
    const phase = mode,
      input = controls.sample(dt)
    if (phase !== mode) return
    if (!s.shift) {
      s.yaw += input.yaw
      s.pitch = clamp(s.pitch + input.pitch, mode === 'photo' ? -0.43 : -0.12, 1.31)
      s.zoom = clamp(s.zoom + input.zoom, mode === 'photo' ? 0.77 : 1.55, mode === 'photo' ? 9 : 5.74)
    }
    if (mode !== 'photo') {
      const steering = follow.steer(s, input, dt, opts, controls.looking)
      s.advance(dt, input, opts.assist, steering)
      if (mode === 'play' && !cleanView && !controls.touched) hud.movement(input, s.time)
    }
    if (phase !== mode) return
    const p = s.motion.p
    const water = clamp(1 - Math.abs(p.z + 58) / 13, 0, 1)
    audio.update(dt, {
      era: s.state.era,
      district: s.district,
      indoor: inside(p),
      water: Math.max(water, 0.56 * clamp(1 - dist(p, closestStation(p)) / 5, 0, 1)),
      leaves: s.state.era === 2126 ? 0.84 : s.district === 1 ? 0.56 : 0.13,
    })
    draw(s, v, mode === 'photo' ? 0 : dt)
    if (mode === 'play' && phase === 'play') rate.frame(interval)
    request()
  } catch (err) {
    console.warn('Velora rendering failed', err)
    fail(true)
  }
}
function suspend() {
  if (mode === 'play' || mode === 'photo' || mode === 'end') paused()
  else audio.pause(true)
}
function start() {
  by('language').onclick = () => {
    opts.lang = opts.lang === 'de' ? 'en' : 'de'
    apply('lang')
  }
  by('start').onclick = () => {
    if (saved || issue === 'invalid' || issue === 'future') menu.open('restart')
    else void begin(fresh(), true, true)
  }
  by('continue').onclick = () => {
    if (saved) void begin(saved, false, false)
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-open]'))
    node.onclick = () => menu.open(node.dataset.open === 'settings' ? 'settings' : 'help')
  by('reload').onclick = () => location.reload()
  by('skip').onclick = finished
  for (const [id, command] of Object.entries({
    journal: 'journal',
    near: 'interact',
    pause: 'pause',
    photo: 'photo',
    'leave-camera': 'photo',
    hide: 'hide',
    reveal: 'hide',
    shutter: 'capture',
  } as const)) {
    by(id).onclick = () => handle(command)
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    fail(true)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
  })
  window.addEventListener('resize', resize)
  document.addEventListener('fullscreenchange', () => menu.refreshDisplay())
  window.addEventListener('pagehide', (e) => {
    suspend()
    if (!e.persisted) {
      stopped = true
      controls.dispose()
      audio.dispose()
      view?.dispose()
    }
  })
  let staleTitle = false
  function refreshTitle() {
    if (mode !== 'home' || pending) return
    if (menu.card) staleTitle = true
    else home()
  }
  by('panel').addEventListener('close', () => {
    if (staleTitle) {
      staleTitle = false
      refreshTitle()
    }
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refreshTitle()
  })
  window.addEventListener('storage', (e) => {
    if (e.key === null || e.key === slot || e.key === slot + '.previous') refreshTitle()
  })
  const unlock = () => {
    if (!document.hidden && (mode === 'play' || mode === 'photo') && audio.status === 'suspended')
      void audio.unlock()
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  home()
  setupGreeting(by('titles'), by('cover-scene'), opts)
}
// The browser walkthrough reads snapshots, never live references or setters.
Object.defineProperty(window, 'veloraStatus', {
  value: () => {
    const s = game,
      m = s?.motion
    return structuredClone({
      version,
      commit,
      mode,
      menu: menu.card,
      frames: total,
      options: opts,
      issue,
      time: s?.time,
      position: m?.p,
      angle: m?.angle,
      velocity: m ? [m.vx, m.vy, m.vz] : undefined,
      onGround: m?.ground,
      longJump: m?.stretching,
      balance: m?.balance,
      pose: s?.action,
      yaw: s?.yaw,
      pitch: s?.pitch,
      zoom: s?.zoom,
      selected: s?.selected?.id,
      yarn: s && { x: s.yarn.x, z: s.yarn.z },
      mouse: s && { x: s.mouse.x, z: s.mouse.z, running: s.mouse.running },
      flight: s?.flight?.id,
      counter: s?.counter && {
        stall: s.counter.stall,
        age: s.counter.age,
        landing: s.counter.landing,
        swat: s.counter.swat,
      },
      spools: s?.spools.map(({ x, y, z, shelved }) => ({ x, y, z, shelved })),
      goal: s?.guide[0],
      shift: s?.shift,
      fall: s?.fall,
      sniff: s?.sniff,
      answer: s?.answer,
      finale: s?.finale,
      district: s?.district,
      save: s?.state,
      audio: audio.status,
      metrics: view?.metrics(),
      warnings: view ? [...view.palettes.warnings] : [],
      touch: controls.touched,
    })
  },
})
start()
