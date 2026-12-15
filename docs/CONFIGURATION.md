# Configuration and channel detection

## What the plugin does

`dsh-channel-balance` is a unified balance/usage extension for DSH. It follows the active model provider and exposes a compact Host-normalized snapshot for:

- OpenCode Go rolling quota;
- DeepSeek account wallet and DeepSeek API-key balance;
- custom OpenAI-compatible providers that speak either the Sub2API usage protocol or the NewAPI / One API billing protocol.

It also attaches a lightweight balance hint to provider headings in the model picker and applies a preferred `high` reasoning effort after model switches when the model supports it.

## Provider profile discovery

The Host does not require a second copy of your custom channel configuration. It reads the live DSH model registry and settings:

```js
const providers = ctx.llm.listProviders()
const configurable = ctx.llm.listConfigurableProviders()
const namespaces = ctx.get('settings').describe({ redactSecrets: true })
```

For a custom provider such as `zijian`, the plugin:

1. Finds its configurable entry and `settingsNs` / `settingsPath`.
2. Traverses the live settings profile to obtain `baseURL` and `apiKeyEnv`.
3. Reads `displayName` if present; otherwise uses the registry name.
4. Resolves the credential through `ctx.credentials.resolve(apiKeyEnv)`.

Example:

```yaml
providers:
  zijian:
    apiKeyEnv: ZIJIAN_API_KEY
    api: openai-responses
    baseURL: https://zzjgpt.cc
    displayName: codex
    models:
      - id: gpt-6-astra
        name: gpt-6-astra
        reasoningEfforts:
          high: high
          max: max

  grok-pojia:
    displayName: grok-破甲
    apiKeyEnv: GROK_POJIA_API_KEY
    api: openai-responses
    baseURL: https://api.aivkey.com/v1
    models:
      - id: grok-4.6
        name: Grok 4.6
        reasoningEfforts:
          low: low
          high: high
          max: max
```

Only providers with both `baseURL` and `apiKeyEnv` are treated as queryable custom channels. Built-in adapters are recognized by provider id:

- `opencode-go`
- `deepseek-official`
- `deepseek-account`

## Built-in adapters

### OpenCode Go

```text
GET https://opencode.ai/zen/go/v1/usage
Authorization: Bearer <OPENCODE_GO_API_KEY>
```

The Host normalizes `usage.rolling`, `usage.weekly`, and `usage.monthly` into:

```json
{
  "key": "week",
  "label": "本周",
  "percentRemaining": 75,
  "resetsAt": "2026-12-15T04:00:00.000Z"
}
```

### DeepSeek account

The Host first calls the signed-in DSH account service:

```js
const account = ctx.get('deepseekAccount')
const details = await account.getBalance({
  version: process.env.DSH_CLIENT_VERSION ?? '0.3.0-rc.1',
  locale: 'zh-CN',
  timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
})
```

The account service returns recharge (`value`) and bonus (`bonusWallets`) wallets separately. The plugin sums them per currency and reports the source as `DSH 账号`.

If the account service is unavailable, signed out, or fails, the Host falls back to the DeepSeek API-key balance endpoint.

### DeepSeek API

```text
GET https://api.deepseek.com/user/balance
Authorization: Bearer <DEEPSEEK_API_KEY>
```

The balance is shown as a wallet row with total, recharge, and granted amounts. No reset countdown is invented.

## Sub2API auto-detection

### Candidate paths

For a custom provider, the candidate list is built from its `baseURL`:

- If the base URL already ends in `/v1`, try:
  - `/v1/usage`
  - `/v1/sub2api/billing`
- Otherwise try:
  - `/v1/usage`
  - `/usage`
  - `/api/v1/usage`
  - `/v1/sub2api/billing`
  - `/sub2api/billing`

Each candidate is an authenticated request using the provider's own key:

```text
GET <candidate>
Authorization: Bearer <apiKeyEnv value>
Accept: application/json
```

A candidate only wins when its body is recognized as Sub2API usage.

### Successful-path memory

A winning endpoint is persisted in:

```text
%USERPROFILE%\.dsh\profiles\<profile>\.dsh-channel-balance\routes.json
```

The file contains only provider ids and endpoint locators, for example:

```json
{
  "zijian": "https://zzjgpt.cc/v1/usage",
  "grok-pojia": "https://api.aivkey.com/v1/usage",
  "newapi": "newapi:http://gateway/v1/dashboard/billing/subscription"
}
```

Sub2API entries are plain URLs; NewAPI entries carry the `newapi:` prefix.

It never contains credentials, headers, response bodies, prompts, or session data.

On each later request:

1. Try the remembered endpoint first.
2. If it succeeds, use it.
3. If it fails, delete the remembered entry and try every candidate again.
4. Remember the first endpoint that succeeds.

This is the desired behavior: normal requests hit one fixed path; abnormal failures trigger a full channel re-probe.

### Accepted response modes

`quota_limited`:

```json
{
  "mode": "quota_limited",
  "isValid": true,
  "quota": { "limit": 50, "used": 10, "remaining": 40, "unit": "USD" },
  "rate_limits": [
    { "window": "5h", "limit": 10, "used": 2, "remaining": 8, "reset_at": "2026-12-14T20:00:00.000Z" },
    { "window": "7d", "limit": 25, "used": 5, "remaining": 20 }
  ]
}
```

`unrestricted` wallet:

```json
{
  "mode": "unrestricted",
  "isValid": true,
  "planName": "钱包余额",
  "balance": 12.34,
  "remaining": 12.34,
  "unit": "USD"
}
```

`unrestricted` subscription:

```json
{
  "mode": "unrestricted",
  "isValid": true,
  "planName": "Pro",
  "remaining": 15,
  "unit": "USD",
  "subscription": {
    "daily_usage_usd": 2,
    "daily_limit_usd": 5,
    "weekly_usage_usd": 10,
    "weekly_limit_usd": 25,
    "monthly_usage_usd": 20,
    "monthly_limit_usd": 50,
    "expires_at": "2027-01-01T00:00:00Z"
  }
}
```

## NewAPI auto-detection

NewAPI / One API uses the same custom provider profile fields (`baseURL` + `apiKeyEnv`). After Sub2API candidates fail, the Host probes NewAPI subscription endpoints:

```text
baseURL ends in /v1:
  /v1/dashboard/billing/subscription

baseURL has no /v1:
  /v1/dashboard/billing/subscription
  /dashboard/billing/subscription
```

Once a subscription endpoint answers with `object: "billing_subscription"` and a numeric `hard_limit_usd`, the Host derives and requests:

```text
<same billing prefix>/usage    # /v1/dashboard/billing/usage or /dashboard/billing/usage
/api/status                    # public status, optional
```

All requests use the provider's own API key as `Authorization: Bearer <apiKeyEnv value>`.

Normalization:

- `usage.total_usage` is in hundredths of the display unit, so `used = total_usage / 100`.
- `/api/status` supplies `quota_display_type`: `USD`, `CNY`, or `TOKENS`. Missing or unavailable status defaults to `USD`.
- Finite token: `remaining = hard_limit_usd - used`; the popover shows remaining, total limit, and used quota.
- Unlimited token: NewAPI returns `hard_limit_usd = 100000000`; the plugin shows `无限` as the compact quota and `已用额度` in the popover instead of inventing a remaining balance.
- The successful subscription endpoint is remembered with a `newapi:` prefix, for example `"newapi": "newapi:http://gateway/v1/dashboard/billing/subscription"`. Sub2API entries remain plain URLs and stay backward compatible.

NewAPI responses are strict: non-JSON, HTTP errors, missing `hard_limit_usd`, or missing numeric `total_usage` are rejected as failures rather than displayed as balances.

## UI behavior

### Composer badge

- `opencode-go`: metrics for `5h`, `周`, and `月`.
- DeepSeek or custom wallet: a compact `余额` metric.
- Custom quota/subscription: a compact lowest-window or balance hint.
- NewAPI finite: a compact remaining balance, with `上限` and `已用` in the popover.
- NewAPI unlimited: compact `额度 无限`, with `USD 已用额度` (or the site display unit) in the popover.
- Unsupported/unconfigured: `未配置` or `读取失败`.
- Hover/focus: popover with balance rows and/or quota rows, source, path-memory indicator, update time, and manual refresh.

### Model-picker provider hint

The plugin uses DSH's `conversation.input.model.label` slot to tag each rendered model row with its provider id and stay subscribed to the summary store. Both the composer trigger and the model rows render clean model names only.

DSH has no dedicated provider-group slot. For provider headings, the plugin uses the model menu's stable `MenuGroup` markers (`data-menu-group` / `data-menu-group-heading`) together with the provider id from that group's model rows to append a tertiary hint beside each provider name:

```text
DeepSeek 账号     ¥8.71
DeepSeek API      ¥8.71
opencode-go       本月 74%
codex             $74.64
grok-破甲         $3.43
```

The hint is fetched asynchronously from `/api/dsh-channel-balance/summaries` and cached for five minutes. The route returns cached values immediately with a `pending` list while background probes continue; the client polls progressively and shows `加载中…` only when a provider still has no cached value. Hints never block the model menu and are removed when the menu closes or the summary is unavailable.

## Preferred reasoning effort

After a model switch settles, the plugin inspects the new model's catalog entry. If it advertises a `high` effort, the plugin calls:

```js
ctx.remote.session.selectModel({
  sessionId,
  provider,
  model,
  reasoningEffort: 'high',
})
```

Rules:

- Only runs when the provider/model pair changes.
- Does not override a later manual effort choice for the same model.
- Skips models without `high`.
- Uses the normal DSH selection path, so the Host and composer remain authoritative.

## Refresh and cache

| Item | Value |
|---|---|
| Background warm-up | Host start + every 60 seconds; refreshes after the 5-minute cache expires |
| Composer auto-refresh | 5 minutes |
| Model-picker summaries | 5 minutes + progressive polling while pending |
| Host success cache | 5 minutes |
| Manual refresh | `?refresh=1` bypasses the Host success cache |
| Candidate timeout | 15 seconds |
| Background summary probe timeout | 30 seconds |
| Summary route | Immediate cached response + `pending` list |
| Endpoint memory | Persistent across Host restarts; re-probed only after failure |

## HTTP routes

```text
GET /api/dsh-channel-balance/provider?provider=<id>
GET /api/dsh-channel-balance/provider?provider=<id>&refresh=1
GET /api/dsh-channel-balance/summaries
```

Compatibility aliases from earlier releases:

```text
GET /api/dsh-usage?provider=<id>
GET /api/dsh-opencode-go-usage?provider=<id>
GET /api/dsh-channel-balance
```

All are exact, same-origin routes with `auth: 'required'`.

## Error codes

| Code | Meaning |
|---|---|
| `credential_missing` | `apiKeyEnv` is not configured or has no value |
| `channel_unconfigured` | Provider has no usable `baseURL` |
| `invalid_base_url` | The configured URL cannot produce candidates |
| `network_error` | DNS/TLS/connection failure |
| `invalid_response` | Non-JSON response |
| `upstream_error` | Gateway returned a non-2xx response |
| `unexpected_response` | JSON did not match any recognized balance/usage shape |
| `internal_error` | Unexpected Host failure |

Errors are not written to the success cache. Background warm-up never retries a failed provider; summary reads and automatic badge refreshes stop retrying during the cooldown. A manual badge refresh can always recover immediately, and summary reads may retry one failed provider after five minutes.
