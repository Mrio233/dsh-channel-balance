# dsh-opencode-go-usage

Provider-aware usage badge for the **DeepSeek Harness (DSH)** composer.

The badge follows the current session's selected provider:

| Provider | Badge |
|---|---|
| `opencode-go` | Remaining `5h`, weekly, and monthly quota, with reset countdowns |
| `deepseek-official` or `deepseek-account` | Official DeepSeek wallet balance; no periodic reset |
| Any other provider | Hidden |

Switching to another provider hides the badge immediately; switching back restores the matching view.

| Go compact badge | Go hover details | DeepSeek balance |
|---|---|---|
| ![Compact badge](docs/assets/badge-compact.png) | ![Hover popover](docs/assets/badge-popover.png) | ![DeepSeek balance](docs/assets/deepseek-balance.png) |

## Features

- **Provider-aware visibility**: uses DSH's model-selection directory, including pending provider switches.
- **OpenCode Go quota**: shows remaining `5h`, `week`, and `month` values; the upstream used percentage is converted with `100 - used`.
- **DeepSeek balance**: `deepseek-account` reads the signed-in DSH account wallet first; `deepseek-official` reads the official balance endpoint with `DEEPSEEK_API_KEY`.
- **DeepSeek wallet details**: total, recharge, and bonus balances for every returned currency.
- **No fake DeepSeek limits**: the DeepSeek view explicitly says it is balance-based and has no periodic reset.
- **Quiet native UI**: transparent text button, one 6px status dot, themed popover, thin rules, and no gradients or promotional cards.
- **Five-minute refresh**: idle snapshots refresh every five minutes; clicking the badge refreshes immediately. Successful Host responses are cached for 20 seconds.
- **Credentials stay in the Host**: `OPENCODE_GO_API_KEY` and `DEEPSEEK_API_KEY` are resolved by DSH's credential service and never sent to the browser.
- **Authenticated same-origin route**: the client never calls an upstream provider directly.
- **No telemetry**: no analytics, tracking, or session content collection.

## How it works

```text
DSH model selector
       │ current provider
       ▼
conversation.input.right
       │
       ├── opencode-go ──────► GET /api/dsh-usage?provider=opencode-go
       │                         └─ DSH credentials: OPENCODE_GO_API_KEY
       │                            └─ https://opencode.ai/zen/go/v1/usage
       │
       └── deepseek-* ───────► GET /api/dsh-usage?provider=deepseek-account|deepseek-official
                                 ├─ deepseek-account: DSH account wallet, API-key fallback
                                 └─ deepseek-official: DEEPSEEK_API_KEY
                                    └─ https://api.deepseek.com/user/balance
```

### OpenCode Go snapshot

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

### DeepSeek balance snapshot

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
    { "currency": "CNY", "total": 88.5, "granted": 8.5, "toppedUp": 80 }
  ]
}
```

## Requirements

- DeepSeek Harness `0.3.0-rc.1` or a compatible build that still provides the `modelDirectories` and `slots` client services.
- For OpenCode Go: a configured `opencode-go` provider and an `OPENCODE_GO_API_KEY` credential.
- For DeepSeek API: a configured DeepSeek API provider and a valid `DEEPSEEK_API_KEY` credential.
- For DeepSeek Account: the DSH DeepSeek account must be signed in. If its account wallet is unavailable, the plugin falls back to `DEEPSEEK_API_KEY`.
- Network access from the DSH Host to the respective provider endpoint.
- Node.js `>=22.19` for development or CLI packaging.

## Installation

### DSH Plugin Manager (recommended)

1. Open **插件** → **添加插件**.
2. Enter `https://github.com/Mrio233/dsh-opencode-go-usage`.
3. Install and choose **立即启用**.
4. Restart DSH if the Plugin Manager asks for it.

### CLI

```powershell
dsh plugin --profile desktop add "github:Mrio233/dsh-opencode-go-usage"
```

The CLI forwards `add` to pnpm. Enable `dsh-opencode-go-usage` in the plugin page, or add it to `dsh.profile.bundles` in `%USERPROFILE%\.dsh\profiles\desktop\package.json`.

## Configuration

### OpenCode Go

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

Add `OPENCODE_GO_API_KEY` through DSH's credential UI.

### DeepSeek

The built-in DeepSeek providers use these IDs:

- `deepseek-account` — DSH account wallet, with API-key fallback.
- `deepseek-official` — official API-key route.

For the API-key route, add a valid `DEEPSEEK_API_KEY` through DSH's model/credential settings. The Host calls:

```text
GET https://api.deepseek.com/user/balance
Authorization: Bearer <DEEPSEEK_API_KEY>
```

Do not commit `.credentials.yaml`, `.env`, or any key.

## Badge behavior

| State | Result |
|---|---|
| Current provider is `opencode-go` | Compact `5h / 周 / 月` remaining quota |
| Current provider is `deepseek-account` | DeepSeek wallet balance, with `余额制，无周期重置` |
| Current provider is `deepseek-official` | Official API-key balance |
| Another provider is selected | Badge is not rendered |
| A provider switch is pending | Old view hides immediately |
| Missing credential | `未配置` |
| Network, authentication, or upstream failure | `读取失败`; details in the hover popover |
| Badge clicked | Immediately requests a fresh snapshot |
| Idle | Refreshes every 5 minutes |

The popover shows the exact source and update time. DeepSeek balances are shown per currency with recharge and bonus sub-lines; they have no reset countdown.

## HTTP routes

Current route:

```text
GET /api/dsh-usage?provider=opencode-go
GET /api/dsh-usage?provider=deepseek-account
GET /api/dsh-usage?provider=deepseek-official
```

Legacy route kept for older clients:

```text
GET /api/dsh-opencode-go-usage
```

All routes are exact, same-origin, and use DSH `auth: 'required'`.

## Security and privacy

- Provider keys stay in the DSH Host process and are never serialized into client payloads, DOM, or logs.
- The browser only receives normalized quota/balance numbers and timestamps.
- DeepSeek account balance is read through DSH's signed-in account service; no account token is exposed to this plugin's client.
- No credentials, prompts, files, or session content are sent to analytics.
- Report security issues privately; see [SECURITY.md](SECURITY.md).

## Documentation

- [Installation](docs/INSTALL.md)
- [Configuration and API](docs/CONFIGURATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Development and testing](docs/DEVELOPMENT.md)
- [Publishing to GitHub](docs/PUBLISHING.md)
- [中文说明](README.zh-CN.md)

## Development

```powershell
npm test
npm run check
npm pack --pack-destination dist
```

The test suite covers provider recognition, provider-switch hiding, Go quota normalization, DeepSeek API balance parsing, DeepSeek account wallet normalization, visual tone mapping, and relative countdowns.

## Compatibility

Tested with DSH `0.3.0-rc.1` and the `@deepseek-ai/dsh-client-ui-model-selection` `0.3.0-rc.1` contract. If a future DSH release changes the model directory, account-service, or slot contracts, update the client/Host adapters and test provider switching again.

## License

MIT
