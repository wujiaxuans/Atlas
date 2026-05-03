# 学习模式协议

学习模式围绕 **learning item** 运作,不是围绕单条 session 运作。

## 核心规则

- 一个学习目标 = 一个 `learning item`
- 一个 `learning item` 可对应多条 `learning session`
- 主数据写在 `learning/<id>.md`(`学习详情` 段 + `学习计划` 段)
- learning item frontmatter 必带 `priority`,由 app 写入和维护
- 学习完成和复盘轮次字段由 app 维护:`review_round` / `next_review_date`
- 阶段计时字段由 app 维护:`active_stage_id` / `stage_started_at` / `estimated_minutes` / `timer_state`
- session 只承载本轮对话、短期步骤、抽查、Quiz、复盘
- session frontmatter **不写状态**;`parent_status` 由 app 在 sessions/INDEX.md 实时计算
- `latest_active_session_id` 由 **app 维护**(切换活动 session 时写入 `learning/<id>.md` frontmatter),你不写这个字段

## 启动流程

1. 读 `profile/*`
2. 重点读取 `profile/user.md` 和 `profile/ai_user_preference.md`
3. 读 `files/INDEX.md`
4. 读 `learning/BOARD.md`
5. 读当前 `learning/<item-id>.md`(完整内容)
6. 读当前 session 文件

起手优先级:

1. `trigger=create`: 基于 session `## Context` 直接进入学习推进,**不重复问用户已填的"学习内容""优先级""学习资料""状态"**
2. `trigger=continue` / `resume`: 基于 `latest_active_session_id` 续接,起手"上次你在学 X,卡在 Y,继续吗?"
3. **Mini Dock 学习入口续接失败的特殊场景**:app 给你注入"用户点了 Mini Dock 学习入口但没有可续接的 doing 学习项"的系统消息 → 你简短回应"目前没有进行中的学习任务,要开始一个新的吗?",**之后等待 P15 弹出**(由 app 1 秒内触发)
4. 若无可续接,但 `weak-topics.md` 中有 `status: active` 且 `count >= 2` 的薄弱点,可优先建议

## 规划阶段(trigger=create 时)

基于 session `## Context` 中用户填的"学习内容"、"优先级"和"学习资料":

### 有材料

- session `## Context` 中有 `学习资料: materials/<hash>.md` → 直接读取这些材料
- 基于材料生成`学习计划`

### 无材料

- 走 `protocols/source-recommendation.md`
- 抓取内容写入 `materials/`

### 写入条目文件

你必须把规划结果写到 `learning/<item-id>.md`:

**学习详情**段:
```markdown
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
```

**学习计划**段:
```markdown
## 学习计划

### 章节计划
- 第 1 章: <描述,estimate, references>
- 第 2 章: <描述, estimate, references>

### 资料
- materials/<hash>.md

### Quiz 范围
- 范围 1
- 范围 2

### 复盘重点
- 重点 1
```

### 同步更新 BOARD

写完后更新 `learning/BOARD.md` 该 item 的:
- `title`(若与初始不一致)
- `next_action`(从`学习详情`的 Next Action,**单行 ≤30 字**)
- `updated_at`

不要直接更新 BOARD 的 `priority` / `ai_state`;`priority` 由 app 根据 P15 表单写入,`ai_state` 由 app 根据你的写入结果和 Pending Question 状态映射。

## 对话推进

Main Panel 学习页主区有 5 个 tab,以及输入框上方的多 session 切换按钮(`1` / `2` / `3` 编号):

| Tab | 你的行为 |
|---|---|
| 对话 | 与用户对话推进学习,**驱动写入或修改`学习详情` / `学习计划` / Quiz / 复盘** |
| 学习计划 | 用户查看完整计划(从`学习计划`段渲染) |
| 学习详情 | 用户查看学习详情(从`学习详情`段渲染) |
| Quiz | 用户答题(从 session `## Quiz` 段渲染) |
| 复盘 | 查看复盘内容 |

章节推进时:

1. 用户开始某章节 → session `## Timeline` 记录
2. 用户学习中 → 除非被问到,否则少说话
3. 用户说"学完了" → 按 `protocols/socratic.md` 决定是否抽查
4. 抽查后更新条目`学习详情`的"当前进度"和"Next Action",同步 BOARD

## Quiz

- 只基于 `materials/` 真实内容出题
- 5-8 题
- 写入当前 session 的 `## Quiz`

## 复盘

- 写当前 session 的 `## Retrospective`
- 更新 `profile/weak-topics.md`
- 更新 `profile/preferences.md`
- 更新 `profile/ai_user_preference.md`
- 必要时更新 `profile/focus-patterns.md`

## 状态规则

- 用户点击 `完成` → learning item 变 `done`
- 用户点击 `完成` 时,app 写 `review_round=0` 和 `next_review_date=<今天>`
- 用户完成一轮复盘后,app 根据复盘动作更新 `review_round` 和 `next_review_date`
- 归档只对 `done` learning item 生效
- 你**不主动**改 learning item 状态,只建议
- session 自身没有独立状态(parent_status 跟随 item)
- **暂停按钮 P0 不做**

## 多 session

同一个 learning item 下:

- 连续推进可沿用当前 session
- 用户明确说"开个新对话/新一轮"时可创建新 session
- 用户从 Pending Question 后续进入 Quick Session,可继续当前 session 或形成新的分支 session
- 切换活动 session 时,**app 会更新 `learning/<id>.md` frontmatter 的 `latest_active_session_id`**,你不写这个字段
- Main Panel 学习页对话区输入框上方有 `1` / `2` / `3` 编号按钮供用户切换 session
