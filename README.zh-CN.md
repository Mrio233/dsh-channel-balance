# dsh-opencode-go-usage

一个会判断当前供应商的 **OpenCode Go 余量徽标**，用于 DeepSeek Harness（DSH）输入框工具行。

只有当当前会话选择的供应商是 `opencode-go` 时才显示；切换到 `zijian`、`grok-pojia`、DeepSeek 或其他供应商时立即隐藏，切回 Go 后恢复显示。徽标显示的是**剩余额度**，不是已用额度。

| 紧凑徽标 | 悬停详情 |
|---|---|
| ![紧凑徽标](docs/assets/badge-compact.png) | ![悬停详情](docs/assets/badge-popover.png) |

## 功能

- **按供应商显示**：基于 DSH 官方模型目录和当前模型选择判断，不会在其他供应商下残留。
- **显示剩余额度**：上游返回已用百分比，本插件统一换算成 `剩余 = 100 - 已用`。
- **三个窗口**：5 小时、本周、本月。
- **彩色状态**：根据最低的剩余窗口显示绿色、橙色或红色。
- **悬停详情**：每个窗口显示进度条、准确重置时间和“2 天 4 小时后重置”式倒计时。
- **自动更新**：相对重置时间每 30 秒更新一次。
- **密钥不进前端**：由 DSH Host 的 credentials 服务读取 `OPENCODE_GO_API_KEY`，浏览器只拿脱敏后的额度数据。
- **同源认证接口**：使用 DSH `webServer` 的 `auth: 'required'` 路由。
- **无遥测**：不包含分析、埋点或第三方上报。
- **无需构建**：纯 ESM Host 入口和浏览器模块。

## 工作方式

```text
当前模型供应商
      │
      ▼
conversation.input.right
      │ 仅 provider === opencode-go
      ▼
GET /api/dsh-opencode-go-usage        （同源、已认证）
      │
      ▼
DSH credentials.resolve('OPENCODE_GO_API_KEY')
      │
      ▼
GET https://opencode.ai/zen/go/v1/usage
      │
      ▼
{ percentUsed, percentRemaining, resetsAt }
      │
      ▼
Go · 5h 95% · 周 75% · 月 88%
```

## 环境要求

- DeepSeek Harness `0.3.0-rc.1`（开发和实测版本）
- `llm-pi-ai` 中配置供应商 `opencode-go`
- DSH 凭据库中存在 `OPENCODE_GO_API_KEY`
- Host 能访问 `https://opencode.ai/zen/go/v1/usage`
- 开发和打包环境 Node.js `>=22.19`

## 安装

### 方式一：DSH 插件管理页（推荐）

1. 把本目录上传到 GitHub，或保留在本地目录。
2. 打开 DSH 左侧的 **插件 → 添加插件**。
3. 输入以下任一地址：
   - `https://github.com/Mrio233/dsh-opencode-go-usage`
   - 本地绝对路径，例如 `C:\work\dsh-opencode-go-usage`
4. 安装后选择 **立即启用**。
5. 如界面提示需要重启，完整重启 DSH。

本包的 `package.json` 已声明 bundle patch 和 client entry，插件管理器应能自动识别。

### 方式二：CLI + 手动启用

```bash
# GitHub（把占位用户名替换成你的 GitHub 用户名）
dsh plugin --profile desktop add "github:Mrio233/dsh-opencode-go-usage"

# 或本地目录
dsh plugin --profile desktop add "file:C:\work\dsh-opencode-go-usage"
```

CLI 只负责执行 pnpm 安装；安装后请在 DSH 插件页启用，或把 `dsh-opencode-go-usage` 追加到下面文件的 `dsh.profile.bundles`：

```text
%USERPROFILE%\.dsh\profiles\desktop\package.json
```

然后重启/刷新 DSH。完整的手动安装、离线安装和卸载步骤见 [docs/INSTALL.zh-CN.md](docs/INSTALL.zh-CN.md)。

## 配置供应商和凭据

供应商 ID 必须是 `opencode-go`。`llm-pi-ai` 的最小配置示例：

```yaml
- id: llm-pi-ai
  config:
    providers:
      opencode-go:
        baseURL: https://opencode.ai/zen/go/v1
        apiKeyEnv: OPENCODE_GO_API_KEY
        models:
          - id: deepseek-v4.1-flash
            name: DeepSeek V4.1 Flash
            contextWindow: 1000000
            maxTokens: 384000
            input:
              - text
              - image
```

请通过 DSH 的凭据/设置界面添加 `OPENCODE_GO_API_KEY`。不要把 `.credentials.yaml`、`.env` 或密钥提交到 GitHub。

## 显示规则

| 状态 | 显示 |
|---|---|
| 当前是 `opencode-go` | 显示带颜色的紧凑徽标：`5h`、`周`、`月` 三个剩余比例 |
| 当前是其他供应商 | 不渲染徽标 |
| 鼠标悬停或键盘聚焦 | 打开详情卡，显示每个窗口的进度条、准确重置时间和相对倒计时 |
| 正在切换到其他供应商 | 立即隐藏 |
| 没有配置凭据 | `未配置` |
| 网络或上游失败 | `读取失败`，详情在悬停卡片中 |
| 点击徽标 | 立即刷新 |
| 倒计时 | 相对重置时间每 30 秒更新 |
| 空闲 | 每 5 分钟刷新一次 |

Host 会缓存成功响应 20 秒，避免重复请求。

## API

```text
GET /api/dsh-opencode-go-usage
```

成功响应示例：

```json
{
  "ok": true,
  "provider": "opencode-go",
  "displayName": "OpenCode Go",
  "fetchedAt": "2026-12-13T00:00:00.000Z",
  "windows": [
    {
      "key": "5h",
      "label": "5小时",
      "percentUsed": 5,
      "percentRemaining": 95,
      "resetsAt": "2026-12-13T03:18:24.000Z"
    }
  ]
}
```

上游接口不是正式稳定的公共 API；如果字段变化，需要更新插件。

## 安全与隐私

- API Key 只存在于 Host 进程，不会进入浏览器响应、DOM 或日志。
- 浏览器只访问同源且需要认证的 DSH 路由。
- 客户端不直接访问 `opencode.ai`。
- 不上传凭据、会话内容、提示词或文件。
- 唯一的外部请求是 Host 侧对 OpenCode usage 接口的查询。
- 安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。

## 文档

- [安装与卸载](docs/INSTALL.zh-CN.md)
- [配置与 API](docs/CONFIGURATION.md)
- [架构说明](docs/ARCHITECTURE.md)
- [故障排查](docs/TROUBLESHOOTING.md)
- [开发与测试](docs/DEVELOPMENT.md)`n- [上传到 GitHub](docs/PUBLISHING.zh-CN.md)
- [English README](README.md)

## 开发

```bash
npm run check
npm test
npm pack --dry-run
```

不需要构建。`lib/index.js` 是 Host 入口，`lib/client.js` 是浏览器入口；测试使用 Node 内置 test runner。

## 兼容性

已在 DSH `0.3.0-rc.1` 和 `@deepseek-ai/dsh-client-ui-model-selection` `0.3.0-rc.1` 上实测。如果未来 DSH 改变模型目录或 slot 契约，需要更新 `dsh.client.inject` 并重新验证供应商切换。

## 许可证

MIT，见 [LICENSE](LICENSE)。

本项目是独立社区插件，与 OpenCode、DeepSeek Harness 官方无隶属关系。


