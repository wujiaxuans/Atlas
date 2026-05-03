# 架构文档

> 本文件承载技术架构、目录结构、Markdown 文件契约、技术栈和安全边界。
> 产品需求见 `PRD.md`,项目进度见 `STATUS.md`。

---

## 1. Workspace 文件夹结构

```text
<workspace>/
  CLAUDE.md                # 根指令
  modes/
    study.md
    work.md
  protocols/
    socratic.md
    retrospective.md
    source-recommendation.md
    idle.md                # 无活跃 session 时的 Mini Dock 待命协议
  profile/
    user.md                # onboarding 个性化配置,app 维护
    preferences.md
    ai_user_preference.md  # 拖延倾向与提醒偏好,Claude 复盘维护
    weak-topics.md
    focus-patterns.md
  files/
    INDEX.md
  learning/
    BOARD.md
    _template.md
    <item-id>.md           # 单学习项详情(学习详情段 + 学习计划段)
  tasks/
    BOARD.md
    _template.md
    <task-id>.md           # 单任务详情(任务详情段 + 阶段分析段);frontmatter 含 work_dir
  sessions/
    INDEX.md               # 会话索引(parent_status 实时计算)
    _template.md
    <YYYY-MM-DD>-<mode>-<slug>.md
  materials/
    <hash>.md
```

`default-workspace/` 共约 19 个 md 模板文件,首次启动复制到用户选定路径。

## 2. App 与 Claude 职责划分

### 2.1 App 侧只做

- 窗口管理(Mini Dock + Quick Session × 2 + mini_view_files + Main Panel + **学习看板独立窗口 P14a + 工作看板独立窗口 P14b** + 设置窗口 + 条目详情弹窗 P07 + 整理弹窗 P08/P13 + 统一创建窗口 P15 + Onboarding P01)
- IPC 通道
- Claude Agent SDK 封装 + 流式事件转发
- chokidar 文件监听 → UI 自动同步
- Markdown 结构解析(只解析稳定结构)
- 文件抽屉路径 CRUD(写 `files/INDEX.md`)+ 文件夹导航 UI
- 看板拖动(改 `learning/BOARD.md` 或 `tasks/BOARD.md` 的 status 字段)
- **统一创建窗口 P15 同步动作**(F06):事务性写入 BOARD 行(`priority` / `status` / `ai_state`) + 创建条目文件 + 创建第一条 session + 追加 sessions/INDEX.md + 打开 Quick Session 或切到 Main Panel + 给 Claude 注入 trigger=create
- **维护 `latest_active_session_id`**:每次切换活动 session 时,写入对应 `learning/<id>.md` 或 `tasks/<id>.md` 的 frontmatter
- **实时计算 parent_status**:渲染 sessions/INDEX.md 时,联查对应 BOARD 拿 item/task 的 status 填入,**不写到 session 文件 frontmatter**
- **维护结构化 frontmatter**:`status` / `priority` / `latest_active_session_id` / `review_round` / `next_review_date` / `active_stage_id` / `stage_started_at` / `estimated_minutes` / `timer_state`
- **维护卡片 AI 状态**:`ai_state` 写在 BOARD 行中,取值 `idle` / `generating` / `needs_reply` / `ready` / `error`
- **创建日常 session**:Mini Dock 日常对话框或 Main Panel 日常页发送首条消息时创建 `mode=daily` session,不绑定 item/task,不进入学习/办公看板
- **阶段计时**:item/task 进入 `doing` 且存在 `active_stage_id` 时启动或补齐 `stage_started_at`;进入 `done` / `archived` 时写 `timer_state=completed`
- **学习完成与复盘轮次**:用户点完成时,app 写 `status=done` / `review_round=0` / `next_review_date=<今天>`;后续复盘完成动作由 app 更新轮次和下次复盘日期
- API key 管理(safeStorage)
- 设置项持久化(electron-store)
- Onboarding 个性化配置写入 `profile/user.md`,完成状态写 `onboarding_completed=true`
- Mini Dock idle 态统计聚合(读 INDEX/BOARD)
- 文件整理调用
- Pending Question 后续判断(等 Claude 回复结束,检查是否新增 active question,若有则自动打开 Quick Session)
- **Mini Dock 学习/办公入口续接失败处理**:Quick Session 起手后 1 秒内自动弹出 P15 对应版本

### 2.2 App 不做

- 学习/办公协议判断
- 用户画像总结
- 复盘内容生成
- 薄弱点归纳
- **任务的多卡拆解**(任务模型已改为 1 目标 = 1 任务)
- 任务的小目标 / 流程拆解(由 Claude 在`阶段分析`段完成)
- 学习章节拆卡进 BOARD
- 文件分类逻辑(全部交给 Claude)

### 2.3 Claude 侧负责

- 根据 `modes/<mode>.md` 协议运行学习或办公流程
- **学习模式**:接收 trigger=create 后基于 session `## Context` 起手:
  - 写入 `learning/<id>.md` 的`学习详情`段(学习目标 / 预期掌握点 / 当前进度 / Next Action)
  - 写入`学习计划`段(章节计划 / 资料 / Quiz 范围 / 复盘重点)
  - 推进过程中持续更新
- **办公模式**:接收 trigger=create 后基于 session `## Context` 起手:
  - 写入 `tasks/<id>.md` 的`任务详情`段(目标 / 要实现的功能 / Next Action)
  - 写入`阶段分析`段(把目标拆为小目标 + mermaid 流程图 + 进展监控 + 风险阻塞)
  - 推进过程中持续更新`阶段分析`
- 主动提问(写入 session `## Pending Question`)
- 生成快捷回复建议
- 维护 session markdown
- 写复盘
- 更新 `profile/*`
- 维护日常 session 的对话摘要,但不把日常 session 写入学习/办公看板
- 提供下一阶段建议和预计时长,供 app 写入阶段计时字段
- **覆盖旧 Pending Question**:写新 question 前先把旧 question status 改 `superseded`
- **保证 next_action ≤30 字单行**(写 BOARD 时强约束)
- 文件整理:接收 INDEX 行 + 整理方式 prompt,返回结构化分组 JSON
- **审查模式**:用户在`审查` tab 提交产出,Claude 给具体反馈写入 session `## Review`

### 2.4 Markdown 即状态

App 解析 markdown,但只解析稳定结构。解析失败时:
1. App 显示降级 UI
2. App 向 Claude 发 repair message
3. Claude 按格式重写

## 3. Markdown 文件契约

### 3.1 `files/INDEX.md`

```markdown
| id | name | type | path | added_at | last_opened_at |
|---|---|---|---|---|---|
| f001 | PRD.md | file | E:\tx_AIProduct\PRD.md | 2026-04-22T10:00:00+08:00 | |
| f002 | docs | folder | E:\tx_AIProduct\docs | 2026-04-22T11:00:00+08:00 | |
```

字段:`id` / `type` (file 或 folder) / `path` / `added_at` / `last_opened_at`(ISO8601,可空)

写入方:app

### 3.2 `learning/BOARD.md`

```markdown
| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|
| l001 | 哈希冲突处理 | doing | 1 | ready | 看链地址法例题 | 2026-04-22T10:00:00+08:00 | learning/l001.md |
```

字段约束:
- `status`:`todo` / `doing` / `done` / `archived`
- `priority`:1-5,1 最高,5 最低
- `ai_state`:`idle` / `generating` / `needs_reply` / `ready` / `error`
- `next_action`:动词起手,**≤30 字,单行**

写入方:
- **app**(P15 统一创建窗口创建 / 用户拖动改 status / 归档 / 更新 `priority` 与 `ai_state`)
- **Claude**(学习推进中更新 title / next_action / updated_at)

### 3.3 `tasks/BOARD.md`

```markdown
| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|
| t001 | 准备 demo 脚本 | doing | 2 | ready | 写 3 分钟录屏分镜 | 2026-04-22T10:00:00+08:00 | tasks/t001.md |
```

字段约束同 3.2(next_action **≤30 字**)。

写入方:同 3.2(对应办公)。

**注**:`work_dir` 不在 BOARD 表中,只在 task 文件 frontmatter 里。

### 3.4 `learning/<item-id>.md`

```markdown
---
id: l001
title: 哈希冲突处理
status: doing
priority: 1
created_at: 2026-04-22T10:00:00+08:00
updated_at: 2026-04-22T10:00:00+08:00
latest_active_session_id: s001     # 由 app 维护(切换活动 session 时写入)
review_round:                      # done 时由 app 写入,刚完成为 0
next_review_date:                  # done 时由 app 写入,ISO8601 日期
active_stage_id:                   # app 维护,当前学习章节/阶段 id
stage_started_at:                  # app 维护,ISO8601,计时开始
estimated_minutes:                 # app 维护,当前阶段预计分钟数
timer_state: idle                  # idle | running | completed
related_files: []
related_sessions: [s001]
---

## 学习详情

### 学习目标
<具体目标>

### 预期掌握点
- 掌握点 1
- 掌握点 2

### 当前进度
<推进状态>

### Next Action
<下一步学习动作,动词起手,≤30 字>

## 学习计划

### 章节计划
- 第 1 章: <描述>
- 第 2 章: <描述>

### 资料
- materials/<hash>.md

### Quiz 范围
- 范围 1

### 复盘重点
- 重点 1

## AI Summary
(1-3 句学习项摘要,看板卡片显示)
```

写入方:
- **Claude**(学习详情 / 学习计划 / AI Summary 全部主体内容)
- **app**(只更新 frontmatter 的 status / `priority` / `latest_active_session_id` / `review_round` / `next_review_date` / 阶段计时字段 / 模板创建)

### 3.5 `tasks/<task-id>.md`

```markdown
---
id: t001
title: 准备 demo 脚本
status: doing
priority: 2
work_dir: E:\projects\atlas-demo    # 必填,由 app 在 P15 创建时填入
created_at: 2026-04-22T10:00:00+08:00
updated_at: 2026-04-22T10:00:00+08:00
latest_active_session_id: s002     # 由 app 维护
active_stage_id:                   # app 维护,当前小目标/阶段 id
stage_started_at:                  # app 维护,ISO8601,计时开始
estimated_minutes:                 # app 维护,当前阶段预计分钟数
timer_state: idle                  # idle | running | completed
related_files: []
related_sessions: [s002]
---

## 任务详情

### Goal
<任务的具体目标>

### 要实现的功能
- 功能 1
- 功能 2

### Next Action
<下一步具体动作,动词起手,≤30 字>

## 阶段分析

### 小目标
- [ ] 小目标 1: <描述>
- [ ] 小目标 2: <描述>
- [ ] 小目标 3: <描述>

### 流程图
```mermaid
graph TD
  A[小目标 1] --> B[小目标 2]
  B --> C[小目标 3]
```

### 进展监控
- 当前完成度: 1/3
- 最近事件: <时间戳> <事件>

### 风险与阻塞
- <识别到的风险或阻塞>

## Notes
(Claude 在用户提交产出后写入)

## AI Summary
(Claude 维护的 1-3 句任务摘要,看板卡片显示)

## Retrospective
(任务完成时,P1 才完整写)
```

**关键**:`work_dir` 必填,从 P15 创建窗口的"工作目录"字段写入。Main Panel 办公页头部展示该路径,点击 `shell.openPath(work_dir)`。

写入方:
- **Claude**(主体内容)
- **app**(只更新 frontmatter 的 status / `priority` / `work_dir` / `latest_active_session_id` / 阶段计时字段 / 模板创建)

### 3.6 `sessions/INDEX.md`

```markdown
| id | mode | item_id | task_id | title | parent_status | started_at | updated_at | file |
|---|---|---|---|---|---|---|---|---|
| s000 | daily |  |  | 日常对话 |  | 2026-04-22T09:00:00+08:00 | 2026-04-22T09:05:00+08:00 | sessions/2026-04-22-daily-chat-1.md |
| s001 | study | l001 |  | 学哈希表-对话1 | doing | 2026-04-22T10:00:00+08:00 | 2026-04-22T10:12:00+08:00 | sessions/2026-04-22-study-hash-table-1.md |
| s002 | work |  | t001 | demo脚本-对话1 | doing | 2026-04-22T11:00:00+08:00 | 2026-04-22T11:08:00+08:00 | sessions/2026-04-22-work-demo-script-1.md |
```

字段约束:
- `mode`:`daily` / `study` / `work`
- `item_id` / `task_id`:日常 session 均为空;学习填 `item_id`;办公填 `task_id`
- `parent_status`:学习/办公 session 的**实时计算字段**(由 app 渲染时联查对应 BOARD 拿 item/task 的 status 填入);日常 session 留空;**不写入 session 文件 frontmatter**
- `updated_at`:用于选择 latest_active_session

写入方:
- **app**(Mini Dock/Main Panel 创建日常 session / P15 创建第一条学习或办公 session / 用户主动新建后续 session / 切换活动 session 时更新 updated_at / 渲染时填充 parent_status)
- **Claude**(必要时更新 title)

### 3.7 session 文件

```markdown
---
id: s001
mode: daily | study | work
item_id: <学习填,办公留空>
task_id: <办公填,学习留空>
title: 学哈希表-对话1
started_at: 2026-04-22T10:00:00+08:00
updated_at: 2026-04-22T10:12:00+08:00
related_files: []
---

## Context
(日常 session 写首条用户消息摘要;P15 创建学习/办公 session 时 app 写入用户填的内容;后续可由 Claude 补充。学习版示例:
- 日常问题: 帮我总结这段材料

学习版示例:
- 学习内容: 哈希冲突处理
- 优先级: 1
- 学习资料: materials/<hash>.md
- 状态: todo

办公版示例:
- 任务目标: 准备 demo 脚本
- 优先级: 2
- 工作目录: E:\projects\atlas-demo
- 任务内容: ...
- 状态: todo)

## Plan
(本次 session 的短期推进步骤;不替代 learning item 的`学习计划`或 task 的`阶段分析`)

## Timeline
## Materials
## Conversation Summary
## Pending Question
## Quiz                # 学习 session 才有
## Review              # 办公 session 的`审查` tab 写入
## Retrospective
```

**重要约束**:
- session 文件 frontmatter **不再有独立 status / parent_status 字段**
- 日常 session 不绑定 `item_id` / `task_id`,不进入学习/办公看板,不参与拖延档案分析
- 办公 session **不再有 `## Phase Analysis` 段**(阶段分析迁到 task 文件)

### 3.8 Pending Question 段(强约束 fenced yaml)

````markdown
## Pending Question

```yaml
id: q001
level: question        # nudge 或 question
message: 第一部分学完了吗?
quick_replies:
  - label: 学完了,抽查我
    value: 我学完第一部分了,请抽查我一题。
  - label: 还没,再给我 10 分钟
    value: 我还没学完,请 10 分钟后再提醒我。
status: active         # active | answered | dismissed | superseded
```
````

字段约束:
- `quick_replies` 最多 2 条
- `status` 由 app 在用户行为后更新(answered / dismissed)
- `superseded` 由 **Claude 在写新 question 前主动设置**
- 文件中可保留多条历史 yaml block,只有最新一条 active

### 3.9 会话启动消息契约

App 给 Claude 的首条系统消息(由 main 进程注入):

```yaml
mode: daily | study | work
session_file: sessions/<path>.md
item_id: <可选,学习时有>
task_id: <可选,办公时有>
latest_active_session_id: <当前条目的最近活跃 session>
trigger: daily_chat | create | continue | resume | pending_question_followup
```

**trigger 详细说明**:

| trigger | 场景 | Claude 起手 |
|---|---|---|
| `daily_chat` | Mini Dock 日常对话框或 Main Panel 日常页创建普通对话 | 直接回答用户问题,不写学习/办公看板 |
| `create` | P15 统一创建窗口刚完成 | 基于 session `## Context` 起手,**不重复问已填字段** |
| `continue` | 续接 active session | "上次你在做 X 的第 N 步,继续吗?" |
| `resume` | 重启 app 后从 Mini Dock idle 续接 | 同 continue |
| `pending_question_followup` | 用户从 Quick Session 自定义回复进入 | 直接对话,Pending Question 已在对话流末尾 |

### 3.10 `profile/user.md`

```yaml
onboarding_completed: false
chat_style: ""
output_language: "简体中文"
nickname: ""
occupation: ""
user_details: ""
daily_avg_hours:
today_status_options:
  - 悠闲
  - 放松
  - 小忙
  - 累了
  - 快寄了
```

写入方:app(Onboarding 个性化配置)。调用 Claude 时默认注入,用于语气、输出语言和个性化上下文。

### 3.11 `profile/preferences.md`

```yaml
source_weights:
  bilibili: 0.5
  youtube: 0.5
  zhihu: 0.5
  juejin: 0.5
  csdn: 0.5
  medium: 0.5
  arxiv: 0.5
  semantic_scholar: 0.5

checkin:
  default_enabled: true
  style: moderate
  work_style: on_request

time_preferences:
  best_focus_hours: []
  worst_focus_hours: []

focus_protection:
  default: allow_bubble

session_defaults:
  study_duration_min: 60

file_organize_rules: []
```

写入方:Claude(复盘);app(Onboarding 初始化 source_weights;P13 管理 file_organize_rules)。

### 3.12 `profile/ai_user_preference.md`

拖延倾向与提醒偏好档案,由 Claude 基于学习/办公 session 的 Timeline、Pending Question 回应和复盘反馈维护。日常 session 不参与分析。

```markdown
## Delay Pattern: <短标题>

- observation: <具体观察>
- data_sessions: [<session-id-1>, <session-id-2>]
- likely_delay_minutes: <估算分钟数>
- confidence: high | medium | low
- suggested_nudge: <下次提醒语气或间隔建议>
- last_updated: <ISO8601>
```

写入方:Claude。App 读取它来估算 Pending Question 中"还需要 x 分钟"的默认选项。

### 3.13 文件整理 Claude 调用契约

**输入**:
- 当前文件入口列表(JSON 数组)
- 整理方式的 prompt
- 系统约束:`返回严格 JSON,不要解释,格式 {"groups":[{"name":"...","file_ids":[...]}]}`

**输出**:Claude 返回 JSON,app 解析并应用到 UI

### 3.14 Pending Question 后续判断契约

App 在用户点击"建议回复"后:
1. 把 value 作为用户消息发给 Claude
2. 监听 Claude 流式输出,直到结束
3. 等 chokidar fire 一次 session 文件变更事件(debounce 200ms)
4. 重新解析 session 的 Pending Question 段
5. **若发现新 active question** → 自动打开 Quick Session
6. **若无新 active question** → Mini Dock 显示 Claude 简短回复消息态(最近一条 assistant 消息前 60 字)

### 3.15 P15 统一创建窗口数据流

App 在用户点击"创建"后,**事务性同步执行**(任意一步失败回滚):

1. 生成 id(`l<NNN>` 或 `t<NNN>`,从对应 BOARD 现有最大编号 +1)
2. 生成 session id(`s<NNN>`)和 session 文件名
3. 写 BOARD.md:append 一行,title 用用户填的目标 / 学习内容前 40 字,status 用用户选的(默认 `todo`),priority 用用户选的 1-5,ai_state=`generating`,next_action 留空
4. 复制 _template.md → `learning/<id>.md` 或 `tasks/<id>.md`,frontmatter 填入 `priority` / `status`(办公还要填 `work_dir`)
5. 创建 session 文件:frontmatter + `## Context`(写入用户填的全部字段)
6. 写 sessions/INDEX.md:append 一行
7. 决定后续打开窗口:Quick Session(Mini Dock 上下文) / Main Panel 对应页`对话` tab(看板上下文)
8. 给 Claude 注入 `trigger=create` 系统消息
9. Claude 首轮写入完成后,app 将 BOARD 行 `ai_state` 改为 `ready`;若出现 active Pending Question 改为 `needs_reply`;若生成失败改为 `error`

### 3.16 阶段计时 frontmatter 契约

学习项和任务都可带阶段计时字段:

```yaml
active_stage_id: <当前章节或小目标 id>
stage_started_at: <ISO8601>
estimated_minutes: <number>
timer_state: idle | running | completed
```

写入规则:
- Claude 负责在`学习计划`或`阶段分析`中给出阶段建议和预计时长
- App 负责选择当前阶段并写入 frontmatter
- item/task 进入 `doing` 且已有 `active_stage_id` 时,App 写 `stage_started_at=<当前时间>` 且 `timer_state=running`
- 用户选择"还没,大概还需要 x 分钟"后,App 更新 `estimated_minutes` 或重置 `stage_started_at`
- item/task 进入 `done` 或 `archived` 后,App 写 `timer_state=completed`

### 3.17 Mini Dock 学习/办公入口续接失败时的协议

App 检测到 Mini Dock 学习/办公入口点击后:
1. 查找对应 BOARD 中 `doing` 且有最近活跃 session 的条目
2. **若有** → 打开 Quick Session 续接
3. **若无** → 打开 Quick Session,注入特殊系统消息让 Claude 起手"暂时没有学习/办公任务";同时**1 秒内**自动弹出 P15 对应版本(学习版 / 办公版)
4. 用户在 P15 填表完成后,触发 3.15 数据流

### 3.18 `profile/weak-topics.md` / `profile/focus-patterns.md`

H2 段格式,详见 default-workspace 内对应模板。
写入方:Claude。

## 4. 技术栈

| 模块 | 选择 |
|---|---|
| 框架 | Electron + Vite + React + TypeScript |
| 脚手架 | electron-vite |
| UI | Tailwind CSS + shadcn/ui + framer-motion |
| 状态 | Zustand |
| AI | `@anthropic-ai/claude-agent-sdk`(开启 prompt caching) |
| 文件监听 | `chokidar` |
| Markdown 解析 | `remark` + `remark-gfm` + `gray-matter` + `js-yaml` |
| 流程图渲染 | `mermaid`(用于阶段分析 tab) |
| App 状态 | `electron-store` |
| 加密 | Electron `safeStorage` |
| 打包 | `electron-builder` |

## 5. 安全边界

- Claude 默认只能读写 workspace 内文件 + task 的 `work_dir` 路径(经用户主动设置)
- 用户主动加入或拖入的外部文件,才能作为 AI 上下文读取
- 写入 workspace 外部路径必须用户确认
- API key 用 `safeStorage` 加密后存 `electron-store`,**不写入 workspace、不写入日志、不写入 session markdown**
- WebFetch 内容存 `materials/` 时必须保留 `source_url` frontmatter
- 文件整理调用 Claude 时,只发送 INDEX 行 + 整理 prompt,不发送文件内容

## 6. 技术风险

1. **Markdown 格式漂移**:Claude 偶尔不严格守格式 → parser 校验 + repair message 机制
2. **透明窗口在 Windows 上渲染不稳定**:Phase 0 验证圆角 / 阴影 / DPI
3. **Mini Dock 6 入口在 220×280 内拥挤**:Phase 7 调间距和图标尺寸
4. **mini_view / Quick Session 弹出锚点在不同 DPI 下的对齐**:Phase 7 调
5. **mermaid 流程图渲染**:阶段分析 tab 渲染失败时 fallback 显示原文
6. **Token 成本**:每轮载入 CLAUDE.md + mode + profile + 当前条目文件,必须开 prompt caching
7. **文件整理 token 成本**:每次整理调一次 Claude
8. **建议回复后切 Quick Session 的判断时延**:依赖 chokidar 事件 debounce 200ms
9. **P15 统一创建窗口的事务性**:8 步同步动作中任意失败必须回滚,避免脏数据
10. **`latest_active_session_id` 同步**:app 切换 session 时实时更新,不能延迟
11. **`parent_status` 实时计算性能**:每次渲染 sessions/INDEX.md 都要联查 BOARD,N 大时需缓存
12. **Mini Dock 学习/办公续接失败弹 P15 的时延**:Quick Session 起手 + 1 秒内自动弹 P15,需精确定时
13. **API key 泄露**:safeStorage + 不进 workspace + 不进日志(三道防线)
14. **文件引用路径外部失效**:打开时校验
15. **task work_dir 路径在外部被删/移**:打开时检测,提示用户更新
