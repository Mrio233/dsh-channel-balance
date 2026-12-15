/**
 * Generic Sub2API channel detection and balance normalization.
 * @module dsh-channel-balance/channels
 */
/* @license MIT */

const WINDOW_META = {
  '5h': { key: '5h', label: '5h' },
  '1d': { key: 'day', label: '日' },
  '7d': { key: 'week', label: '周' },
  'day': { key: 'day', label: '日' },
  'daily': { key: 'day', label: '日' },
  'week': { key: 'week', label: '周' },
  'weekly': { key: 'week', label: '周' },
  'month': { key: 'month', label: '月' },
  'monthly': { key: 'month', label: '月' },
}

/** Parse a finite number from a provider value. */
export function numberValue(value) {
  const number = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== ''
      ? Number(value.replaceAll(',', '').replace(/^\$/, ''))
      : Number.NaN
  return Number.isFinite(number) ? number : undefined
}

/** Parse an ISO timestamp or Unix timestamp. */
export function dateValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const stamp = value < 10_000_000_000 ? value * 1000 : value
    const date = new Date(stamp)
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
  }
  if (typeof value !== 'string' || value.trim() === '') return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

/** Normalize a currency code or symbol. */
export function currencyValue(value) {
  if (typeof value === 'string') {
    const text = value.trim()
    if (text === '¥' || text.toUpperCase() === 'CNY' || text.toUpperCase() === 'RMB') return 'CNY'
    if (text === '$' || text.toUpperCase() === 'USD') return 'USD'
    if (/^[A-Z]{3}$/.test(text.toUpperCase())) return text.toUpperCase()
  }
  return 'USD'
}

/** Format a currency amount for the compact status text. */
export function formatCurrency(value, currency = 'USD') {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '--'
  if (currency === 'TOKENS') {
    const amount = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)
    return `${amount} tokens`
  }
  const symbol = currency === 'CNY' ? '¥' : currency === 'USD' ? '$' : `${currency} `
  return `${symbol}${value.toFixed(2)}`
}

/** Join a base path and a child path without creating duplicate slashes. */
function joinPath(base, child) {
  const left = base === '/' ? '' : base.replace(/\/+$/, '')
  const right = child.replace(/^\/+/, '')
  return `${left}/${right}` || '/'
}

/**
 * Build the candidate usage endpoints for one OpenAI-compatible gateway.
 * A base URL that already ends in `/v1` is kept; otherwise `/v1/usage` is
 * probed first, followed by common direct and prefixed variants.
 * @param {string} baseURL - provider base URL from DSH settings.
 * @returns {string[]} ordered, deduplicated absolute URLs.
 */
export function buildCandidateEndpoints(baseURL) {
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
    ? ['usage', 'sub2api/billing']
    : ['v1/usage', 'usage', 'api/v1/usage', 'v1/sub2api/billing', 'sub2api/billing']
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

/** Convert Sub2API rate-limit rows into normalized quota windows. */
function rateLimitWindows(rows, fallbackUnit) {
  if (!Array.isArray(rows)) return []
  const windows = []
  for (const row of rows) {
    if (row === null || typeof row !== 'object') continue
    const meta = WINDOW_META[String(row.window ?? '').toLowerCase()]
    if (meta === undefined) continue
    const limit = numberValue(row.limit)
    const used = numberValue(row.used)
    const remaining = numberValue(row.remaining)
      ?? (limit !== undefined && used !== undefined ? Math.max(0, limit - used) : undefined)
    if (limit === undefined && remaining === undefined) continue
    const percentRemaining = limit !== undefined && limit > 0 && remaining !== undefined
      ? Math.max(0, Math.min(100, remaining / limit * 100))
      : undefined
    windows.push({
      key: meta.key,
      label: meta.label,
      limit,
      used,
      remaining,
      unit: fallbackUnit,
      percentRemaining,
      resetsAt: dateValue(row.reset_at),
    })
  }
  return windows
}

/** Convert a Sub2API subscription into daily/weekly/monthly windows. */
function subscriptionWindows(subscription, fallbackUnit) {
  if (subscription === null || typeof subscription !== 'object') return []
  const definitions = [
    ['day', '日', 'daily'],
    ['week', '周', 'weekly'],
    ['month', '月', 'monthly'],
  ]
  const windows = []
  for (const [key, label, prefix] of definitions) {
    const limit = numberValue(subscription[`${prefix}_limit_usd`])
    const used = numberValue(subscription[`${prefix}_usage_usd`])
    if (limit === undefined || limit <= 0 || used === undefined) continue
    const remaining = Math.max(0, limit - used)
    windows.push({
      key,
      label,
      limit,
      used,
      remaining,
      unit: fallbackUnit,
      percentRemaining: Math.max(0, Math.min(100, remaining / limit * 100)),
      resetsAt: key === 'week' ? dateValue(subscription.weekly_window_start) : undefined,
    })
  }
  return windows
}

/** Build the compact hint and tone from normalized usage data. */
export function summarizeUsage(payload) {
  if (payload?.unlimited === true) return { short: '无限', tone: 'good' }
  const windows = Array.isArray(payload?.windows) ? payload.windows : []
  const balances = Array.isArray(payload?.balances) ? payload.balances : []
  if (windows.length > 0) {
    const lowest = windows.reduce((candidate, window) => {
      const value = typeof window.percentRemaining === 'number' ? window.percentRemaining : Infinity
      const current = typeof candidate.percentRemaining === 'number' ? candidate.percentRemaining : Infinity
      return value < current ? window : candidate
    })
    const percent = typeof lowest.percentRemaining === 'number' ? Math.round(lowest.percentRemaining) : undefined
    const short = percent === undefined
      ? lowest.label
      : `${lowest.label} ${percent}%`
    const tone = percent === undefined ? 'muted' : percent >= 50 ? 'good' : percent >= 20 ? 'warn' : 'danger'
    return { short, tone }
  }
  if (balances.length > 0) {
    const first = balances.find(balance => balance.currency === 'CNY') ?? balances[0]
    const value = typeof first.total === 'number' ? first.total : undefined
    const short = formatCurrency(value, first.currency)
    const threshold = first.currency === 'USD' ? 2 : 10
    const tone = value === undefined ? 'muted' : value <= 0 ? 'danger' : value < threshold ? 'warn' : 'good'
    return { short, tone }
  }
  if (typeof payload?.short === 'string' && payload.short !== '') {
    return { short: payload.short, tone: payload.tone ?? 'muted' }
  }
  return { short: '', tone: 'muted' }
}

/**
 * Parse the JSON returned by Sub2API `GET /v1/usage`.
 * @param {unknown} body - upstream response body.
 * @returns {object | undefined} normalized channel usage or undefined when the shape is not Sub2API.
 */
export function parseSub2ApiUsage(body) {
  if (body === null || typeof body !== 'object') return undefined
  const mode = body.mode
  if (mode !== 'quota_limited' && mode !== 'unrestricted') return undefined
  const unit = currencyValue(body.unit ?? body.quota?.unit ?? body.subscription?.unit)
  const balances = []
  const windows = []

  if (mode === 'quota_limited') {
    const quota = body.quota
    if (quota !== null && typeof quota === 'object') {
      const total = numberValue(quota.remaining) ?? numberValue(body.remaining)
      const limit = numberValue(quota.limit)
      const used = numberValue(quota.used)
      if (total !== undefined || limit !== undefined || used !== undefined) {
        balances.push({ currency: currencyValue(quota.unit ?? body.unit), total, limit, used })
      }
    } else {
      const total = numberValue(body.remaining)
      if (total !== undefined) balances.push({ currency: unit, total })
    }
    windows.push(...rateLimitWindows(body.rate_limits, unit))
  } else if (body.subscription !== null && typeof body.subscription === 'object') {
    windows.push(...subscriptionWindows(body.subscription, unit))
  } else {
    const total = numberValue(body.balance) ?? numberValue(body.remaining)
    if (total !== undefined) balances.push({ currency: unit, total })
  }

  if (balances.length === 0 && windows.length === 0) return undefined
  const payload = {
    kind: 'sub2api',
    channel: 'sub2api',
    mode,
    isValid: body.isValid !== false,
    planName: typeof body.planName === 'string' ? body.planName : undefined,
    unit,
    balances,
    windows,
    expiresAt: dateValue(body.expires_at ?? body.subscription?.expires_at),
  }
  const summary = summarizeUsage(payload)
  return { ...payload, ...summary }
}

