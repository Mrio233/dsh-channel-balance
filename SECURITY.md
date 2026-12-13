# Security Policy

## Supported versions

Security fixes are expected for the latest tagged release.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting / Security Advisory feature for the repository. Do not open a public issue containing:

- an `OPENCODE_GO_API_KEY`
- `.credentials.yaml`
- screenshots with account identifiers
- full DSH logs containing private provider data

If private reporting is not available, open an issue asking for a private contact channel and include only non-sensitive reproduction details.

## Security model

- The API key is resolved by the DSH Host through `ctx.credentials.resolve('OPENCODE_GO_API_KEY')`.
- The browser receives only normalized quota values and reset timestamps.
- The usage route is registered with `auth: 'required'` and the client uses same-origin credentials.
- The client never uploads prompts, files, or session content.
- The plugin has no analytics or telemetry.
- Successful upstream responses are cached in memory for 20 seconds.
- Error messages are bounded before being returned to the client.

## Operational guidance

- Keep the plugin and DSH updated.
- Do not place credentials in `package.json`, README examples, issues, or commits.
- Use a dedicated or revocable OpenCode API key when possible.
- Review plugin updates before installing them.
