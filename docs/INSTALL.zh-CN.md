# 安装与卸载

本文包含 DSH 插件管理页安装、CLI 安装、完全手动安装、离线安装、升级和卸载。

## 前置条件

1. DeepSeek Harness `0.3.0-rc.1`，或仍提供 `modelDirectories` 客户端服务的兼容版本。
2. `llm-pi-ai` 中已配置 `opencode-go` 供应商。
3. DSH 凭据库中已保存 `OPENCODE_GO_API_KEY`。
4. DSH Host 能访问 `https://opencode.ai/zen/go/v1/usage`。

## 方式 A：DSH 插件管理页（推荐）

1. 打开 DSH 左侧 **插件**。
2. 点击 **添加插件**。
3. 输入以下任一地址：
   - GitHub 地址：`https://github.com/Mrio233/dsh-opencode-go-usage`
   - 本地目录：`C:\work\dsh-opencode-go-usage`
   - tarball：`C:\work\dsh-opencode-go-usage-0.3.0.tgz`
4. 等待检查结果显示 `dsh-opencode-go-usage`。
5. 安装。
6. 出现 **立即启用** 时选择它。
7. 如果提示需要重启，请完整退出并重开 DSH。启用 HMR 时刷新页面可能足够，但新客户端 bundle 最稳妥的方式仍是完整重启。

本包已经声明：

- `dsh.bundle.patch`: `cordis.patch.yml`
- `dsh.client.platform`: `web`
- `conversation.input.right` 客户端 slot
- `modelDirectories` / 模型选择注入契约

## 方式 B：CLI 安装后手动启用

```bash
# GitHub
dsh plugin --profile desktop add "github:Mrio233/dsh-opencode-go-usage"

# 本地目录
dsh plugin --profile desktop add "file:C:\work\dsh-opencode-go-usage"

# tarball
dsh plugin --profile desktop add "file:C:\work\dsh-opencode-go-usage-0.3.0.tgz"
```

`dsh plugin` 只是把 `add` 转交给 pnpm；它不会自动把组合包加入 `dsh.profile.bundles`。安装后请：

- 在 **插件** 页面启用 `dsh-opencode-go-usage`，或
- 手动编辑：

```text
%USERPROFILE%\.dsh\profiles\desktop\package.json
```

确保依赖和 bundle 列表一致：

```json
{
  "dependencies": {
    "dsh-opencode-go-usage": "file:C:\\work\\dsh-opencode-go-usage"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        "@deepseek-ai/dsh-desktop-host",
        "dsh-opencode-go-usage"
      ]
    }
  }
}
```

依赖字段要使用 pnpm 实际写入的 spec，不要凭空改写。

## 方式 C：完全手动复制

仅在插件管理器无法安装时使用。

1. 把仓库目录复制到：

   ```text
   %USERPROFILE%\.dsh\profiles\desktop\plugins\dsh-opencode-go-usage
   ```

2. 编辑 `%USERPROFILE%\.dsh\profiles\desktop\package.json`：

   ```json
   {
     "dependencies": {
       "dsh-opencode-go-usage": "link:./plugins/dsh-opencode-go-usage"
     }
   }
   ```

3. 把 `dsh-opencode-go-usage` 追加到 `dsh.profile.bundles` 末尾。
4. 创建链接：

   ```bat
   mkdir "%USERPROFILE%\.dsh\profiles\desktop\node_modules"
   cmd /c mklink /J "%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-opencode-go-usage" "%USERPROFILE%\.dsh\profiles\desktop\plugins\dsh-opencode-go-usage"
   ```

5. 完整退出并重开 DSH。

不要把 `.credentials.yaml` 或会话文件复制到插件目录。

## 验证

重启后：

1. 新建一个会话。
2. 模型选择器选择 **DeepSeek V4.1 Flash**，其供应商应为 `opencode-go`。
3. 输入框工具行应出现：

   `Go · 5h X% · 周 Y% · 月 Z%`

4. 鼠标悬停应看到彩色详情卡、剩余进度、准确重置时间和相对倒计时。
5. 切换到 `gpt-6-astra` 或 `Grok 4.6` 等其他供应商。
6. 徽标必须消失；切回 Go 模型后重新出现。

如果模型菜单里没有 Go 模型，请检查 [CONFIGURATION.md](CONFIGURATION.md) 中的供应商配置。

## 升级

### 插件管理页

在 **插件** 卡片中移除后重装，或使用 Git/source 更新流程。新客户端 bundle 生效通常需要刷新或重启。

### 本地 checkout

如果使用 `file:` 或 `link:` 安装：

1. 将新代码放入同一路径。
2. 依赖有变化时再次执行 `dsh plugin --profile desktop add "file:<同一路径>"`。
3. 重启 DSH。

插件没有构建步骤，发布文件就在 `lib/`。

## 卸载

### 插件管理器

1. 关闭插件。
2. 移除组合包。
3. 重启 DSH。

### 手动安装

1. 从 `dsh.profile.bundles` 删除 `dsh-opencode-go-usage`。
2. 从 `dependencies` 删除对应依赖。
3. 删除目录：

   ```text
   %USERPROFILE%\.dsh\profiles\desktop\plugins\dsh-opencode-go-usage
   ```

4. 如果存在 junction，删除：

   ```bat
   cmd /c rmdir "%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-opencode-go-usage"
   ```

5. 重启 DSH。

## 离线安装

在干净 checkout 中执行：

```bash
npm pack
```

会生成 `dsh-opencode-go-usage-0.3.0.tgz`。可以把它附加到 GitHub Release，也可以在插件管理器中用绝对路径安装。注意：插件本身不需要联网即可安装，但运行时 Host 仍必须能访问 OpenCode usage API or DeepSeek balance API。
