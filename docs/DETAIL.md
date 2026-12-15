# Channel balance

A unified DSH balance/usage plugin for OpenCode Go, DeepSeek, and custom Sub2API / NewAPI channels.

## Behavior

- Follows the active model provider.
- Shows a compact composer badge and a themed detail popover.
- Shows a small quota/balance hint beside provider headings in the model picker; model rows show only model names.
- Detects custom Sub2API and NewAPI channels from live DSH settings.
- Shows finite NewAPI quotas as remaining balance; unlimited NewAPI tokens show `无限` plus used quota.
- Remembers the first successful query path per provider, and re-probes all candidates only after a failure.
- Warms every queryable provider in the background on Host startup and every 60 seconds, so the first model-menu open is usually already populated.
- Refreshes every five minutes and on click.
- Applies `high` reasoning effort after a model switch when the model supports it.

## Configuration

Custom providers need `baseURL` and `apiKeyEnv` in their DSH provider profile. No duplicate plugin configuration is required.

## Security

The browser receives normalized balances, quota windows, display labels, timestamps, and endpoint paths only. Provider keys and account tokens stay in the Host.
