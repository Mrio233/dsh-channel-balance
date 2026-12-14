/**
 * Host half of the provider usage badge.
 * Resolves credentials through DSH and exposes only normalized quota/balance
 * snapshots to the authenticated same-origin client.
 * @module dsh-opencode-go-usage
 */
/* @license MIT */

import { normalizeDeepSeekAccountBalance, parseDeepSeekBalance } from './deepseek.js'
import { parseUsage } from './usage.js'

export const name = 'opencode-go-usage'
export const inject = ['webServer', 'credentials']

const OPENCODE_USAGE_URL = 'https://opencode.ai/zen/go/v1/usage'
const DEEPSEEK_BALANCE_URL = 'https://api.deepseek.com/user/balance'
const OPENCODE_CREDENTIAL_REF = 'OPENCODE_GO_API_KEY'
const DEEPSEEK_CREDENTIAL_REF = 'DEEPSEEK_API_KEY'
const CACHE_TTL_MS = 20_000
const SUPPORTED_PROVIDERS = new Set(['opencode-go', 'deepseek-official', 'deepseek-account'])

const cache = new Map()

/** JSON response with no-store semantics; no credential or raw upstream body is exposed. */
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
  return { ok: false, provider, kind, error: code, message, ...extra }
}

/** Read a value from the per-provider cache unless it has expired. */
function cached(provider) {
  const entry = cache.get(provider)
  if (entry !== undefined && Date.now() - entry.at < CACHE_TTL_MS) return entry.payload
  return undefined
}

/** Store a successful provider payload for a short time. */
function remember(provider, payload) {
  cache.set(provider, { at: Date.now(), payload })
  return payload
}

/** Read an optional upstream error message without exposing the response body. */
function upstreamMessage(body, status) {
  if (typeof body?.error?.message === 'string') return body.error.message.slice(0, 300)
  if (typeof body?.message === 'string') return body.message.slice(0, 300)
  return `HTTP ${status}`
}

/** Probe the OpenCode Go rolling quota endpoint. */
async function probeOpenCode(ctx, signal) {
  const provider = 'opencode-go'
  const cachedPayload = cached(provider)
  if (cachedPayload !== undefined) return cachedPayload

  const credential = await ctx.credentials.resolve(OPENCODE_CREDENTIAL_REF)
  if (credential?.value === undefined || credential.value === '') {
    return failure(provider, 'windows', 'credential_missing', '未找到 OPENCODE_GO_API_KEY 凭据')
  }

  let response
  try {
    response = await fetch(OPENCODE_USAGE_URL, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${credential.value}`,
      },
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

  return remember(provider, {
    ok: true,
    provider,
    kind: 'windows',
    displayName: 'OpenCode Go',
    fetchedAt: new Date().toISOString(),
    windows,
  })
}

/** Probe the official DeepSeek balance endpoint with DEEPSEEK_API_KEY. */
async function probeDeepSeekApi(ctx, signal, provider) {
  const cachedPayload = cached(provider)
  if (cachedPayload !== undefined) return cachedPayload

  const credential = await ctx.credentials.resolve(DEEPSEEK_CREDENTIAL_REF)
  if (credential?.value === undefined || credential.value === '') {
    return failure(provider, 'balance', 'credential_missing', '未找到 DEEPSEEK_API_KEY 凭据')
  }

  let response
  try {
    response = await fetch(DEEPSEEK_BALANCE_URL, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${credential.value}`,
      },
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

  return remember(provider, {
    ok: true,
    provider,
    kind: 'balance',
    displayName: provider === 'deepseek-account' ? 'DeepSeek 账号' : 'DeepSeek',
    source: 'api-key',
    fetchedAt: new Date().toISOString(),
    isAvailable: parsed.isAvailable,
    balances: parsed.balances,
  })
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
    return remember(provider, {
      ok: true,
      provider,
      kind: 'balance',
      displayName: 'DeepSeek 账号',
      source: 'account',
      fetchedAt: new Date().toISOString(),
      isAvailable: parsed.isAvailable,
      balances: parsed.balances,
    })
  } catch {
    return undefined
  }
}

/** Resolve one of the supported provider snapshots. */
async function probe(ctx, provider, signal) {
  if (provider === 'deepseek-account') {
    const account = await probeDeepSeekAccount(ctx, signal, provider)
    if (account !== undefined) return account
  }
  if (provider === 'opencode-go') return probeOpenCode(ctx, signal)
  if (provider === 'deepseek-official' || provider === 'deepseek-account') {
    return probeDeepSeekApi(ctx, signal, provider)
  }
  return failure(provider, 'unknown', 'invalid_provider', `不支持的供应商：${provider}`)
}

/** Register one authenticated usage route. */
function registerRoute(ctx, path, forcedProvider, label) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path,
    auth: 'required',
    resource: async (request) => {
      let provider = forcedProvider
      if (provider === undefined) {
        const url = new URL(request.url)
        provider = url.searchParams.get('provider') ?? 'opencode-go'
      }
      if (!SUPPORTED_PROVIDERS.has(provider)) {
        return json({ ok: false, error: 'invalid_provider', message: `不支持的供应商：${provider}` }, 400)
      }

      const signal = AbortSignal.any([
        request.signal,
        AbortSignal.timeout(15_000),
      ])
      try {
        return json(await probe(ctx, provider, signal))
      } catch (error) {
        if (request.signal.aborted) {
          return json({ ok: false, error: 'cancelled', message: '请求已取消' }, 499)
        }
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
 * Register the authenticated provider usage routes. The browser never sees a key.
 * @param {import('@deepseek-ai/cordis').Context} ctx - host context.
 */
export function apply(ctx) {
  registerRoute(ctx, '/api/dsh-usage', undefined, 'provider-usage: route')
  registerRoute(ctx, '/api/dsh-opencode-go-usage', 'opencode-go', 'provider-usage: legacy route')
}


