# Configuration

## Supported providers

The badge follows the provider id from DSH's per-session model directory:

| Provider id | Data source |
|---|---|
| `opencode-go` (also `*/opencode-go`) | OpenCode Go rolling quota API |
| `deepseek-account` | Signed-in DSH DeepSeek account wallet, with `DEEPSEEK_API_KEY` fallback |
| `deepseek-official` | `https://api.deepseek.com/user/balance` with `DEEPSEEK_API_KEY` |
| anything else | Badge hidden |

### OpenCode Go

The plugin expects a DSH `llm-pi-ai` provider whose provider id is exactly `opencode-go`:

```yaml
- id: llm-pi-ai
  config:
    providers:
      opencode-go:
        baseURL: https://opencode.ai/zen/go/v1
        apiKeyEnv: OPENCODE_GO_API_KEY
        models:
          - id: deepseek-v4.1-flash
            name: DeepSeek V4.1 Flash
            contextWindow: 1000000
            maxTokens: 384000
            input:
              - text
              - image
```

### DeepSeek

DSH's built-in DeepSeek deployments use:

- `deepseek-account` for the signed-in DeepSeek account route.
- `deepseek-official` for the API-key route.

No extra provider entry is required for these built-in routes. Configure a valid `DEEPSEEK_API_KEY` through DSH's credential/model settings for the API-key route.

## Credentials and account access

The Host resolves:

```js
await ctx.credentials.resolve('OPENCODE_GO_API_KEY')
await ctx.credentials.resolve('DEEPSEEK_API_KEY')
```

For `deepseek-account` the Host first calls the signed-in DSH account service:

```js
const account = ctx.get('deepseekAccount')
const details = await account.getBalance({
  version: process.env.DSH_CLIENT_VERSION ?? '0.3.0-rc.1',
  locale: 'zh-CN',
  timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
})
```

The account service reports recharge (`value`) and bonus (`bonusWallets`) wallets separately. The Host converts them to one total per currency. If the account service is unavailable, signed out, or fails, the Host falls back to `DEEPSEEK_API_KEY` and the official balance endpoint.

The API-key route calls:

```text
GET https://api.deepseek.com/user/balance
Authorization: Bearer <DEEPSEEK_API_KEY>
```

Expected upstream body:

```json
{
  "is_available": true,
  "balance_infos": [
    {
      "currency": "CNY",
      "total_balance": "88.50",
      "granted_balance": "8.50",
      "topped_up_balance": "80.00"
    }
  ]
}
```

Do not:

- put keys in `package.json`
- put keys in a client-side config
- commit `.credentials.yaml` or `.env`
- expose account tokens to the client

## What the UI shows

### OpenCode Go

| Window | Main badge label | Popover detail |
|---|---|---|
| 5h | `5h X%` | `X 小时 Y 分钟后重置` + exact reset time |
| week | `周 X%` | `X 天 Y 小时后重置` + exact reset time |
| month | `月 X%` | `X 天 Y 小时后重置` + exact reset time |

`X` is the remaining percentage: `100 - upstream.usage.<window>.percent`.

### DeepSeek

| Where | Content |
|---|---|
| Compact badge | `DeepSeek · 余额 ¥X.XX` using the primary currency |
| Popover | Every returned currency: available total, recharge balance, bonus balance |
| Status | `余额可用`, `余额偏低` (below 10 CNY or 2 USD), `余额不足` (zero), or `余额不可用` |
| Footer note | `余额制，无周期性重置；充值到账或调用后会更新。` |
| Source | `DSH 账号` or `DeepSeek API Key` depending on the path used |

DeepSeek does not expose a rolling/weekly/monthly reset window in this plugin; the UI does not invent one.

The badge is rendered only when the current session model provider is a supported provider. It disappears while switching to another provider.

## Refresh behavior

| Behavior | Value |
|---|---|
| Automatic refresh in the browser | 5 minutes |
| Host-side successful-response cache | 20 seconds per provider |
| Browser request cache | `no-store` |
| Upstream request timeout | 15 seconds |
| Manual refresh | Click the badge |

## HTTP routes

Current route:

```text
GET /api/dsh-usage?provider=opencode-go
GET /api/dsh-usage?provider=deepseek-account
GET /api/dsh-usage?provider=deepseek-official
```

Legacy route retained for old clients:

```text
GET /api/dsh-opencode-go-usage
```

Routes use `auth: 'required'` and are same-origin. They never return a key or raw upstream body.

### OpenCode Go success shape

```json
{
  "ok": true,
  "provider": "opencode-go",
  "kind": "windows",
  "displayName": "OpenCode Go",
  "fetchedAt": "2026-12-13T00:00:00.000Z",
  "windows": [
    {
      "key": "5h",
      "label": "5小时",
      "percentUsed": 5,
      "percentRemaining": 95,
      "resetsAt": "2026-12-13T03:18:24.000Z"
    }
  ]
}
```

### DeepSeek balance success shape

```json
{
  "ok": true,
  "provider": "deepseek-account",
  "kind": "balance",
  "displayName": "DeepSeek 账号",
  "source": "account",
  "fetchedAt": "2026-12-13T00:00:00.000Z",
  "isAvailable": true,
  "balances": [
    {
      "currency": "CNY",
      "total": 88.5,
      "granted": 8.5,
      "toppedUp": 80
    }
  ]
}
```

`source` is `account` for the DSH wallet path and `api-key` for the official endpoint path.

### Application-level errors

The route returns a JSON body; upstream failures use HTTP 200 with `ok: false`:

| `error` | Meaning |
|---|---|
| `credential_missing` | Required credential is not configured |
| `network_error` | DNS/TLS/connection failure |
| `invalid_response` | upstream returned a non-JSON response |
| `upstream_error` | upstream returned an HTTP error (for example an invalid API key) |
| `unexpected_response` | no recognized windows or balance data |

Invalid provider ids return HTTP 400 `invalid_provider`. An unexpected internal failure returns HTTP 500 `internal_error`; a cancelled request returns HTTP 499 `cancelled`.

## Provider-switch behavior

The client uses `modelDirectories.directoryFor(sessionId)` and subscribes to its snapshot store. It checks, in order:

1. `snapshot.pending.provider` while a model switch is committing
2. `snapshot.current.provider`

As a fallback it reads the session's `modelSelection` projection. The component keys its request and loading state by provider, so switching between Go and DeepSeek never renders stale data from the previous provider.
