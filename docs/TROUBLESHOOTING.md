# Troubleshooting

## The badge does not appear

Check these in order:

1. **Is the current provider supported?**
   The badge only appears for `opencode-go`, `deepseek-account`, and `deepseek-official`. Other providers intentionally hide it. Test provider switching in a new session if you do not want to change the current conversation.

2. **Is the plugin enabled?**
   Open **插件**, find `dsh-opencode-go-usage`, and confirm that its bundle is enabled.

3. **Was DSH restarted after package installation?**
   New Host routes and client module injections normally require a reload or restart.

4. **Is the provider configured with the expected id?**
   The provider key must be `opencode-go`.

5. **Is the selected session using the default Go model?**
   A blank session can show the default model before an explicit selection. The plugin reads the shared model directory, so it should still appear; if it does not, verify the DSH version supports `modelDirectories`.

## `未配置`

The Host could not resolve `OPENCODE_GO_API_KEY`.

- For Go, add `OPENCODE_GO_API_KEY`; for DeepSeek API, add a valid `DEEPSEEK_API_KEY`.
- Confirm the provider’s `apiKeyEnv` points to the same name.
- `deepseek-account` first tries the signed-in DSH wallet; if that is unavailable it falls back to `DEEPSEEK_API_KEY`.
- Fully restart DSH after changing credentials.

## `读取失败`

Hover the badge to see the detailed message.

| Detail | Fix |
|---|---|
| `network_error` | Check the Host network, DNS, proxy, or firewall to `opencode.ai` or `api.deepseek.com` |
| `invalid_response` | The endpoint returned HTML/non-JSON; check proxy or provider status |
| `upstream_error` | Check the upstream message and whether the API key is valid; an invalid DeepSeek key reports `Authentication Fails` |
| `unexpected_response` | The upstream schema changed; update or report the plugin |
| `credential_missing` | Add the credential |

`deepseek-account` falls back from the DSH account wallet to `DEEPSEEK_API_KEY`; unrelated providers are never mixed.

## Badge remains after switching provider

This is a bug in the provider-gating path. Verify the installed build is at least `0.3.0`, reload/restart DSH, and check that the package is not installed twice (for example, an older manual copy plus a GitHub install). The correct behavior is:

- Go model selected: visible
- switch pending or completed to another provider: hidden
- switch back to Go: visible after the selection settles

## `Cannot find module` or client slot errors

The client entry needs the DSH 0.3 client services declared in `dsh.client.inject`:

```json
[
  "@deepseek-ai/dsh-client-ui-slots",
  "@deepseek-ai/dsh-client-ui-session",
  "@deepseek-ai/dsh-client-ui-model-selection"
]
```

If a future DSH version renames a package or removes `modelDirectories`, the plugin needs an update. Check the DSH plugin manager’s client sync failure card for the exact module id.

## Two badges / duplicate UI

Remove the older installation first. On Windows, inspect:

```text
%USERPROFILE%\.dsh\profiles\desktop\package.json
%USERPROFILE%\.dsh\profiles\desktop\node_modules\
```

Only one `dsh-opencode-go-usage` dependency and one bundle entry should remain.

## Useful diagnostics

- DSH plugin manager: install output and client sync status
- DSH Host logs: route registration and upstream errors
- Browser DevTools: network request to `/api/dsh-usage?provider=...`
- `npm test`: client visibility and normalization unit tests
- `npm run check`: syntax checks

If the API route returns 404, the Host half is not enabled. If it returns 401/403, the browser is not authenticated to the same DSH instance. If it returns 200 with `ok: false`, the provider/credential/network detail is in `message`.
