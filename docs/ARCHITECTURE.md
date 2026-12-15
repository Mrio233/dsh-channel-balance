# Architecture

## Package split

```text
package.json
  dsh.bundle.patch ──────────────► cordis.patch.yml
  dsh.client.platform: web
  dsh.client.inject ─────────────► DSH client services/packages

lib/index.js        Host: provider discovery, credential resolution, routes, caches
lib/usage.js        Pure OpenCode Go quota normalization
lib/deepseek.js     Pure DeepSeek API/account balance normalization
lib/channels.js     Pure Sub2API candidate paths, response normalization, summaries
lib/newapi.js       Pure NewAPI candidate paths, billing normalization, unlimited handling
lib/client.js       Client: provider-aware badge, provider-heading hints, preferred effort
```

## Host flow

`lib/index.js` exports:

```js
export const name = 'channel-balance'
export const inject = ['webServer', 'credentials']
```

It registers:

```text
/api/dsh-channel-balance/provider
/api/dsh-channel-balance/summaries
/api/dsh-usage                  (compatibility)
/api/dsh-channel-balance      (compatibility)
```

Provider routing:

```text
opencode-go         OpenCode quota endpoint
deepseek-account    deepseekAccount.getBalance() → API-key fallback
deepseek-official   DeepSeek balance endpoint
custom              live DSH settings → baseURL + apiKeyEnv → Sub2API candidates → NewAPI candidates
```

### Provider discovery

The Host reads the current model registry and settings rather than maintaining a duplicate channel config:

```js
const active = ctx.llm.listProviders()
const configurable = ctx.llm.listConfigurableProviders()
const settings = ctx.get('settings').describe({ redactSecrets: true })
```

Custom profiles are traversed through their declared `settingsNs` and `settingsPath`; only profiles with both `baseURL` and `apiKeyEnv` become queryable channels.

### Endpoint memory

The Host persists successful custom endpoints under the DSH profile:

```text
.dsh-channel-balance/routes.json
```

The file contains provider id → endpoint locator only. Sub2API entries are plain URLs; NewAPI entries use a `newapi:` prefix. Cached entries are tried first; on failure they are removed and the full candidate set (Sub2API + NewAPI) is probed. NewAPI remembers the subscription endpoint and derives `/usage` plus `/api/status` from it.

### Result cache

Successful normalized payloads are cached in memory for five minutes. The cache key is the provider id. Errors are not cached. Manual refresh requests bypass the result cache but still use the remembered endpoint first.

## Client flow

`lib/client.js` is a DSH module-loader bundle. It has three contributions:

1. `conversation.input.right` — the composer balance badge.
2. `conversation.input.model.label` — keeps model rows clean, exposes each row's provider id, and syncs compact summaries onto model-menu provider headings via DSH's stable `data-menu-group-heading` markers.
3. A session-level preferred-effort hook — calls `ctx.remote.session.selectModel()` after a model switch when the model offers `high`.

The badge subscribes to `modelDirectories.directoryFor(sessionId)`:

```js
snapshot.pending.provider ?? snapshot.current.provider
```

Each provider change resets the loading state, aborts the previous request, and starts a new five-minute timer. The model-picker summary store is shared across rendered model labels and provider headings, and de-duplicates in-flight requests.

## Host background warm-up

`apply()` starts Host background warming at 600 ms and 3 s, then checks every 60 seconds. `warmProvider` skips fresh success-cache entries, reuses an in-flight probe, applies a short failure cooldown, and probes with an independent 30-second timeout.

`/api/dsh-channel-balance/summaries` never waits for probes. It returns cached (or last-known stale) summaries immediately plus a `pending` list while missing or expired providers keep probing in the background. `probeProvider` records every success or failure in `summaryCache`, so later summary reads are instant. The client polls only while `pending` is non-empty and updates provider headings progressively; a heading without any cached value shows `加载中…` until its probe settles.

## UI design

- The trigger is a transparent toolbar text button with a 6px state dot.
- The popover uses DSH theme aliases for surfaces, borders, labels, success/warn/error states.
- Status color is limited to the dot, progress bars, balances, and compact provider-heading hints.
- DeepSeek and custom wallet rows show total plus optional recharge/bonus/limit/used details.
- Sub2API rate-limit rows reuse the same thin progress-bar treatment as Go.
- Provider-heading hints are tertiary text, sit beside the provider name, and never become interactive controls. Model rows show only the model name.

## Failure isolation

- Missing profile or credential → `未配置`.
- Gateway/auth/network/shape failure → `读取失败`; details live in the popover.
- Remembered path fails → full candidate probe; a new success replaces the memory.
- Pending provider summary → heading shows `加载中…` until the background probe settles.
- Model summary failure → no hint on that provider heading; the composer badge is unaffected.
- Model without `high` → preferred-effort hook does nothing.
- Unsupported provider id → Host returns a structured error; no client exception escapes.
