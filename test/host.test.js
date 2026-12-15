import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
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

test('auto-detects a NewAPI provider and remembers its subscription path', async () => {
  const originalFetch = globalThis.fetch
  const originalHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(path.join(os.tmpdir(), 'dsh-newapi-test-'))
  process.env.DSH_HOME = tempHome
  const jsonResponse = (value, status = 200) => new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json' },
  })
  const calls = []
  globalThis.fetch = async (url, init) => {
    const href = String(url)
    calls.push(href)
    assert.equal(init?.headers?.authorization, 'Bearer ephemeral-key')
    if (href === 'http://newapi.test/v1/dashboard/billing/subscription') {
      return jsonResponse({ object: 'billing_subscription', hard_limit_usd: 50, access_until: 0 })
    }
    if (href === 'http://newapi.test/v1/dashboard/billing/usage') {
      return jsonResponse({ object: 'list', total_usage: 1234.5 })
    }
    if (href === 'http://newapi.test/api/status') {
      return jsonResponse({ data: { quota_display_type: 'USD' } })
    }
    return jsonResponse({ error: { message: 'not found' } }, 404)
  }
  const routes = new Map()
  const cleanups = []
  const llm = {
    listProviders: () => [{ id: 'newapi-test' }],
    listConfigurableProviders: () => [{
      provider: 'newapi-test',
      displayName: 'newapi',
      settingsNs: 'llm-pi-ai',
      settingsPath: ['providers', 'newapi-test'],
    }],
  }
  const settings = {
    describe: () => [{
      ns: 'llm-pi-ai',
      value: {
        providers: {
          'newapi-test': {
            baseURL: 'http://newapi.test/v1',
            apiKeyEnv: 'NEWAPI_TEST_KEY',
            displayName: 'newapi',
          },
        },
      },
    }],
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
    get: name => name === 'llm' ? llm : name === 'settings' ? settings : name === 'profileContext' ? { name: 'test' } : undefined,
    credentials: {
      resolve: async ref => ref === 'NEWAPI_TEST_KEY' ? { value: 'ephemeral-key' } : undefined,
    },
  }
  try {
    apply(ctx)
    const route = routes.get('/api/dsh-channel-balance/provider')
    assert.ok(route)
    const response = await route.resource({
      url: 'http://localhost/api/dsh-channel-balance/provider?provider=newapi-test',
      signal: new AbortController().signal,
    })
    const body = await response.json()
    assert.equal(body.ok, true)
    assert.equal(body.kind, 'newapi')
    assert.equal(body.channel, 'newapi')
    assert.equal(body.unlimited, false)
    assert.equal(body.displayName, 'newapi')
    assert.equal(body.endpoint, 'http://newapi.test/v1/dashboard/billing/subscription')
    assert.equal(body.used, 12.345)
    assert.equal(body.remaining, 37.655)
    assert.equal(body.currency, 'USD')
    assert.match(body.short, /^\$37\.6[56]$/)
    assert.ok(calls.includes('http://newapi.test/v1/dashboard/billing/usage'))
    assert.ok(calls.includes('http://newapi.test/api/status'))
    const remembered = JSON.parse(await readFile(
      path.join(tempHome, 'profiles', 'test', '.dsh-channel-balance', 'routes.json'),
      'utf8',
    ))
    assert.equal(remembered['newapi-test'], 'newapi:http://newapi.test/v1/dashboard/billing/subscription')
  } finally {
    globalThis.fetch = originalFetch
    for (const cleanup of cleanups) cleanup()
    if (originalHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = originalHome
    await rm(tempHome, { recursive: true, force: true })
  }
})

test('does not keep requesting a failed provider during the cooldown', async () => {
  const originalFetch = globalThis.fetch
  let fetchCalls = 0
  globalThis.fetch = async () => {
    fetchCalls += 1
    return new Response(JSON.stringify({ error: { message: 'Invalid token' } }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    })
  }
  const routes = new Map()
  const cleanups = []
  const llm = {
    listProviders: () => [{ id: 'failing-test' }],
    listConfigurableProviders: () => [{
      provider: 'failing-test',
      displayName: 'failing',
      settingsNs: 'llm-pi-ai',
      settingsPath: ['providers', 'failing-test'],
    }],
  }
  const settings = {
    describe: () => [{
      ns: 'llm-pi-ai',
      value: {
        providers: {
          'failing-test': {
            baseURL: 'http://failing.test/v1',
            apiKeyEnv: 'FAILING_TEST_KEY',
            displayName: 'failing',
          },
        },
      },
    }],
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
    get: name => name === 'llm' ? llm : name === 'settings' ? settings : name === 'profileContext' ? { name: 'test' } : undefined,
    credentials: {
      resolve: async () => ({ value: 'ephemeral-key' }),
    },
  }
  try {
    apply(ctx)
    const route = routes.get('/api/dsh-channel-balance/summaries')
    const first = await route.resource({})
    const firstBody = await first.json()
    assert.deepEqual([...firstBody.pending], ['failing-test'])
    await new Promise(resolve => setTimeout(resolve, 40))
    const callsAfterFailure = fetchCalls
    assert.ok(callsAfterFailure > 0)

    const second = await route.resource({})
    const secondBody = await second.json()
    assert.equal(secondBody.pending.length, 0)
    assert.equal(secondBody.summaries['failing-test'].short, '读取失败')
    assert.equal(fetchCalls, callsAfterFailure, 'failed provider must not be re-requested in cooldown')
  } finally {
    globalThis.fetch = originalFetch
    for (const cleanup of cleanups) cleanup()
  }
})

test('stops auto-retrying a provider whose probe throws', async () => {
  let resolveCalls = 0
  const routes = new Map()
  const cleanups = []
  const llm = {
    listProviders: () => [{ id: 'throwing-test' }],
    listConfigurableProviders: () => [{
      provider: 'throwing-test',
      displayName: 'throwing',
      settingsNs: 'llm-pi-ai',
      settingsPath: ['providers', 'throwing-test'],
    }],
  }
  const settings = {
    describe: () => [{
      ns: 'llm-pi-ai',
      value: {
        providers: {
          'throwing-test': {
            baseURL: 'http://throwing.test/v1',
            apiKeyEnv: 'THROWING_TEST_KEY',
            displayName: 'throwing',
          },
        },
      },
    }],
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
    get: name => name === 'llm' ? llm : name === 'settings' ? settings : name === 'profileContext' ? { name: 'test' } : undefined,
    credentials: {
      resolve: async () => {
        resolveCalls += 1
        throw new Error('credential backend unavailable')
      },
    },
  }
  try {
    apply(ctx)
    const route = routes.get('/api/dsh-channel-balance/summaries')
    const first = await route.resource({})
    const firstBody = await first.json()
    assert.deepEqual([...firstBody.pending], ['throwing-test'])
    await new Promise(resolve => setTimeout(resolve, 40))
    assert.equal(resolveCalls, 1)

    const second = await route.resource({})
    const secondBody = await second.json()
    assert.equal(secondBody.pending.length, 0)
    assert.equal(secondBody.summaries['throwing-test'].short, '读取失败')
    assert.equal(resolveCalls, 1, 'thrown probe failure must also enter cooldown')
  } finally {
    for (const cleanup of cleanups) cleanup()
  }
})
