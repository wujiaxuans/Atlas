# 每晚 QQ 学习/办公总结设计

## 目标

当桌面助手应用正在运行时，每天本地时间 23:59 通过 QQ 给用户发送一条 Claude 生成的今日学习/办公总结。

这个功能不要求在应用关闭后继续运行，也不总结普通 daily 闲聊会话。

## 假设

- QQ 机器人已经通过 Claude 的 MCP development channel 连接好。
- app 不保存 QQ 接收人。Claude 和已连接的 `qqbot` MCP server 使用现有默认用户/机器人上下文。
- “今日”按本机本地日期判断。
- 只纳入 `mode` 为 `study` 或 `work` 的 session。

## 推荐方案

在 Electron 主进程中新增一个轻量 nightly summary service。

应用 ready 后，service 计算下一次本地 23:59 并设置 timeout。触发时：

1. 检查当天是否已经成功发送过报告。
2. 读取 `sessions/INDEX.md`。
3. 筛选 `updated_at` 属于今天且 `mode` 为 `study` 或 `work` 的 session。
4. 读取匹配 session 的 markdown 文件。
5. 调用 Claude，要求生成适合 QQ 的简短学习/办公报告，并通过已连接的 `qqbot` MCP 发给用户。
6. 只有 Claude 调用成功完成后，才把当天标记为已发送。
7. 安排下一天的定时任务。

service 放在 `desktop-companion/src/main/` 下，并在 `src/main/index.ts` 的现有启动任务之后启动。

## Claude Runtime

不要扩大普通聊天 runtime 的 MCP 或工具权限。

nightly report 使用独立 Claude 调用：从现有 runtime config 出发，只为这次任务追加 QQ 发送所需配置：

- `extraArgs: { "dangerously-load-development-channels": "server:qqbot" }`
- 如果当前 SDK 环境能稳定暴露 qqbot MCP 发送工具名，再把该工具加入 allow list

如果无法静态确认准确 MCP 工具名，prompt 必须明确要求 Claude 使用已连接的 `qqbot` 工具发送消息；测试需要断言 runtime 包含 development channel flag。

## Prompt 形态

prompt 应包含：

- 用户语言和 profile settings
- 被选中的 session metadata
- 相关 session markdown 内容
- 只总结今日学习/办公的明确约束
- 通过 `qqbot` 发送一条 QQ 消息的明确指令
- 今日没有学习/办公活动时的 fallback 消息

QQ 消息应简短、易扫读：

- 日期标题行
- 有学习 session 时包含学习部分
- 有 work session 时包含办公部分
- 如果 session 内容支持，给出下一步重点或提醒

## 去重

在 Electron `userData` 下保存一个轻量本地状态文件，例如 `nightly-summary-state.json`。

状态只记录最近一次成功发送的本地日期：

```json
{ "lastSentDate": "2026-05-06" }
```

这样可以避免 dev reload 或重复启动 timer 导致同一天重复发送。发送失败不写入已发送状态，因此之后仍可在下一次触发或未来的手动测试入口中重试。

## 错误处理

- 缺失或无法读取的 session 文件直接跳过。
- 如果 session index 缺失，或今天没有相关 session，Claude 仍发送一条简短的“今日暂无学习/办公报告”消息。
- Claude 或 qqbot 失败时只在主进程记录日志，不让 app 崩溃。
- 每次触发尝试结束后都继续安排下一天的 timer。

## 测试

新增聚焦纯逻辑的单元测试：

- 23:59 前后都能正确计算下一次触发时间。
- 同一天已发送后不会重复发送。
- session 筛选会排除 `daily` 和非今日 rows。
- prompt 构造包含 study/work 内容，并排除 daily 内容。

运行：

```bash
npm run typecheck
npm test
```

## 不做的范围

- 应用关闭后仍运行。
- QQ 接收人选择 UI。
- 手动重发 UI。
- 总结普通 daily 闲聊会话。
- 改变默认 Claude 聊天的 MCP 或工具权限。
