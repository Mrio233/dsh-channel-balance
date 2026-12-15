# Publishing to GitHub

This repository is already prepared as an independent DSH plugin package. It does not contain credentials, session data, or generated backups.

## 1. Replace the repository placeholder

Replace `Mrio233` in these files with your GitHub account name:

- `README.md`
- `README.zh-CN.md`
- `docs/INSTALL.md`
- `docs/INSTALL.zh-CN.md`

PowerShell example:

```powershell
$repo = 'C:\work\dsh-channel-balance'
$user = 'Mrio233'
Get-ChildItem $repo -Recurse -File -Include *.md |
  ForEach-Object {
    (Get-Content $_.FullName -Raw).Replace('Mrio233', $user) |
      Set-Content $_.FullName -Encoding utf8
  }
```

## 2. Commit locally

The checkout has already been initialized with branch `main` and the files are staged. Set your Git identity and commit:

```bash
git config user.name "Your Name"
git config user.email "you@example.com"
git commit -m "Initial release v0.5.2"
```

## 3. Create the GitHub repository

Create an empty repository named `dsh-channel-balance` on GitHub. Do not initialize it with a README or license.

Then push:

```bash
git branch -M main
git remote add origin https://github.com/Mrio233/dsh-channel-balance.git
git push -u origin main
```

With GitHub CLI:

```bash
gh repo create dsh-channel-balance --public --source=. --remote=origin --push
```

Use `--private` if you do not want to publish yet.

## 4. Publish the optional tarball as a release

A pack tarball was generated at:

```text
dist/dsh-channel-balance-0.5.2.tgz
```

It is intentionally ignored by Git; attach it to a GitHub Release instead of committing it:

```bash
gh release create v0.5.2 dist/dsh-channel-balance-0.5.2.tgz \
  --title "v0.5.2" \
  --notes-file CHANGELOG.md
```

Alternatively, open **Releases → Draft a new release** on GitHub and upload the `.tgz` file.

## 5. Verify the public installation flow

On a test DSH profile, use **插件 → 添加插件** with:

```text
https://github.com/Mrio233/dsh-channel-balance
```

Install, enable, restart/reload, then switch between Go, DeepSeek, and a custom Sub2API channel. Verify the badge, provider-heading hints in the model picker, endpoint path memory, and preferred high effort.

## 6. Release checklist

- [ ] `npm run check` passes
- [ ] `npm test` passes
- [ ] `npm pack --dry-run` lists the intended files
- [ ] no `.credentials.yaml`, `.env`, logs, API keys, or backups are staged
- [ ] README screenshots render on GitHub
- [ ] provider-switch behavior tested in a clean DSH profile
- [ ] version and `CHANGELOG.md` agree
- [ ] license and repository description are set
