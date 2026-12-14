# 供应商用量

一个会跟随当前供应商切换的 DSH 输入框用量徽标。

![徽标](assets/badge-popover.png)

## 行为

- `opencode-go`：显示 5 小时、本周、本月**剩余**额度，以及细进度条、准确重置时间和倒计时。
- `deepseek-account`：优先读取已登录的 DSH DeepSeek 账号钱包，失败时回退到 `DEEPSEEK_API_KEY`。
- `deepseek-official`：通过 `DEEPSEEK_API_KEY` 请求 `https://api.deepseek.com/user/balance`。
- DeepSeek 按币种显示可用总额、充值余额、赠送余额，并明确说明没有周期性重置。
- 不支持的供应商隐藏徽标；切换到其他供应商时旧视图立即隐藏。
- 每 5 分钟自动刷新，点击立即刷新；Go 倒计时每 30 秒更新一次。
- API Key 与账号 Token 只保留在 DSH Host，不进入浏览器。

## 安装

参见 [安装说明](INSTALL.zh-CN.md)。简化步骤：

1. DSH → 插件 → 添加插件。
2. 输入 GitHub 地址或本地目录路径。
3. 安装后选择 **立即启用**。
4. 如果提示需要重启，重启 DSH。

## 配置

- Go：供应商 ID 必须是 `opencode-go`，并配置 `OPENCODE_GO_API_KEY`。
- DeepSeek API：配置有效的 `DEEPSEEK_API_KEY`。
- DeepSeek 账号：DSH 中已登录 DeepSeek 账号。

详见 [配置与 API](CONFIGURATION.md)。

## 安全

客户端只接收归一化后的额度/余额数据，不会收到供应商密钥或 DSH 账号 Token。Host 接口同源并要求认证。
