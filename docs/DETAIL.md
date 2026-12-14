# Provider usage

A compact, provider-aware usage badge for the DeepSeek Harness composer.

![Badge](assets/badge-popover.png)

## Behavior

- `opencode-go`: shows **remaining** 5-hour, weekly, and monthly quota with progress bars, exact reset time, and relative countdown.
- `deepseek-account`: reads the signed-in DSH DeepSeek wallet first, falling back to `DEEPSEEK_API_KEY`.
- `deepseek-official`: reads official DeepSeek balance from `https://api.deepseek.com/user/balance`.
- DeepSeek shows total, recharge, and bonus balance per currency and states that it has no periodic reset.
- Unsupported providers hide the badge; a pending switch away hides the old view immediately.
- Refreshes every 5 minutes and on click. Go countdowns update every 30 seconds.
- Keeps API keys inside the DSH Host.

## Install

See [installation](INSTALL.md). Short version:

1. DSH → 插件 → 添加插件.
2. Enter the GitHub URL or local folder path.
3. Install and choose **Enable now**.
4. Restart/reload DSH if requested.

## Configure

- Go requires provider id `opencode-go` and `OPENCODE_GO_API_KEY`.
- DeepSeek API requires a valid `DEEPSEEK_API_KEY`.
- DeepSeek Account requires a signed-in DSH DeepSeek account.

See [configuration](CONFIGURATION.md) for details.

## Security

The client receives only normalized usage/balance data. It never receives provider keys or DSH account tokens. Host routes are authenticated and same-origin.
