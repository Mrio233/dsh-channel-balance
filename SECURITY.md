# Security Policy

## Supported versions

Security fixes are expected for the latest tagged release.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting / Security Advisory feature. Do not open a public issue containing:

- `OPENCODE_GO_API_KEY`, `DEEPSEEK_API_KEY`, or any provider key
- `.credentials.yaml`
- screenshots with account identifiers or exact personal balances
- full DSH logs containing private provider data

## Security model

- Provider keys are resolved by the DSH Host through `ctx.credentials.resolve(apiKeyEnv)`.
- DeepSeek account balance is read through DSH's signed-in `deepseekAccount` service; the plugin client never receives the account token.
- The browser receives normalized balances, quota windows, display labels, timestamps, and custom endpoint paths only.
- Routes are same-origin and registered with `auth: 'required'`.
- The custom-path memory stores only `provider -> endpoint URL`; it never stores keys, headers, or response bodies.
- Successful results are cached in memory for five minutes. Errors are not cached.
- Error messages are bounded before being returned to the client.
- The plugin has no analytics or telemetry and does not upload prompts, files, or session content.

## Operational guidance

- Keep the plugin and DSH updated.
- Do not put credentials in `package.json`, README examples, issues, or commits.
- Prefer dedicated/revocable provider keys.
- Review plugin updates before installing them.
