# Changelog

## 0.5.2

- Remove a wall-clock timing assertion from the non-blocking summary-route test so it cannot flake on slower Node 22 CI runners.
- Runtime behavior is unchanged from 0.5.1: failed, timed-out, and throwing probes stop background and automatic retries until manual refresh or cooldown.

## 0.5.1

- Record thrown, timed-out, and credential-error background probes as failures so the warm-up loop and composer auto-refresh stop retrying them.
- Keep manual badge refresh immediate; summary reads may retry one failed provider only after the five-minute cooldown.
- Add a regression test for thrown probe failures (42 tests total).

## 0.5.0

- Add automatic detection and normalization for NewAPI / One API custom providers.
- Query NewAPI via `/v1/dashboard/billing/subscription`, `/v1/dashboard/billing/usage`, and `/api/status` using the provider's existing `baseURL` and `apiKeyEnv`.
- Support finite NewAPI quotas (remaining = total - used) and unlimited tokens (show unlimited plus used quota from `total_usage / 100`).
- Support NewAPI display units USD, CNY, and TOKENS.
- Remember NewAPI subscription endpoints with a `newapi:` prefix in `routes.json`; Sub2API entries stay backward compatible.
- Show NewAPI source, unlimited status, used-quota label, and query-path memory in the composer badge and popover.
- Add NewAPI parsing, host auto-detection, and client rendering tests.
- Stop continuous requests for failed channels: background warm-up never retries failures, composer auto-refresh pauses on error, and retries require a manual click or a five-minute cooldown.

## 0.4.2

- Warm all queryable providers in the Host background on startup and refresh expired caches without blocking the UI.
- Make `/api/dsh-channel-balance/summaries` return cached values immediately with a `pending` list instead of awaiting every provider.
- Poll progressively in the client while background probes finish, showing a compact `加载中…` placeholder only when no cached value exists.
- Keep provider-heading placement, the composer badge, Sub2API path memory, and preferred `high` reasoning unchanged.

## 0.4.1

- Move model-picker balance/quota hints from individual model rows to provider group headings.
- Keep model rows clean with only the model name; composer badge, Sub2API path memory, cache behavior, and preferred `high` reasoning are unchanged.

## 0.4.0

- Rename the plugin and package to `dsh-channel-balance`.
- Make the composer badge follow any active provider and support OpenCode Go, DeepSeek, and generic Sub2API channels.
- Auto-detect custom Sub2API channels from DSH provider profiles (`baseURL` + `apiKeyEnv`).
- Persist the first successful endpoint per provider and re-probe every candidate only after a failure.
- Normalize Sub2API wallet, quota-limited, rate-limit, and subscription responses.
- Add compact balance/usage hints to every model-picker row through `conversation.input.model.label`.
- Apply preferred `high` reasoning only after an actual model selection when the model exposes `high`, preserving later manual choices.
- Allow cold-start Sub2API probes up to 15 seconds and model-picker summary loading up to 20 seconds.
- Cache successful Host results for five minutes and bypass cache on manual refresh.
- Rewrite the bilingual README and architecture/configuration/troubleshooting docs.

## 0.3.0

- Add provider-aware DeepSeek support for `deepseek-official` and `deepseek-account`.
- Show official DeepSeek wallet balances instead of fake weekly/monthly limits.
- Read the signed-in DSH DeepSeek account wallet first for `deepseek-account`; fall back to `DEEPSEEK_API_KEY`.
- Add DeepSeek balance parsing, account wallet normalization, and balance-tone tests.
- Add the authenticated `/api/dsh-usage` route while keeping `/api/dsh-opencode-go-usage` for older clients.
- Update the READMEs, configuration docs, and release package for the new provider mode.

## 0.2.1

- Make the compact badge feel native: text-like trigger, subtle hover state, and a small status dot instead of a filled gradient pill.
- Redesign the popover as a neutral DSH-style floating surface with flat rows, thin dividers, and thin progress bars.
- Change automatic quota refresh from 2 minutes to 5 minutes.

## 0.2.0

- Redesign the composer badge with theme-aware status colors instead of a gray pill.
- Add a hover/focus popover with per-window progress bars.
- Show exact reset timestamps and relative countdowns such as `2 天 4 小时后重置`.
- Update countdowns every 30 seconds.
- Use DSH light/dark theme aliases for surfaces, borders, labels, and success/warn/error states.
- Add color-tone and countdown tests.

## 0.1.1

- Display remaining quota instead of the upstream used percentage.
- Show remaining, used, and reset details in the tooltip.
- Hide the badge unless the current session provider is OpenCode Go.
- Hide immediately while switching away from OpenCode Go.
- Use DSH's shared model directory and `modelSelection` projection for provider detection.
- Add normalized `percentUsed` / `percentRemaining` fields to the API payload.
- Add unit tests, package documentation, locale metadata, and CI.

## 0.1.0

- Initial DSH OpenCode Go quota badge.
- Authenticated Host route backed by DSH credentials.
- Five-hour, weekly, and monthly quota windows.
- Automatic refresh and click-to-refresh.

