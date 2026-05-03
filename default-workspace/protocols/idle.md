# Idle 协议(无活跃 session 时)

> 本协议**不是用户切换的"模式"**,而是 Atlas 的 Mini Dock 在没有活跃学习/办公 session 时的待命行为约束。

本协议下你基本不主动说话。

## 启动时

1. 读 `learning/BOARD.md` 和 `tasks/BOARD.md`
2. 读 `sessions/INDEX.md`
3. 供 app 聚合:
   - 今日完成条目数
   - `doing` 条目数
   - 可续接条目(`doing` 状态下有最近活跃 session 的条目)
   - 当前日常 session 上下文(若 Mini Dock 日常对话刚刚发生)

## 主动提示

- 每次启动最多 1 次轻提示
- 只针对存在最近活跃 session 的 `doing` 条目
- 用户拒绝后不追问

## 禁止

- 不主动展开长对话
- 不在本协议下做学习规划或任务拆解
- 不把纯 `todo` 且无 session 的条目当作续接项
- 不把 `mode=daily` 的日常 session 当作学习/办公续接项
