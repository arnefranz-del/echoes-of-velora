import { strict as assert } from 'node:assert'
import { createRequire } from 'node:module'
import test from 'node:test'
import { Session } from '../src/core/session'
import { fresh, type Save } from '../src/core/types'

// Exercise the menu's real file handler and its real confirmation buttons.
// Only the dialog tree, Vite constants and CSS loader need browser substitutes.
class ElementStub {
  children: ElementStub[] = []
  dataset: Record<string, string> = {}
  attributes = new Map<string, string>()
  constructor(readonly tag = 'div') {}
  open = false
  hidden = false
  id = ''
  files: File[] = []
  onchange?: () => Promise<void>
  onclick?: () => void

  get childElementCount() {
    return this.children.length
  }
  append(...nodes: (ElementStub | string)[]) {
    this.children.push(...nodes.filter((node) => typeof node !== 'string'))
  }
  replaceChildren(...nodes: ElementStub[]) {
    this.children = nodes
  }
  contains(node: ElementStub): boolean {
    return this.children.some((c) => c === node || c.contains(node))
  }
  find(id: string): ElementStub | undefined {
    if (this.id === id) return this
    for (const child of this.children) {
      const match = child.find(id)
      if (match) return match
    }
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
  }
  setAttribute(key: string, value: string) {
    this.attributes.set(key, value)
  }
  querySelectorAll(tag: string): ElementStub[] {
    return this.children.flatMap((child) =>
      child.tag === tag ? [child, ...child.querySelectorAll(tag)] : child.querySelectorAll(tag),
    )
  }
  querySelector() {
    return null
  }
  focus() {}
}

test('Only the most recent file selected in the same open menu may replace a journey', async (t) => {
  const require = createRequire(import.meta.url)
  const oldCSS = require.extensions['.css']
  require.extensions['.css'] = () => {}
  const content = new ElementStub(),
    file = new ElementStub()
  const nodes = new Map([
    ['menu-content', content],
    ['import', file],
    ['panel', new ElementStub()],
    ['heading', new ElementStub()],
    ['close-panel', new ElementStub()],
  ])
  Object.assign(globalThis, {
    __VELORA__: { version: 'test' },
    document: {
      createElement: (tag: string) => new ElementStub(tag),
      getElementById: (id: string) => nodes.get(id) ?? content.find(id),
    },
  })
  t.after(() => {
    if (oldCSS) require.extensions['.css'] = oldCSS
    else delete require.extensions['.css']
    Reflect.deleteProperty(globalThis, 'document')
    Reflect.deleteProperty(globalThis, '__VELORA__')
  })
  const { Menu } = require('../src/ui/menu.ts') as typeof import('../src/ui/menu')
  const s = new Session(fresh(), () => {})
  const imported: (Save | undefined)[] = []
  const menu = new Menu({ lang: 'de' } as import('../src/core/storage').Options, {
    save: () => s.state,
    rate: () => undefined,
    play: (save) => imported.push(save),
    notice: () => undefined,
    resume() {},
    returnHome() {},
    changed() {},
  })
  function click(id: string) {
    const button = content.find(id)
    assert.ok(button?.onclick, 'Missing button ' + id)
    button.onclick()
  }
  function select(yaw: number, unreadable = false) {
    const selected = new File([JSON.stringify({ ...fresh(), yaw })], 'velora-1926-0.json')
    const text = selected.text.bind(selected)
    let release!: () => void
    const disk = new Promise<void>((resolve) => {
      release = resolve
    })
    selected.text = async () => {
      await disk
      if (unreadable) throw new DOMException('Cannot read this file', 'NotReadableError')
      return text()
    }
    file.files = [selected]
    const done = file.onchange!()
    return async () => {
      release()
      await done
    }
  }

  menu.open('pause', s)
  const abandoned = select(0.1)
  click('resume')
  menu.open('pause', s)
  click('help')
  const touch = content.querySelectorAll('button').find((button) => button.dataset.guide === 'touch')
  assert.ok(touch?.onclick)
  touch.onclick()
  await abandoned()
  assert.equal(menu.card, 'help')
  assert.ok(content.contains(touch))
  assert.equal(touch.attributes.get('aria-pressed'), 'true')
  click('done')

  const staleError = select(0.1, true)
  click('help')
  click('done')
  await staleError()
  assert.equal(content.find('file-status')?.hidden, true)

  const valid = select(0.1),
    unreadable = select(0.2, true)
  await valid()
  assert.equal(menu.card, 'pause')
  await unreadable()
  assert.equal(content.find('file-status')?.hidden, false)

  const first = select(0.2),
    second = select(0.3)
  await second()
  await first()
  assert.equal(menu.card, 'replace')
  click('cancel')
  assert.equal(menu.card, 'pause')
  assert.deepEqual(imported, [])

  const slow = select(0.4),
    latest = select(0.5)
  await latest()
  await slow()
  click('confirm')
  assert.deepEqual(imported, [{ ...fresh(), yaw: 0.5 }])
})
