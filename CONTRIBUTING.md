# Contributing

Thanks for improving the plugin.

## Before opening a pull request

1. Keep the provider-gating behavior intact: the badge must render only for `opencode-go`.
2. Keep the API key on the Host side.
3. Add or update tests when changing parsing, provider detection, or API behavior.
4. Run:

   ```bash
   npm run check
   npm test
   npm pack --dry-run
   ```

5. Describe the tested DSH version and the provider-switch test you performed.

## Commit style

Use a short imperative subject, for example:

```text
fix: hide badge when provider switch is pending
docs: add local installation guide
```

## Issues

Please include:

- DSH version
- plugin version
- provider id (not the API key)
- whether the model menu shows the provider
- the badge popover / structured error
- sanitized console or DSH logs

Never include credentials or private session content.

## Code of conduct

Be respectful, specific, and constructive. This is a small community utility.
