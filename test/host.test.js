import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../lib/index.js'

test('summary route returns pending immediately and fills from a background probe', async () => {
  const originalFetch = globalThis.fetch
  let resolveFetch
  let fetchCalls = 0
  globalThis.fetch = () => {
    fetchCalls += 1
    return new Promise(resolve => { resolveFetch = resolve })
  }
  const routes = new Map()
  const cleanups = []
  const llm = {
    listProviders: () => [{ id: 'opencode-go' }],
    listConfigurableProviders: () => [],
  }
  const ctx = {
    effect: fn => {
      const result = fn()
      if (typeof result === 'function') cleanups.push(result)
      return result
    },
    webServer: {
      register: config => {
        routes.set(config.path, config)
        return () => {}
      },
    },
    get: name => name === 'llm' ? llm : undefined,
    credentials: {
      resolve: async ref => ref === 'OPENCODE_GO_API_KEY' ? { value: 'test-key' } : undefined,
    },
  }
  try {
    apply(ctx)
    const route = routes.get('/api/dsh-channel-balance/summaries')
    assert.ok(route)

    const started = Date.now()
    const first = await route.resource({})
    const firstBody = await first.json()
    assert.ok(Date.now() - started < 500, 'summary route must not wait for probes')
    assert.equal(firstBody.ok, true)
    assert.deepEqual([...firstBody.pending], ['opencode-go'])
    assert.equal(firstBody.summaries['opencode-go'], undefined)

    resolveFetch(new Response(JSON.stringify({
      usage: {
        rolling: { percent: 5 },
        weekly: { percent: 25 },
        monthly: { percent: 12 },
      },
    }), { status: 200, headers: { 'content-type': 'application/json' } }))
    await new Promise(resolve => setTimeout(resolve, 20))

    const second = await route.resource({})
    const secondBody = await second.json()
    assert.equal(secondBody.pending.length, 0)
    assert.match(secondBody.summaries['opencode-go'].short, /75%/)
    assert.equal(secondBody.summaries['opencode-go'].tone, 'good')
    assert.equal(fetchCalls, 1)
  } finally {
    globalThis.fetch = originalFetch
    for (const cleanup of cleanups) cleanup()
  }
})
