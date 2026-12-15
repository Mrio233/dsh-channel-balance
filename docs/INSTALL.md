# Installation

This guide covers the recommended DSH Plugin Manager flow, the CLI flow, a fully manual installation, offline installation, upgrades, and removal.

## Prerequisites

1. DeepSeek Harness `0.3.0-rc.1` or a version that still provides the `modelDirectories` and model-selector slot services.
2. At least one supported channel:
   - an `opencode-go` provider and `OPENCODE_GO_API_KEY`;
   - a signed-in DeepSeek account or a valid `DEEPSEEK_API_KEY`;
   - or a custom Sub2API-compatible provider with `baseURL` and `apiKeyEnv`.
3. Network access from the DSH Host to the selected provider endpoint or `api.deepseek.com`.

## Method A: DSH Plugin Manager (recommended)

1. Open **插件** in the DSH sidebar.
2. Choose **添加插件**.
3. Enter one of:
   - GitHub URL: `https://github.com/Mrio233/dsh-channel-balance`
   - Local checkout: `C:\work\dsh-channel-balance`
   - Tarball: `C:\work\dsh-channel-balance-0.5.0.tgz`
4. Wait for the package inspection to show `dsh-channel-balance`.
5. Install the package.
6. Select **立即启用** / **Enable now** when offered.
7. Restart DSH if the plugin manager reports that a restart is required. A manual reload may be enough when HMR is active, but a full restart is the reliable option for a newly added client bundle.

The package manifest declares:

- `dsh.bundle.patch`: `cordis.patch.yml`
- `dsh.client.platform`: `web`
- the `conversation.input.right` client slot
- the `modelDirectories` / model-selection injection contract

## Method B: CLI plus enable

From a terminal:

```bash
# GitHub
dsh plugin --profile desktop add "github:Mrio233/dsh-channel-balance"

# Local directory
dsh plugin --profile desktop add "file:C:\work\dsh-channel-balance"

# Tarball
dsh plugin --profile desktop add "file:C:\work\dsh-channel-balance-0.5.0.tgz"
```

`dsh plugin` forwards `add` to pnpm. It installs the dependency but does **not** enable a bundle by itself. Then do one of the following:

- Open **插件** and enable `dsh-channel-balance`, or
- Append the bundle to the profile manifest.

The profile manifest is:

```text
%USERPROFILE%\.dsh\profiles\desktop\package.json
```

It should contain the package in both places:

```json
{
  "dependencies": {
    "dsh-channel-balance": "file:C:\\work\\dsh-channel-balance"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        "@deepseek-ai/dsh-desktop-host",
        "dsh-channel-balance"
      ]
    }
  }
}
```

Use the exact dependency spec that pnpm wrote for your install. Do not manually change an existing bundle order unless you need to resolve a config precedence issue.

## Method C: Fully manual copy

Use this only when the plugin manager cannot install the package.

1. Copy the repository directory to:

   ```text
   %USERPROFILE%\.dsh\profiles\desktop\plugins\dsh-channel-balance
   ```

2. Edit `%USERPROFILE%\.dsh\profiles\desktop\package.json`:

   ```json
   {
     "dependencies": {
       "dsh-channel-balance": "link:./plugins/dsh-channel-balance"
     }
   }
   ```

3. Add `dsh-channel-balance` to `dsh.profile.bundles` at the end.
4. Create the package link:

   ```bat
   mkdir "%USERPROFILE%\.dsh\profiles\desktop\node_modules"
   cmd /c mklink /J "%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-channel-balance" "%USERPROFILE%\.dsh\profiles\desktop\plugins\dsh-channel-balance"
   ```

5. Fully exit and reopen DSH.

Do not copy `.credentials.yaml` or production session files into the plugin repository.

## Verify the installation

After restart:

1. Open a new session.
2. Select an OpenCode Go model. The composer should show `Go · 5h X% · 周 Y% · 月 Z%`.
3. Hover the badge and verify progress rows, reset countdowns, update time, and manual refresh.
4. Open the model picker and confirm compact hints appear next to provider headings after summaries load, while model rows show only model names.
5. Switch to a DeepSeek account/API model and confirm the balance view and `无周期性重置`.
6. Switch to a custom Sub2API or NewAPI model (`codex`, `grok-破甲`, `newapi`, etc.) and confirm the badge switches without stale values; the first successful query stores its locator for later requests. For NewAPI, confirm finite tokens show remaining balance while unlimited tokens show `无限` with used quota.
7. If the model exposes `high`, confirm the effort switches to high after the model switch.

If a channel is disabled or missing, check the provider profile and credentials in [CONFIGURATION.md](CONFIGURATION.md).

## Upgrade

### Plugin Manager

Use the plugin's card in **插件**, then remove/reinstall or use the Git/source update flow. A newly resolved client bundle normally needs a reload or restart.

### Local checkout

If DSH was installed with `file:` or `link:`:

1. Pull or copy the new checkout into the same path.
2. Run `dsh plugin --profile desktop add "file:<same path>"` again if dependencies changed.
3. Restart DSH.

The plugin has no build output; the release files are already in `lib/`.

## Uninstall

### Plugin Manager

1. Disable the plugin.
2. Remove the installed bundle.
3. Restart DSH.

### Manual installation

1. Remove `dsh-channel-balance` from `dsh.profile.bundles`.
2. Remove its dependency from `dependencies`.
3. Remove the directory:

   ```text
   %USERPROFILE%\.dsh\profiles\desktop\plugins\dsh-channel-balance
   ```

4. Remove the junction if it exists:

   ```bat
   cmd /c rmdir "%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-channel-balance"
   ```

5. Restart DSH.

## Offline installation

Create a release tarball from a clean checkout:

```bash
npm pack
```

This produces `dsh-channel-balance-0.5.0.tgz`. Attach it to a GitHub release or install it through the plugin manager using its absolute path. Users still need the DSH Host to access the OpenCode, DeepSeek, or Sub2API usage API at runtime; the plugin does not bundle an offline copy of the provider service.
