import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeDeepSeekAccountBalance, parseAmount, parseDeepSeekBalance } from '../lib/deepseek.js'

test('parses the official DeepSeek balance response', () => {
  const parsed = parseDeepSeekBalance({
    is_available: true,
    balance_infos: [
      { currency: 'CNY', total_balance: '88.50', granted_balance: '8.50', topped_up_balance: '80.00' },
    ],
  })
  assert.deepEqual(parsed, {
    isAvailable: true,
    balances: [{ currency: 'CNY', total: 88.5, granted: 8.5, toppedUp: 80 }],
  })
})

test('keeps multiple currencies and unavailable state', () => {
  const parsed = parseDeepSeekBalance({
    is_available: false,
    balance_infos: [
      { currency: 'usd', total_balance: '2.25', granted_balance: '0.25', topped_up_balance: '2.00' },
      { currency: 'CNY', total_balance: 0 },
    ],
  })
  assert.equal(parsed.isAvailable, false)
  assert.deepEqual(parsed.balances, [
    { currency: 'USD', total: 2.25, granted: 0.25, toppedUp: 2 },
    { currency: 'CNY', total: 0, granted: undefined, toppedUp: undefined },
  ])
})

test('rejects malformed or empty balance bodies', () => {
  assert.equal(parseDeepSeekBalance(null), undefined)
  assert.equal(parseDeepSeekBalance({}), undefined)
  assert.equal(parseDeepSeekBalance({ balance_infos: [] }), undefined)
  assert.equal(parseDeepSeekBalance({ balance_infos: [{ currency: 'CNY' }] }), undefined)
  assert.equal(parseDeepSeekBalance({ balance_infos: [{ total_balance: '1.00' }] }), undefined)
})

test('parses decimal strings and rejects non-finite amounts', () => {
  assert.equal(parseAmount('1,234.50'), 1234.5)
  assert.equal(parseAmount(''), undefined)
  assert.equal(parseAmount('NaN'), undefined)
  assert.equal(parseAmount(Infinity), undefined)
})

test('normalizes DSH DeepSeek account recharge and bonus wallets', () => {
  const parsed = normalizeDeepSeekAccountBalance({
    status: 'ready',
    value: [{ currency: 'CNY', balance: '80.00' }],
    bonusWallets: [
      { currency: 'CNY', balance: '8.50' },
      { currency: 'USD', balance: '2.00' },
    ],
  })
  assert.deepEqual(parsed, {
    isAvailable: true,
    balances: [
      { currency: 'CNY', total: 88.5, granted: 8.5, toppedUp: 80 },
      { currency: 'USD', total: 2, granted: 2, toppedUp: 0 },
    ],
  })
})

test('rejects a failed or empty account balance payload', () => {
  assert.equal(normalizeDeepSeekAccountBalance(null), undefined)
  assert.equal(normalizeDeepSeekAccountBalance({ status: 'failed' }), undefined)
  assert.equal(normalizeDeepSeekAccountBalance({ status: 'ready', value: [], bonusWallets: [] }), undefined)
})
