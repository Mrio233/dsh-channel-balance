# dsh-opencode-go-usage

一个会跟随当前供应商切换的 **DeepSeek Harness（DSH）** 输入框用量徽标。

| 当前供应商 | 显示内容 |
|---|---|
| `opencode-go` | `5h`、周、月剩余额度与重置倒计时 |
| `deepseek-official` / `deepseek-account` | DeepSeek 官方钱包余额，无周期性重置 |
| 其他供应商 | 隐藏 |

切换到其他供应商时立即隐藏；切回受支持的供应商后恢复对应视图。

| Go 紧凑徽标 | Go 悬停详情 | DeepSeek 余额 |
|---|---|---|
| ![紧凑徽标](docs/assets/badge-compact.png) | ![悬停浮层](docs/assets/badge-popover.png) | ![DeepSeek 余额](docs/assets/deepseek-balance.png) |

## 功能

- **按供应商显示**：读取 DSH 模型目录，包括正在切换中的 pending 供应商。
- **OpenCode Go 余量**：显示 `5h`、周、月剩余百分比；上游返回的是已用百分比，统一换算成 `100 - 已用`。
- **DeepSeek 余额**：`deepseek-account` 优先读取 DSH 已登录账号钱包；`deepseek-official` 使用 `DEEPSEEK_API_KEY` 调用官方余额接口。
- **DeepSeek 钱包明细**：每种币种显示可用总额、充值余额和赠送余额。
- **不伪造 DeepSeek 周期限制**：DeepSeek 浮层明确标注“余额制，无周期性重置”。
- **克制的原生 UI**：透明文本按钮、一个 6px 状态点、主题浮层、细分隔线；无渐变、彩色广告卡或发光效果。
- **每 5 分钟刷新**：空闲时每 5 分钟刷新；点击徽标立即刷新；Host 成功响应缓存 20 秒。
- **密钥不进入前端**：`OPENCODE_GO_API_KEY` 和 `DEEPSEEK_API_KEY` 都由 DSH Host 的 credentials 服务读取。
- **同源鉴权路由**：浏览器不直接请求上游供应商。
- **无遥测**：不包含分析、追踪或会话内容采集。

## 工作方式

```text
DSH 模型选择器
       │ 当前供应商
       ▼
conversation.input.right
       │
       ├── opencode-go ──────► GET /api/dsh-usage?provider=opencode-go
       │                         └─ DSH 凭据：OPENCODE_GO_API_KEY
       │                            └─ https://opencode.ai/zen/go/v1/usage
       │
       └── deepseek-* ───────► GET /api/dsh-usage?provider=deepseek-account|deepseek-official
                                 ├─ deepseek-account：DSH 账号钱包，API Key 回退
                                 └─ deepseek-official：DEEPSEEK_API_KEY
                                    └─ https://api.deepseek.com/user/balance
```

### DeepSeek 余额响应示例

```json
{
  "ok": true,
  "provider": "deepseek-account",
  "kind": "balance",
  "displayName": "DeepSeek 账号",
  "source": "account",
  "fetchedAt": "2026-12-13T00:00:00.000Z",
  "isAvailable": true,
  "balances": [
    { "currency": "CNY", "total": 88.5, "granted": 8.5, "toppedUp": 80 }
  ]
}
```

## 环境要求

- DeepSeek Harness `0.3.0-rc.1`，或仍提供 `modelDirectories`、`slots` 客户端服务的兼容版本。
- OpenCode Go：已配置 `opencode-go` 供应商，并有 `OPENCODE_GO_API_KEY` 凭据。
- DeepSeek API：已配置 DeepSeek API 供应商，并有有效的 `DEEPSEEK_API_KEY`。
- DeepSeek 账号：DSH 的 DeepSeek 账号已登录；账号钱包不可用时会回退到 `DEEPSEEK_API_KEY`。
- Host 能访问对应供应商的接口。
- Node.js `>=22.19`，仅用于开发或 CLI 打包。

## 安装

### DSH 插件管理页（推荐）

1. 打开 **插件** → **添加插件**。
2. 输入 `https://github.com/Mrio233/dsh-opencode-go-usage`。
3. 安装后选择 **立即启用**。
4. 如果插件管理器要求重启，重启 DSH。

### CLI

```powershell
dsh plugin --profile desktop add "github:Mrio233/dsh-opencode-go-usage"
```

CLI 只负责把依赖加入 pnpm。请在插件页启用 `dsh-opencode-go-usage`，或把它加入 `%USERPROFILE%\.dsh\profiles\desktop\package.json` 的 `dsh.profile.bundles`。

## 配置

### OpenCode Go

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

通过 DSH 凭据设置添加 `OPENCODE_GO_API_KEY`。

### DeepSeek

内置 DeepSeek 供应商有两个 ID：

- `deepseek-account`：DSH 登录账号钱包，读取失败时回退到 API Key。
- `deepseek-official`：官方 API Key 路线。

API Key 路线需要在 DSH 模型/凭据设置中配置有效的 `DEEPSEEK_API_KEY`。Host 会请求：

```text
GET https://api.deepseek.com/user/balance
Authorization: Bearer <DEEPSEEK_API_KEY>
```

不要提交 `.credentials.yaml`、`.env` 或任何密钥。

## 显示规则

| 状态 | 结果 |
|---|---|
| 当前是 `opencode-go` | `5h / 周 / 月` 剩余额度 |
| 当前是 `deepseek-account` | DeepSeek 账号钱包余额，并标注“余额制，无周期重置” |
| 当前是 `deepseek-official` | 官方 API Key 余额 |
| 当前是其他供应商 | 不渲染徽标 |
| 正在切换供应商 | 旧视图立即隐藏 |
| 凭据缺失 | 显示 `未配置` |
| 网络、鉴权或上游失败 | 显示 `读取失败`，悬停查看详情 |
| 点击徽标 | 立即刷新 |
| 空闲 | 每 5 分钟刷新一次 |

悬停浮层会显示数据来源和更新时间。DeepSeek 按币种显示可用总额、充值余额和赠送余额，不显示重置倒计时。

## HTTP 路由

新路由：

```text
GET /api/dsh-usage?provider=opencode-go
GET /api/dsh-usage?provider=deepseek-account
GET /api/dsh-usage?provider=deepseek-official
```

兼容旧客户端的路由：

```text
GET /api/dsh-opencode-go-usage
```

以上路由都是 exact、同源，并使用 DSH 的 `auth: 'required'`。

## 安全与隐私

- 供应商密钥只存在于 DSH Host 进程，不进入客户端 payload、DOM 或日志。
- 浏览器只接收归一化后的额度和余额数字以及时间戳。
- DeepSeek 账号余额通过 DSH 已登录账号服务读取，本插件客户端接触不到账号 Token。
- 不向分析服务发送凭据、提示词、文件或会话内容。
- 安全问题请通过 [SECURITY.md](SECURITY.md) 私下报告。

## 文档

- [安装与卸载](docs/INSTALL.zh-CN.md)
- [配置与 API](docs/CONFIGURATION.md)
- [架构](docs/ARCHITECTURE.md)
- [排障](docs/TROUBLESHOOTING.md)
- [开发与测试](docs/DEVELOPMENT.md)
- [发布到 GitHub](docs/PUBLISHING.zh-CN.md)
- [English README](README.md)

## 开发

```powershell
npm test
npm run check
npm pack --pack-destination dist
```

测试覆盖供应商识别、切换隐藏、Go 额度归一化、DeepSeek API 余额解析、DeepSeek 账号钱包归一化、状态色和相对倒计时。

## 兼容性

已在 DSH `0.3.0-rc.1` 和 `@deepseek-ai/dsh-client-ui-model-selection` `0.3.0-rc.1` 上实测。如果未来 DSH 改变模型目录、账号服务或 slot 契约，需要更新客户端/Host 适配并重新验证供应商切换。

## 许可证

MIT
