/**
 * Helpers for normalizing the OpenCode Go usage response.
 * @module dsh-opencode-go-usage/usage
 */
/* @license MIT */

/**
 * Convert a provider reset timestamp to ISO-8601 when possible.
 * Accepts ISO strings, Unix seconds, and Unix milliseconds.
 * @param {unknown} value - raw provider value.
 * @returns {string | undefined} normalized ISO timestamp.
 */
export function toIso(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    const millis = value < 1e11 ? value * 1000 : value
    const date = new Date(millis)
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
  }
  return undefined
}

/**
 * Parse a percentage-like value and clamp it to 0..100.
 * @param {unknown} value - raw provider value.
 * @returns {number | undefined} normalized used percentage.
 */
export function clampPercent(value) {
  const number = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== ''
      ? Number(value)
      : Number.NaN
  return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : undefined
}

/**
 * Normalize the provider's rolling / weekly / monthly quota shape.
 * The upstream `percent` field is a used percentage. Both used and remaining
 * percentages are returned so clients cannot reinterpret the unit accidentally.
 * @param {unknown} body - raw upstream response body.
 * @returns {Array<{key: string, label: string, percentUsed: number | undefined, percentRemaining: number | undefined, resetsAt: string | undefined}> | undefined}
 */
export function parseUsage(body) {
  if (body === null || typeof body !== 'object') return undefined
  const usage = body.usage
  if (usage === null || typeof usage !== 'object') return undefined

  const windows = []
  for (const [field, key, label] of [
    ['rolling', '5h', '5小时'],
    ['weekly', 'week', '本周'],
    ['monthly', 'month', '本月'],
  ]) {
    const entry = usage[field]
    if (entry === null || typeof entry !== 'object') continue
    const percentUsed = clampPercent(entry.percent)
    windows.push({
      key,
      label,
      percentUsed,
      percentRemaining: percentUsed === undefined ? undefined : 100 - percentUsed,
      resetsAt: toIso(entry.resetsAt),
    })
  }
  return windows.length === 0 ? undefined : windows
}
