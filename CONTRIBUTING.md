# Contributing

Thanks for improving `dsh-channel-balance`.

## Before opening a pull request

1. Preserve provider-aware behavior: the badge follows the active DSH provider and never displays stale data from a previous provider.
2. Keep all provider keys and DSH account tokens on the Host.
3. Add tests for parsing, candidate-path generation, provider detection, slot registration, or preferred-effort behavior when those areas change.
4. Run:

   ```bash
   npm run check
   npm test
   npm pack --dry-run
   ```

5. Describe the DSH version and the integration scenario you tested.

## Useful integration checks

- Go model shows the Go metrics.
- DeepSeek account/API model shows a balance and no invented reset window.
- Custom Sub2API provider shows `codex`/`grok-破甲`-style balance and, on first successful query, the endpoint path is remembered.
- Model picker provider headings show compact hints; individual model rows show only model names.
- Switching models applies `high` once when the model offers it; a later manual effort choice is preserved.

## Commit style

Use a short imperative subject, for example:

```text
feat: add generic Sub2API channel detection
fix: re-probe custom endpoint after failure
docs: explain model-picker provider hints
```

## Issues

Include DSH version, plugin version, provider id (not the key), the popover error, and sanitized logs. Never include credentials or private session content.
