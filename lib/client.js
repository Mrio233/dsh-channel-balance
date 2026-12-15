window.__ModuleLoader__.load({
  id: `dsh-channel-balance`,
  factory: require => {
    var module = { exports: {} }
    var exports = module.exports
    const React = require('react')
    const { useCallback, useEffect, useRef, useState, useSyncExternalStore } = React
    const h = React.createElement
    const STYLE_ID = 'dsh-channel-balance-styles-v1'
    const STYLES = `
      .dsh-cb-root {
        --cb-accent: var(--dsw-alias-state-success-primary, #22c55e);
        display: inline-flex;
        position: relative;
        align-items: center;
        font-family: inherit;
        line-height: 1;
      }
      .dsh-cb-trigger {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 26px;
        padding: 0 7px;
        border: 1px solid transparent;
        border-radius: 7px;
        background: transparent;
        color: var(--dsw-alias-label-secondary, #59606a);
        cursor: pointer;
        font: inherit;
        font-size: 10.5px;
        transition: background-color .12s ease, border-color .12s ease;
        white-space: nowrap;
      }
      .dsh-cb-trigger:hover {
        background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06));
        border-color: var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-cb-trigger:focus-visible {
        outline: 2px solid color-mix(in srgb, var(--cb-accent) 42%, transparent);
        outline-offset: 1px;
        background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06));
      }
      .dsh-cb-status-dot {
        width: 6px;
        height: 6px;
        flex: none;
        border-radius: 50%;
        background: var(--cb-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--cb-accent) 10%, transparent);
      }
      .dsh-cb-brand {
        font-size: 10px;
        font-weight: 600;
        letter-spacing: .01em;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-cb-divider {
        width: 1px;
        height: 11px;
        flex: none;
        margin: 0 1px;
        background: var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
      }
      .dsh-cb-metrics {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .dsh-cb-metric {
        display: flex;
        align-items: baseline;
        gap: 3px;
      }
      .dsh-cb-metric-label {
        font-size: 9px;
        line-height: 1;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-metric-value {
        font-size: 10.5px;
        font-weight: 600;
        line-height: 1;
        color: var(--dsw-alias-label-primary, #111);
        font-variant-numeric: tabular-nums;
      }
      .dsh-cb-loading-text,
      .dsh-cb-error-text {
        font-size: 10px;
        font-weight: 450;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-error-text {
        color: var(--dsw-alias-state-error-primary, #ef4444);
      }
      .dsh-cb-spinner {
        width: 12px;
        height: 12px;
        flex: none;
        border-radius: 50%;
        border: 1.5px solid color-mix(in srgb, var(--cb-accent) 16%, transparent);
        border-top-color: var(--cb-accent);
        animation: dsh-cb-spin .8s linear infinite;
      }
      .dsh-cb-popover {
        position: absolute;
        right: 0;
        bottom: calc(100% + 8px);
        z-index: 1200;
        box-sizing: border-box;
        width: min(304px, calc(100vw - 24px));
        padding: 10px 11px 7px;
        border-radius: 10px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
        background: var(--dsw-alias-bg-layer-2, #fff);
        box-shadow:
          0 10px 30px rgba(15, 23, 42, .13),
          0 1px 4px rgba(15, 23, 42, .06);
        pointer-events: none;
        animation: dsh-cb-arrive .12s ease-out;
      }
      .dsh-cb-popover::after {
        content: '';
        position: absolute;
        right: 18px;
        bottom: -5px;
        width: 8px;
        height: 8px;
        background: var(--dsw-alias-bg-layer-2, #fff);
        border-right: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
        border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
        transform: rotate(45deg);
      }
      .dsh-cb-pop-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 0 1px 8px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-cb-pop-title {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--dsw-alias-label-primary, #111);
        letter-spacing: -.005em;
      }
      .dsh-cb-pop-sub {
        margin-top: 3px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex: none;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--dsw-alias-label-secondary, #59606a);
        font-size: 9px;
        font-weight: 500;
        white-space: nowrap;
      }
      .dsh-cb-pill::before {
        content: '';
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--cb-accent);
      }
      .dsh-cb-row {
        position: relative;
        padding: 8px 1px 7px;
        border-radius: 0;
        background: transparent;
        border: 0;
      }
      .dsh-cb-row + .dsh-cb-row {
        margin-top: 0;
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-cb-row-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
      }
      .dsh-cb-row-label {
        font-size: 10px;
        font-weight: 550;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-cb-row-pct {
        font-size: 11px;
        font-weight: 650;
        color: color-mix(in srgb, var(--cb-cell-accent) 42%, var(--dsw-alias-label-primary, #111));
        font-variant-numeric: tabular-nums;
      }
      .dsh-cb-track {
        height: 3px;
        margin: 6px 0 5px;
        overflow: hidden;
        border-radius: 999px;
        background: var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-cb-fill {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: var(--cb-cell-accent);
        transition: width .25s ease;
      }
      .dsh-cb-row-meta {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        font-size: 9px;
        color: var(--dsw-alias-label-secondary, #59606a);
        font-variant-numeric: tabular-nums;
      }
      .dsh-cb-row-relative {
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-cb-row-exact {
        flex: none;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 2px;
        padding: 7px 1px 0;
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-foot strong {
        color: var(--dsw-alias-label-secondary, #59606a);
        font-weight: 500;
      }
      .dsh-cb-pop-message {
        padding: 10px 1px 7px;
      }
      .dsh-cb-pop-message-title {
        font-size: 10.5px;
        font-weight: 600;
        color: var(--dsw-alias-label-primary, #111);
      }
      .dsh-cb-pop-message-body {
        margin-top: 4px;
        font-size: 10px;
        line-height: 1.5;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-cb-pop-message-hint {
        margin-top: 4px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-pop-message-error .dsh-cb-pop-message-title {
        color: var(--dsw-alias-state-error-primary, #ef4444);
      }
      @keyframes dsh-cb-spin {
        to { transform: rotate(360deg); }
      }
      @keyframes dsh-cb-arrive {
        from { opacity: 0; transform: translateY(3px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .dsh-cb-balance {
        padding: 9px 1px 8px;
      }
      .dsh-cb-balance + .dsh-cb-balance {
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-cb-balance-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
      }
      .dsh-cb-balance-label {
        font-size: 10px;
        font-weight: 550;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-cb-balance-value {
        font-size: 19px;
        font-weight: 650;
        line-height: 1;
        color: var(--dsw-alias-label-primary, #111);
        font-variant-numeric: tabular-nums;
      }
      .dsh-cb-balance-split {
        display: flex;
        gap: 12px;
        margin-top: 5px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-balance-split strong {
        color: var(--dsw-alias-label-secondary, #59606a);
        font-weight: 500;
        font-variant-numeric: tabular-nums;
      }
      .dsh-cb-balance-note {
        margin-top: 4px;
        padding-top: 8px;
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
        font-size: 9px;
        line-height: 1.5;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-cb-model-label {
        display: inline-flex;
        align-items: center;
        min-width: 0;
        max-width: 100%;
      }
      .dsh-cb-model-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      [data-menu-group-heading].dsh-cb-provider-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .dsh-cb-provider-hint {
        flex: none;
        margin-left: auto;
        font-size: 11px;
        line-height: 16px;
        font-weight: 500;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .dsh-cb-provider-hint[data-tone="good"] {
        color: var(--dsw-alias-state-success-primary, #22c55e);
      }
      .dsh-cb-provider-hint[data-tone="warn"] {
        color: var(--dsw-alias-state-warn-primary, #f59e0b);
      }
      .dsh-cb-provider-hint[data-tone="danger"] {
        color: var(--dsw-alias-state-error-primary, #ef4444);
      }
      @media (max-width: 480px) {
        .dsh-cb-trigger { gap: 5px; padding-right: 5px; }
        .dsh-cb-brand { display: none; }
        .dsh-cb-metrics { gap: 6px; }
      }
      @media (prefers-reduced-motion: reduce) {
        .dsh-cb-trigger { transition: none; }
        .dsh-cb-popover { animation: none; }
        .dsh-cb-spinner { animation-duration: 1.8s; }
      }
    `

    function ensureStyles() {
      if (typeof document === 'undefined') return
      const previous = document.getElementById(STYLE_ID)
      if (previous) previous.remove()
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = STYLES
      document.head.appendChild(style)
    }

    function isOpenCodeGoProvider(providerId) {
      return typeof providerId === 'string' && (
        providerId === 'opencode-go'
        || providerId.startsWith('opencode-go/')
        || providerId.endsWith('/opencode-go')
      )
    }

    function finitePercent(value) {
      const number = typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim() !== ''
          ? Number(value)
          : Number.NaN
      return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : undefined
    }

    function quotaValues(row) {
      const used = finitePercent(row?.percentUsed ?? row?.percent)
      const remaining = finitePercent(row?.percentRemaining)
        ?? (used === undefined ? undefined : 100 - used)
      return { used, remaining }
    }

    function formatPercent(value) {
      return typeof value === 'number' ? `${Math.round(value)}%` : '--'
    }

    function parseDate(value) {
      if (typeof value !== 'string') return undefined
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? undefined : date
    }

    function formatExactReset(value) {
      const date = parseDate(value)
      if (!date) return ''
      return date.toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    }

    function formatRelativeReset(value, now = Date.now()) {
      const date = parseDate(value)
      if (!date) return ''
      const diff = date.getTime() - now
      if (diff <= 0) return '即将重置'
      const totalMinutes = Math.max(1, Math.ceil(diff / 60_000))
      const days = Math.floor(totalMinutes / 1440)
      const hours = Math.floor((totalMinutes % 1440) / 60)
      const minutes = totalMinutes % 60
      if (days > 0) return `${days} 天${hours > 0 ? ` ${hours} 小时` : ''}后重置`
      if (hours > 0) return `${hours} 小时${minutes > 0 ? ` ${minutes} 分钟` : ''}后重置`
      return `${minutes} 分钟后重置`
    }

    function formatUpdatedAt(value) {
      const date = parseDate(value)
      if (!date) return '刚刚'
      return date.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    }

    function toneFor(remaining) {
      if (typeof remaining !== 'number') return 'muted'
      if (remaining >= 50) return 'good'
      if (remaining >= 20) return 'warn'
      return 'danger'
    }

    function accentFor(tone) {
      if (tone === 'danger') return 'var(--dsw-alias-state-error-primary, #ef4444)'
      if (tone === 'warn') return 'var(--dsw-alias-state-warn-primary, #f59e0b)'
      if (tone === 'muted') return 'var(--dsw-alias-label-tertiary, #8b8f96)'
      return 'var(--dsw-alias-state-success-primary, #22c55e)'
    }

    function toneLabel(tone) {
      if (tone === 'danger') return '余量告急'
      if (tone === 'warn') return '余额偏紧'
      if (tone === 'muted') return '正在同步'
      return '余量充足'
    }

    function windowLabel(key) {
      if (key === '5h') return '5h'
      if (key === 'day' || key === '1d') return '日'
      if (key === 'week' || key === '7d') return '周'
      if (key === 'month' || key === '1m') return '月'
      return key || '--'
    }

    function providerUsageKind(providerId) {
      if (isOpenCodeGoProvider(providerId)) return 'opencode-go'
      if (providerId === 'deepseek-official' || providerId === 'deepseek-account') return providerId
      if (typeof providerId === 'string' && providerId.trim() !== '') return 'custom'
      return undefined
    }

    function requestProviderId(providerId) {
      return isOpenCodeGoProvider(providerId) ? 'opencode-go' : providerId
    }

    function isBalanceKind(kind) {
      return kind === 'deepseek-official' || kind === 'deepseek-account'
    }

    function displayNameForKind(kind, provider) {
      if (kind === 'opencode-go') return 'OpenCode Go'
      if (kind === 'deepseek-account') return 'DeepSeek 账号'
      if (kind === 'deepseek-official') return 'DeepSeek'
      return typeof provider === 'string' && provider !== '' ? provider : '渠道'
    }

    function rowsOf(state) {
      return Array.isArray(state.data?.windows) ? state.data.windows : []
    }

    function balancesOf(state) {
      return Array.isArray(state.data?.balances) ? state.data.balances : []
    }

    function primaryBalance(balances) {
      return balances.find(balance => balance.currency === 'CNY') ?? balances[0]
    }

    function formatMoney(value, currency) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '--'
      const code = typeof currency === 'string' && currency.trim() !== '' ? currency.toUpperCase() : 'CNY'
      if (code === 'TOKENS') {
        return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)} tokens`
      }
      try {
        return new Intl.NumberFormat('zh-CN', {
          style: 'currency',
          currency: code,
          currencyDisplay: 'narrowSymbol',
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(value)
      } catch {
        return `${code} ${value.toFixed(2)}`
      }
    }

    function toneForBalance(value, currency = 'CNY') {
      if (typeof value !== 'number' || !Number.isFinite(value)) return 'muted'
      if (value <= 0) return 'danger'
      const threshold = currency === 'USD' ? 2 : currency === 'TOKENS' ? 10_000 : 10
      return value < threshold ? 'warn' : 'good'
    }

    function lowestRemaining(state) {
      const values = rowsOf(state)
        .map(row => quotaValues(row).remaining)
        .filter(value => typeof value === 'number')
      return values.length > 0 ? Math.min(...values) : undefined
    }

    function overallTone(state, usageKind = 'opencode-go') {
      if (state.phase === 'loading') return 'muted'
      if (state.data?.ok === false) return 'danger'
      if (typeof state.data?.tone === 'string') return state.data.tone
      if (isBalanceKind(usageKind)) {
        if (state.data?.isAvailable === false) return 'danger'
        const first = primaryBalance(balancesOf(state))
        return toneForBalance(first?.total, first?.currency)
      }
      return toneFor(lowestRemaining(state))
    }

    function errorLabel(state) {
      return state.data?.error === 'credential_missing'
        || state.data?.error === 'channel_unconfigured'
        || state.data?.error === 'invalid_base_url'
        ? '未配置'
        : '读取失败'
    }

    function statusLabel(state, tone, usageKind = 'opencode-go') {
      if (state.phase === 'loading') return '正在同步'
      if (state.data?.ok === false) return '读取失败'
      if (state.data?.isValid === false) return '额度不可用'
      if (usageKind === 'opencode-go') return toneLabel(tone)
      if (state.data?.kind === 'newapi') {
        if (state.data.unlimited === true) return '无限额度'
        if (tone === 'danger') return '额度不足'
        if (tone === 'warn') return '额度偏低'
        if (tone === 'good') return '额度可用'
        return '暂无额度'
      }
      if (state.data?.kind === 'sub2api') {
        if (tone === 'danger') return '额度不足'
        if (tone === 'warn') return '额度偏低'
        if (tone === 'good') return '额度可用'
        return '暂无额度'
      }
      if (tone === 'danger') return '余额不足'
      if (tone === 'warn') return '余额偏低'
      if (tone === 'good') return '余额可用'
      return '暂无余额'
    }

    function sourceLabel(data) {
      if (data?.channel === 'newapi') {
        if (typeof data.endpoint === 'string') {
          try {
            return `NewAPI · ${new URL(data.endpoint).pathname}`
          } catch {
            return 'NewAPI'
          }
        }
        return 'NewAPI'
      }
      if (data?.channel === 'sub2api') {
        if (typeof data.endpoint === 'string') {
          try {
            return `Sub2API · ${new URL(data.endpoint).pathname}`
          } catch {
            return 'Sub2API'
          }
        }
        return 'Sub2API'
      }
      if (data?.source === 'account') return 'DSH 账号'
      if (data?.source === 'api-key') return 'DeepSeek API Key'
      return data?.displayName ?? ''
    }

    function buildAriaLabel(state, now, usageKind = 'opencode-go', provider) {
      const title = state.data?.displayName ?? displayNameForKind(usageKind, provider)
      if (state.phase === 'loading') return `${title}，正在读取额度`
      if (state.data?.ok === false) return `${title}额度读取失败：${state.data.message}`
      const balances = balancesOf(state)
      const rows = rowsOf(state)
      if (balances.length === 0 && rows.length === 0) return `${title}额度，暂无数据`
      const parts = []
      for (const balance of balances) {
        const total = formatMoney(balance.total, balance.currency)
        const label = typeof balance.label === 'string' && balance.label !== ''
          ? `${balance.currency} ${balance.label}`
          : `${balance.currency} 余额`
        parts.push(`${label} ${total}`)
      }
      for (const row of rows) {
        const { remaining } = quotaValues(row)
        const relative = formatRelativeReset(row.resetsAt, now)
        parts.push(`${row.label || windowLabel(row.key)}，剩余 ${formatPercent(remaining)}${relative ? `，${relative}` : ''}`)
      }
      const noReset = isBalanceKind(usageKind) ? '；余额制，无周期重置' : ''
      const unlimited = state.data?.unlimited === true ? '；额度无限' : ''
      return `${title}额度；${parts.join('；')}${unlimited}${noReset}；点击刷新`
    }

    function useCurrentProvider(directory, projectionProvider) {
      const subscribe = useCallback(callback => {
        if (!directory) return () => {}
        return directory.subscribe(callback)
      }, [directory])
      const read = useCallback(() => {
        if (!directory) return undefined
        const snapshot = directory.getSnapshot()
        return snapshot?.pending?.provider ?? snapshot?.current?.provider
      }, [directory])
      const directoryProvider = useSyncExternalStore(subscribe, read, read)
      return directoryProvider ?? projectionProvider
    }

    function QuotaRow({ row, now }) {
      const { remaining } = quotaValues(row)
      const tone = toneFor(remaining)
      const accent = accentFor(tone)
      const relative = formatRelativeReset(row.resetsAt, now)
      const exact = formatExactReset(row.resetsAt)
      return h('div', {
        className: 'dsh-cb-row',
        style: { '--cb-cell-accent': accent },
      }, [
        h('div', { className: 'dsh-cb-row-head', key: 'head' }, [
          h('span', { className: 'dsh-cb-row-label', key: 'label' }, row.label || windowLabel(row.key)),
          h('span', { className: 'dsh-cb-row-pct', key: 'value' }, formatPercent(remaining)),
        ]),
        h('div', { className: 'dsh-cb-track', key: 'track' },
          h('span', {
            className: 'dsh-cb-fill',
            style: { width: `${remaining ?? 0}%` },
          })),
        h('div', { className: 'dsh-cb-row-meta', key: 'meta' }, [
          h('span', { className: 'dsh-cb-row-relative', key: 'relative' }, relative || '未提供重置时间'),
          exact ? h('span', { className: 'dsh-cb-row-exact', key: 'exact' }, exact) : null,
        ]),
      ])
    }

    function BalanceRow({ balance }) {
      const tone = toneForBalance(balance.total, balance.currency)
      const details = []
      if (typeof balance.toppedUp === 'number') {
        details.push(h('span', { key: 'topped' }, ['充值 ', h('strong', { key: 'value' }, formatMoney(balance.toppedUp, balance.currency))]))
      }
      if (typeof balance.granted === 'number') {
        details.push(h('span', { key: 'granted' }, ['赠送 ', h('strong', { key: 'value' }, formatMoney(balance.granted, balance.currency))]))
      }
      if (typeof balance.limit === 'number') {
        details.push(h('span', { key: 'limit' }, ['上限 ', h('strong', { key: 'value' }, formatMoney(balance.limit, balance.currency))]))
      }
      if (typeof balance.used === 'number') {
        details.push(h('span', { key: 'used' }, ['已用 ', h('strong', { key: 'value' }, formatMoney(balance.used, balance.currency))]))
      }
      const label = typeof balance.label === 'string' && balance.label !== ''
        ? `${balance.currency} ${balance.label}`
        : `${balance.currency} 可用余额`
      return h('div', {
        className: 'dsh-cb-balance',
        style: { '--cb-cell-accent': accentFor(tone) },
      }, [
        h('div', { className: 'dsh-cb-balance-head', key: 'head' }, [
          h('span', { className: 'dsh-cb-balance-label', key: 'label' }, label),
          h('span', { className: 'dsh-cb-balance-value', key: 'value' }, formatMoney(balance.total, balance.currency)),
        ]),
        details.length > 0 ? h('div', { className: 'dsh-cb-balance-split', key: 'split' }, details) : null,
      ])
    }

    const summaryStore = (() => {
      let snapshot = { status: 'idle', fetchedAt: 0, values: {}, pending: [] }
      let inflight
      const listeners = new Set()
      const publish = next => {
        snapshot = next
        for (const listener of listeners) listener()
      }
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const read = async () => {
        const response = await fetch('/api/dsh-channel-balance/summaries', {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
        })
        const data = await response.json()
        if (!response.ok || data?.ok !== true) throw new Error(data?.message || `HTTP ${response.status}`)
        return data
      }
      const ensure = () => {
        if (inflight !== undefined) return inflight
        if (snapshot.status === 'ready' && Date.now() - snapshot.fetchedAt < 300_000) return Promise.resolve(snapshot)
        if (snapshot.status === 'error' && Date.now() - snapshot.fetchedAt < 60_000) return Promise.resolve(snapshot)
        if (snapshot.status !== 'ready') publish({ ...snapshot, status: 'loading' })
        inflight = (async () => {
          try {
            // The Host answers immediately with cached values plus a pending list.
            // Poll only while a background probe is still running.
            for (let attempt = 0; attempt < 25; attempt += 1) {
              const data = await read()
              const pending = Array.isArray(data.pending) ? data.pending : []
              publish({ status: 'ready', fetchedAt: Date.now(), values: data.summaries ?? {}, pending })
              if (pending.length === 0) return snapshot
              await wait(1200)
            }
            publish({ ...snapshot, pending: [] })
            return snapshot
          } catch {
            publish({
              ...snapshot,
              status: snapshot.status === 'ready' ? 'ready' : 'error',
              fetchedAt: Date.now(),
              pending: [],
            })
            return snapshot
          } finally {
            inflight = undefined
          }
        })()
        return inflight
      }
      return {
        subscribe: listener => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        getSnapshot: () => snapshot,
        ensure,
      }
    })()

    /** Resolve the compact provider-header hint for one provider summary. */
    function providerHeaderHint(snapshot, providerId) {
      if (snapshot?.status !== 'ready' || typeof providerId !== 'string' || providerId === '') return undefined
      const summary = snapshot.values?.[providerId]
      if (typeof summary?.short === 'string' && summary.short !== '') {
        return { text: summary.short, tone: summary.tone ?? 'muted' }
      }
      if (Array.isArray(snapshot.pending) && snapshot.pending.includes(providerId)) {
        return { text: '加载中…', tone: 'muted' }
      }
      return undefined
    }

    /**
     * DSH exposes per-model labels but no provider-group slot. The model menu's
     * MenuGroup headings are stable DOM markers (`data-menu-group-heading`), and
     * each rendered model option carries its provider id, so provider balances
     * are attached to the group heading instead of individual model rows.
     */
    function syncProviderHints() {
      if (typeof document === 'undefined') return
      const snapshot = summaryStore.getSnapshot()
      for (const section of document.querySelectorAll('[data-menu-group]')) {
        const heading = section.querySelector(':scope > [data-menu-group-heading]')
        if (heading === null) continue
        const label = section.querySelector('[data-dsh-cb-provider-id]')
        const hint = providerHeaderHint(snapshot, label?.getAttribute('data-dsh-cb-provider-id'))
        let element = heading.querySelector(':scope > .dsh-cb-provider-hint')
        if (hint === undefined) {
          element?.remove()
          heading.classList.remove('dsh-cb-provider-heading')
          continue
        }
        if (element === null) {
          element = document.createElement('span')
          element.className = 'dsh-cb-provider-hint'
          heading.appendChild(element)
        }
        if (element.textContent !== hint.text) element.textContent = hint.text
        element.setAttribute('data-tone', hint.tone)
        heading.classList.add('dsh-cb-provider-heading')
      }
    }

    function ModelBalanceLabel({ provider, model, placement }) {
      useEffect(() => { void summaryStore.ensure() }, [])
      const snapshot = useSyncExternalStore(summaryStore.subscribe, summaryStore.getSnapshot, summaryStore.getSnapshot)
      useEffect(() => { syncProviderHints() }, [snapshot, placement, provider?.id])
      return h('span', {
        className: 'dsh-cb-model-label',
        'data-dsh-cb-provider-id': placement === 'option' && typeof provider?.id === 'string' ? provider.id : undefined,
      }, h('span', { className: 'dsh-cb-model-name' }, model.name))
    }

    function preferredReasoningEffort(model) {
      const efforts = Array.isArray(model?.reasoning?.efforts) ? model.reasoning.efforts : []
      return efforts.some(effort => effort.id === 'high') ? 'high' : undefined
    }

    function usePreferredReasoning(directory, selectModel) {
      const lastModel = useRef(undefined)
      const sawSelection = useRef(false)
      useEffect(() => {
        if (!directory || typeof selectModel !== 'function') return undefined
        const check = () => {
          const snapshot = directory.getSnapshot()
          if (!snapshot) return
          const current = snapshot.current
          const key = current ? `${current.provider}/${current.model}` : undefined
          // A real model switch is initiated through the directory and exposes
          // a non-null `pending` state. Passive session sync must not trigger.
          if (snapshot.pending) {
            if (lastModel.current !== undefined) sawSelection.current = true
            return
          }
          if (current && lastModel.current === undefined) {
            lastModel.current = key
            return
          }
          if (!current) return
          if (!sawSelection.current) {
            lastModel.current = key
            return
          }
          sawSelection.current = false
          if (lastModel.current === key) return
          const group = Array.isArray(snapshot.groups)
            ? snapshot.groups.find(candidate => candidate.id === current.provider)
            : undefined
          const model = group?.models?.find(candidate => candidate.id === current.model)
          const preferred = preferredReasoningEffort(model)
          lastModel.current = key
          if (preferred === undefined || current.reasoningEffort === preferred) return
          void selectModel({ provider: current.provider, model: current.model, reasoningEffort: preferred }).catch(() => {})
        }
        check()
        return directory.subscribe(check)
      }, [directory, selectModel])
    }

    function UsageBadge({ directory, loadDirectory, sessionId, useProjection, selectModel }) {
      const projectionProvider = useProjection('modelSelection', value => {
        const selection = value?.next ?? value?.lastUsed
        return selection?.provider
      })
      const provider = useCurrentProvider(directory, projectionProvider)
      const usageKind = providerUsageKind(provider)
      const visible = usageKind !== undefined
      const balanceMode = isBalanceKind(usageKind)
      const customMode = usageKind === 'custom'
      const requestedProvider = requestProviderId(provider)
      const [state, setState] = useState({ phase: 'loading', data: undefined, provider: undefined })
      const [hovered, setHovered] = useState(false)
      const [focused, setFocused] = useState(false)
      const [now, setNow] = useState(() => Date.now())
      const autoRefreshPaused = useRef(false)
      const open = hovered || focused

      usePreferredReasoning(directory, selectModel)

      useEffect(() => {
        if (directory) loadDirectory?.()
      }, [directory])

      const load = useCallback(async (providerId, signal, force = false) => {
        setState(previous => previous.provider === providerId
          ? { ...previous, phase: previous.data ? previous.phase : 'loading' }
          : { phase: 'loading', data: undefined, provider: providerId })
        try {
          const suffix = force ? '&refresh=1' : ''
          const response = await fetch(`/api/dsh-channel-balance/provider?provider=${encodeURIComponent(providerId)}${suffix}`, {
            method: 'GET',
            cache: 'no-store',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
            signal,
          })
          const data = await response.json()
          if (signal?.aborted) return
          autoRefreshPaused.current = data?.ok === false
          setState({ phase: 'ready', data, provider: providerId })
        } catch (error) {
          if (signal?.aborted) return
          autoRefreshPaused.current = true
          setState({
            phase: 'ready',
            provider: providerId,
            data: {
              ok: false,
              error: 'request_failed',
              message: error instanceof Error ? error.message : String(error),
            },
          })
        }
      }, [])

      useEffect(() => {
        if (!visible || requestedProvider === undefined) return undefined
        const controller = new AbortController()
        autoRefreshPaused.current = false
        setState({ phase: 'loading', data: undefined, provider: requestedProvider })
        void load(requestedProvider, controller.signal)
        const timer = setInterval(() => {
          if (!autoRefreshPaused.current) void load(requestedProvider, controller.signal)
        }, 300_000)
        return () => {
          controller.abort()
          clearInterval(timer)
        }
      }, [visible, requestedProvider, load])

      useEffect(() => {
        if (!visible || balanceMode) return undefined
        const timer = setInterval(() => setNow(Date.now()), 30_000)
        return () => clearInterval(timer)
      }, [visible, balanceMode])

      useEffect(() => {
        if (open && !balanceMode) setNow(Date.now())
      }, [open, balanceMode])

      if (!visible) return null

      const rows = rowsOf(state)
      const balances = balancesOf(state)
      const tone = overallTone(state, usageKind)
      const accent = accentFor(tone)
      const firstBalance = primaryBalance(balances)
      const failed = state.data?.ok === false
      const tipId = `dsh-cb-tip-${String(sessionId ?? 'session').replace(/[^a-zA-Z0-9_-]/g, '')}`
      const displayName = state.data?.displayName ?? displayNameForKind(usageKind, provider)
      const brand = state.data?.brand ?? (balanceMode ? 'DeepSeek' : usageKind === 'opencode-go' ? 'Go' : displayName)
      const hasContent = balances.length > 0 || rows.length > 0
      const triggerChildren = [
        h('span', { className: 'dsh-cb-status-dot', 'aria-hidden': true, key: 'dot' }),
        h('span', { className: 'dsh-cb-brand', key: 'brand' }, brand),
      ]

      if (state.phase === 'loading') {
        triggerChildren.push(h('span', { className: 'dsh-cb-loading-text', key: 'loading' }, '同步中'))
      } else if (failed) {
        triggerChildren.push(h('span', { className: 'dsh-cb-error-text', key: 'error' }, errorLabel(state)))
      } else if (usageKind === 'opencode-go') {
        if (rows.length === 0) {
          triggerChildren.push(h('span', { className: 'dsh-cb-loading-text', key: 'empty' }, '暂无数据'))
        } else {
          triggerChildren.push(h('span', { className: 'dsh-cb-divider', 'aria-hidden': true, key: 'divider' }))
          triggerChildren.push(h('span', { className: 'dsh-cb-metrics', key: 'metrics' },
            rows.map(row => {
              const remainingValue = quotaValues(row).remaining
              return h('span', {
                className: 'dsh-cb-metric',
                style: { '--cb-cell-accent': accentFor(toneFor(remainingValue)) },
                key: row.key,
              }, [
                h('span', { className: 'dsh-cb-metric-label', key: 'label' }, windowLabel(row.key)),
                h('span', { className: 'dsh-cb-metric-value', key: 'value' }, formatPercent(remainingValue)),
              ])
            })))
        }
      } else if (!hasContent) {
        triggerChildren.push(h('span', { className: 'dsh-cb-loading-text', key: 'empty' }, '暂无数据'))
      } else {
        const metricLabel = customMode
          ? state.data?.kind === 'newapi' && state.data?.unlimited === true ? '额度' : rows.length > 0 ? '额度' : '余额'
          : '余额'
        const metricValue = customMode
          ? state.data?.short ?? (firstBalance === undefined ? '--' : formatMoney(firstBalance.total, firstBalance.currency))
          : firstBalance === undefined ? '--' : formatMoney(firstBalance.total, firstBalance.currency)
        triggerChildren.push(h('span', { className: 'dsh-cb-divider', 'aria-hidden': true, key: 'divider' }))
        triggerChildren.push(h('span', { className: 'dsh-cb-metrics', key: 'balance' },
          h('span', { className: 'dsh-cb-metric' }, [
            h('span', { className: 'dsh-cb-metric-label', key: 'label' }, metricLabel),
            h('span', { className: 'dsh-cb-metric-value', key: 'value' }, metricValue),
          ])))
      }

      let tooltipBody
      if (state.phase === 'loading') {
        tooltipBody = h('div', { className: 'dsh-cb-pop-message', key: 'loading' }, [
          h('div', { className: 'dsh-cb-pop-message-title', key: 'title' }, '正在同步额度'),
          h('div', { className: 'dsh-cb-pop-message-body', key: 'body' }, `正在从 ${displayName} 读取最新余额…`),
        ])
      } else if (failed) {
        tooltipBody = h('div', { className: 'dsh-cb-pop-message', key: 'error' }, [
          h('div', { className: 'dsh-cb-pop-message-title', key: 'title' }, '额度读取失败'),
          h('div', { className: 'dsh-cb-pop-message-body', key: 'body' }, state.data?.message || '未知错误'),
          h('div', { className: 'dsh-cb-pop-message-hint', key: 'hint' }, '检查该渠道的凭据或网络后点击徽标重试；失败后已暂停自动刷新。'),
        ])
      } else if (!hasContent) {
        tooltipBody = h('div', { className: 'dsh-cb-pop-message', key: 'empty' }, [
          h('div', { className: 'dsh-cb-pop-message-title', key: 'title' }, '暂无额度数据'),
          h('div', { className: 'dsh-cb-pop-message-body', key: 'body' }, '上游没有返回可识别的余额或额度窗口。'),
        ])
      } else {
        const blocks = []
        balances.forEach((balance, index) => blocks.push(h(BalanceRow, {
          balance,
          key: `balance-${balance.currency}-${index}`,
        })))
        rows.forEach((row, index) => blocks.push(h(QuotaRow, {
          row,
          now,
          key: `window-${row.key}-${index}`,
        })))
        if (customMode) {
          const note = state.data?.kind === 'newapi'
            ? `来源：${sourceLabel(state.data)} · 查询路径已记忆${state.data?.unlimited === true ? ' · 无限额度' : ''}`
            : `来源：${sourceLabel(state.data)}${rows.length > 0 ? ' · 查询路径已记忆' : ' · 余额制，无周期性重置'}`
          blocks.push(h('div', { className: 'dsh-cb-balance-note', key: 'source' }, note))
        } else if (balanceMode) {
          blocks.push(h('div', { className: 'dsh-cb-balance-note', key: 'note' },
            `来源：${sourceLabel(state.data)} · 余额制，无周期性重置；充值到账或调用后会更新。`))
        }
        tooltipBody = h('div', { key: 'content' }, blocks)
      }

      const popover = open ? h('div', {
        id: tipId,
        role: 'tooltip',
        className: 'dsh-cb-popover',
      }, [
        h('div', { className: 'dsh-cb-pop-head', key: 'head' }, [
          h('div', { key: 'title' }, [
            h('div', { className: 'dsh-cb-pop-title', key: 'title' }, balanceMode ? `${displayName} 余额` : displayName),
            h('div', { className: 'dsh-cb-pop-sub', key: 'sub' }, customMode
              ? '余额 / 额度 · 每 5 分钟自动刷新'
              : balanceMode ? '充值 / 赠送额度 · 每 5 分钟自动刷新' : '剩余额度 · 每 5 分钟自动刷新'),
          ]),
          h('span', { className: 'dsh-cb-pill', key: 'pill' }, statusLabel(state, tone, usageKind)),
        ]),
        tooltipBody,
        state.phase === 'ready' && !failed && hasContent
          ? h('div', { className: 'dsh-cb-foot', key: 'foot' }, [
              h('span', { key: 'updated' }, ['更新于 ', h('strong', { key: 'time' }, formatUpdatedAt(state.data?.fetchedAt))]),
              h('span', { key: 'hint' }, '点击徽标刷新'),
            ])
          : null,
      ]) : null

      return h('div', {
        className: 'dsh-cb-root',
        'data-channel-balance': 'root',
        'data-provider-usage': usageKind,
        'data-provider-id': provider,
        'data-tone': tone,
        style: { '--cb-accent': accent },
        onMouseEnter: () => setHovered(true),
        onMouseLeave: () => setHovered(false),
      }, [
        h('button', {
          type: 'button',
          className: 'dsh-cb-trigger',
          'data-channel-balance': 'badge',
          'aria-label': buildAriaLabel(state, now, usageKind, provider),
          'aria-describedby': open ? tipId : undefined,
          'aria-expanded': open,
          'aria-live': 'polite',
          onFocus: () => setFocused(true),
          onBlur: () => setFocused(false),
          onClick: () => { void load(requestedProvider, undefined, true) },
          key: 'trigger',
        }, triggerChildren),
        popover,
      ])
    }

    function apply(ctx) {
      ensureStyles()
      ctx.inject(['slots', 'modelDirectories', 'remote'], scope => {
        const models = scope.modelDirectories
        const remote = scope.remote
        const selectModel = typeof remote?.session?.selectModel === 'function'
          ? (sessionId, selection) => remote.session.selectModel({ sessionId, ...selection })
          : undefined

        scope.slots.inject('conversation.input.model.label', () => scope.slots.register({
          name: 'conversation.input.model.label',
        }, ModelBalanceLabel))

        scope.slots.inject('conversation.input.right', () => scope.slots.register({
          name: 'conversation.input.right',
          id: 'channel-balance',
          order: 40,
          inject: sessionId => {
            try {
              const directory = models.directoryFor(sessionId)
              return {
                sessionId,
                directory: directory.store,
                loadDirectory: () => { void directory.load().catch(() => {}) },
                selectModel: selectModel === undefined
                  ? undefined
                  : selection => selectModel(sessionId, selection),
              }
            } catch {
              return {
                sessionId,
                directory: undefined,
                loadDirectory: () => {},
                selectModel: undefined,
              }
            }
          },
        }, UsageBadge))
      })
    }

    exports.inject = ['slots', 'modelDirectories', 'remote', 'remote.session']
    exports.__test = {
      accentFor,
      buildAriaLabel,
      formatExactReset,
      formatMoney,
      formatRelativeReset,
      formatUpdatedAt,
      overallTone,
      preferredReasoningEffort,
      providerHeaderHint,
      providerUsageKind,
      quotaValues,
      requestProviderId,
      statusLabel,
      toneFor,
      toneForBalance,
      toneLabel,
      windowLabel,
    }
    exports.apply = apply
    return module.exports
  },
})
//# sourceMappingURL=client.js.map
