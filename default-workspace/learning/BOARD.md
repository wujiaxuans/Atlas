# Learning Board

学习看板索引。只承载**学习项级**单元,不承载章节,也不承载 session。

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

- **app 写**:
  - P15 统一创建窗口新建学习项(基于用户填的"学习内容""优先级""学习资料""状态")
  - 看板拖动改状态
  - 归档 `done` 学习项
  - 更新 `priority` 和 `ai_state`
- **Claude 写**:
  - 学习推进中更新 `title` / `next_action` / `updated_at`

## 当前列表

| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|
