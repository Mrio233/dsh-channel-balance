# Development

## Requirements

- Node.js 22.19 or newer
- DeepSeek Harness `0.3.0-rc.1` or a compatible build
- No build step and no runtime npm dependency beyond DSH's bundled React/Cordis

## File map

| File | Purpose |
|---|---|
| `lib/index.js` | Host: provider discovery, credentials, routes, caches, endpoint memory |
| `lib/usage.js` | Pure OpenCode Go quota normalization |
| `lib/deepseek.js` | Pure DeepSeek API/account balance normalization |
| `lib/channels.js` | Pure Sub2API candidates, response parsing, summaries |
| `lib/newapi.js` | Pure NewAPI candidates, billing normalization, unlimited tokens |
| `lib/client.js` | Client: composer badge, provider-heading hints, preferred effort |
| `cordis.patch.yml` | Adds the Host bundle |
| `package.json` | DSH bundle/client manifests and scripts |
| `test/*.test.js` | Node built-in tests |

## Checks

```bash
npm run check
npm test
npm pack --dry-run
```

The test suite currently covers 42 cases: provider switching, Go quota parsing, DeepSeek API/account balances, Sub2API wallet/quota/subscription responses, NewAPI finite/unlimited and display-unit responses, candidate URLs, model-label slot registration, provider-header and pending hint mapping, non-blocking Host summary responses, failed-provider cooldown behavior, and preferred `high` effort selection.

## Integration test

Use a separate conversation or test profile for model switching.

1. Open a new session.
2. Confirm the Go model shows the composer badge.
3. Open the model selector and confirm compact hints appear next to provider headings, while model rows show only model names. On a cold Host, headers fill in progressively from the background probes without delaying the menu.
4. Choose a `deepseek-account` model and confirm the wallet badge plus `无周期性重置`.
5. Choose a custom Sub2API or NewAPI provider; confirm the badge identifies the display name and the popover shows balance/windows and a remembered query path. For NewAPI, confirm finite tokens show remaining balance while unlimited tokens show `无限` and used quota.
6. Switch back to Go; the old custom values must not remain.
7. On a model exposing `high`, verify the effort switches to high once; manually choosing another effort must stick.

The first custom query may probe several candidate paths. Subsequent queries should hit only the remembered path until it fails.

## Local DSH profile

Use a separate `DSH_HOME` when possible:

```powershell
$env:DSH_HOME = 'C:\temp\dsh-channel-balance-test'
dsh --profile test --port 30129 --no-open
```

Do not copy production credentials or sessions into the repository.

## Release checklist

1. Update `package.json` version.
2. Update `CHANGELOG.md`.
3. Run `npm run check`, `npm test`, and `npm pack --dry-run`.
4. Test provider switching and Sub2API path memory.
5. Commit, tag, and attach the tarball to the GitHub release.
