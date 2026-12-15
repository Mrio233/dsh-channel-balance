/**
 * NewAPI / One API compatible billing normalization.
 * @module dsh-channel-balance/newapi
 */
/* @license MIT */

import { numberValue, summarizeUsage } from './channels.js'

/** NewAPI reports this sentinel total for an unlimited token. */
export const NEWAPI_UNLIMITED_TOTAL = 100_000_000

function joinPath(base, child) {
  const left = base === '/' ? '' : base.replace(/\/+$/, '')
  const right = child.replace(/^\/+/, '')
  return `${left}/${right}` || '/'
}

/**
 * Build candidate NewAPI subscription endpoints for one base URL.
 * @param {string} baseURL - provider base URL from DSH settings.
 * @returns {string[]} ordered, deduplicated absolute URLs.
 */
export function buildNewApiCandidateEndpoints(baseURL) {
  if (typeof baseURL !== 'string' || baseURL.trim() === '') return []
  let url
  try {
    url = new URL(baseURL.trim())
  } catch {
    return []
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return []
  const basePath = url.pathname.replace(/\/+$/, '')
  const children = /\/v1$/i.test(basePath)
    ? ['dashboard/billing/subscription']
    : ['v1/dashboard/billing/subscription', 'dashboard/billing/subscription']
  const seen = new Set()
  const endpoints = []
  for (const child of children) {
    const candidate = new URL(url.origin)
    candidate.pathname = joinPath(basePath, child)
    if (seen.has(candidate.href)) continue
    seen.add(candidate.href)
    endpoints.push(candidate.href)
  }
  return endpoints
}

/**
 * Derive the NewAPI usage and public status URLs from a subscription endpoint.
 * @param {string} subscriptionEndpoint
 * @returns {{ usage: string, status: string } | undefined}
 */
export function newApiCompanionUrls(subscriptionEndpoint) {
  let url
  try {
    url = new URL(subscriptionEndpoint)
  } catch {
    return undefined
  }
  const suffix = '/subscription'
  if (!url.pathname.endsWith(suffix)) return undefined
  const billingBase = url.pathname.slice(0, -suffix.length)
  const usage = new URL(url.origin)
  usage.pathname = `${billingBase}/usage`
  const status = new URL(url.origin)
  status.pathname = '/api/status'
  return { usage: usage.href, status: status.href }
}

/** Whether a JSON body is a NewAPI subscription response. */
export function isNewApiSubscription(body) {
  if (body === null || typeof body !== 'object') return false
  if (body.object !== 'billing_subscription') return false
  const total = numberValue(body.hard_limit_usd)
  return total !== undefined && total >= 0
}

/** Resolve the displayed quota unit from NewAPI's public status response. */
export function parseNewApiDisplayType(status) {
  const data = status?.data !== null && typeof status?.data === 'object' ? status.data : status
  const raw = typeof data?.quota_display_type === 'string' ? data.quota_display_type.trim().toUpperCase() : ''
  if (raw === 'CNY') return 'CNY'
  if (raw === 'TOKENS') return 'TOKENS'
  if (raw === 'USD') return 'USD'
  if (data?.display_in_currency === false) return 'TOKENS'
  return 'USD'
}

/**
 * Normalize NewAPI subscription, usage, and public status into one snapshot.
 * NewAPI's subscription hard limit is total quota; usage total_usage is in
 * hundredths of the display unit. For unlimited tokens the API exposes only
 * the used amount, so the snapshot records that instead of inventing a balance.
 */
export function normalizeNewApiUsage({ provider, endpoint, subscription, usage, status }) {
  const totalQuota = numberValue(subscription?.hard_limit_usd)
  const totalUsageCents = numberValue(usage?.total_usage)
  if (totalQuota === undefined || totalUsageCents === undefined) return undefined
  if (totalQuota < 0 || totalUsageCents < 0) return undefined
  const currency = parseNewApiDisplayType(status)
  const used = totalUsageCents / 100
  const unlimited = totalQuota >= NEWAPI_UNLIMITED_TOTAL - 0.005
  const accessUntil = numberValue(subscription?.access_until) > 0
    ? new Date(numberValue(subscription.access_until) * 1000).toISOString()
    : undefined
  const base = {
    ok: true,
    provider,
    kind: 'newapi',
    channel: 'newapi',
    source: 'newapi',
    endpoint,
    fetchedAt: new Date().toISOString(),
    unit: currency,
    currency,
    used,
    unlimited,
    accessUntil,
  }
  if (unlimited) {
    const payload = {
      ...base,
      balances: [{ currency, total: used, label: '已用额度' }],
    }
    return { ...payload, ...summarizeUsage(payload) }
  }
  const remaining = Math.max(0, totalQuota - used)
  const payload = {
    ...base,
    remaining,
    limit: totalQuota,
    balances: [{ currency, total: remaining, limit: totalQuota, used }],
  }
  return { ...payload, ...summarizeUsage(payload) }
}
