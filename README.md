# dsh-channel-balance

A unified multi-channel balance and quota plugin for **DeepSeek Harness (DSH)**.

It adds a provider-aware balance/usage badge to the composer, compact balance hints next to provider headings in the model picker, and automatic Sub2API and NewAPI channel detection for your custom providers.

## What it does

- **OpenCode Go**: shows remaining `5h`, weekly, and monthly quota with reset countdowns.
- **DeepSeek**: shows official wallet balance for the signed-in DSH account or `DEEPSEEK_API_KEY`; wallet totals, recharge, and bonus are shown without inventing periodic limits.
- **Custom Sub2API channels**: detects providers configured in DSH with `baseURL` + `apiKeyEnv`, queries their Sub2API usage endpoint, and shows either wallet balance or quota/subscription windows under the provider's `displayName`.
- **Custom NewAPI channels**: detects providers configured in DSH with `baseURL` + `apiKeyEnv`, queries NewAPI's OpenAI-compatible billing endpoints, and shows remaining quota for finite tokens or `无限` plus used quota for unlimited tokens.
- **Model-picker provider hints**: each provider heading shows a compact summary such as `本月 75%`, `¥8.75`, `$74.64`, or `$3.43` once summaries load; individual model rows show only the model name.
- **Background warm-up**: the Host warms every queryable channel shortly after loading and keeps expired caches fresh in the background. Opening the model picker returns cached values immediately instead of waiting for every provider. Failed channels are not retried by the background loop.
- **Automatic path memory**: after a custom gateway answers successfully, that endpoint is remembered per provider. Later requests try only the remembered path; only a failure triggers a full re-probe of all candidate paths.
- **Preferred reasoning effort**: after switching to a different model, if that model supports `high`, DSH's reasoning effort is set to `high` instead of staying at `default`. A later manual effort choice for the same model is preserved.
- **Quiet native UI**: transparent composer trigger, status dot, themed popover, thin rules, and no gradients or promotional cards.

## Supported channels

| Provider in DSH | What is queried | What is shown |
|---|---|---|
| `opencode-go` | `https://opencode.ai/zen/go/v1/usage` with `OPENCODE_GO_API_KEY` | Remaining `5h`, week, and month quota + reset countdowns |
| `deepseek-account` | Signed-in DSH DeepSeek account wallet; API-key balance as fallback | Total, recharge, and bonus balance per currency; no periodic reset |
| `deepseek-official` | `https://api.deepseek.com/user/balance` with `DEEPSEEK_API_KEY` | Same wallet balance view |
| Custom Sub2API provider (`baseURL` + `apiKeyEnv`) | Auto-detected Sub2API usage endpoint | Wallet balance or quota/subscription windows, display name, source path |
| Custom NewAPI provider (`baseURL` + `apiKeyEnv`) | `/v1/dashboard/billing/subscription` + `/usage` + `/api/status` | Remaining quota (finite) or `无限` + used quota (unlimited token) |

Unsupported or unconfigured providers show `未配置` / `读取失败` rather than stale data from the previous provider.

| Go compact badge | Go hover details | DeepSeek balance |
|---|---|---|
| ![Compact badge](docs/assets/badge-compact.png) | ![Hover popover](docs/assets/badge-popover.png) | ![DeepSeek balance](docs/assets/deepseek-balance.png) |

## Custom Sub2API and NewAPI channels

The plugin auto-detects both Sub2API and NewAPI from the same provider profile fields. Just configure the provider in DSH as usual. The plugin reads the provider profile from DSH settings; no duplicate plugin configuration is needed:

```yaml
zijian:
  apiKeyEnv: ZIJIAN_API_KEY
  api: openai-responses
  baseURL: https://zzjgpt.cc
  displayName: codex

grok-pojia:
  displayName: grok-破甲
  apiKeyEnv: GROK_POJIA_API_KEY
  api: openai-responses
  baseURL: https://api.aivkey.com/v1
```

A NewAPI provider uses the same fields, for example:

```yaml
newapi:
  apiKeyEnv: NEWAPI_API_KEY
  baseURL: https://newapi.example.com/v1
  displayName: newapi
```

Probe order for custom providers:

```text
Sub2API, base URL contains /v1:
  /v1/usage
  /v1/sub2api/billing

Sub2API, base URL has no /v1:
  /v1/usage
  /usage
  /api/v1/usage
  /v1/sub2api/billing
  /sub2api/billing

NewAPI (always probed after Sub2API candidates):
  base URL contains /v1:
    /v1/dashboard/billing/subscription
  base URL has no /v1:
    /v1/dashboard/billing/subscription
    /dashboard/billing/subscription
```

A Sub2API candidate wins only when the response is recognized as a Sub2API usage payload (`quota_limited`, `unrestricted` wallet `balance`/`remaining`, or `unrestricted` subscription day/week/month quotas).

For NewAPI, the subscription endpoint must return `object: "billing_subscription"` with a numeric `hard_limit_usd`; the companion usage endpoint (`/dashboard/billing/usage` under the same prefix) must return a numeric `total_usage` in hundredths of the display unit. `/api/status` supplies `quota_display_type` (`USD`, `CNY`, or `TOKENS`). For finite tokens, `remaining = hard_limit_usd - total_usage / 100`. NewAPI uses `hard_limit_usd = 100000000` for unlimited tokens; in that case the plugin shows `无限` and the used quota instead of inventing a remaining balance.

The successful `provider -> endpoint` mapping is stored in:

```text
%USERPROFILE%\.dsh\profiles\<profile>\.dsh-channel-balance\routes.json
```

Only endpoint locators are stored; no API keys or response bodies. Sub2API entries are plain URLs. NewAPI entries use a `newapi:` prefix, for example `"newapi": "newapi:https://newapi.example.com/v1/dashboard/billing/subscription"`. The first cold request to a gateway can take longer than a warm one, so each candidate allows up to 15 s. Host background summary probes allow 30 s and never block the model-picker route. Once a path is remembered, it is tried first on every refresh. If that request fails, the remembered route is removed and all candidates are probed again.

## Model-picker hints and preferred `high` effort

The client registers the `conversation.input.model.label` slot so each rendered model row exposes its provider id and subscribes to the summary store. DSH has no dedicated provider-group slot, so the plugin attaches the summary to provider headings in the model menu using DSH's stable `data-menu-group-heading` markers. Model rows are left clean with only the model name. When the model menu opens, the client requests:

```text
GET /api/dsh-channel-balance/summaries
```

Each provider heading is decorated with a compact hint from that provider's current snapshot:

- Go: lowest remaining window, e.g. `本月 75%`
- DeepSeek: balance, e.g. `¥8.75`
- Sub2API wallet: e.g. `$74.64` / `$3.43`
- Sub2API quota: remaining window
- NewAPI: remaining balance, or `无限` for unlimited tokens
- Missing/unavailable: `未配置` / `读取失败`

Hints are asynchronous, never block the menu, and are attached only while the menu is open. The client deduplicates in-flight requests and caches summaries for five minutes.

The summaries route answers immediately: it returns cached summaries plus a `pending` list and keeps probing missing or expired providers in the background. The client polls only while pending providers remain, updating provider headings progressively. A heading without a cached value briefly shows `加载中…` until its probe finishes.

When a model switch is initiated through the model picker, the plugin waits for the selection to settle. If the newly selected model exposes a `high` reasoning effort and the current effort is not already `high`, it calls the normal DSH `selectModel` path with `reasoningEffort: 'high'`. It does not override a later manual effort choice for the same model and leaves models without `high` at their provider default.

## How it works

```text
DSH model selector / composer
        │ active provider + model
        ▼
client: conversation.input.right badge + model-picker provider-heading hints
        │ same-origin authenticated requests
        ▼
Host routes
  GET /api/dsh-channel-balance/provider?provider=<id>[&refresh=1]
  GET /api/dsh-channel-balance/summaries
        │
        ├── opencode-go ──────► OPENCODE_GO_API_KEY → OpenCode usage API
        ├── deepseek-account → DSH account wallet → API-key fallback
        ├── deepseek-official → DEEPSEEK_API_KEY → DeepSeek balance API
        └── custom ──────────► DSH settings baseURL/apiKeyEnv
                                 ├── remembered endpoint (if any)
                                 └── Sub2API candidates on first use or failure
```

### Refresh and cache

- Host background warm-up: triggered on startup, checked every 60 seconds, and refreshes expired entries after the five-minute success cache.
- Composer auto-refresh: five minutes; clicking the badge refreshes immediately.
- Model-picker summaries: five minutes, shared across provider headings, with progressive polling while background probes remain pending.
- Host success cache: five minutes per provider.
- Manual refresh (`refresh=1`): bypasses the Host success cache but still uses the remembered endpoint first.
- Errors are not written to the success cache. A failed provider (HTTP/auth error, timeout, or thrown credential error) is shown as `未配置` / `读取失败`, the composer auto-refresh pauses, and background warm-up stops retrying it. Retry manually by clicking the badge; summary reads may retry once after a five-minute cooldown.
- Static host-only credentials: keys are resolved by DSH's credential service and never sent to the browser.

## Install

### From GitHub (recommended)

1. Open DSH → **插件 (Plugins)** → **添加插件 (Add plugin)**.
2. Enter `https://github.com/Mrio233/dsh-channel-balance`.
3. Enable `dsh-channel-balance` in the plugin page.

CLI equivalent:

```powershell
dsh plugin --profile desktop add "github:Mrio233/dsh-channel-balance"
```

Then enable the plugin and restart DSH if the Host route was not already loaded. Requires DeepSeek Harness `0.3.0-rc.1` or compatible and Node.js 22.19+.

### From a release tarball

```powershell
dsh plugin --profile desktop add "C:\path\to\dsh-channel-balance-0.5.1.tgz"
```

## HTTP routes

All routes are same-origin and registered with `auth: 'required'`:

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

## Documentation

- [Configuration](docs/CONFIGURATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Detailed behavior](docs/DETAIL.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Development](docs/DEVELOPMENT.md)
- [Security](SECURITY.md)

## Development

```powershell
npm run check
npm test
npm pack --dry-run
```

The test suite covers 42 cases across OpenCode Go parsing, DeepSeek API/account balances, Sub2API wallet/quota/subscription parsing, candidate endpoint generation, provider switching, model-label slot registration, provider-header hint mapping, and preferred `high` effort selection.

## License

MIT
