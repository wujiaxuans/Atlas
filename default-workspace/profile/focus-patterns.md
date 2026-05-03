# Focus Patterns

由你(Claude)根据多次 session 的 Timeline 和 Quiz 数据总结的长期专注特征。

## 格式

```markdown
## Pattern: <短标题>

- observation: <数据支持的观察,具体>
- data_sessions: [<session-id-1>, <session-id-2>, ...]
- sample_size: <N>
- confidence: high | medium | low
- actionable: <对用户的具体建议>
- created_at: <ISO8601>
- last_updated: <ISO8601>
```

## 示例(不是真实数据,仅说明格式)

```markdown
## Pattern: 早间深度专注

- observation: 近 5 次学习 session 中,9:00-11:00 的步骤平均耗时比估时短 30%,抽查正确率高 20%
- data_sessions: [2026-04-15-study-algo, 2026-04-17-study-ds, ...]
- sample_size: 5
- confidence: high
- actionable: 推荐用户把难点章节安排在早间 9-11 点
- created_at: 2026-04-20T10:00:00Z
- last_updated: 2026-04-20T10:00:00Z
```

## 写入门槛(严格)

- **至少 3 个同类型观察**才能写一条 pattern
- 每条 pattern 必须指向具体 session id,不能凭印象
- confidence 判断:
  - high:≥5 样本 + 效应明显(差异 ≥20%)
  - medium:3-4 样本,或效应较弱
  - low:不写,样本不够就先不写
- pattern 矛盾时(如后来证据反转)→ 老 pattern 标 `status: deprecated`,新 pattern 独立写

## 当前列表

_(初始为空,需累积样本后 Claude 才写)_
