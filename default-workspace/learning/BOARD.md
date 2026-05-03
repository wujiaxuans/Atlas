# Learning Board

学习看板索引。只承载**学习项级**工作单元,不承载小目标,也不承载 session。

## 格式

| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|

字段约束:

- `status`: `todo` / `doing` / `done` / `archived`
- `priority`: 1-5,1 最高,5 最低
- `ai_state`: `idle` / `generating` / `needs_reply` / `ready` / `error`
- `next_action`: 单行,动词起手,<=30 字
- `file`: 相对路径,如 `learning/l001.md`

## 写入分工

- **app 写**: 创建条目、拖动改状态、更新优先级和 AI 状态
- **Claude 写**: 推进中更新 `title` / `next_action` / `updated_at`

## 当前列表

| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|
