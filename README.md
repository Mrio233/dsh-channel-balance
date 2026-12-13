# dsh-opencode-go-usage

A provider-aware OpenCode Go quota badge for the **DeepSeek Harness (DSH)** composer.

The badge appears only when the current session's selected provider is `opencode-go`. It shows the **remaining** quota for the 5-hour, weekly, and monthly windows. Switching to another provider hides it immediately; switching back restores it.

| Compact badge | Hover details |
|---|---|
| ![Compact badge](docs/assets/badge-compact.png) | ![Hover popover](docs/assets/badge-popover.png) |

## Features

- **Provider-aware visibility**: registered against DSH's model-selection directory; no badge for `zijian`, `grok-pojia`, DeepSeek, or any other provider.
- **Remaining quota**: the OpenCode usage API returns used percentages, so this plugin exposes and displays `100 - used`.
- **Three quota windows**: `5h`, `week`, and `month`.
- **Color-coded status**: green, amber, or red according to the lowest remaining window.
- **Hover details**: each window shows a progress bar, exact reset timestamp, and a relative countdown such as `2 天 4 小时后重置`.
- **Live countdown**: relative reset times update every 30 seconds.
- **Safe credentials**: the API key is resolved by the DSH Host credential service and never sent to the browser.
- **Authenticated API route**: the browser calls a same-origin route with `auth: 'required'`.
- **No telemetry**: no analytics or product tracking is included.
- **Small and local**: no build step, no runtime dependency beyond DSH's bundled Cordis/React host.

## How it works

```text
DSH model selector
       │ current provider
       ▼
conversation.input.right
       │ only when provider === opencode-go
       ▼
GET /api/dsh-opencode-go-usage        (same-origin, authenticated)
       │
       ▼
DSH credentials.resolve('OPENCODE_GO_API_KEY')
       │
       ▼
GET https://opencode.ai/zen/go/v1/usage
       │
       ▼
normalized { percentUsed, percentRemaining, resetsAt }
       │
       ▼
Go · 5h 95% · 周 75% · 月 88%
```

The upstream `percent` field is treated as **used** percentage. The browser renders the remaining percentage; the hover popover keeps the exact reset timestamp and shows a human-readable countdown such as `2 天 4 小时后重置`.

## Requirements

- DeepSeek Harness `0.3.0-rc.1` (the version this plugin was developed and tested against)
- A configured `opencode-go` provider in `llm-pi-ai`
- An `OPENCODE_GO_API_KEY` credential in DSH's credential store
- Network access from the DSH Host to `https://opencode.ai/zen/go/v1/usage`
- Node.js `>=22.19` for development or CLI packaging

The plugin does not ask for the key in a config file and does not expose the key to the client bundle.

## Installation

### Option 1: DSH Plugin Manager (recommended)

1. Push this directory to GitHub, or keep it in a local folder.
2. In DSH, open **插件** → **添加插件**.
3. Enter one of:
   - `https://github.com/Mrio233/dsh-opencode-go-usage`
   - the absolute local path, for example `C:\work\dsh-opencode-go-usage`
4. Install it, then choose **立即启用** / **Enable now**.
5. If DSH asks for a restart, restart the application.

The package declares its bundle patch and client entry, so the plugin manager can discover and enable it without a manual bundle edit.

### Option 2: CLI + manual enable

```bash
# GitHub (replace the placeholder)
dsh plugin --profile desktop add "github:Mrio233/dsh-opencode-go-usage"

# or a local checkout
dsh plugin --profile desktop add "file:C:\work\dsh-opencode-go-usage"
```

The CLI command only forwards `add` to pnpm. After it completes, open **插件** and enable the installed bundle, or append `dsh-opencode-go-usage` to `dsh.profile.bundles` in:

```text
%USERPROFILE%\.dsh\profiles\desktop\package.json
```

Then restart/reload DSH. See [docs/INSTALL.md](docs/INSTALL.md) for the complete manual procedure, offline installation, and uninstall steps.

## Configure the provider and credential

The provider ID **must be `opencode-go`**. A minimal `llm-pi-ai` provider entry looks like this:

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

Add `OPENCODE_GO_API_KEY` through DSH's credential/settings UI. Do not commit `.credentials.yaml`, `.env`, or the key itself.

## Badge behavior

| State | Result |
|---|---|
| Current provider is `opencode-go` | Shows a compact color-coded badge with `5h`, `周`, and `月` remaining values |
| Another provider is selected | Badge is not rendered |
| Hover or keyboard focus | Opens a popover with per-window progress bars, exact reset time, and relative countdown |
| A switch away from Go is pending | Badge hides immediately |
| Credential missing | `未配置` |
| Network/upstream failure | `读取失败`; details in the hover popover |
| Badge clicked | Immediately requests a fresh snapshot |
| Countdown | Relative reset time updates every 30 seconds |
| Idle | Refreshes every 5 minutes |

The Host caches successful upstream responses for 20 seconds to avoid unnecessary requests.

## API

The Host registers an authenticated, exact route:

```text
GET /api/dsh-opencode-go-usage
```

A successful response contains no credential:

```json
{
  "ok": true,
  "provider": "opencode-go",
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

The upstream endpoint is not documented as a stable public API; changing its response shape may require a plugin update.

## Security and privacy

- The API key stays in the Host process. It is never serialized into the client payload, DOM, or logs.
- The usage route is authenticated with DSH's `auth: 'required'` mechanism.
- The client never calls `opencode.ai` directly.
- No credentials, session content, prompts, or files are sent to analytics.
- The only outbound request is the Host-side OpenCode usage lookup.
- Report security issues privately; see [SECURITY.md](SECURITY.md).

## Documentation

- [Installation](docs/INSTALL.md)
- [Configuration and API](docs/CONFIGURATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Development and testing](docs/DEVELOPMENT.md)`n- [Publishing to GitHub](docs/PUBLISHING.md)
- [中文说明](README.zh-CN.md)

## Development

```bash
npm run check
npm test
npm pack --dry-run
```

There is no build step. `lib/index.js` is the Host half; `lib/client.js` is the browser half loaded through DSH's module loader. Tests use only Node's built-in test runner.

## Compatibility

Tested with DSH `0.3.0-rc.1` and the `@deepseek-ai/dsh-client-ui-model-selection` `0.3.0-rc.1` contract. If a future DSH release changes the model directory or slot contracts, update the `dsh.client.inject` list and test the provider-switch behavior again.

## License

MIT. See [LICENSE](LICENSE).

This is an independent community plugin. OpenCode, DeepSeek Harness, and their marks belong to their respective owners.


