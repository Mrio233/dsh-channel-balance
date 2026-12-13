import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')

function createHarness({ currentProvider, pendingProvider, state, initialStates = [] }) {
  let exported
  let stateIndex = 0
  const ReactMock = {
    useState: initial => {
      const value = stateIndex < initialStates.length
        ? initialStates[stateIndex]
        : typeof initial === 'function' ? initial() : initial
      stateIndex += 1
      return [value, () => {}]
    },
    useEffect: () => {},
    useCallback: fn => fn,
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    createElement: (type, props, ...children) => ({ type, props, children: children.flat() }),
  }
  const context = {
    console,
    window: {
      __ModuleLoader__: {
        load: ({ factory }) => {
          exported = factory(name => {
            if (name === 'react') return ReactMock
            throw new Error(`Unexpected require: ${name}`)
          })
        },
      },
    },
  }
  vm.runInNewContext(source, context)
  let registration
  const directory = {
    subscribe: () => () => {},
    getSnapshot: () => ({
      current: currentProvider ? { provider: currentProvider } : null,
      pending: pendingProvider ? { provider: pendingProvider } : null,
    }),
  }
  const ctx = {
    inject: (_services, callback) => callback({
      slots: {
        inject: (_name, make) => make(),
        register: (config, component) => { registration = { config, component } },
      },
      modelDirectories: {
        directoryFor: () => ({ store: directory, load: async () => {} }),
      },
    }),
  }
  exported.apply(ctx)
  return { registration, exported, directory, Component: registration.component }
}

const now = Date.parse('2026-12-13T00:00:00.000Z')
const quotaState = {
  phase: 'ready',
  data: {
    ok: true,
    fetchedAt: '2026-12-13T00:00:00.000Z',
    windows: [
      { key: '5h', label: '5小时', percentUsed: 5, percentRemaining: 95, resetsAt: '2026-12-13T05:30:00.000Z' },
      { key: 'week', label: '本周', percentUsed: 25, percentRemaining: 75, resetsAt: '2026-12-15T04:00:00.000Z' },
      { key: 'month', label: '本月', percentUsed: 12, percentRemaining: 88, resetsAt: '2027-01-09T09:25:04.000Z' },
    ],
  },
}

function textOf(node) {
  if (node === null || node === undefined || node === false) return ''
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  if (typeof node !== 'object') return String(node)
  if (typeof node.type === 'function') return textOf(node.type(node.props))
  return (node.children || []).map(textOf).join(' ')
}

function findByType(node, type) {
  if (!node || typeof node !== 'object') return undefined
  if (node.type === type) return node
  for (const child of node.children || []) {
    const found = findByType(child, type)
    if (found) return found
  }
  return undefined
}

function findByClass(node, className) {
  if (!node || typeof node !== 'object') return undefined
  if (typeof node.props?.className === 'string' && node.props.className.split(/\s+/).includes(className)) return node
  for (const child of node.children || []) {
    const found = findByClass(child, className)
    if (found) return found
  }
  return undefined
}

function render(h, projectionProvider, overrides = {}) {
  const injected = h.registration.config.inject('session-1')
  return h.Component({ ...injected, useProjection: () => projectionProvider, ...overrides })
}

test('registers the expected host and client injection surface', () => {
  const h = createHarness({ currentProvider: 'opencode-go', state: quotaState })
  assert.equal(h.registration.config.name, 'conversation.input.right')
  assert.equal(h.registration.config.id, 'opencode-go-usage')
  assert.deepEqual([...h.exported.inject], ['slots', 'modelDirectories'])
  assert.equal(typeof h.exported.__test.formatRelativeReset, 'function')
})

test('renders a compact status-colored badge with remaining quota', () => {
  const h = createHarness({
    currentProvider: 'opencode-go',
    state: quotaState,
    initialStates: [quotaState, false, false, now],
  })
  const rendered = render(h, 'opencode-go')
  assert.equal(rendered.type, 'div')
  assert.equal(rendered.props['data-tone'], 'good')
  const text = textOf(rendered)
  assert.match(text, /Go/)
  assert.match(text, /5h/)
  assert.match(text, /95%/)
  assert.match(text, /周/)
  assert.match(text, /75%/)
  assert.match(text, /月/)
  assert.match(text, /88%/)
  const button = findByType(rendered, 'button')
  assert.equal(button.props.title, undefined)
  assert.match(button.props['aria-label'], /2 天 4 小时后重置/)
})

test('hover renders the custom popover with relative reset countdowns', () => {
  const h = createHarness({
    currentProvider: 'opencode-go',
    state: quotaState,
    initialStates: [quotaState, true, false, now],
  })
  const rendered = render(h, 'opencode-go')
  const popover = findByClass(rendered, 'dsh-ocg-popover')
  assert.ok(popover, 'popover should render on hover')
  const text = textOf(popover)
  assert.match(text, /OpenCode Go/)
  assert.match(text, /5 小时 30 分钟后重置/)
  assert.match(text, /2 天 4 小时后重置/)
  assert.match(text, /点击徽标刷新/)
})

test('renders nothing for another provider', () => {
  const h = createHarness({ currentProvider: 'zijian', state: quotaState })
  assert.equal(render(h, 'zijian'), null)
})

test('hides immediately while a switch away from Go is pending', () => {
  const h = createHarness({
    currentProvider: 'opencode-go',
    pendingProvider: 'grok-pojia',
    state: quotaState,
  })
  assert.equal(render(h, 'opencode-go'), null)
})

test('recognizes prefixed Go provider ids and projection fallback', () => {
  const h = createHarness({ currentProvider: null, state: quotaState })
  const rendered = render(h, 'pi-ai/opencode-go', {
    directory: undefined,
    loadDirectory: () => {},
  })
  assert.equal(rendered.type, 'div')
})

test('formats relative reset countdowns for days, hours, and imminent resets', () => {
  const h = createHarness({ currentProvider: 'opencode-go', state: quotaState })
  const format = h.exported.__test.formatRelativeReset
  assert.equal(format('2026-12-15T04:30:00.000Z', now), '2 天 4 小时后重置')
  assert.equal(format('2026-12-13T05:30:00.000Z', now), '5 小时 30 分钟后重置')
  assert.equal(format('2026-12-13T00:30:00.000Z', now), '30 分钟后重置')
  assert.equal(format('2026-12-12T23:59:00.000Z', now), '即将重置')
})

test('maps remaining quota to visual status tones', () => {
  const h = createHarness({ currentProvider: 'opencode-go', state: quotaState })
  assert.equal(h.exported.__test.toneFor(75), 'good')
  assert.equal(h.exported.__test.toneFor(30), 'warn')
  assert.equal(h.exported.__test.toneFor(10), 'danger')
  assert.equal(h.exported.__test.toneFor(undefined), 'muted')
})

