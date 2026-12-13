import test from 'node:test'
import assert from 'node:assert/strict'
import { clampPercent, parseUsage, toIso } from '../lib/usage.js'

test('clampPercent normalizes numbers and numeric strings', () => {
  assert.equal(clampPercent(12), 12)
  assert.equal(clampPercent('12.5'), 12.5)
  assert.equal(clampPercent(-4), 0)
  assert.equal(clampPercent(140), 100)
  assert.equal(clampPercent(undefined), undefined)
  assert.equal(clampPercent('not-a-number'), undefined)
})

test('toIso accepts ISO strings, Unix seconds, and Unix milliseconds', () => {
  const iso = '2026-12-13T03:18:24.000Z'
  const seconds = Math.floor(Date.parse(iso) / 1000)
  assert.equal(toIso(iso), iso)
  assert.equal(toIso(seconds), iso)
  assert.equal(toIso(seconds * 1000), iso)
  assert.equal(toIso('invalid'), undefined)
})

test('parseUsage converts used percent to used and remaining fields', () => {
  const result = parseUsage({
    usage: {
      rolling: { percent: 5, resetsAt: '2026-12-13T03:18:24.000Z' },
      weekly: { percent: '25', resetsAt: '2026-12-14T00:00:00.000Z' },
      monthly: { percent: 12 },
    },
  })
  assert.deepEqual(result, [
    {
      key: '5h',
      label: '5小时',
      percentUsed: 5,
      percentRemaining: 95,
      resetsAt: '2026-12-13T03:18:24.000Z',
    },
    {
      key: 'week',
      label: '本周',
      percentUsed: 25,
      percentRemaining: 75,
      resetsAt: '2026-12-14T00:00:00.000Z',
    },
    {
      key: 'month',
      label: '本月',
      percentUsed: 12,
      percentRemaining: 88,
      resetsAt: undefined,
    },
  ])
})

test('parseUsage rejects malformed bodies and clamps out-of-range values', () => {
  assert.equal(parseUsage(null), undefined)
  assert.equal(parseUsage({}), undefined)
  assert.equal(parseUsage({ usage: {} }), undefined)
  const result = parseUsage({ usage: { rolling: { percent: 130 } } })
  assert.equal(result[0].percentUsed, 100)
  assert.equal(result[0].percentRemaining, 0)
})
