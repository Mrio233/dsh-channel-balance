window.__ModuleLoader__.load({
  id: `dsh-opencode-go-usage`,
  factory: require => {
    var module = { exports: {} }
    var exports = module.exports
    const React = require('react')
    const { useCallback, useEffect, useState, useSyncExternalStore } = React
    const h = React.createElement
    const STYLE_ID = 'dsh-opencode-go-usage-styles-v2'
    const STYLES = `
      .dsh-ocg-root {
        --ocg-accent: var(--dsw-alias-state-success-primary, #22c55e);
        display: inline-flex;
        position: relative;
        align-items: center;
        font-family: inherit;
        line-height: 1;
      }
      .dsh-ocg-trigger {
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
      .dsh-ocg-trigger:hover {
        background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06));
        border-color: var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-ocg-trigger:focus-visible {
        outline: 2px solid color-mix(in srgb, var(--ocg-accent) 42%, transparent);
        outline-offset: 1px;
        background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, .06));
      }
      .dsh-ocg-status-dot {
        width: 6px;
        height: 6px;
        flex: none;
        border-radius: 50%;
        background: var(--ocg-accent);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--ocg-accent) 10%, transparent);
      }
      .dsh-ocg-brand {
        font-size: 10px;
        font-weight: 600;
        letter-spacing: .01em;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-ocg-divider {
        width: 1px;
        height: 11px;
        flex: none;
        margin: 0 1px;
        background: var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
      }
      .dsh-ocg-metrics {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .dsh-ocg-metric {
        display: flex;
        align-items: baseline;
        gap: 3px;
      }
      .dsh-ocg-metric-label {
        font-size: 9px;
        line-height: 1;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-ocg-metric-value {
        font-size: 10.5px;
        font-weight: 600;
        line-height: 1;
        color: var(--dsw-alias-label-primary, #111);
        font-variant-numeric: tabular-nums;
      }
      .dsh-ocg-loading-text,
      .dsh-ocg-error-text {
        font-size: 10px;
        font-weight: 450;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-ocg-error-text {
        color: var(--dsw-alias-state-error-primary, #ef4444);
      }
      .dsh-ocg-spinner {
        width: 12px;
        height: 12px;
        flex: none;
        border-radius: 50%;
        border: 1.5px solid color-mix(in srgb, var(--ocg-accent) 16%, transparent);
        border-top-color: var(--ocg-accent);
        animation: dsh-ocg-spin .8s linear infinite;
      }
      .dsh-ocg-popover {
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
        animation: dsh-ocg-arrive .12s ease-out;
      }
      .dsh-ocg-popover::after {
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
      .dsh-ocg-pop-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 0 1px 8px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-ocg-pop-title {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--dsw-alias-label-primary, #111);
        letter-spacing: -.005em;
      }
      .dsh-ocg-pop-sub {
        margin-top: 3px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-ocg-pill {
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
      .dsh-ocg-pill::before {
        content: '';
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--ocg-accent);
      }
      .dsh-ocg-row {
        position: relative;
        padding: 8px 1px 7px;
        border-radius: 0;
        background: transparent;
        border: 0;
      }
      .dsh-ocg-row + .dsh-ocg-row {
        margin-top: 0;
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-ocg-row-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
      }
      .dsh-ocg-row-label {
        font-size: 10px;
        font-weight: 550;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-ocg-row-pct {
        font-size: 11px;
        font-weight: 650;
        color: color-mix(in srgb, var(--ocg-cell-accent) 42%, var(--dsw-alias-label-primary, #111));
        font-variant-numeric: tabular-nums;
      }
      .dsh-ocg-track {
        height: 3px;
        margin: 6px 0 5px;
        overflow: hidden;
        border-radius: 999px;
        background: var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-ocg-fill {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: var(--ocg-cell-accent);
        transition: width .25s ease;
      }
      .dsh-ocg-row-meta {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        font-size: 9px;
        color: var(--dsw-alias-label-secondary, #59606a);
        font-variant-numeric: tabular-nums;
      }
      .dsh-ocg-row-relative {
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-ocg-row-exact {
        flex: none;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-ocg-foot {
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
      .dsh-ocg-foot strong {
        color: var(--dsw-alias-label-secondary, #59606a);
        font-weight: 500;
      }
      .dsh-ocg-pop-message {
        padding: 10px 1px 7px;
      }
      .dsh-ocg-pop-message-title {
        font-size: 10.5px;
        font-weight: 600;
        color: var(--dsw-alias-label-primary, #111);
      }
      .dsh-ocg-pop-message-body {
        margin-top: 4px;
        font-size: 10px;
        line-height: 1.5;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-ocg-pop-message-hint {
        margin-top: 4px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-ocg-pop-message-error .dsh-ocg-pop-message-title {
        color: var(--dsw-alias-state-error-primary, #ef4444);
      }
      @keyframes dsh-ocg-spin {
        to { transform: rotate(360deg); }
      }
      @keyframes dsh-ocg-arrive {
        from { opacity: 0; transform: translateY(3px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .dsh-ocg-balance {
        padding: 9px 1px 8px;
      }
      .dsh-ocg-balance + .dsh-ocg-balance {
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
      }
      .dsh-ocg-balance-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
      }
      .dsh-ocg-balance-label {
        font-size: 10px;
        font-weight: 550;
        color: var(--dsw-alias-label-secondary, #59606a);
      }
      .dsh-ocg-balance-value {
        font-size: 19px;
        font-weight: 650;
        line-height: 1;
        color: var(--dsw-alias-label-primary, #111);
        font-variant-numeric: tabular-nums;
      }
      .dsh-ocg-balance-split {
        display: flex;
        gap: 12px;
        margin-top: 5px;
        font-size: 9px;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      .dsh-ocg-balance-split strong {
        color: var(--dsw-alias-label-secondary, #59606a);
        font-weight: 500;
        font-variant-numeric: tabular-nums;
      }
      .dsh-ocg-balance-note {
        margin-top: 4px;
        padding-top: 8px;
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .04));
        font-size: 9px;
        line-height: 1.5;
        color: var(--dsw-alias-label-tertiary, #8b8f96);
      }
      @media (max-width: 480px) {
        .dsh-ocg-trigger { gap: 5px; padding-right: 5px; }
        .dsh-ocg-brand { display: none; }
        .dsh-ocg-metrics { gap: 6px; }
      }
      @media (prefers-reduced-motion: reduce) {
        .dsh-ocg-trigger { transition: none; }
        .dsh-ocg-popover { animation: none; }
        .dsh-ocg-spinner { animation-duration: 1.8s; }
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
      if (key === 'week') return '周'
      if (key === 'month') return '月'
      return key || '--'
    }

    function providerUsageKind(providerId) {
      if (isOpenCodeGoProvider(providerId)) return 'opencode-go'
      if (providerId === 'deepseek-official' || providerId === 'deepseek-account') return providerId
      return undefined
    }

    function isBalanceKind(kind) {
      return kind === 'deepseek-official' || kind === 'deepseek-account'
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
      const threshold = currency === 'USD' ? 2 : 10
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
      if (isBalanceKind(usageKind)) {
        if (state.data?.isAvailable === false) return 'danger'
        const first = primaryBalance(balancesOf(state))
        return toneForBalance(first?.total, first?.currency)
      }
      return toneFor(lowestRemaining(state))
    }

    function errorLabel(state) {
      return state.data?.error === 'credential_missing' ? '未配置' : '读取失败'
    }

    function statusLabel(state, tone, usageKind = 'opencode-go') {
      if (state.phase === 'loading') return '正在同步'
      if (state.data?.ok === false) return '读取失败'
      if (isBalanceKind(usageKind)) {
        if (state.data?.isAvailable === false) return '余额不可用'
        if (tone === 'danger') return '余额不足'
        if (tone === 'warn') return '余额偏低'
        if (tone === 'good') return '余额可用'
        return '暂无余额'
      }
      return toneLabel(tone)
    }

    function buildAriaLabel(state, now, usageKind = 'opencode-go') {
      const title = usageKind === 'deepseek-account' ? 'DeepSeek 账号' : isBalanceKind(usageKind) ? 'DeepSeek' : 'OpenCode Go'
      if (state.phase === 'loading') return `${title}，正在读取额度`
      if (state.data?.ok === false) return `${title}额度读取失败：${state.data.message}`
      if (isBalanceKind(usageKind)) {
        const balances = balancesOf(state)
        if (balances.length === 0) return `${title}余额，暂无数据`
        const parts = balances.map(balance => {
          const total = formatMoney(balance.total, balance.currency)
          const toppedUp = formatMoney(balance.toppedUp, balance.currency)
          const granted = formatMoney(balance.granted, balance.currency)
          return `${balance.currency} 可用余额 ${total}，充值余额 ${toppedUp}，赠送余额 ${granted}`
        })
        return `${title}余额；${parts.join('；')}；余额制，无周期重置；点击刷新`
      }
      const rows = rowsOf(state)
      if (rows.length === 0) return `${title}剩余额度，暂无数据`
      const parts = rows.map(row => {
        const { remaining } = quotaValues(row)
        const relative = formatRelativeReset(row.resetsAt, now)
        return `${row.label || windowLabel(row.key)}，剩余 ${formatPercent(remaining)}${relative ? `，${relative}` : ''}`
      })
      return `${title}剩余额度；${parts.join('；')}；点击刷新`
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
        className: 'dsh-ocg-row',
        style: { '--ocg-cell-accent': accent },
      }, [
        h('div', { className: 'dsh-ocg-row-head', key: 'head' }, [
          h('span', { className: 'dsh-ocg-row-label', key: 'label' }, row.label || windowLabel(row.key)),
          h('span', { className: 'dsh-ocg-row-pct', key: 'value' }, formatPercent(remaining)),
        ]),
        h('div', { className: 'dsh-ocg-track', key: 'track' },
          h('span', {
            className: 'dsh-ocg-fill',
            style: { width: `${remaining ?? 0}%` },
          })),
        h('div', { className: 'dsh-ocg-row-meta', key: 'meta' }, [
          h('span', { className: 'dsh-ocg-row-relative', key: 'relative' }, relative || '未提供重置时间'),
          exact ? h('span', { className: 'dsh-ocg-row-exact', key: 'exact' }, exact) : null,
        ]),
      ])
    }

    function BalanceRow({ balance }) {
      const tone = toneForBalance(balance.total, balance.currency)
      return h('div', {
        className: 'dsh-ocg-balance',
        style: { '--ocg-cell-accent': accentFor(tone) },
      }, [
        h('div', { className: 'dsh-ocg-balance-head', key: 'head' }, [
          h('span', { className: 'dsh-ocg-balance-label', key: 'label' }, `${balance.currency} 可用余额`),
          h('span', { className: 'dsh-ocg-balance-value', key: 'value' }, formatMoney(balance.total, balance.currency)),
        ]),
        h('div', { className: 'dsh-ocg-balance-split', key: 'split' }, [
          h('span', { key: 'topped' }, ['充值 ', h('strong', { key: 'value' }, formatMoney(balance.toppedUp, balance.currency))]),
          h('span', { key: 'granted' }, ['赠送 ', h('strong', { key: 'value' }, formatMoney(balance.granted, balance.currency))]),
        ]),
      ])
    }

    function UsageBadge({ directory, loadDirectory, sessionId, useProjection }) {
      const projectionProvider = useProjection('modelSelection', value => {
        const selection = value?.next ?? value?.lastUsed
        return selection?.provider
      })
      const provider = useCurrentProvider(directory, projectionProvider)
      const usageKind = providerUsageKind(provider)
      const visible = usageKind !== undefined
      const balanceMode = isBalanceKind(usageKind)
      const [state, setState] = useState({ phase: 'loading', data: undefined, provider: undefined })
      const [hovered, setHovered] = useState(false)
      const [focused, setFocused] = useState(false)
      const [now, setNow] = useState(() => Date.now())
      const open = hovered || focused

      useEffect(() => {
        if (directory) loadDirectory?.()
      }, [directory])

      const load = useCallback(async (requestedProvider, signal) => {
        setState(previous => previous.provider === requestedProvider
          ? { ...previous, phase: previous.data ? previous.phase : 'loading' }
          : { phase: 'loading', data: undefined, provider: requestedProvider })
        try {
          const response = await fetch(`/api/dsh-usage?provider=${encodeURIComponent(requestedProvider)}`, {
            method: 'GET',
            cache: 'no-store',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
            signal,
          })
          const data = await response.json()
          if (signal?.aborted) return
          setState({ phase: 'ready', data, provider: requestedProvider })
        } catch (error) {
          if (signal?.aborted) return
          setState({
            phase: 'ready',
            provider: requestedProvider,
            data: {
              ok: false,
              error: 'request_failed',
              message: error instanceof Error ? error.message : String(error),
            },
          })
        }
      }, [])

      useEffect(() => {
        if (!visible) return undefined
        const controller = new AbortController()
        setState({ phase: 'loading', data: undefined, provider: usageKind })
        void load(usageKind, controller.signal)
        const timer = setInterval(() => { void load(usageKind, controller.signal) }, 300_000)
        return () => {
          controller.abort()
          clearInterval(timer)
        }
      }, [visible, usageKind, load])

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
      const tipId = `dsh-ocg-tip-${String(sessionId ?? 'session').replace(/[^a-zA-Z0-9_-]/g, '')}`
      const title = usageKind === 'deepseek-account' ? 'DeepSeek 账号' : balanceMode ? 'DeepSeek' : 'OpenCode Go'
      const triggerChildren = [
        h('span', { className: 'dsh-ocg-status-dot', 'aria-hidden': true, key: 'dot' }),
        h('span', { className: 'dsh-ocg-brand', key: 'brand' }, balanceMode ? 'DeepSeek' : 'Go'),
      ]

      if (state.phase === 'loading') {
        triggerChildren.push(h('span', { className: 'dsh-ocg-loading-text', key: 'loading' }, '同步中'))
      } else if (failed) {
        triggerChildren.push(h('span', { className: 'dsh-ocg-error-text', key: 'error' }, errorLabel(state)))
      } else if (balanceMode) {
        if (firstBalance === undefined) {
          triggerChildren.push(h('span', { className: 'dsh-ocg-loading-text', key: 'empty' }, '暂无数据'))
        } else {
          triggerChildren.push(h('span', { className: 'dsh-ocg-divider', 'aria-hidden': true, key: 'divider' }))
          triggerChildren.push(h('span', { className: 'dsh-ocg-metrics', key: 'balance' },
            h('span', { className: 'dsh-ocg-metric' }, [
              h('span', { className: 'dsh-ocg-metric-label', key: 'label' }, '余额'),
              h('span', { className: 'dsh-ocg-metric-value', key: 'value' }, formatMoney(firstBalance.total, firstBalance.currency)),
            ])))
        }
      } else if (rows.length === 0) {
        triggerChildren.push(h('span', { className: 'dsh-ocg-loading-text', key: 'empty' }, '暂无数据'))
      } else {
        triggerChildren.push(h('span', { className: 'dsh-ocg-divider', 'aria-hidden': true, key: 'divider' }))
        triggerChildren.push(h('span', { className: 'dsh-ocg-metrics', key: 'metrics' },
          rows.map(row => {
            const remainingValue = quotaValues(row).remaining
            return h('span', {
              className: 'dsh-ocg-metric',
              style: { '--ocg-cell-accent': accentFor(toneFor(remainingValue)) },
              key: row.key,
            }, [
              h('span', { className: 'dsh-ocg-metric-label', key: 'label' }, windowLabel(row.key)),
              h('span', { className: 'dsh-ocg-metric-value', key: 'value' }, formatPercent(remainingValue)),
            ])
          })))
      }

      const popover = open ? h('div', {
        id: tipId,
        role: 'tooltip',
        className: 'dsh-ocg-popover',
      }, [
        h('div', { className: 'dsh-ocg-pop-head', key: 'head' }, [
          h('div', { key: 'title' }, [
            h('div', { className: 'dsh-ocg-pop-title', key: 'title' }, balanceMode ? `${title} 余额` : title),
            h('div', { className: 'dsh-ocg-pop-sub', key: 'sub' }, balanceMode ? '充值 / 赠送额度 · 每 5 分钟自动刷新' : '剩余额度 · 每 5 分钟自动刷新'),
          ]),
          h('span', { className: 'dsh-ocg-pill', key: 'pill' }, statusLabel(state, tone, usageKind)),
        ]),
        state.phase === 'loading'
          ? h('div', { className: 'dsh-ocg-pop-message', key: 'loading' }, [
              h('div', { className: 'dsh-ocg-pop-message-title', key: 'title' }, '正在同步额度'),
              h('div', { className: 'dsh-ocg-pop-message-body', key: 'body' }, balanceMode ? '正在从 DeepSeek 读取最新余额…' : '正在从 OpenCode Go 读取最新的剩余额度…'),
            ])
          : failed
            ? h('div', { className: 'dsh-ocg-pop-message', key: 'error' }, [
                h('div', { className: 'dsh-ocg-pop-message-title', key: 'title' }, '额度读取失败'),
                h('div', { className: 'dsh-ocg-pop-message-body', key: 'body' }, state.data?.message || '未知错误'),
                h('div', { className: 'dsh-ocg-pop-message-hint', key: 'hint' }, balanceMode ? '检查 DEEPSEEK_API_KEY 或网络后点击徽标重试。' : '检查 OPENCODE_GO_API_KEY 或网络后点击徽标重试。'),
              ])
            : balanceMode
              ? balances.length === 0
                ? h('div', { className: 'dsh-ocg-pop-message', key: 'empty' }, [
                    h('div', { className: 'dsh-ocg-pop-message-title', key: 'title' }, '暂无余额数据'),
                    h('div', { className: 'dsh-ocg-pop-message-body', key: 'body' }, '上游没有返回可用的 DeepSeek 余额。'),
                  ])
                : h('div', { key: 'balances' }, [
                    ...balances.map(balance => h(BalanceRow, { balance, key: `${balance.currency}-${balance.total}` })),
                    h('div', { className: 'dsh-ocg-balance-note', key: 'note' }, `来源：${state.data?.source === 'account' ? 'DSH 账号' : 'DeepSeek API Key'} · 余额制，无周期性重置；充值到账或调用后会更新。`),
                  ])
              : rows.length === 0
                ? h('div', { className: 'dsh-ocg-pop-message', key: 'empty' }, [
                    h('div', { className: 'dsh-ocg-pop-message-title', key: 'title' }, '暂无额度数据'),
                    h('div', { className: 'dsh-ocg-pop-message-body', key: 'body' }, '上游没有返回 5 小时、本周或本月额度。'),
                  ])
                : rows.map(row => h(QuotaRow, { row, now, key: row.key })),
        state.phase === 'ready' && !failed && (balanceMode ? balances.length > 0 : rows.length > 0)
          ? h('div', { className: 'dsh-ocg-foot', key: 'foot' }, [
              h('span', { key: 'updated' }, ['更新于 ', h('strong', { key: 'time' }, formatUpdatedAt(state.data?.fetchedAt))]),
              h('span', { key: 'hint' }, '点击徽标刷新'),
            ])
          : null,
      ]) : null

      return h('div', {
        className: 'dsh-ocg-root',
        'data-opencode-go-usage': 'root',
        'data-provider-usage': usageKind,
        'data-tone': tone,
        style: { '--ocg-accent': accent },
        onMouseEnter: () => setHovered(true),
        onMouseLeave: () => setHovered(false),
      }, [
        h('button', {
          type: 'button',
          className: 'dsh-ocg-trigger',
          'data-opencode-go-usage': 'badge',
          'aria-label': buildAriaLabel(state, now, usageKind),
          'aria-describedby': open ? tipId : undefined,
          'aria-expanded': open,
          'aria-live': 'polite',
          onFocus: () => setFocused(true),
          onBlur: () => setFocused(false),
          onClick: () => { void load(usageKind) },
          key: 'trigger',
        }, triggerChildren),
        popover,
      ])
    }

    function apply(ctx) {
      ensureStyles()
      ctx.inject(['slots', 'modelDirectories'], scope => {
        const models = scope.modelDirectories
        scope.slots.inject('conversation.input.right', () => scope.slots.register({
          name: 'conversation.input.right',
          id: 'opencode-go-usage',
          order: 40,
          inject: sessionId => {
            try {
              const directory = models.directoryFor(sessionId)
              return {
                sessionId,
                directory: directory.store,
                loadDirectory: () => { void directory.load().catch(() => {}) },
              }
            } catch {
              return { sessionId, directory: undefined, loadDirectory: () => {} }
            }
          },
        }, UsageBadge))
      })
    }

    exports.inject = ['slots', 'modelDirectories']
    exports.__test = {
      accentFor,
      buildAriaLabel,
      formatExactReset,
      formatMoney,
      formatRelativeReset,
      formatUpdatedAt,
      overallTone,
      providerUsageKind,
      quotaValues,
      statusLabel,
      toneFor,
      toneForBalance,
      toneLabel,
    }
    exports.apply = apply
    return module.exports
  },
})
//# sourceMappingURL=client.js.map
