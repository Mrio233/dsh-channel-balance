/**
 * Host half of the OpenCode Go usage badge.
 * Resolves the configured API key through DSH credentials and exposes only a
 * normalized quota snapshot to the authenticated same-origin client.
 * @module dsh-opencode-go-usage
 */
/* @license MIT */

import { parseUsage } from './usage.js'

export const name = 'opencode-go-usage'
export const inject = ['webServer', 'credentials']

const USAGE_URL = 'https://opencode.ai/zen/go/v1/usage'
const CREDENTIAL_REF = 'OPENCODE_GO_API_KEY'
const CACHE_TTL_MS = 20_000

let cache = { at: 0, payload: undefined }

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

/** Probe OpenCode Go once and return a compact, frontend-safe payload. */
async function probe(ctx, signal) {
  const now = Date.now()
  if (cache.payload !== undefined && now - cache.at < CACHE_TTL_MS) return cache.payload

  const credential = await ctx.credentials.resolve(CREDENTIAL_REF)
  if (credential?.value === undefined || credential.value === '') {
    return {
      ok: false,
      error: 'credential_missing',
      message: '未找到 OPENCODE_GO_API_KEY 凭据',
    }
  }

  let response
  try {
    response = await fetch(USAGE_URL, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${credential.value}`,
      },
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    return {
      ok: false,
      error: 'network_error',
      message: error instanceof Error ? error.message : String(error),
    }
  }

  let body
  try {
    body = await response.json()
  } catch {
    return {
      ok: false,
      error: 'invalid_response',
      message: `上游返回了非 JSON 响应（HTTP ${response.status}）`,
    }
  }

  if (!response.ok) {
    const upstreamMessage = typeof body?.error?.message === 'string'
      ? body.error.message
      : typeof body?.message === 'string'
        ? body.message
        : `HTTP ${response.status}`
    return {
      ok: false,
      error: 'upstream_error',
      status: response.status,
      message: upstreamMessage.slice(0, 300),
    }
  }

  const windows = parseUsage(body)
  if (windows === undefined) {
    return {
      ok: false,
      error: 'unexpected_response',
      message: '上游响应中没有可识别的 usage.rolling/weekly/monthly 数据',
    }
  }

  const payload = {
    ok: true,
    provider: 'opencode-go',
    displayName: 'OpenCode Go',
    fetchedAt: new Date().toISOString(),
    windows,
  }
  cache = { at: now, payload }
  return payload
}

/**
 * Register the authenticated usage endpoint. The browser never sees the key.
 * @param {import('@deepseek-ai/cordis').Context} ctx - host context.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/dsh-opencode-go-usage',
    auth: 'required',
    resource: async (request) => {
      const signal = AbortSignal.any([
        request.signal,
        AbortSignal.timeout(15_000),
      ])
      try {
        return json(await probe(ctx, signal))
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
  }), 'opencode-go-usage: route')
}
