# 上传到 GitHub

本仓库已经整理为独立的 DSH 插件包，不包含凭据、会话数据或开发备份。

## 1. 替换仓库占位用户名

把以下文件里的 `Mrio233` 替换为你的 GitHub 用户名：

- `README.md`
- `README.zh-CN.md`
- `docs/INSTALL.md`
- `docs/INSTALL.zh-CN.md`

PowerShell 示例：

```powershell
$repo = 'C:\work\dsh-channel-balance'
$user = 'Mrio233'
Get-ChildItem $repo -Recurse -File -Include *.md |
  ForEach-Object {
    (Get-Content $_.FullName -Raw).Replace('Mrio233', $user) |
      Set-Content $_.FullName -Encoding utf8
  }
```

## 2. 本地提交

该目录已经执行过 `git init -b main` 并暂存文件。配置你的 Git 身份后提交：

```bash
git config user.name "你的名字"
git config user.email "you@example.com"
git commit -m "Initial release v0.5.1"
```

## 3. 创建 GitHub 仓库

在 GitHub 创建一个空仓库，名称建议为 `dsh-channel-balance`，不要勾选自动生成 README 或 LICENSE。

然后推送：

```bash
git branch -M main
git remote add origin https://github.com/Mrio233/dsh-channel-balance.git
git push -u origin main
```

使用 GitHub CLI 可以一条命令完成：

```bash
gh repo create dsh-channel-balance --public --source=. --remote=origin --push
```

想先私下测试可把 `--public` 改成 `--private`。

## 4. 把 tarball 发布到 Releases

已经生成了：

```text
dist/dsh-channel-balance-0.5.1.tgz
```

`dist/` 和 `*.tgz` 已被 `.gitignore` 排除，应该作为 GitHub Release 附件上传，而不是提交进源码：

```bash
gh release create v0.5.1 dist/dsh-channel-balance-0.5.1.tgz \
  --title "v0.5.1" \
  --notes-file CHANGELOG.md
```

也可以打开 GitHub 的 **Releases → Draft a new release** 手动上传 `.tgz`。

## 5. 验证公开安装流程

在干净的 DSH profile 中，打开 **插件 → 添加插件**，输入：

```text
https://github.com/Mrio233/dsh-channel-balance
```

安装并启用后重启/刷新，然后在 Go、DeepSeek 和自定义 Sub2API 渠道之间切换，确认徽标、模型选择器供应商标题旁的额度提示、查询路径记忆和默认 high 推理均正常。

## 6. 发布检查清单

- [ ] `npm run check` 通过
- [ ] `npm test` 通过
- [ ] `npm pack --dry-run` 文件列表正确
- [ ] 没有暂存 `.credentials.yaml`、`.env`、日志、API Key 或备份
- [ ] README 截图在 GitHub 上能正常显示
- [ ] 已在干净 DSH profile 验证供应商切换
- [ ] `package.json` 版本与 `CHANGELOG.md` 一致
- [ ] 已设置仓库描述和许可证
