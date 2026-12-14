import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCandidateEndpoints,
  formatCurrency,
  parseSub2ApiUsage,
  summarizeUsage,
} from '../lib/channels.js'

test('builds Sub2API candidates for root and /v1 base URLs', () => {
  assert.deepEqual(buildCandidateEndpoints('https://zzjgpt.cc'), [
    'https://zzjgpt.cc/v1/usage',
    'https://zzjgpt.cc/usage',
    'https://zzjgpt.cc/api/v1/usage',
    'https://zzjgpt.cc/v1/sub2api/billing',
    'https://zzjgpt.cc/sub2api/billing',
  ])
  assert.deepEqual(buildCandidateEndpoints('https://api.aivkey.com/v1/'), [
    'https://api.aivkey.com/v1/usage',
    'https://api.aivkey.com/v1/sub2api/billing',
  ])
  assert.deepEqual(buildCandidateEndpoints('not a url'), [])
})

test('parses a Sub2API wallet balance response', () => {
  const parsed = parseSub2ApiUsage({
    mode: 'unrestricted',
    isValid: true,
    planName: '钱包余额',
    balance: 12.34,
    remaining: 12.34,
    unit: 'USD',
  })
  assert.equal(parsed.kind, 'sub2api')
  assert.equal(parsed.balance, undefined)
  assert.deepEqual(parsed.balances, [{ currency: 'USD', total: 12.34 }])
  assert.equal(parsed.short, '$12.34')
  assert.equal(parsed.tone, 'good')
})

test('parses Sub2API quota and rate-limit windows', () => {
  const parsed = parseSub2ApiUsage({
    mode: 'quota_limited',
    isValid: true,
    status: 'active',
    quota: { limit: 50, used: 10, remaining: 40, unit: 'USD' },
    rate_limits: [
      {
        window: '5h',
        limit: 10,
        used: 2,
        remaining: 8,
        reset_at: '2026-12-14T20:00:00.000Z',
      },
      { window: '7d', limit: 25, used: 5, remaining: 20 },
    ],
  })
  assert.deepEqual(parsed.balances, [{ currency: 'USD', total: 40, limit: 50, used: 10 }])
  assert.equal(parsed.windows.length, 2)
  assert.equal(parsed.windows[0].key, '5h')
  assert.equal(parsed.windows[0].percentRemaining, 80)
  assert.equal(parsed.windows[1].key, 'week')
  assert.equal(parsed.short, '5h 80%')
})

test('parses a Sub2API subscription into daily, weekly, and monthly windows', () => {
  const parsed = parseSub2ApiUsage({
    mode: 'unrestricted',
    isValid: true,
    planName: 'Pro',
    remaining: 15,
    unit: 'USD',
    subscription: {
      daily_usage_usd: 2,
      daily_limit_usd: 5,
      weekly_usage_usd: 10,
      weekly_limit_usd: 25,
      monthly_usage_usd: 20,
      monthly_limit_usd: 50,
      weekly_window_start: '2026-12-10T00:00:00.000Z',
      expires_at: '2027-01-01T00:00:00.000Z',
    },
  })
  assert.equal(parsed.windows.length, 3)
  assert.equal(parsed.windows[0].label, '日')
  assert.equal(parsed.windows[0].percentRemaining, 60)
  assert.equal(parsed.windows[2].key, 'month')
  assert.equal(parsed.short, '日 60%')
  assert.equal(parsed.expiresAt, '2027-01-01T00:00:00.000Z')
})

test('rejects non-Sub2API and empty bodies', () => {
  assert.equal(parseSub2ApiUsage(null), undefined)
  assert.equal(parseSub2ApiUsage({ mode: 'unknown' }), undefined)
  assert.equal(parseSub2ApiUsage({ mode: 'unrestricted' }), undefined)
})

test('summarizes balances and formats currency', () => {
  assert.equal(formatCurrency(10.5, 'CNY'), '¥10.50')
  assert.equal(formatCurrency(10.5, 'USD'), '$10.50')
  assert.deepEqual(summarizeUsage({
    balances: [{ currency: 'CNY', total: 8, granted: 0, toppedUp: 8 }],
  }), { short: '¥8.00', tone: 'warn' })
})

