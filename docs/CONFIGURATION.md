# Configuration

## Provider configuration

The plugin expects a DSH `llm-pi-ai` provider whose **provider id is exactly `opencode-go`**. The provider name is not used for routing logic.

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

Provider ids with a prefix are also recognized when they end in `/opencode-go`, but the recommended id is plain `opencode-go`.

## Credentials

The Host calls:

```js
await ctx.credentials.resolve('OPENCODE_GO_API_KEY')
```

Therefore the key must be present in DSH's credential store under the exact reference name `OPENCODE_GO_API_KEY`.

Do not:

- put the key in `package.json`
- put the key in a client-side config
- commit `.credentials.yaml`
- put the key in a GitHub workflow secret that is shipped to the client

The browser only receives the quota snapshot. It never receives the credential reference value.

## What the UI shows

| Window | Main badge label | Popover detail |
|---|---|---|
| 5h | `5h X%` | `X 小时 Y 分钟后重置` + exact reset time |
| week | `周 X%` | `X 天 Y 小时后重置` + exact reset time |
| month | `月 X%` | `X 天 Y 小时后重置` + exact reset time |

`X` is the **remaining** percentage: `100 - upstream.usage.<window>.percent`. The popover progress bar is based on `X`; the exact reset timestamp is shown next to the relative countdown.

The badge is rendered only when the current session model provider is OpenCode Go. It also disappears while a model switch to another provider is pending.

## Refresh behavior

| Behavior | Value |
|---|---|
| Automatic refresh in the browser | 5 minutes |
| Host-side successful-response cache | 20 seconds |
| Browser request cache | `no-store` |
| Upstream request timeout | 15 seconds |
| Manual refresh | Click the badge |

These are implementation constants in `lib/index.js` and `lib/client.js`; change them only with a test and a release note.

## HTTP route

```text
GET /api/dsh-opencode-go-usage
```

The route is registered with `auth: 'required'` and is same-origin. It never returns the API key or the raw upstream response.

### Success shape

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

### Application-level errors

The route returns a JSON body and leaves the HTTP response successful when the upstream call was reached but could not produce a usable result:

| `error` | Meaning |
|---|---|
| `credential_missing` | `OPENCODE_GO_API_KEY` is not configured |
| `network_error` | DNS/TLS/connection failure |
| `invalid_response` | upstream returned a non-JSON response |
| `upstream_error` | upstream returned an HTTP error |
| `unexpected_response` | no recognized usage windows |

An unexpected internal failure returns HTTP 500 with `internal_error`. A cancelled request returns HTTP 499 with `cancelled`.

## Provider-switch behavior

The client uses DSH's `modelDirectories.directoryFor(sessionId)` and subscribes to its snapshot store. It checks, in order:

1. `snapshot.pending.provider` while a model switch is committing
2. `snapshot.current.provider`

As a fallback it reads the session's `modelSelection` projection. This makes the badge disappear immediately when leaving Go and reappear when the selection settles back on Go.

