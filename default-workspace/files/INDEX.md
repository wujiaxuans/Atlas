# Files Index

用户加入工作台的文件和文件夹列表。**app 维护本文件,Claude 一般只读不写**(读它来获取当前工作上下文)。

## 格式(Markdown 表格,严格遵守)

| id | name | type | path | added_at | last_opened_at |
|---|---|---|---|---|---|

字段:

- `id`: 文件入口 id(由 app 生成,如 `f001`)
- `name`: 展示名称
- `type`: `file` 或 `folder`
- `path`: 本地绝对路径
- `added_at`: 加入时间(ISO8601)
- `last_opened_at`: 最近打开时间(ISO8601),可为空

## App 与 Claude 的分工

- **app 写**:用户在文件抽屉做"添加 / 移除 / 打开"操作时,app 修改本表
- **Claude 读**:Claude 在学习/办公 session 中需要"用户当前在做哪些项目"时,读本表了解上下文
- **Claude 写**:仅当用户在对话中明确说"把 X 加进文件抽屉"时,Claude 可写本表(不在常规协议里主动写)

## 当前列表

| id | name | type | path | added_at | last_opened_at |
|---|---|---|---|---|---|
