# Architecture

## Package split

```text
package.json
  dsh.bundle.patch ──────────────► cordis.patch.yml
  dsh.client.platform: web
  dsh.client.inject ─────────────► DSH client services/packages

lib/index.js        Host plugin: authenticated route, credentials, upstream request
lib/usage.js        Pure OpenCode Go quota normalization helpers
lib/deepseek.js     Pure DeepSeek API/account balance normalization helpers
lib/client.js       Browser plugin: slot registration, provider gating, Go and DeepSeek UI
```

## Host half

`lib/index.js` exports:

```js
export const name = 'opencode-go-usage'
export const inject = ['webServer', 'credentials']
```

It registers the authenticated provider route plus a legacy Go route:

```js
ctx.webServer.register({
  kind: 'exact',
  path: '/api/dsh-usage',
  auth: 'required',
  resource: async request => { /* provider query */ },
})
ctx.webServer.register({
  kind: 'exact',
  path: '/api/dsh-opencode-go-usage',
  auth: 'required',
  resource: async request => { /* forced opencode-go */ },
})
```

The Host performs one upstream request per provider and cache miss:

```text
opencode-go        GET https://opencode.ai/zen/go/v1/usage
                   Authorization: Bearer <OPENCODE_GO_API_KEY>
deepseek-official  GET https://api.deepseek.com/user/balance
                   Authorization: Bearer <DEEPSEEK_API_KEY>
deepseek-account   DSH deepseekAccount.getBalance(...) first
                   then the API-key balance endpoint as fallback
```

The response is normalized before it leaves the host. The browser never sees:

- the API key
- the upstream request headers
- the raw upstream body
- credential configuration paths

A successful result is cached for 20 seconds. Error results are not cached, so a transient failure can recover on the next click or interval.

## Client half

`lib/client.js` is a DSH module-loader bundle. It registers a list item in:

```text
conversation.input.right
```

and asks DSH for session-scoped model data through:

```js
ctx.inject(['slots', 'modelDirectories'], scope => {
  scope.slots.register({
    name: 'conversation.input.right',
    id: 'opencode-go-usage',
    order: 40,
    inject: sessionId => { /* shared model directory store */ },
  }, UsageBadge)
})
```

Inside the component:

1. `modelDirectories.directoryFor(sessionId)` yields the same directory used by the composer model selector.
2. `useSyncExternalStore` subscribes to that directory's snapshot.
3. `snapshot.pending.provider` wins while a switch is pending, otherwise `snapshot.current.provider` is used.
4. `modelSelection` projection is a fallback for clients where the directory is not yet materialized.
5. The component returns `null` unless the provider matches Go or one of the supported DeepSeek provider ids.
6. Only a visible component starts the 5-minute timer and performs the authenticated GET for the current provider.

The registration is deliberately kept in `conversation.input.right`, not inside the model selector, so the badge remains an independent button with its own click-to-refresh behavior.

## Why model directories are required

A session can have:

- no explicit selection yet, but a default model
- a selected model that is temporarily absent from the catalog
- a model switch that is still pending

Using the model directory snapshot handles all three cases. Reading only a static provider setting would show stale or incorrect badge state.

## UI design

The compact trigger and popover are styled with DSH theme aliases instead of hard-coded gray values:

- `--dsw-alias-state-success-primary`, `--dsw-alias-state-warn-primary`, and `--dsw-alias-state-error-primary` drive the status color.
- `--dsw-alias-bg-layer-1` / `--dsw-alias-bg-layer-3` adapt the surface to light and dark themes.
- `--dsw-alias-label-primary`, `--dsw-alias-label-secondary`, and `--dsw-alias-label-tertiary` provide readable text contrast.
- The popover uses no native `title` tooltip; it is rendered on hover/focus so the layout, progress bars, exact reset timestamp, and relative countdown are under our control.
- Relative reset countdowns are recalculated every 30 seconds for Go; DeepSeek uses a balance layout with total/recharge/bonus rows and a no-reset note.
- The popover can be opened by mouse hover or keyboard focus.

## Failure isolation

- Missing credential: host returns a structured `credential_missing` error; the client renders `未配置`.
- Network failure: host returns `network_error`; the client renders `读取失败`.
- Bad upstream shape: host returns `unexpected_response`; no client exception is thrown.
- Aborted request: host returns `cancelled`; the client’s fetch rejection is handled by its error state.
- Provider not supported: client returns `null`; it does not fetch or start a timer.
- DeepSeek account read failure: Host falls back to `DEEPSEEK_API_KEY`; if that also fails, the structured error is shown.

## Compatibility contract

The client depends on DSH client services introduced around DSH `0.3.0-rc.1`:

- `@deepseek-ai/dsh-client-ui-slots`
- `@deepseek-ai/dsh-client-ui-session`
- `@deepseek-ai/dsh-client-ui-model-selection`

The Host depends on `webServer` and `credentials`, and optionally reads `deepseekAccount` for the signed-in DeepSeek wallet. If a future DSH version changes `modelDirectories.directoryFor()`, `deepseekAccount.getBalance()`, or the slot declaration, update the adapters and rerun the provider-switch integration test.

