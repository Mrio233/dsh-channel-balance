import test from 'node:test'
import assert from 'node:assert/strict'
import {
  NEWAPI_UNLIMITED_TOTAL,
  buildNewApiCandidateEndpoints,
  isNewApiSubscription,
  newApiCompanionUrls,
  normalizeNewApiUsage,
  parseNewApiDisplayType,
} from '../lib/newapi.js'

test('builds NewAPI subscription candidates and companion URLs', () => {
  assert.deepEqual(buildNewApiCandidateEndpoints('http://gateway.example:3000/v1'), [
    'http://gateway.example:3000/v1/dashboard/billing/subscription',
  ])
  assert.deepEqual(buildNewApiCandidateEndpoints('http://gateway.example:3000'), [
    'http://gateway.example:3000/v1/dashboard/billing/subscription',
    'http://gateway.example:3000/dashboard/billing/subscription',
  ])
  assert.deepEqual(buildNewApiCandidateEndpoints('not a url'), [])
  assert.deepEqual(newApiCompanionUrls('http://gateway.example:3000/v1/dashboard/billing/subscription'), {
    usage: 'http://gateway.example:3000/v1/dashboard/billing/usage',
    status: 'http://gateway.example:3000/api/status',
  })
})

test('recognizes NewAPI subscription shapes and display units', () => {
  assert.equal(isNewApiSubscription({ object: 'billing_subscription', hard_limit_usd: 50 }), true)
  assert.equal(isNewApiSubscription({ object: 'list', hard_limit_usd: 50 }), false)
  assert.equal(isNewApiSubscription({ object: 'billing_subscription' }), false)
  assert.equal(parseNewApiDisplayType({ data: { quota_display_type: 'CNY' } }), 'CNY')
  assert.equal(parseNewApiDisplayType({ data: { quota_display_type: 'TOKENS' } }), 'TOKENS')
  assert.equal(parseNewApiDisplayType({ display_in_currency: false }), 'TOKENS')
  assert.equal(parseNewApiDisplayType({}), 'USD')
})

test('normalizes a finite NewAPI quota into a remaining balance', () => {
  const snapshot = normalizeNewApiUsage({
    provider: 'newapi-test',
    endpoint: 'http://gateway.example:3000/v1/dashboard/billing/subscription',
    subscription: { object: 'billing_subscription', hard_limit_usd: 50, access_until: 0 },
    usage: { object: 'list', total_usage: 1234.5 },
    status: { data: { quota_display_type: 'USD' } },
  })
  assert.equal(snapshot.ok, true)
  assert.equal(snapshot.kind, 'newapi')
  assert.equal(snapshot.channel, 'newapi')
  assert.equal(snapshot.unlimited, false)
  assert.equal(snapshot.currency, 'USD')
  assert.equal(snapshot.used, 12.345)
  assert.equal(snapshot.remaining, 37.655)
  assert.equal(snapshot.balances[0].total, 37.655)
  assert.equal(snapshot.balances[0].limit, 50)
  assert.equal(snapshot.balances[0].used, 12.345)
  assert.equal(snapshot.tone, 'good')
  assert.match(snapshot.short, /^\$37\.6[56]$/)
})

test('normalizes an unlimited NewAPI token as unlimited plus used quota', () => {
  const snapshot = normalizeNewApiUsage({
    provider: 'newapi-test',
    endpoint: 'http://gateway.example:3000/v1/dashboard/billing/subscription',
    subscription: { object: 'billing_subscription', hard_limit_usd: NEWAPI_UNLIMITED_TOTAL, access_until: 0 },
    usage: { object: 'list', total_usage: 1619495.3386 },
    status: { data: { quota_display_type: 'USD' } },
  })
  assert.equal(snapshot.unlimited, true)
  assert.equal(snapshot.short, '无限')
  assert.equal(snapshot.tone, 'good')
  assert.equal(snapshot.used, 16194.953386)
  assert.equal(snapshot.balances[0].label, '已用额度')
  assert.equal(snapshot.balances[0].total, 16194.953386)
  assert.equal(snapshot.balances[0].limit, undefined)
})

test('supports CNY and token display units and rejects malformed NewAPI data', () => {
  const cny = normalizeNewApiUsage({
    provider: 'newapi-test',
    endpoint: 'http://gateway.example/v1/dashboard/billing/subscription',
    subscription: { object: 'billing_subscription', hard_limit_usd: 100 },
    usage: { object: 'list', total_usage: 2500 },
    status: { data: { quota_display_type: 'CNY' } },
  })
  assert.equal(cny.currency, 'CNY')
  assert.equal(cny.remaining, 75)
  assert.equal(cny.short, '¥75.00')

  const tokens = normalizeNewApiUsage({
    provider: 'newapi-test',
    endpoint: 'http://gateway.example/v1/dashboard/billing/subscription',
    subscription: { object: 'billing_subscription', hard_limit_usd: 5_000_000 },
    usage: { object: 'list', total_usage: 100_000_000 },
    status: { data: { quota_display_type: 'TOKENS' } },
  })
  assert.equal(tokens.currency, 'TOKENS')
  assert.equal(tokens.remaining, 4_000_000)
  assert.match(tokens.short, /tokens$/)

  assert.equal(normalizeNewApiUsage({ subscription: { object: 'list' }, usage: {} }), undefined)
  assert.equal(normalizeNewApiUsage({
    subscription: { object: 'billing_subscription', hard_limit_usd: 10 },
    usage: { object: 'list', total_usage: -1 },
  }), undefined)
})
