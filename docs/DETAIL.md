# OpenCode Go usage

A compact, provider-aware quota badge for the DeepSeek Harness composer.

![Badge](assets/badge-popover.png)

## Behavior

- Shows the **remaining** quota, not the upstream used percentage.
- Shows 5-hour, weekly, and monthly windows.
- Is mounted only when the current session provider is `opencode-go`.
- Hides immediately if a model switch to another provider is pending.
- Hover or focus opens a color-coded detail card with progress bars and relative reset countdowns.
- Refreshes every 5 minutes and on click.
- Relative countdowns update every 30 seconds.
- Keeps the OpenCode API key inside the DSH Host.

## Install

See the repository [installation guide](INSTALL.md). The short version is:

1. DSH → 插件 → 添加插件.
2. Enter the GitHub URL or local folder path.
3. Install and choose **Enable now**.
4. Restart/reload DSH.

## Configure

The provider id must be `opencode-go` and `OPENCODE_GO_API_KEY` must exist in DSH credentials.
See [configuration](CONFIGURATION.md) for the provider and API details.

## Security

The client receives only normalized quotas and reset times. It never receives the API key.
The Host route is authenticated and same-origin.

