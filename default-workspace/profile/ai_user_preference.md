# AI User Preference

本文件由 Claude 在学习/办公 session 复盘后维护,用于记录拖延倾向、提醒偏好和"还需要多久"的估算依据。日常 session 不参与本文件分析。

## 格式

每个长期偏好或拖延模式一个 H2 section:

```markdown
## Delay Pattern: <短标题>

- observation: <基于 Timeline / Pending Question / 复盘反馈的具体观察>
- data_sessions: [<session-id-1>, <session-id-2>, ...]
- likely_delay_minutes: <估算分钟数>
- confidence: high | medium | low
- suggested_nudge: <下次提醒语气或间隔建议>
- created_at: <ISO8601>
- last_updated: <ISO8601>
```

## 更新规则

- 只分析学习/办公 session,不分析日常 session
- 样本少于 3 次时,可以在当前 session 复盘中记录观察,但不要写入长期模式
- `confidence=low` 的模式不写入本文件
- 模式过期或被新证据推翻时,保留旧段落并追加 `status: deprecated`

## 当前列表

_(初始为空,需累积样本后 Claude 才写)_
