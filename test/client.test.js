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
    useRef: initial => ({ current: initial }),
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    createElement: (type, props, ...children) => ({ type, props, children: children.flat() }),
  }
  const context = {
    console,
    URL,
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
  const registrations = new Map()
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
        register: (config, component) => { registrations.set(config.name, { config, component }) },
      },
      modelDirectories: {
        directoryFor: () => ({ store: directory, load: async () => {} }),
      },
      remote: {
        session: {
          selectModel: async () => ({ ok: true, value: undefined }),
        },
      },
    }),
  }
  exported.apply(ctx)
  const registration = registrations.get('conversation.input.right')
  return { registration, registrations, exported, directory, Component: registration.component }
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

const balanceState = {
  phase: 'ready',
  provider: 'deepseek-official',
  data: {
    ok: true,
    provider: 'deepseek-official',
    kind: 'balance',
    displayName: 'DeepSeek',
    source: 'api-key',
    fetchedAt: '2026-12-13T00:00:00.000Z',
    isAvailable: true,
    balances: [
      { currency: 'CNY', total: 88.5, granted: 8.5, toppedUp: 80 },
    ],
  },
}

const accountBalanceState = {
  ...balanceState,
  provider: 'deepseek-account',
  data: {
    ...balanceState.data,
    provider: 'deepseek-account',
    displayName: 'DeepSeek 账号',
    source: 'account',
  },
}

const customState = {
  phase: 'ready',
  provider: 'zijian',
  data: {
    ok: true,
    provider: 'zijian',
    kind: 'sub2api',
    channel: 'sub2api',
    brand: 'codex',
    displayName: 'codex',
    source: 'sub2api',
    endpoint: 'https://zzjgpt.cc/v1/usage',
    fetchedAt: '2026-12-13T00:00:00.000Z',
    short: '5h 80%',
    tone: 'good',
    balances: [{ currency: 'USD', total: 40, limit: 50, used: 10 }],
    windows: [{ key: '5h', label: '5h', percentRemaining: 80, resetsAt: '2026-12-13T05:30:00.000Z' }],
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
  assert.equal(h.registration.config.id, 'channel-balance')
  assert.deepEqual([...h.exported.inject], ['slots', 'modelDirectories', 'remote', 'remote.session'])
  assert.equal(typeof h.exported.__test.formatRelativeReset, 'function')
  assert.ok(h.registrations.get('conversation.input.model.label'))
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
  const popover = findByClass(rendered, 'dsh-cb-popover')
  assert.ok(popover, 'popover should render on hover')
  const text = textOf(popover)
  assert.match(text, /OpenCode Go/)
  assert.match(text, /5 小时 30 分钟后重置/)
  assert.match(text, /2 天 4 小时后重置/)
  assert.match(text, /点击徽标刷新/)
})

test('renders a Sub2API custom channel badge', () => {
  const h = createHarness({
    currentProvider: 'zijian',
    state: customState,
    initialStates: [customState, false, false, now],
  })
  const rendered = render(h, 'zijian')
  assert.equal(rendered.type, 'div')
  assert.equal(rendered.props['data-provider-usage'], 'custom')
  assert.equal(rendered.props['data-provider-id'], 'zijian')
  assert.match(textOf(rendered), /codex/)
  assert.match(textOf(rendered), /5h 80%/)
})

test('switches the badge view when a custom provider is pending', () => {
  const h = createHarness({
    currentProvider: 'opencode-go',
    pendingProvider: 'grok-pojia',
    state: customState,
    initialStates: [customState, false, false, now],
  })
  const rendered = render(h, 'opencode-go')
  assert.equal(rendered.type, 'div')
  assert.equal(rendered.props['data-provider-usage'], 'custom')
  assert.equal(rendered.props['data-provider-id'], 'grok-pojia')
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

test('renders DeepSeek balance when the selected provider is deepseek-official', () => {
  const h = createHarness({
    currentProvider: 'deepseek-official',
    state: balanceState,
    initialStates: [balanceState, false, false, now],
  })
  const rendered = render(h, 'deepseek-official')
  assert.equal(rendered.type, 'div')
  assert.equal(rendered.props['data-provider-usage'], 'deepseek-official')
  assert.equal(rendered.props['data-tone'], 'good')
  const text = textOf(rendered)
  assert.match(text, /DeepSeek/)
  assert.match(text, /余额/)
  assert.match(text, /88\.50/)
  assert.doesNotMatch(text, /5h/)
  const button = findByType(rendered, 'button')
  assert.match(button.props['aria-label'], /无周期重置/)
})

test('DeepSeek popover shows available, topped-up, and granted balances', () => {
  const h = createHarness({
    currentProvider: 'deepseek-account',
    state: accountBalanceState,
    initialStates: [accountBalanceState, true, false, now],
  })
  const rendered = render(h, 'deepseek-account')
  const popover = findByClass(rendered, 'dsh-cb-popover')
  assert.ok(popover, 'popover should render on hover')
  const text = textOf(popover)
  assert.match(text, /DeepSeek 账号 余额/)
  assert.match(text, /CNY 可用余额/)
  assert.match(text, /充值/)
  assert.match(text, /赠送/)
  assert.match(text, /余额制，无周期性重置/)
  assert.match(text, /每 5 分钟自动刷新/)
  assert.match(text, /点击徽标刷新/)
})

test('recognizes both supported DeepSeek provider ids and ignores unrelated providers', () => {
  const h = createHarness({ currentProvider: 'deepseek-official', state: balanceState })
  const kind = h.exported.__test.providerUsageKind
  assert.equal(kind('deepseek-official'), 'deepseek-official')
  assert.equal(kind('deepseek-account'), 'deepseek-account')
  assert.equal(kind('pi-ai/opencode-go'), 'opencode-go')
  assert.equal(kind('zijian'), 'custom')
  assert.equal(kind(''), undefined)
})

test('maps balance levels and formats money without leaking provider strings', () => {
  const h = createHarness({ currentProvider: 'deepseek-official', state: balanceState })
  assert.equal(h.exported.__test.toneForBalance(0, 'CNY'), 'danger')
  assert.equal(h.exported.__test.toneForBalance(5, 'CNY'), 'warn')
  assert.equal(h.exported.__test.toneForBalance(20, 'CNY'), 'good')
  assert.equal(h.exported.__test.toneForBalance(undefined, 'CNY'), 'muted')
  assert.equal(h.exported.__test.formatMoney(88.5, 'CNY').replace(/\s/g, ''), '¥88.50')
  assert.equal(h.exported.__test.overallTone(balanceState, 'deepseek-official'), 'good')
})

test('custom Sub2API popover shows balances, windows, path memory, and source', () => {
  const h = createHarness({
    currentProvider: 'zijian',
    state: customState,
    initialStates: [customState, true, false, now],
  })
  const rendered = render(h, 'zijian')
  const popover = findByClass(rendered, 'dsh-cb-popover')
  assert.ok(popover, 'popover should render on hover')
  const text = textOf(popover)
  assert.match(text, /codex/)
  assert.match(text, /USD 可用余额/)
  assert.match(text, /上限/)
  assert.match(text, /已用/)
  assert.match(text, /5 小时 30 分钟后重置/)
  assert.match(text, /Sub2API/)
  assert.match(text, /查询路径已记忆/)
  assert.match(text, /点击徽标刷新/)
})

test('recognizes custom providers and maps generic window labels', () => {
  const h = createHarness({ currentProvider: 'zijian', state: customState })
  const kind = h.exported.__test.providerUsageKind
  assert.equal(kind('zijian'), 'custom')
  assert.equal(h.exported.__test.requestProviderId('pi-ai/opencode-go'), 'opencode-go')
  assert.equal(h.exported.__test.windowLabel('day'), '日')
  assert.equal(h.exported.__test.windowLabel('week'), '周')
  assert.equal(h.exported.__test.windowLabel('month'), '月')
})


test('prefers high reasoning only for models that expose it', () => {
  const h = createHarness({ currentProvider: 'opencode-go', state: quotaState })
  const preferred = h.exported.__test.preferredReasoningEffort
  assert.equal(preferred({ reasoning: { efforts: [{ id: 'high' }, { id: 'max' }] } }), 'high')
  assert.equal(preferred({ reasoning: { efforts: [{ id: 'low' }, { id: 'medium' }] } }), undefined)
  assert.equal(preferred({}), undefined)
})


test('keeps model rows clean and resolves compact provider header hints', () => {
  const h = createHarness({ currentProvider: 'zijian', state: customState })
  const label = h.registrations.get('conversation.input.model.label')
  assert.ok(label)
  const row = label.component({
    provider: { id: 'zijian', name: 'codex' },
    model: { name: 'gpt-6-astra' },
    placement: 'option',
  })
  assert.equal(textOf(row).trim(), 'gpt-6-astra')
  assert.equal(row.props['data-dsh-cb-provider-id'], 'zijian')
  assert.equal(findByClass(row, 'dsh-cb-model-hint'), undefined)

  const providerHeaderHint = h.exported.__test.providerHeaderHint
  const customHint = providerHeaderHint({ status: 'ready', values: { zijian: { short: '$74.64', tone: 'good' } } }, 'zijian')
  assert.equal(customHint.text, '$74.64')
  assert.equal(customHint.tone, 'good')
  const goHint = providerHeaderHint({ status: 'ready', values: { 'opencode-go': { short: '本月 75%', tone: 'warn' } } }, 'opencode-go')
  assert.equal(goHint.text, '本月 75%')
  assert.equal(goHint.tone, 'warn')
  assert.equal(providerHeaderHint({ status: 'ready', values: {} }, 'zijian'), undefined)
  assert.equal(providerHeaderHint({ status: 'loading', values: { zijian: { short: '$74.64' } } }, 'zijian'), undefined)
  const pendingHint = providerHeaderHint({ status: 'ready', values: {}, pending: ['zijian'] }, 'zijian')
  assert.equal(pendingHint.text, '加载中…')
  assert.equal(pendingHint.tone, 'muted')
})

test('renders finite and unlimited NewAPI provider summaries', () => {
  const finite = {
    phase: 'ready',
    provider: 'newapi-test',
    data: {
      ok: true,
      provider: 'newapi-test',
      kind: 'newapi',
      channel: 'newapi',
      brand: 'newapi',
      displayName: 'newapi',
      source: 'newapi',
      endpoint: 'http://gateway.example:3000/v1/dashboard/billing/subscription',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      short: '$37.66',
      tone: 'good',
      unlimited: false,
      currency: 'USD',
      used: 12.34,
      remaining: 37.66,
      limit: 50,
      balances: [{ currency: 'USD', total: 37.66, limit: 50, used: 12.34 }],
    },
  }
  const h = createHarness({ currentProvider: 'newapi-test', state: finite, initialStates: [finite, true, false, now] })
  const rendered = render(h, 'newapi-test')
  const popover = findByClass(rendered, 'dsh-cb-popover')
  assert.ok(popover)
  const text = textOf(popover)
  assert.match(text, /newapi/)
  assert.match(text, /USD 可用余额/)
  assert.match(text, /上限/)
  assert.match(text, /已用/)
  assert.match(text, /NewAPI/)
  assert.match(text, /dashboard\/billing\/subscription/)

  const unlimited = {
    ...finite,
    data: {
      ...finite.data,
      short: '无限',
      tone: 'good',
      unlimited: true,
      used: 16194.95,
      balances: [{ currency: 'USD', total: 16194.95, label: '已用额度' }],
    },
  }
  const h2 = createHarness({ currentProvider: 'newapi-test', state: unlimited, initialStates: [unlimited, true, false, now] })
  const rendered2 = render(h2, 'newapi-test')
  const allText = textOf(rendered2)
  assert.match(allText, /额度/)
  assert.match(allText, /无限/)
  const popover2 = findByClass(rendered2, 'dsh-cb-popover')
  assert.ok(popover2)
  const text2 = textOf(popover2)
  assert.match(text2, /USD 已用额度/)
  assert.match(text2, /无限额度/)
  assert.match(text2, /NewAPI/)
})
