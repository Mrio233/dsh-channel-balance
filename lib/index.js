/**
 * Host half of the DSH channel balance plugin.
 * Resolves provider credentials, detects generic Sub2API gateways, and exposes
 * only normalized usage snapshots to the authenticated same-origin client.
 * @module dsh-channel-balance
 */
/* @license MIT */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { buildCandidateEndpoints, parseSub2ApiUsage, summarizeUsage } from './channels.js'
import { buildNewApiCandidateEndpoints, isNewApiSubscription, newApiCompanionUrls, normalizeNewApiUsage } from './newapi.js'
import { normalizeDeepSeekAccountBalance, parseDeepSeekBalance } from './deepseek.js'
import { parseUsage } from './usage.js'

export const name = 'channel-balance'
export const inject = ['webServer', 'credentials']

const OPENCODE_USAGE_URL = 'https://opencode.ai/zen/go/v1/usage'
const DEEPSEEK_BALANCE_URL = 'https://api.deepseek.com/user/balance'
const OPENCODE_CREDENTIAL_REF = 'OPENCODE_GO_API_KEY'
const DEEPSEEK_CREDENTIAL_REF = 'DEEPSEEK_API_KEY'
const BUILTIN_PROVIDERS = new Set(['opencode-go', 'deepseek-official', 'deepseek-account'])
const CACHE_TTL_MS = 5 * 60_000
const CANDIDATE_TIMEOUT_MS = 15_000
const SUMMARY_PROBE_TIMEOUT_MS = 30_000
const SUMMARY_RETRY_MS = 5 * 60_000
const WARM_INTERVAL_MS = 60_000

const resultCache = new Map()
const inflight = new Map()
const summaryCache = new Map()
let routeCachePromise

/** JSON response with no-store semantics and no credentials. */
function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

/** Build a normalized failure payload for the client. */
function failure(provider, kind, code, message, extra = {}) {
  return {
    ok: false,
    provider,
    kind,
    error: code,
    message,
    short: code === 'credential_missing' || code === 'channel_unconfigured' || code === 'invalid_base_url' ? '未配置' : '读取失败',
    tone: 'danger',
    ...extra,
  }
}

/** Read a successful response from the five-minute cache. */
function cached(provider) {
  const entry = resultCache.get(provider)
  if (entry !== undefined && Date.now() - entry.at < CACHE_TTL_MS) return entry.payload
  return undefined
}

/** Cache a successful response and attach its compact model-picker summary. */
function remember(provider, payload) {
  const summary = summarizeUsage(payload)
  const next = { ...payload, short: summary.short, tone: summary.tone }
  resultCache.set(provider, { at: Date.now(), payload: next })
  return next
}

/** Remember the latest summary (success or failure) for one provider. */
function rememberSummary(provider, payload) {
  summaryCache.set(provider, {
    summary: summarizePayload(provider, payload),
    ok: payload?.ok === true,
    at: Date.now(),
  })
}

/** Build the compact model-picker summary shared by background and route callers. */
function summarizePayload(provider, payload) {
  const ok = payload?.ok === true
  const short = ok ? payload.short ?? '' : payload.short ?? '读取失败'
  return {
    displayName: payload?.displayName ?? provider,
    short,
    tone: ok ? payload.tone ?? 'muted' : 'danger',
    status: ok ? (payload.isValid === false ? '不可用' : '可用') : short,
    error: ok ? undefined : payload?.error,
  }
}

/** Read an upstream error message without exposing the raw body. */
function upstreamMessage(body, status) {
  if (typeof body?.error?.message === 'string') return body.error.message.slice(0, 300)
  if (typeof body?.message === 'string') return body.message.slice(0, 300)
  return `HTTP ${status}`
}

/** Return the DSH profile root used for remembering successful custom routes. */
function routeStatePath(ctx) {
  const home = process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh')
  const profile = ctx.get('profileContext')?.name ?? process.env.DSH_PROFILE ?? 'desktop'
  return path.join(home, 'profiles', profile, '.dsh-channel-balance', 'routes.json')
}

/** Load the provider -> successful endpoint map once per Host process. */
async function loadRouteCache(ctx) {
  if (routeCachePromise !== undefined) return routeCachePromise
  routeCachePromise = (async () => {
    const routes = new Map()
    try {
      const raw = JSON.parse(await readFile(routeStatePath(ctx), 'utf8'))
      if (raw !== null && typeof raw === 'object') {
        for (const [provider, endpoint] of Object.entries(raw)) {
          if (typeof provider === 'string' && typeof endpoint === 'string') routes.set(provider, endpoint)
        }
      }
    } catch {
      // A missing or invalid cache only means the next probe starts from scratch.
    }
    return routes
  })()
  return routeCachePromise
}

/** Persist the route map atomically; failures never block a live query. */
async function saveRouteCache(ctx, routes) {
  try {
    const file = routeStatePath(ctx)
    await mkdir(path.dirname(file), { recursive: true })
    const temporary = `${file}.${process.pid}.tmp`
    await writeFile(temporary, JSON.stringify(Object.fromEntries(routes), null, 2) + '\n', 'utf8')
    await rename(temporary, file)
  } catch {
    // Route memory is an optimization, not a correctness requirement.
  }
}

/** Read a remembered endpoint for one provider. */
async function rememberedRoute(ctx, provider) {
  return (await loadRouteCache(ctx)).get(provider)
}

/** Store a successful endpoint for one provider. */
async function rememberRoute(ctx, provider, endpoint) {
  const routes = await loadRouteCache(ctx)
  if (routes.get(provider) === endpoint) return
  routes.set(provider, endpoint)
  await saveRouteCache(ctx, routes)
}

/** Forget a failed endpoint so the next request probes the full candidate list. */
async function forgetRoute(ctx, provider) {
  const routes = await loadRouteCache(ctx)
  if (!routes.delete(provider)) return
  await saveRouteCache(ctx, routes)
}

/** Find the configured profile for one provider through DSH settings. */
function configuredProfile(ctx, provider) {
  const llm = ctx.get('llm')
  const settings = ctx.get('settings')
  if (llm === undefined || settings === undefined) return undefined
  let namespaces
  try {
    namespaces = settings.describe({ redactSecrets: true })
  } catch {
    return undefined
  }
  let entry
  try {
    entry = llm.listConfigurableProviders().find(candidate => candidate.provider === provider)
  } catch {
    return undefined
  }
  if (entry === undefined) return undefined
  const namespace = namespaces.find(candidate => candidate.ns === entry.settingsNs)
  let profile = namespace?.value
  for (const key of entry.settingsPath) {
    profile = profile !== null && typeof profile === 'object' ? Reflect.get(profile, key) : undefined
  }
  if (profile === null || typeof profile !== 'object') profile = {}
  return {
    profile,
    entry,
    baseURL: typeof profile.baseURL === 'string' && profile.baseURL !== '' ? profile.baseURL : entry.defaultBaseURL,
    apiKeyEnv: typeof profile.apiKeyEnv === 'string' && profile.apiKeyEnv !== '' ? profile.apiKeyEnv : undefined,
    displayName: typeof profile.displayName === 'string' && profile.displayName !== ''
      ? profile.displayName
      : entry.displayName || provider,
  }
}

/** Return active provider ids in the current DSH model registry. */
function activeProviders(ctx) {
  const llm = ctx.get('llm')
  if (llm === undefined) return []
  try {
    return llm.listProviders().map(provider => provider.id)
  } catch {
    return []
  }
}

/** Return the supported provider ids that can actually be queried. */
function queryableProviders(ctx) {
  const active = activeProviders(ctx)
  const ids = new Set(active)
  if (ids.size === 0) {
    const llm = ctx.get('llm')
    try {
      for (const entry of llm?.listConfigurableProviders() ?? []) ids.add(entry.provider)
    } catch {
      // No model registry yet.
    }
  }
  return [...ids].filter(provider => {
    if (BUILTIN_PROVIDERS.has(provider)) return true
    const profile = configuredProfile(ctx, provider)
    return profile?.baseURL !== undefined && profile?.apiKeyEnv !== undefined
  })
}

/** Probe the OpenCode Go rolling quota endpoint. */
async function probeOpenCode(ctx, signal) {
  const provider = 'opencode-go'
  const credential = await ctx.credentials.resolve(OPENCODE_CREDENTIAL_REF)
  if (credential?.value === undefined || credential.value === '') {
    return failure(provider, 'windows', 'credential_missing', '未找到 OPENCODE_GO_API_KEY 凭据')
  }
  let response
  try {
    response = await fetch(OPENCODE_USAGE_URL, {
      method: 'GET',
      headers: { accept: 'application/json', authorization: `Bearer ${credential.value}` },
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    return failure(provider, 'windows', 'network_error', error instanceof Error ? error.message : String(error))
  }
  let body
  try {
    body = await response.json()
  } catch {
    return failure(provider, 'windows', 'invalid_response', `上游返回了非 JSON 响应（HTTP ${response.status}）`)
  }
  if (!response.ok) {
    return failure(provider, 'windows', 'upstream_error', upstreamMessage(body, response.status), { status: response.status })
  }
  const windows = parseUsage(body)
  if (windows === undefined) {
    return failure(provider, 'windows', 'unexpected_response', '上游响应中没有可识别的 usage.rolling/weekly/monthly 数据')
  }
  return {
    ok: true,
    provider,
    kind: 'windows',
    brand: 'Go',
    displayName: 'OpenCode Go',
    fetchedAt: new Date().toISOString(),
    windows,
  }
}

/** Probe the official DeepSeek balance endpoint with DEEPSEEK_API_KEY. */
async function probeDeepSeekApi(ctx, signal, provider) {
  const credential = await ctx.credentials.resolve(DEEPSEEK_CREDENTIAL_REF)
  if (credential?.value === undefined || credential.value === '') {
    return failure(provider, 'balance', 'credential_missing', '未找到 DEEPSEEK_API_KEY 凭据')
  }
  let response
  try {
    response = await fetch(DEEPSEEK_BALANCE_URL, {
      method: 'GET',
      headers: { accept: 'application/json', authorization: `Bearer ${credential.value}` },
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    return failure(provider, 'balance', 'network_error', error instanceof Error ? error.message : String(error))
  }
  let body
  try {
    body = await response.json()
  } catch {
    return failure(provider, 'balance', 'invalid_response', `上游返回了非 JSON 响应（HTTP ${response.status}）`)
  }
  if (!response.ok) {
    return failure(provider, 'balance', 'upstream_error', upstreamMessage(body, response.status), { status: response.status })
  }
  const parsed = parseDeepSeekBalance(body)
  if (parsed === undefined) {
    return failure(provider, 'balance', 'unexpected_response', '上游响应中没有可识别的 balance_infos 数据')
  }
  return {
    ok: true,
    provider,
    kind: 'balance',
    brand: 'DeepSeek',
    displayName: provider === 'deepseek-account' ? 'DeepSeek 账号' : 'DeepSeek',
    source: 'api-key',
    fetchedAt: new Date().toISOString(),
    isAvailable: parsed.isAvailable,
    balances: parsed.balances,
  }
}

/** Read the signed-in DSH DeepSeek account wallet when available. */
async function probeDeepSeekAccount(ctx, signal, provider) {
  const account = ctx.get('deepseekAccount')
  if (account === undefined || typeof account.getBalance !== 'function') return undefined
  try {
    const details = await account.getBalance({
      version: process.env.DSH_CLIENT_VERSION ?? '0.3.0-rc.1',
      locale: 'zh-CN',
      timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
    })
    const parsed = normalizeDeepSeekAccountBalance(details)
    if (parsed === undefined) return undefined
    return {
      ok: true,
      provider,
      kind: 'balance',
      brand: 'DeepSeek',
      displayName: 'DeepSeek 账号',
      source: 'account',
      fetchedAt: new Date().toISOString(),
      isAvailable: parsed.isAvailable,
      balances: parsed.balances,
    }
  } catch {
    return undefined
  }
}

/** Run one candidate endpoint and normalize a Sub2API response. */
async function trySub2ApiEndpoint(endpoint, credential, signal) {
  let response
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { accept: 'application/json', authorization: `Bearer ${credential}` },
      signal: AbortSignal.any([signal, AbortSignal.timeout(CANDIDATE_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (signal.aborted) throw error
    return { ok: false, error: 'network_error', message: error instanceof Error ? error.message : String(error) }
  }
  let body
  try {
    body = await response.json()
  } catch {
    return { ok: false, error: 'invalid_response', message: `上游返回了非 JSON 响应（HTTP ${response.status}）` }
  }
  const parsed = parseSub2ApiUsage(body)
  if (!response.ok) {
    return { ok: false, error: 'upstream_error', message: upstreamMessage(body, response.status), status: response.status }
  }
  if (parsed === undefined) {
    return { ok: false, error: 'unexpected_response', message: '响应不是可识别的 Sub2API usage 数据' }
  }
  return { ok: true, payload: parsed }
}

/** Fetch one JSON document for a NewAPI probe. */
async function fetchNewApiJson(url, credential, requestSignal, outerSignal) {
  let response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { accept: 'application/json', authorization: `Bearer ${credential}` },
      signal: requestSignal,
    })
  } catch (error) {
    if (outerSignal.aborted) throw error
    return { ok: false, error: 'network_error', message: error instanceof Error ? error.message : String(error) }
  }
  let body
  try {
    body = await response.json()
  } catch {
    return { ok: false, error: 'invalid_response', message: `上游返回了非 JSON 响应（HTTP ${response.status}）` }
  }
  if (!response.ok) {
    return { ok: false, error: 'upstream_error', message: upstreamMessage(body, response.status), status: response.status }
  }
  return { ok: true, body }
}

/** Probe NewAPI's OpenAI-compatible billing subscription and usage endpoints. */
async function tryNewApiEndpoint(endpoint, credential, signal) {
  const probeSignal = AbortSignal.any([signal, AbortSignal.timeout(CANDIDATE_TIMEOUT_MS)])
  const subscription = await fetchNewApiJson(endpoint, credential, probeSignal, signal)
  if (!subscription.ok) return subscription
  if (!isNewApiSubscription(subscription.body)) {
    return { ok: false, error: 'unexpected_response', message: '响应不是可识别的 NewAPI 额度数据' }
  }
  const urls = newApiCompanionUrls(endpoint)
  if (urls === undefined) {
    return { ok: false, error: 'unexpected_response', message: '无法从 NewAPI 订阅地址推导用量路径' }
  }
  const statusPromise = fetchNewApiJson(
    urls.status,
    credential,
    AbortSignal.any([signal, AbortSignal.timeout(4_000)]),
    signal,
  ).catch(() => undefined)
  const usage = await fetchNewApiJson(urls.usage, credential, probeSignal, signal)
  if (!usage.ok) return usage
  const status = await statusPromise
  const payload = normalizeNewApiUsage({
    provider: '',
    endpoint,
    subscription: subscription.body,
    usage: usage.body,
    status: status?.ok ? status.body : undefined,
  })
  if (payload === undefined) {
    return { ok: false, error: 'unexpected_response', message: '响应中没有可识别的 NewAPI 额度数据' }
  }
  return { ok: true, payload }
}

/** Serialize a probe candidate for routes.json (plain URLs remain Sub2API). */
function probeRouteKey(candidate) {
  return candidate.type === 'newapi' ? `newapi:${candidate.endpoint}` : candidate.endpoint
}

/** Parse a remembered route key back into a probe candidate. */
function candidateFromRouteKey(value) {
  if (typeof value !== 'string' || value === '') return undefined
  if (value.startsWith('newapi:')) return { type: 'newapi', endpoint: value.slice('newapi:'.length) }
  return { type: 'sub2api', endpoint: value }
}

/** Probe a custom gateway (Sub2API or NewAPI) and remember the successful path. */
async function probeCustom(ctx, signal, provider) {
  const profile = configuredProfile(ctx, provider)
  if (profile === undefined || profile.baseURL === undefined) {
    return failure(provider, 'balance', 'channel_unconfigured', `供应商 ${provider} 没有配置 baseURL`)
  }
  if (profile.apiKeyEnv === undefined) {
    return failure(provider, 'balance', 'credential_missing', `供应商 ${provider} 没有配置 apiKeyEnv`)
  }
  const credential = await ctx.credentials.resolve(profile.apiKeyEnv)
  if (credential?.value === undefined || credential.value === '') {
    return failure(provider, 'balance', 'credential_missing', `未找到 ${profile.apiKeyEnv} 凭据`)
  }
  const candidates = [
    ...buildCandidateEndpoints(profile.baseURL).map(endpoint => ({ type: 'sub2api', endpoint })),
    ...buildNewApiCandidateEndpoints(profile.baseURL).map(endpoint => ({ type: 'newapi', endpoint })),
  ]
  if (candidates.length === 0) {
    return failure(provider, 'balance', 'invalid_base_url', `供应商 ${provider} 的 baseURL 无效`)
  }
  const cachedKey = await rememberedRoute(ctx, provider)
  const cachedCandidate = candidateFromRouteKey(cachedKey)
  const ordered = cachedCandidate === undefined
    ? candidates
    : [cachedCandidate, ...candidates.filter(candidate => probeRouteKey(candidate) !== cachedKey)]
  const failures = []
  for (const candidate of ordered) {
    const key = probeRouteKey(candidate)
    const result = candidate.type === 'newapi'
      ? await tryNewApiEndpoint(candidate.endpoint, credential.value, signal)
      : await trySub2ApiEndpoint(candidate.endpoint, credential.value, signal)
    if (result.ok) {
      if (cachedKey !== key) await rememberRoute(ctx, provider, key)
      if (candidate.type === 'newapi') {
        return { ...result.payload, provider, brand: profile.displayName, displayName: profile.displayName }
      }
      return {
        ok: true,
        provider,
        kind: 'sub2api',
        brand: profile.displayName,
        displayName: profile.displayName,
        source: 'sub2api',
        endpoint: candidate.endpoint,
        fetchedAt: new Date().toISOString(),
        ...result.payload,
      }
    }
    if (cachedKey === key) await forgetRoute(ctx, provider)
    failures.push(result)
  }
  const authFailure = failures.find(item => item.status === 401 || item.status === 403)
  const finalFailure = authFailure ?? failures.find(item => item.error === 'network_error')
    ?? failures.find(item => item.error === 'unexpected_response') ?? failures.at(-1)
  return failure(provider, 'balance', finalFailure?.error ?? 'channel_unavailable',
    finalFailure?.message ?? '没有可用的余额/额度查询路径')
}

/** Resolve a provider snapshot, with DeepSeek account falling back to API key. */
async function probe(ctx, provider, signal) {
  if (provider === 'opencode-go') return probeOpenCode(ctx, signal)
  if (provider === 'deepseek-official') return probeDeepSeekApi(ctx, signal, provider)
  if (provider === 'deepseek-account') {
    const account = await probeDeepSeekAccount(ctx, signal, provider)
    if (account !== undefined) return account
    return probeDeepSeekApi(ctx, signal, provider)
  }
  if (BUILTIN_PROVIDERS.has(provider)) {
    return failure(provider, 'unknown', 'invalid_provider', `不支持的供应商：${provider}`)
  }
  return probeCustom(ctx, signal, provider)
}

/** Probe one provider through the shared success/inflight cache. */
async function probeProvider(ctx, provider, signal, refresh = false) {
  if (!refresh) {
    const payload = cached(provider)
    if (payload !== undefined) return payload
    const pending = inflight.get(provider)
    if (pending !== undefined) return pending
  }
  const request = (async () => {
    const payload = await probe(ctx, provider, signal)
    const next = payload.ok ? remember(provider, payload) : payload
    rememberSummary(provider, next)
    return next
  })()
  inflight.set(provider, request)
  try {
    return await request
  } finally {
    if (inflight.get(provider) === request) inflight.delete(provider)
  }
}

/** Register the authenticated per-provider usage route. */
function registerProviderRoute(ctx, pathName, forcedProvider, label) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: pathName,
    auth: 'required',
    resource: async (request) => {
      const url = new URL(request.url)
      const provider = forcedProvider ?? url.searchParams.get('provider') ?? ''
      if (provider === '') {
        return json({ ok: false, error: 'invalid_provider', message: '缺少 provider 参数' }, 400)
      }
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20_000)])
      try {
        return json(await probeProvider(ctx, provider, signal, url.searchParams.get('refresh') === '1'))
      } catch (error) {
        if (request.signal.aborted) return json({ ok: false, error: 'cancelled', message: '请求已取消' }, 499)
        return json({
          ok: false,
          error: 'internal_error',
          message: error instanceof Error ? error.message : String(error),
        }, 500)
      }
    },
  }), label)
}

/**
 * Start or reuse a background summary probe for one provider.
 * Background warm-up never retries a failed provider; explicit summary reads
 * may retry one after the five-minute cooldown, and manual badge refreshes
 * always go through the provider route directly.
 */
function warmProvider(ctx, provider, allowRetry = true) {
  if (cached(provider) !== undefined) return false
  if (inflight.has(provider)) return true
  const last = summaryCache.get(provider)
  if (last !== undefined && last.ok === false) {
    if (!allowRetry) return false
    if (Date.now() - last.at < SUMMARY_RETRY_MS) return false
  }
  void probeProvider(ctx, provider, AbortSignal.timeout(SUMMARY_PROBE_TIMEOUT_MS)).catch(error => {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    rememberSummary(provider, {
      ok: false,
      provider,
      kind: 'balance',
      error: timedOut ? 'timeout' : 'internal_error',
      message: timedOut ? '后台请求超时' : error instanceof Error ? error.message : String(error),
    })
  })
  return true
}

/** Warm every queryable provider without blocking any UI route. */
function warmAllProviders(ctx) {
  let providers
  try {
    providers = queryableProviders(ctx)
  } catch {
    return
  }
  for (const provider of providers) {
    try {
      warmProvider(ctx, provider, false)
    } catch {
      // A single bad profile must not stop the remaining background warmups.
    }
  }
}

/** Keep the Host cache warm so the first model-menu open is already populated. */
function startBackgroundWarmup(ctx) {
  const initialTimers = [600, 3000].map(delay => setTimeout(() => warmAllProviders(ctx), delay))
  const interval = setInterval(() => warmAllProviders(ctx), WARM_INTERVAL_MS)
  for (const timer of initialTimers) timer.unref?.()
  interval.unref?.()
  return () => {
    for (const timer of initialTimers) clearTimeout(timer)
    clearInterval(interval)
  }
}

/** Register the compact model-picker summary route. */
function registerSummaryRoute(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/dsh-channel-balance/summaries',
    auth: 'required',
    resource: async () => {
      const providers = queryableProviders(ctx)
      const pending = []
      for (const provider of providers) {
        if (warmProvider(ctx, provider)) pending.push(provider)
      }
      const summaries = {}
      for (const provider of providers) {
        const state = summaryCache.get(provider)
        if (state !== undefined) {
          summaries[provider] = state.summary
          continue
        }
        const fresh = cached(provider)
        if (fresh !== undefined) summaries[provider] = summarizePayload(provider, fresh)
      }
      return json({ ok: true, fetchedAt: new Date().toISOString(), summaries, pending })
    },
  }), 'channel-balance: summaries route')
}

/**
 * Register the authenticated provider routes. Browser code never sees a key.
 * @param {import('@deepseek-ai/cordis').Context} ctx - host context.
 */
export function apply(ctx) {
  registerProviderRoute(ctx, '/api/dsh-channel-balance/provider', undefined, 'channel-balance: provider route')
  registerProviderRoute(ctx, '/api/dsh-usage', undefined, 'channel-balance: legacy usage route')
  registerProviderRoute(ctx, '/api/dsh-channel-balance', 'opencode-go', 'channel-balance: legacy Go route')
  registerSummaryRoute(ctx)
  ctx.effect(() => startBackgroundWarmup(ctx), 'channel-balance: background warmup')
}

