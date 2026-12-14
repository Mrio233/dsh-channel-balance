# Development

## Requirements

- Node.js 22.19 or newer
- DeepSeek Harness 0.3.0-rc.1 for integration testing
- No build tooling or runtime npm dependencies

## File map

| File | Purpose |
|---|---|
| `lib/index.js` | DSH Host plugin: authenticated usage route |
| `lib/usage.js` | Pure OpenCode Go quota normalization helpers |
| `lib/deepseek.js` | Pure DeepSeek balance and wallet normalization helpers |
| `lib/client.js` | DSH client module: slot, provider detection, badge |
| `cordis.patch.yml` | Inserts the host plugin into the DSH bundle |
| `package.json` | DSH bundle/client manifests and test scripts |
| `test/*.test.js` | Node built-in tests |

## Checks

```bash
npm run check
npm test
npm pack --dry-run
```

`npm run check` runs `node --check` on the four JavaScript entry points. `npm test` uses Node's built-in test runner and does not require `npm install`.

## Manual integration test

The important behavior is provider switching, not just rendering.

1. Install the plugin into an isolated DSH profile.
2. Start a DSH web instance.
3. Open a new session.
4. Confirm the default Go model shows the badge.
5. Open the model selector, choose a model from another provider such as `gpt-6-astra`.
6. Confirm the badge is absent while the selection is pending and after it settles.
7. Switch back to the Go model and confirm the badge returns.
8. Open a new session, choose a `deepseek-account` model, and confirm the badge shows wallet or API-key balance without inventing weekly/monthly limits.
9. Choose a `deepseek-official` model and confirm an invalid key shows `读取失败` with the upstream detail in the popover.

The repository's `test/client.test.js` covers the snapshot and pending-provider branches. The manual test catches DSH contract changes that unit tests cannot detect.

## Local DSH test setup

Use a separate `DSH_HOME` so the real profile is untouched:

```powershell
$env:DSH_HOME = 'C:\temp\dsh-plugin-test'
# Create a test profile under $env:DSH_HOME\profiles\test and link this package.
# Copy only the provider/client patch and a test credential reference.
dsh --profile test --port 30129 --no-open
```

Do not copy production credentials or sessions into a repository or screenshot. Use a test key or a temporary credential file outside the repository.

## Release checklist

1. Update `package.json` version.
2. Update `CHANGELOG.md`.
3. Run `npm run check`, `npm test`, and `npm pack --dry-run`.
4. Run the manual provider-switch integration test.
5. Commit and tag the version.
6. Attach the tarball from `npm pack` to the GitHub release if desired.

## Style

- Plain ESM, two-space indentation, single quotes.
- Keep the Host and client halves independent.
- Do not log credentials, bearer headers, or full upstream bodies.
- Keep the API payload free of provider credentials.
- Add or update tests when changing the provider detection or payload shape.
