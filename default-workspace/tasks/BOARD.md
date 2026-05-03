# Tasks Board

工作看板索引。只承载**任务级**工作单元,不承载小目标,也不承载 session。

## 格式

| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|

字段约束:

- `status`: `todo` / `doing` / `done` / `archived`
- `priority`: 1-5,1 最高,5 最低
- `ai_state`: `idle` / `generating` / `needs_reply` / `ready` / `error`
- `next_action`: 单行,动词起手,≤30 字
- `file`: 相对路径,如 `tasks/t001.md`

**注**:`work_dir`(任务的工作目录绝对路径)不在本表中,在每个 `tasks/<id>.md` 的 frontmatter 里。

## 写入分工

- **app 写**:
  - P15 统一创建窗口新建任务(基于用户填的"任务目标""优先级""工作目录""任务内容""状态")
  - 看板拖动改状态
  - 归档 `done` 任务
  - 更新 `priority` 和 `ai_state`
- **Claude 写**:
  - 推进中更新 `title` / `next_action` / `updated_at`

## 当前列表

| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|
