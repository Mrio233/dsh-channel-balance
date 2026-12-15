# dsh-channel-balance

一个面向 **DeepSeek Harness（DSH）** 的统一多渠道余额/额度插件。

它在输入框添加跟随当前供应商的余额/额度徽标，在模型选择器的供应商标题旁显示简略余额或额度，并支持自动识别自定义 Sub2API 与 NewAPI 渠道。

## 插件作用

- **OpenCode Go**：显示 `5h`、周、月剩余额度与重置倒计时。
- **DeepSeek**：显示已登录 DSH 账号或 `DEEPSEEK_API_KEY` 对应钱包的官方余额；展示总额、充值、赠送，不伪造周期限制。
- **自定义 Sub2API 渠道**：自动读取 DSH 供应商配置中的 `baseURL` 与 `apiKeyEnv`，查询其 Sub2API 用量接口，按 `displayName` 显示钱包余额或额度/订阅窗口。
- **自定义 NewAPI 渠道**：自动读取 DSH 供应商配置中的 `baseURL` 与 `apiKeyEnv`，查询 NewAPI 的 OpenAI 兼容计费接口；有限额度显示剩余额度，无限令牌显示 `无限` 与已用额度。
- **模型选择器供应商余额提示**：模型菜单打开后，每个供应商标题旁会显示简略提示，如 `本月 75%`、`¥8.75`、`$74.64`、`$3.43`；模型行本身只显示模型名称。
- **后台预热**：Host 加载后会在后台预热所有可查询渠道，并在缓存过期时自动刷新。首次打开模型选择器即可立即看到已缓存额度，不必等待所有供应商逐个返回。失败的渠道不会被后台循环反复请求。
- **查询路径记忆**：自定义渠道首次成功后记住该供应商的查询路径；后续只请求记忆路径，只有失败时才重新遍历全部候选路径。
- **切换模型默认 high**：切换到新模型并完成选择后，如果该模型支持 `high` 推理等级且当前不是 high，会自动设为 `high`；之后同一模型下手动修改的等级不会被覆盖。
- **克制的原生 UI**：透明输入框按钮、状态点、主题浮层、细分隔线，无渐变或广告卡。

## 支持的渠道

| DSH 中的供应商 | 查询方式 | 展示内容 |
|---|---|---|
| `opencode-go` | `OPENCODE_GO_API_KEY` 请求 `https://opencode.ai/zen/go/v1/usage` | `5h`、周、月剩余额度与重置倒计时 |
| `deepseek-account` | 优先 DSH 已登录账号钱包；API Key 余额作为回退 | 各币种总额、充值、赠送余额；无周期性重置 |
| `deepseek-official` | `DEEPSEEK_API_KEY` 请求 `https://api.deepseek.com/user/balance` | 同上钱包余额视图 |
| 自定义 Sub2API 供应商（`baseURL` + `apiKeyEnv`） | 自动探测 Sub2API 用量接口 | 钱包余额或额度/订阅窗口、显示名、查询路径 |
| 自定义 NewAPI 供应商（`baseURL` + `apiKeyEnv`） | `/v1/dashboard/billing/subscription` + `/usage` + `/api/status` | 有限额度显示剩余额度；无限令牌显示 `无限` 与已用额度 |

未配置或查询失败时会显示 `未配置` / `读取失败`，不会残留上一个供应商的数据。

| Go 紧凑徽标 | Go 悬停详情 | DeepSeek 余额 |
|---|---|---|
| ![紧凑徽标](docs/assets/badge-compact.png) | ![悬停浮层](docs/assets/badge-popover.png) | ![DeepSeek 余额](docs/assets/deepseek-balance.png) |

## 自定义 Sub2API 与 NewAPI 渠道

插件会从同一套供应商配置字段自动识别 Sub2API 与 NewAPI。只需在 DSH 中照常配置供应商，插件会实时读取 DSH 设置，无需在插件里重复填写：

```yaml
zijian:
  apiKeyEnv: ZIJIAN_API_KEY
  api: openai-responses
  baseURL: https://zzjgpt.cc
  displayName: codex

grok-pojia:
  displayName: grok-破甲
  apiKeyEnv: GROK_POJIA_API_KEY
  api: openai-responses
  baseURL: https://api.aivkey.com/v1
```

NewAPI 使用同一套字段，例如：

```yaml
newapi:
  apiKeyEnv: NEWAPI_API_KEY
  baseURL: https://newapi.example.com/v1
  displayName: newapi
```

自定义渠道探测顺序：

```text
Sub2API，baseURL 以 /v1 结尾：
  /v1/usage
  /v1/sub2api/billing

Sub2API，baseURL 不以 /v1 结尾：
  /v1/usage
  /usage
  /api/v1/usage
  /v1/sub2api/billing
  /sub2api/billing

NewAPI（始终在 Sub2API 候选之后探测）：
  baseURL 以 /v1 结尾：
    /v1/dashboard/billing/subscription
  baseURL 不以 /v1 结尾：
    /v1/dashboard/billing/subscription
    /dashboard/billing/subscription
```

Sub2API 候选只有响应能识别为 Sub2API 用量数据时才判定成功，包括 `quota_limited`、`unrestricted` 钱包的 `balance`/`remaining`，或 `unrestricted` 订阅的日/周/月额度。

NewAPI 的订阅接口需返回 `object: "billing_subscription"` 与数字字段 `hard_limit_usd`；同前缀下的用量接口（`/dashboard/billing/usage`）返回数字字段 `total_usage`，单位为展示额度的百分之一。`/api/status` 提供 `quota_display_type`（`USD`、`CNY` 或 `TOKENS`）。有限令牌的剩余额度为 `hard_limit_usd - total_usage / 100`。NewAPI 对无限令牌返回 `hard_limit_usd = 100000000`，此时插件显示 `无限` 与已用额度，不伪造剩余余额。

成功后的 `供应商 -> 查询路径` 映射保存到：

```text
%USERPROFILE%\.dsh\profiles\<profile>\.dsh-channel-balance\routes.json
```

文件只保存查询路径，不保存密钥或响应内容。Sub2API 保存普通 URL；NewAPI 保存带 `newapi:` 前缀的订阅地址，例如 `"newapi": "newapi:https://newapi.example.com/v1/dashboard/billing/subscription"`。网关冷启动首次请求可能比预热后慢，因此单候选超时设为 15 秒；Host 后台摘要探测超时设为 30 秒，且绝不阻塞模型选择器接口。路径被记住后，后续请求先走记忆路径；若该请求失败，则删除记忆并重新遍历全部候选路径。

## 模型选择器额度提示与默认 high

客户端注册 `conversation.input.model.label` slot，让每个模型行提供其供应商 id 并订阅摘要 store。DSH 没有单独的供应商分组 slot，因此插件把摘要附加到模型菜单的供应商分组标题旁（使用 DSH 稳定的 `data-menu-group-heading` 标记）；模型行保持干净，只显示模型名。模型菜单打开时会请求：

```text
GET /api/dsh-channel-balance/summaries
```

每个供应商标题根据该供应商当前快照显示简略提示：

- Go：剩余最低的窗口，如 `本月 75%`
- DeepSeek：余额，如 `¥8.75`
- Sub2API 钱包：如 `$74.64` / `$3.43`
- Sub2API 额度：剩余额度窗口
- NewAPI：剩余余额；无限令牌显示 `无限`
- 缺失或失败：`未配置` / `读取失败`

提示异步加载，不阻塞模型菜单，并且只在菜单打开时附加到标题旁。客户端会合并并发请求，并缓存摘要 5 分钟。

摘要接口会立即返回：先返回已缓存的摘要和 `pending` 列表，同时在后台继续探测缺失或已过期的供应商。客户端只在仍有 pending 供应商时渐进轮询并更新供应商标题；没有缓存值时标题会短暂显示 `加载中…`，探测完成后自动替换为额度。

当用户通过模型选择器切换模型并等待选择完成后，如果新模型提供 `high` 推理等级且当前不是 `high`，插件会调用 DSH 正常的 `selectModel` 路径并传入 `reasoningEffort: 'high'`。同一模型后续手动修改的等级不会被覆盖；不支持 `high` 的模型保持默认。

## 工作方式

```text
DSH 模型选择器 / 输入框
        │ 当前供应商与模型
        ▼
客户端：conversation.input.right 徽标 + 模型选择器供应商标题额度提示
        │ 同源鉴权请求
        ▼
Host 路由
  GET /api/dsh-channel-balance/provider?provider=<id>[&refresh=1]
  GET /api/dsh-channel-balance/summaries
        │
        ├── opencode-go ──────► OPENCODE_GO_API_KEY → OpenCode 用量接口
        ├── deepseek-account → DSH 账号钱包 → API Key 回退
        ├── deepseek-official → DEEPSEEK_API_KEY → DeepSeek 余额接口
        └── 自定义 ──────────► DSH 设置 baseURL/apiKeyEnv
                                 ├── 记忆路径（若存在）
                                 └── 首次或失败时遍历 Sub2API 候选路径
```

### 刷新与缓存

- Host 后台预热：启动后自动触发，每 60 秒检查一次；成功缓存 5 分钟过期后自动在后台刷新。
- 输入框自动刷新：5 分钟；点击徽标立即刷新。
- 模型选择器摘要缓存：5 分钟，各供应商标题共享；后台探测未完成时客户端会渐进轮询更新。
- Host 成功结果缓存：每供应商 5 分钟。
- 手动刷新（`refresh=1`）：跳过 Host 结果缓存，但仍优先使用记忆路径。
- 失败结果不写入成功缓存。失败渠道（HTTP/鉴权错误、超时或凭据异常）显示 `未配置` / `读取失败`，输入框自动刷新会暂停，后台预热也会停止重试该渠道。可点击徽标手动重试；摘要读取在 5 分钟冷却后最多重试一次。
- 密钥只由 DSH Host 凭据服务解析，绝不发送到浏览器。

## 安装

### 从 GitHub 安装（推荐）

1. 打开 DSH → **插件** → **添加插件**。
2. 输入 `https://github.com/Mrio233/dsh-channel-balance`。
3. 在插件页启用 `dsh-channel-balance`。

CLI 等价写法：

```powershell
dsh plugin --profile desktop add "github:Mrio233/dsh-channel-balance"
```

启用后如果 Host 路由尚未加载，重启 DSH。需要 DeepSeek Harness `0.3.0-rc.1` 或兼容版本，以及 Node.js 22.19+。

### 从 Release 压缩包安装

```powershell
dsh plugin --profile desktop add "C:\path\to\dsh-channel-balance-0.5.1.tgz"
```

## HTTP 路由

全部为同源、`auth: 'required'` 路由：

```text
GET /api/dsh-channel-balance/provider?provider=<id>
GET /api/dsh-channel-balance/provider?provider=<id>&refresh=1
GET /api/dsh-channel-balance/summaries
```

旧版本兼容别名：

```text
GET /api/dsh-usage?provider=<id>
GET /api/dsh-opencode-go-usage?provider=<id>
GET /api/dsh-channel-balance
```

## 文档

- [配置说明](docs/CONFIGURATION.md)
- [架构](docs/ARCHITECTURE.md)
- [详细行为](docs/DETAIL.zh-CN.md)
- [排错](docs/TROUBLESHOOTING.md)
- [开发](docs/DEVELOPMENT.md)
- [安全](SECURITY.md)

## 开发与测试

```powershell
npm run check
npm test
npm pack --dry-run
```

测试覆盖 42 个用例：OpenCode Go 解析、DeepSeek API/账号余额、Sub2API 钱包/额度/订阅解析、候选路径生成、供应商切换、模型标签 slot 注册、供应商标题提示映射，以及默认 `high` 推理选择。

## 许可证

MIT
