# Troubleshooting

## The badge does not appear

1. Confirm the current model provider is active in DSH's model registry.
2. Confirm the plugin is installed and enabled as `dsh-channel-balance`.
3. Restart DSH after adding or renaming the bundle; Host route changes are not guaranteed to hot-reload.
4. Check that the provider is one of:
   - `opencode-go`
   - `deepseek-account`
   - `deepseek-official`
   - a custom provider with both `baseURL` and `apiKeyEnv` in DSH settings.

## `未配置`

The Host could not find a queryable configuration.

- OpenCode Go: add `OPENCODE_GO_API_KEY`.
- DeepSeek API: add a valid `DEEPSEEK_API_KEY`.
- DeepSeek account: sign in to the DeepSeek account in DSH.
- Custom channel: verify `baseURL` and `apiKeyEnv` in the provider profile and confirm the named credential exists.

## `读取失败`

Hover the badge for the detailed message.

| Detail | Fix |
|---|---|
| `network_error` | Check Host DNS, proxy, firewall, and the provider host |
| `invalid_response` | The gateway returned HTML/non-JSON; check proxy or gateway status |
| `upstream_error` | Check authentication and the gateway's HTTP error |
| `unexpected_response` | The gateway is not returning a recognized Sub2API or NewAPI shape |
| `credential_missing` | Add the named credential |
| `channel_unconfigured` | Add `baseURL` to the provider profile |

For a custom channel, a 401/404 may be expected while the plugin probes candidates. If all candidates fail, the badge reports the last useful upstream error.

## Custom channel keeps re-probing

The plugin re-probes all candidates after a remembered path fails. Check:

- the gateway host is online;
- the provider key is valid;
- Sub2API: `GET {baseURL}/v1/usage` returns JSON with `mode: quota_limited` or `mode: unrestricted`;
- NewAPI: `GET {baseURL}/v1/dashboard/billing/subscription` returns `object: billing_subscription` and `hard_limit_usd`, and `/v1/dashboard/billing/usage` returns numeric `total_usage`;
- the cache file is writable:

```text
%USERPROFILE%\.dsh\profiles\<profile>\.dsh-channel-balance\routes.json
```

Deleting this file is safe; the next request re-detects the path.

## Model-picker provider hints are missing

Hints are asynchronous and appear next to provider group headings, not on individual model rows. Check:

- `/api/dsh-channel-balance/summaries` returns 200;
- the provider is in the model registry;
- the summary cache has finished loading;
- the provider profile has a valid `baseURL`/`apiKeyEnv`;
- DSH provides the `data-menu-group-heading` markers (the tested `0.3.0-rc.1` build does).

The menu itself is never blocked by the summary request. The Host returns cached values plus a `pending` list immediately and probes in the background. A heading that stays on `加载中…` means its background probe has not settled yet; each background probe has a 30-second timeout.

## Reasoning effort still shows Default

The automatic hook only applies when the newly selected model exposes a `high` effort. If the model supports only `low`/`medium`, or no reasoning metadata, the plugin leaves the provider default alone.

A manual choice of default/low/max for the same model is intentional and is preserved until the next model switch.

## Two badges or duplicate UI

Remove old installations. On Windows inspect:

```text
%USERPROFILE%\.dsh\profiles\desktop\package.json
%USERPROFILE%\.dsh\profiles\desktop\node_modules\
%USERPROFILE%\.dsh\profiles\desktop\plugins\
```

Only one `dsh-channel-balance` dependency, bundle entry, client module id, and route registration should remain.

## Useful diagnostics

- DSH plugin manager install and client-sync status
- Badge popover error message
- Browser DevTools: `/api/dsh-channel-balance/provider?provider=...`
- Summary route: `/api/dsh-channel-balance/summaries`
- Path cache: `.dsh-channel-balance/routes.json`
- `npm test` and `npm run check`
