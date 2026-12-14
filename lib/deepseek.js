/**
 * Normalize the official DeepSeek account balance response.
 * @module dsh-opencode-go-usage/deepseek
 */
/* @license MIT */

/**
 * Parse a currency amount from the provider's decimal string.
 * @param {unknown} value - raw provider amount.
 * @returns {number | undefined} finite amount.
 */
export function parseAmount(value) {
  const number = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== ''
      ? Number(value.replaceAll(',', ''))
      : Number.NaN
  return Number.isFinite(number) ? number : undefined
}

/**
 * Normalize `GET https://api.deepseek.com/user/balance`.
 * @param {unknown} body - raw upstream body.
 * @returns {{isAvailable: boolean, balances: Array<{currency: string, total: number | undefined, granted: number | undefined, toppedUp: number | undefined}>} | undefined}
 */
export function parseDeepSeekBalance(body) {
  if (body === null || typeof body !== 'object') return undefined
  if (!Array.isArray(body.balance_infos)) return undefined
  const balances = []
  for (const info of body.balance_infos) {
    if (info === null || typeof info !== 'object') continue
    if (typeof info.currency !== 'string' || info.currency.trim() === '') continue
    const currency = info.currency.trim().toUpperCase()
    const total = parseAmount(info.total_balance)
    const granted = parseAmount(info.granted_balance)
    const toppedUp = parseAmount(info.topped_up_balance)
    if (total === undefined && granted === undefined && toppedUp === undefined) continue
    balances.push({ currency, total, granted, toppedUp })
  }
  if (balances.length === 0) return undefined
  return {
    isAvailable: body.is_available !== false,
    balances,
  }
}

/**
 * Normalize the balance returned by DSH's DeepSeek account service.
 * The account service reports recharge and bonus wallets separately.
 * @param {{status?: string, value?: unknown, bonusWallets?: unknown} | null | undefined} details - account balance details.
 * @returns {{isAvailable: boolean, balances: Array<{currency: string, total: number, granted: number, toppedUp: number}>} | undefined}
 */
export function normalizeDeepSeekAccountBalance(details) {
  if (details === null || typeof details !== 'object' || details.status !== 'ready') return undefined
  const wallets = new Map()
  const add = (entries, field) => {
    if (!Array.isArray(entries)) return
    for (const entry of entries) {
      if (entry === null || typeof entry !== 'object') continue
      if (typeof entry.currency !== 'string' || entry.currency.trim() === '') continue
      const amount = parseAmount(entry.balance)
      if (amount === undefined) continue
      const currency = entry.currency.trim().toUpperCase()
      const wallet = wallets.get(currency) ?? { currency, total: 0, granted: 0, toppedUp: 0 }
      wallet[field] += amount
      wallet.total = wallet.granted + wallet.toppedUp
      wallets.set(currency, wallet)
    }
  }
  add(details.value, 'toppedUp')
  add(details.bonusWallets, 'granted')
  const balances = [...wallets.values()]
  if (balances.length === 0) return undefined
  return { isAvailable: true, balances }
}
