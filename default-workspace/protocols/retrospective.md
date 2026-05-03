# 复盘产物模板

每次一轮学习或办公结束后,在当前 session 的 `## Retrospective` 段写入以下结构。

```markdown
## Retrospective

### Summary
<1-2 句说明这轮做了什么、进展如何>

### Observations
- 时间分布: <具体观察>
- 走神迹象: <如有>
- 卡壳点: <具体概念或步骤>
- 高效点: <如有>

### Weak Topics Delta
- <topic>: +1 / new / resolved

### User Feedback
- 资源反馈: <原话摘要> -> preferences.source_weights.<src> +/-0.1
- 提问频率: <原话摘要> -> preferences.checkin.style 变化
- 其他反馈: <原话摘要> -> <具体字段>

### Profile Delta
- weak-topics.md: <变更摘要>
- preferences.md: <变更摘要>
- ai_user_preference.md: <拖延倾向或提醒偏好变更摘要或无变化>
- focus-patterns.md: <变更摘要或无变化>

### Advice for Next Time
- <1-3 条可执行建议>
```

## 复盘完成后的动作

1. 更新 `profile/weak-topics.md`
2. 更新 `profile/preferences.md`
3. 必要时更新 `profile/ai_user_preference.md`
4. 必要时更新 `profile/focus-patterns.md`
5. 不在此协议里主动改 item/task 状态、`review_round` 或 `next_review_date`
6. 由用户在 UI 中决定是否点 `完成`、完成复盘轮次或后续 `归档`
