# Sessions Index

会话索引文件。app 和 Claude 都会读取它。它反映的是**多 session 归属到单个学习项或任务**的关系。

## 格式

| id | mode | item_id | task_id | title | parent_status | started_at | updated_at | file |
|---|---|---|---|---|---|---|---|---|

字段约束:

- `mode`: `daily` / `study` / `work`
- `item_id` / `task_id`: 日常 session 均为空;学习填 item_id;办公填 task_id
- `updated_at`: 用于选择最近活跃 session
- `file`: 相对路径,如 `sessions/2026-04-22-study-hash-table-1.md`

## 当前列表

| id | mode | item_id | task_id | title | parent_status | started_at | updated_at | file |
|---|---|---|---|---|---|---|---|---|
| s001 | daily |  |  | da |  | 2026-05-03T03:58:48.985Z | 2026-05-03T03:58:48.985Z | sessions/2026-05-03-daily-s001.md |
