# Atlas — 桌面 AI 工作台 PRD

> 参赛: 腾讯 AI 产品竞赛 · 截止 2026-05-06 · Windows · Solo
> 应用名: **Atlas**
> 架构详见 `ARCHITECTURE.md`,项目状态见 `STATUS.md`。

---

## 1. 产品定位

**一句话**:Atlas 是一个贴在桌面边缘的 AI 工作台,把用户正在做的项目、文件、任务和 AI 对话聚合起来,让用户不用在文件夹、聊天窗口、任务清单之间来回切换。

**核心价值**:
- 知道用户当前有哪些项目和文件
- 知道用户的任务进展到哪一步
- 在学习和办公场景中主动陪跑
- AI 的长期记忆、任务状态、学习记录沉淀在本地 workspace 中

**核心叙事**:
> 用户的工作上下文太分散。文件在文件夹里,任务在脑子里或 Notion 里,学习计划在聊天记录里。Atlas 把这些上下文收进一个桌面 AI 工作台,用 Claude 帮用户整理、推进和复盘。

**目标用户**:学生 / 知识工作者 / 项目型用户。

**差异化**:
1. AI 行为协议以 markdown 形式暴露在用户本地 workspace 里(可读、可改、可备份)
2. 学习与办公**对称的 board-first 模型**:learning item / task 都有独立看板,Claude 在条目内拆解小目标
3. 跨会话长期档案(薄弱点 / 偏好源 / 专注模式)由 Claude 自己复盘维护

## 2. 用户痛点

### 2.1 文件上下文分散
日常工作中文件分散在多个文件夹和窗口,需要"当前工作上下文的文件入口"。

### 2.2 学习不知道如何开始和验证
有目标但不知道怎么下手,学完不知道掌握多少。需要目标拆解、陪跑、抽查、测验、复盘。

### 2.3 工作任务状态管理成本高
任务堆积时整理状态本身变成负担。需要 AI 辅助拆解小目标 + 双看板 + 主动追问产出。

## 3. 设计原则

1. **轻量在场,不强打扰** — Mini Dock 管提醒和入口,Main Panel 管完整对话
2. **上下文聚合,不是功能堆叠** — 文件、学习、办公、对话同属一个 workspace
3. **AI 行为透明可见** — 所有 AI 状态都在本地 markdown 里
4. **第一版固定结构优先** — 不做高度可配置数据库 / 复杂自动化
5. **学习与办公对称** — 数据模型、状态机、UI 布局完全对应

## 4. 核心概念

| 概念 | 说明 |
|---|---|
| Workspace | 用户的本地工作档案,AI 的长期记忆来源;默认位于 `<项目工作目录>/default-workspace`,目录结构详见 ARCHITECTURE.md |
| 文件入口 | 用户加入工作台的文件/文件夹快捷入口,记录在 `files/INDEX.md`,**只记录路径引用,不复制原文件** |
| 优先级 | 条目(学习项/任务)的优先等级,值为 1-5(1最高,5最低);用于看板排序;必填字段 |
| 工作流任务(work) | 工作看板上的一级工作单元;**一个工作目标对应一个任务**,Claude 不再把目标拆成多个任务卡;**必带 `work_dir`(工作目录路径)和 `priority`(优先级)**;状态:`todo` / `doing` / `done` / `archived` |
| 任务详情(task detail) | Claude 基于用户目标生成的简要介绍:目标 / 要实现的功能 / Next Action / Notes / AI Summary;由 Claude 维护 |
| 阶段分析(phase analysis) | Claude 把任务拆解出的**小目标 / 流程图 / 进展监控 / 风险阻塞**;由 Claude 在推进过程中持续更新 |
| 学习项(learning item) | 学习看板上的一级学习单元;一个学习目标对应一张学习卡,**必带 `priority`(优先级)**;状态:`todo` / `doing` / `done` / `archived`;`done`状态时frontmatter含`review_round`(复盘轮次0-3,刚完成为0)和`next_review_date`(下次建议复盘日期) |
| 复盘轮次(review_round) | 学习项完成后的复盘次数,值为0/1/2/3(0表示刚完成未复盘);用于"已完成"列表的颜色标识 |
| 复盘状态显示 | "已完成"列表中条目卡片上显示:颜色标识+"复盘x"文字(x=0,1,2,3...);颜色规则:复盘0次(半透明灰)/复盘1次(绿)/复盘2次(蓝)/复盘3次及以上(橙)/已过建议日期未复盘(红) |
| 学习详情(learning detail) | Claude 基于学习目标生成的简介:学习目标 / 预期掌握点 / 当前进度 / Next Action / AI Summary |
| 学习计划(learning plan) | Claude 为学习项拆出的章节计划 / 资料 / Quiz 范围 / 复盘重点 |
| 学习 session | 学习项下的一次执行会话,**必带 `item_id`**;一个学习项可对应多条学习 session,但 session 状态始终跟随所属学习项 |
| 办公 session | 任务下的一次执行会话,**必带 `task_id`**;一个任务可对应多条办公 session,但 session 状态始终跟随所属 task |
| 学习章节 | 学习项的`学习计划`段下的章节计划,**只在学习项详情内,不单独进看板** |
| Pending Question | AI 主动提问,以 fenced yaml 形式写入当前 session `## Pending Question` 段;同一时刻只允许一条 `active`,新问题写入前由 Claude 把旧问题置为 `superseded` |
| parent_status | sessions/INDEX.md 中由 app 实时计算的字段,跟随所属 item/task 的 status,**不写 session 文件 frontmatter** |
| 统一创建窗口 | 学习/办公新建条目入口;在看板"新建"按钮 / Main Panel 空状态新建按钮触发 |

**关键关系**:
- **学习看板 / 工作看板**(两个独立窗口)= 用户管理多个学习项 / work 的入口,只快速查看进度
- **Main Panel 日常页**= 普通对话工作区,承接 Mini Dock 日常对话框创建的日常会话,不绑定 learning item / task
- **Main Panel 学习页**= 推进单个学习项的工作区,通过左侧学习项列表选择当前 item
- **Main Panel 办公页**= 推进单个 work 的工作区,通过左侧任务列表选择当前 work
- **任务的"拆解"**:不再生成多个任务卡,而是 Claude 把当前任务拆为**小目标 / 流程**写入"阶段分析"

**Session 文件 vs UI Tab**:学习页和办公页主区的多个 tab,只是同一份 session(或 task / item)文件不同段的视图切换,切 tab 不创建新 session。

**日常 session / 学习 session / 办公 session**:
- 日常 session:普通对话会话,由 Mini Dock 日常对话框或 Main Panel 日常页创建,不绑定 item/task,不进入学习/办公看板,不负责大型任务推进。
- 学习 session:必须从属于某个 learning item(`item_id` 必填),用于推进学习项。
- 办公 session:必须从属于某个 task(`task_id` 必填),用于推进工作任务。

**学习 session vs 办公 session**:

| 维度 | 学习 session | 办公 session |
|---|---|---|
| 所属关系 | 必从属于某个 learning item(`item_id` 必填) | 必从属于某个 task(`task_id` 必填) |
| 主状态 | 跟随所属 item:`todo` / `doing` / `done` / `archived` | 跟随所属 task:`todo` / `doing` / `done` / `archived` |
| 主视图 | Main Panel 学习页 | Main Panel 办公页 |
| 与看板关系 | 学习卡只在学习看板;Main Panel 学习页通过左侧精简列表选中 | 任务卡只在工作看板;Main Panel 办公页通过左侧精简列表选中 |

---

## 5. 功能列表

### 5.0 总览

| ID | 名称 | 优先级 | 主依赖 |
|---|---|---|---|
| F01 | 初始化引导 | P0 | — |
| F02 | Mini Dock(6 状态: idle / message / drag_wait / quick_session / thinking / muted + 折叠条) | P0 | F01 |
| F03 | Main Panel 大窗口 | P0 | F01 |
| F04 | 设置窗口 | P0 | F01 |
| F05 | 文件抽屉(树形 + AI 整理) | P0 | F03 |
| F06 | 双看板(学习看板 + 工作看板,独立窗口) + 统一创建窗口 | P0 | F01 |
| F07 | Claude 对话流(日常 + 学习/办公多 session) | P0 | F01, F03 |
| F08 | 学习模式闭环(item + 多 session) | P0 | F07 |
| F09 | 办公模式基础(task + 多 session + 阶段分析拆小目标 + work_dir) | P0 | F06, F07 |
| F10 | AI 主动提醒(Gentle Nudge) | P0 | F02, F07 |
| F11 | 用户拖延档案 | P0 | F07, F10 |
| F12 | 进入学习/办公模式 | P0 / P1 | F02, F06, F07 |

---

### F01 初始化引导

**描述**:首次打开应用时,直接进入设置窗口的“个性化”界面,引导用户完成 Atlas 的基础个性化配置。

**能力点**:
- 检测是否为首次启动或 Onboarding 未完成
- 首次打开应用时直接打开设置窗口,并默认定位到 `个性化` 界面
- 首次启动时后台自动检测 Claude CLI 与环境配置,能自动补齐的配置直接写入默认配置
- Claude 自动配置失败不阻塞个性化引导,用户后续可在设置窗口的 `配置` 页面修复
- 引导用户配置 AI 对话风格(**必填**)
- 引导用户配置平均每日学习/办公时长(**必填**)
- 引导用户配置学习偏好
- 引导用户配置输出语言
- 引导用户填写关于自己的信息:昵称、职业、用户详情、今日状态选项
- 用户详情支持记录兴趣、价值观和偏好,作为后续 AI 个性化协作的基础上下文
- 平均每日学习/办公时长用于系统动态提示今日状态建议
- 今日状态选项提供预设(悠闲/放松/小忙/累了/快寄了),用户可自定义
- 完成后写入 `onboarding_completed=true`,后续启动不再自动进入初始化引导

**个性化配置项**:
- `chat_style`:AI 对话风格(**必填**)
- `learning_preference`:学习偏好
- `output_language`:输出语言
- `nickname`:用户昵称
- `occupation`:用户职业
- `user_details`:用户详情,包含兴趣、价值观和偏好
- `daily_avg_hours`:平均每日学习/办公时长
- `today_status_options`:今日状态选项(预设:悠闲/放松/小忙/累了/快寄了,用户可自定义)

**验收标准**:
- [ ] 启动时若 `onboarding_completed != true`,应用直接进入设置窗口的 `个性化` 界面
- [ ] 用户关闭窗口或退出应用但未完成初始化时,下次启动仍会再次进入设置窗口的 `个性化` 界面
- [ ] 初始化引导界面只展示个性化配置
- [ ] 首次启动时自动检测用户电脑上的 Claude CLI 路径和可用环境
- [ ] Claude 默认配置可自动完成时,不要求用户手动填写
- [ ] Claude 自动配置失败时,不阻塞 Onboarding 完成,但在设置窗口 `配置` 页面显示待处理状态
- [ ] 个性化界面包含并可编辑:AI 对话风格、学习偏好、输出语言、昵称、职业、用户详情、平均每日学习/办公时长、今日状态选项
- [ ] 用户详情输入区域明确承载兴趣、价值观和偏好
- [ ] 完成初始化后保存个性化配置,并写入 `onboarding_completed=true`
- [ ] `onboarding_completed=true` 后,下次启动不再自动进入初始化引导

**范围边界**:F01 的用户必填项只包含平均每日学习/办公时长和 AI 对话风格;其余字段为选填;Claude 配置在后台自动检测,失败后进入设置窗口处理。

---

### F02 Mini Dock

**描述**:Mini Dock 是 Atlas 的桌面常驻入口。启动后 Mini Dock 出现在桌面右上方,不贴边,默认显示 `idle` 态。

**模式**(互斥,与界面状态平行):
- **日常模式**:学习/办公都未开启时的默认模式;不是独立入口
- **学习模式**:用户点击学习入口后开启;当前已是学习模式时再次点击学习入口可关闭学习模式并回到日常模式
- **办公模式**:用户点击办公入口后开启;当前已是办公模式时再次点击办公入口可关闭办公模式并回到日常模式
- 模式与状态独立:任何模式下都可能显示 idle / message / drag_wait / quick_session / thinking / muted

**能力点**:
- 始终置顶,不在任务栏出现
- 启动后默认位于桌面右上方,不贴边,显示 `idle` 态(日常模式)
- 状态机:`idle` / `message` / `drag_wait` / `quick_session` / `thinking` / `muted`
- **尺寸**:
  - `idle` / `message` / `drag_wait` / `thinking` / `muted`: **220×260**,窗口大小固定
  - `quick_session`: **380×500**,从 Mini Dock 原位置放大过渡;窗口大小固定,不可拖拽改尺寸
- **拖拽接收**:支持接收从看板拖入的任务卡(item/task),拖入区域显示光效反馈
- **拖拽释放处理**:释放后获取item_id或task_id;若为 todo 则改为 doing;查看 latest_active_session_id,有会话则附着/恢复该会话,无会话则进入等待态提示用户放大到 Main Panel 新建会话;拖拽本身不创建 session、不注入消息
- **持久化UI**(所有状态都显示):当前模式图标(日常/学习/办公)、放大按钮、今日状态、免打扰开关在所有 Mini Dock 状态下始终可见

**idle 态**:
- 显示 6 个入口图标:`文件` / `学习` / `办公` / `学习看板` / `办公看板` / `设置`
- 6 个入口图标采用蜂巢式布局,支持上下翻页浏览
- 显示放大按钮,点击后前往 Main Panel;若当前存在 Mini Dock 日常对话上下文,打开 Main Panel 的 `日常` 页并定位到该日常 session
- 显示日常对话框,用于用户快速输入日常问题
- 用户在日常对话框输入并发送后,app 新建一条日常 session;Claude 进入处理阶段时,Mini Dock 进入 `thinking` 态
- Claude 回复日常对话后,Mini Dock 进入 `message` 态展示回复;不会自动跳转 Main Panel
- 显示今日状态(所有状态都显示),用户可选择预设状态(悠闲/放松/小忙/累了/快寄了),系统根据用户"平均每日学习/办公时长"动态提示建议状态;用户可自定义状态选项
- 显示免打扰开关(所有状态都显示),支持开启 / 关闭
- 点击学习/办公入口 → 开启对应模式 → 进入 `drag_wait` 态
- 当前已是学习/办公模式时,再次点击当前模式入口 → 关闭该模式 → 回到日常模式的 `idle` 态

**message 态**:
- 显示 AI 文本
- 如果 Claude 消息带可选项,显示对应选项回复
- 如果 Claude 消息不带可选项,显示"其他回答"按钮
- 显示"忽略"按钮(所有消息来源都包含"忽略"按钮,含进度提醒)
- 用户点击选项回复后,直接把该选项 value 作为用户消息发送给 Claude;Claude 进入处理阶段时 Mini Dock 进入 `thinking` 态
- 用户点击"其他回答"后,Mini Dock 才进入 `quick_session` 态
- 用户点击"忽略"后,回到 `idle` 态
- 用户 3 分钟内未回复时,App 自动按"忽略"处理;若是 Pending Question,写入 `dismissed`,Mini Dock 回到 `idle` 态

**drag_wait 态(学习/办公模式)**:
- 用户点击学习/办公入口后进入(Mini Dock 保持 220×260 尺寸不变):
  - 一段提示文字:"要开启哪个学习/任务?"
  - 下方显示与看板任务卡等宽的拖拽接收框,等待用户从看板拖入任务卡
- 同时 App 自动打开对应看板(学习看板/任务看板)
- 用户拖入任务卡并释放 → todo 卡片先改为 doing;有活跃 session 时进入 `quick_session` 态(窗口从 220×260 放大过渡到 380×500);无活跃 session 时保持 `drag_wait` 等待态并提示放大到 Main Panel 新建会话
- 用户点击"忽略"或取消 → 回到 `idle` 态
- 此态不展示对话内容,仅作为拖拽引导和接收区域

**quick_session 态**:
- Mini Dock 从 220×260 放大为 380×500 的快速回复窗口
- **显示模式**(内部字段,非独立状态):
  - **对话模式**(`dialogue`):界面显示对话流 + 输入框 + 持久化UI;用于轻量回复和续接,深度操作仍通过 Main Panel 完成
  - **闪卡模式**(`flashcard`):界面只显示持久化UI + 闪卡;用于 F10 主动提醒触发的 quiz 问答;卡片左右滑动浏览,卡片属性:掌握程度(熟练<绿>/了解<黄>/不懂<红>)/问题/用户回答区/正确答案;底部显示"下一张"/"标记掌握"按钮;闪卡数据从对应 learning item 的 `## Flashcards` 段读取;完成后 Claude 更新学习计划和薄弱点
- 用户发送内容后(Claude 进入处理阶段时) → Mini Dock 进入 `thinking` 态
- 用户取消或关闭快速回复时,Mini Dock 回到 `idle` 态

**thinking 态**:
- 进入条件:用户向 Claude 发送内容后,Claude 进入处理阶段
- 在 Claude 回复用户或执行任务的等待时间显示
- 显示形象 IP 动画
- 显示停止按钮
- 点击停止按钮后,Claude 停止当前执行任务,Mini Dock 回到 `idle` 态

**muted 态**:
- 用户开启免打扰后,如果 3 分钟内没有任何动作,Mini Dock 进入 `muted` 态
- `muted` 态显示形象 IP 动画
- 用户产生交互或关闭免打扰后,退出 `muted` 态

**折叠条**:
- 折叠条显示免打扰状态
- 折叠条显示当前模式:`日常` / `学习` / `办公`
- 折叠条提供 `文件` / `学习看板` / `工作看板` 入口

**状态转换逻辑**:

| 当前状态 | 触发 | 下一状态 | 说明 |
|---|---|---|---|
| 启动 | App 启动且 `onboarding_completed=true` | `idle` | Mini Dock 出现在桌面右上方,不贴边;日常模式 |
| `idle` | 用户在日常对话框发送内容 | `thinking` | 新建日常 session;Claude 进入处理阶段 |
| `idle` | 用户点击学习 / 办公入口 | `drag_wait` | 开启对应模式;进入 drag_wait 态等待拖拽,同时打开对应看板(详见F12) |
| `idle` | 用户将任务卡拖入Mini Dock区域并释放 | `quick_session` / `drag_wait` | 获取item_id/task_id;todo 改 doing;有活跃 session 则附着/恢复并进入 quick_session,无活跃 session 则保持等待态并提示放大到 Main Panel 新建会话(详见F12) |
| `drag_wait` | 用户将任务卡拖入Mini Dock区域并释放 | `quick_session` / `drag_wait` | 获取item_id/task_id;todo 改 doing;有活跃 session 则附着/恢复并进入 quick_session,无活跃 session 则保持等待态并提示放大到 Main Panel 新建会话(详见F12) |
| `drag_wait` | 用户点击取消或再次点击当前模式入口 | `idle` | 关闭学习/办公模式,回到日常模式 |
| `message` | 用户将任务卡拖入Mini Dock区域并释放 | `quick_session` / `drag_wait` | 当前 message 按忽略处理;获取item_id/task_id;todo 改 doing;有活跃 session 则附着/恢复并进入 quick_session,无活跃 session 则保持等待态(详见F12) |
| `idle` / `drag_wait` | Claude 写入 Pending Question 且当前未在归属对话中 | `message` | 展示 AI 文本;免打扰开启时不触发此转换 |
| `idle` / `drag_wait` | 开启免打扰后 3 分钟无操作 | `muted` | 显示形象 IP 动画 |
| `message` | 用户点击选项回复 | `thinking` | 选项 value 直接作为用户消息发送给 Claude,不进入 `quick_session` |
| `message` | 用户点击"其他回答" | `quick_session` | Mini Dock 放大,输入框聚焦 |
| `message` | 用户点击忽略 | `idle` | 回到idle态;若是 Pending Question,写入 dismissed |
| `message` | 3 分钟无回复 | `idle` | App 自动按忽略处理;若是 Pending Question,写入 dismissed |
| `quick_session` | 用户发送内容 | `thinking` | Claude 进入处理阶段 |
| `quick_session` | 用户取消 / 关闭快速回复 | `idle` | 不发送新消息 |
| `thinking` | Claude 回复完成且回复需要展示给用户 | `message` | 用于日常回复、Pending Question 后续回复或新的主动提问 |
| `thinking` | Claude 回复完成且无需展示 | `idle` | 后台任务结束或无可展示消息 |
| `thinking` | 用户点击停止 | `idle` | 停止 Claude 当前执行任务 |
| `muted` | 用户交互或关闭免打扰 | `idle` | 恢复 Mini Dock |

**6 个入口的行为**:

| 入口 | 行为 |
|---|---|
| `文件` | 打开 Mini Dock 文件入口(P10) |
| `学习` | Mini Dock进入`drag_wait`态,显示提示文字和拖拽接收框,同时打开学习看板(详见F12) |
| `办公` | Mini Dock进入`drag_wait`态,显示提示文字和拖拽接收框,同时打开办公看板(详见F12) |
| `学习看板` | 打开学习看板独立窗口(P14a) |
| `办公看板` | 打开工作看板独立窗口(P14b) |
| `设置` | 打开设置窗口 |

**入口与 Main Panel 的关系**:
- 放大按钮 → 打开 Main Panel;若当前存在 Mini Dock 日常对话上下文,打开 Main Panel 的 `日常` 页并定位到该日常 session
- Main Panel 已打开时,Mini Dock 的学习 / 办公入口仍进入 `drag_wait` 态并打开对应看板;Main Panel 是否打开只影响放大按钮的落点
- 两个看板按钮无论 Main Panel 是否打开,都打开对应独立看板窗口
- `quick_session` 与 Main Panel 共享同一份会话上下文,但只承载快速回复

**验收标准**:
- [ ] 启动后 Mini Dock 出现在桌面右上方,不贴边,默认显示 `idle` 态
- [ ] 状态机包含 `idle` / `message` / `drag_wait` / `quick_session` / `thinking` / `muted`
- [ ] idle 态显示 6 个入口图标(文件/学习/办公/学习看板/办公看板/设置),支持上下翻页浏览
- [ ] 放大按钮/今日状态/免打扰开关在所有 Mini Dock 状态下都显示
- [ ] idle 态(日常模式)显示日常对话框
- [ ] 日常对话框发送后新建日常 session;Claude 进入处理阶段时 Mini Dock 进入 `thinking` 态
- [ ] 日常对话回复完成后,Mini Dock 进入 `message` 态展示回复,不自动跳转 Main Panel
- [ ] message 态显示 AI 文本 + "忽略"按钮
- [ ] Claude 消息带可选项时,message 态显示选项回复;点击选项后直接发送,Claude 进入处理阶段时进入 `thinking` 态
- [ ] Claude 消息不带可选项时,message 态显示"其他回答"按钮;点击后进入 `quick_session` 态
- [ ] drag_wait 态显示提示文字(要开启哪个学习/任务?)和拖拽接收框;同时自动打开对应看板
- [ ] quick_session 态由 Mini Dock 放大而来,界面只显示对话内容
- [ ] 用户在 quick_session 态发送内容后,Claude 进入处理阶段时 Mini Dock 进入 `thinking` 态
- [ ] 用户向 Claude 发送内容后,Claude 进入处理阶段时 Mini Dock 自动显示 `thinking` 态
- [ ] thinking 态显示形象 IP 动画和停止按钮
- [ ] 点击 thinking 态停止按钮后,Claude 停止当前任务,回到 `idle` 态
- [ ] 开启免打扰后,用户 3 分钟无动作则进入 `muted` 态
- [ ] muted 态显示形象 IP 动画;用户交互或关闭免打扰后回到 `idle` 态
- [ ] 任务卡拖入Mini Dock区域时显示光效反馈
- [ ] 拖拽释放后获取item_id或task_id;todo 卡片变为 doing;有活跃 session 时 Mini Dock 进入 quick_session 态,无活跃 session 时不创建会话并提示进入 Main Panel 新建
- [ ] 学习/办公模式互斥:点击学习开启学习模式,点击办公切换办公模式,再次点击当前模式入口关闭该模式并回到日常模式
- [ ] 主进程关闭时不残留

**不做**:独立快速回复浮窗 / 完全自动隐藏 / 全局快捷键(P2)

---

### F03 Main Panel 大窗口

**描述**:右侧浮动的大型工作台,默认不贴边。用户可拖动到右侧贴边,贴边后在未锁定时支持自动折叠。一级页面 `日常` / `文件` / `学习` / `办公`。

**能力点**:
- 入口:Mini Dock 放大按钮 / Main Panel 已打开时的页面切换
- 默认位置:屏幕右侧,不贴边,上下居中
- 默认尺寸:**屏幕宽 40%(min 600,max 1200)× 屏高 80%**;支持拖拽改尺寸(min 600×600)和改位置
- 拖到右侧边缘 → 进入贴边态;拖离边缘 → 回到自由浮动态
- 贴边态且未锁定时,鼠标离开 Main Panel 1 秒后进入折叠态:Main Panel 主体滑出屏幕外,仅保留一条约 16px 宽的竖向折叠条贴在屏幕右边缘
- 折叠条中间显示:当前模式指示器(日常/学习/办公)、文件入口、学习看板入口、工作看板入口
- 鼠标移动到折叠条上或紧贴右边缘的触发区域(左右各扩展约 8px)时,Main Panel 从屏幕右侧重新滑入展开
- 锁定功能:开启后 Main Panel 即使贴边也不自动隐藏
- 顶栏(48px)持久化UI:免打扰(开/关) / 当前模式(日常/学习/办公) / 今日状态 / 缩小按钮 / `日常` `文件` `学习` `办公` 页面切换按钮 / 锁定按钮
- 点击顶栏页面切换按钮可切换四个一级页面
- 日常页主区:普通对话界面 + 日常会话列表,不展示学习/办公任务结构
- 学习页主区 5 tab:`对话` / `学习详情` / `学习计划` / `Quiz` / `复盘`
- 办公页主区 P0 为 3 tab:`对话` / `任务详情` / `阶段分析`;`审查` tab 降为 P1

**验收标准**:
- [ ] 默认位于屏幕右侧但不贴边,尺寸符合屏宽 40%(在 600-1200 之间)× 屏高 80%
- [ ] 用户可拖动 Main Panel 到右侧贴边
- [ ] 贴边态且未锁定时,鼠标离开窗口 1 秒后进入折叠态:Main Panel 主体滑出屏幕外,保留约 16px 宽折叠条贴右边缘
- [ ] 折叠态折叠条中间显示当前模式指示器(日常/学习/办公)、文件入口、学习看板入口和工作看板入口
- [ ] 鼠标移动到折叠条或右边缘触发区域(折叠条左右各扩展约 8px)时,Main Panel 从折叠态滑入展开
- [ ] 锁定开启后,Main Panel 贴边时不自动隐藏
- [ ] 顶栏包含:免打扰(开/关) / 当前模式(日常/学习/办公) / 今日状态 / 缩小按钮 / 日常、文件、学习、办公页面切换按钮 / 锁定按钮
- [ ] 四页切换无延迟
- [ ] 默认落到最近有对话活动的页面;首次默认日常页
- [ ] 日常页为普通对话界面,不展示 learning item / task / 看板状态
- [ ] 切页时各 active item 和对话输入状态保留
- [ ] 拖入 .md/.txt/.pdf,内容附加到下一条用户消息
- [ ] 模式标识颜色(学习蓝 / 办公橙)与 Mini Dock idle 态一致
- [ ] 缩小按钮使 Main Panel 立即进入折叠态

**不做**:多窗口实例

---

### F04 设置窗口

**描述**:独立窗口,与首次 Onboarding 复用同一界面壳。设置窗口包含 `个性化` 和 `配置` 两个页面:`个性化` 管理 AI 对话风格、学习偏好、输出语言和用户个人信息;`配置` 管理项目 workspace 和 Claude 运行配置。

**个性化**:
- AI 对话风格(chat_style)
- 学习偏好
- 输出语言(output_language)
- 昵称(nickname)
- 职业(occupation)
- 用户详情(user_details:兴趣、价值观和偏好)
- **个性化配置写入**:chat_style、output_language、nickname、occupation、user_details写入`<workspace>/profile/user.md`,调用Claude时注入
- 平均每日学习/办公时长(用于动态提示今日状态)
- 今日状态选项(预设:悠闲/放松/小忙/累了/快寄了,用户可自定义)

**配置**:
- 项目 workspace 管理
- 默认 workspace 位于 `<项目工作目录>/default-workspace`
- Claude CLI 路径设置
- Claude 环境设置
- Claude 自定义环境变量
- Claude 模型选择
- Claude 默认设置:自动检测用户电脑上的 Claude CLI、环境变量和可用模型,尽量自动完成配置

**验收标准**:
- [ ] 首次启动与日常设置复用同一窗口壳;区别仅在于首次启动进入初始化引导,日常从 Mini Dock / Main Panel 进入设置态
- [ ] 设置窗口包含 `个性化` / `配置` 两个页面
- [ ] 首次启动默认进入 `个性化` 页面
- [ ] 日常设置可切换进入 `配置` 页面
- [ ] `个性化` 界面包含并可编辑:AI 对话风格、学习偏好、输出语言、昵称、职业、用户详情、平均每日学习/办公时长、今日状态选项
- [ ] 用户详情支持记录兴趣、价值观和偏好
- [ ] chat_style、output_language、nickname、occupation、user_details写入`<workspace>/profile/user.md`
- [ ] `配置` 页面显示当前 workspace 路径,默认值为 `<项目工作目录>/default-workspace`
- [ ] `配置` 页面支持管理项目 workspace
- [ ] `配置` 页面支持 Claude CLI 路径设置
- [ ] `配置` 页面支持 Claude 环境设置和自定义变量
- [ ] `配置` 页面支持 Claude 模型选择
- [ ] Claude 默认设置会自动检测用户电脑并尽量完成 CLI 路径、环境变量和模型配置
- [ ] Claude 自动检测成功时,配置页面显示已配置状态
- [ ] Claude 自动检测失败时,配置页面显示明确的待配置项和手动设置入口
- [ ] 修改后可保存,个性化内容作为后续 AI 个性化协作上下文,配置内容作为本机运行配置

**范围边界**:设置窗口负责个性化和本机运行配置;不做多 workspace 切换历史和复杂配置模板。

---

### F05 文件抽屉

**描述**:Main Panel 文件页,管理用户文件入口。整理动作全 AI 驱动。

**能力点**:
- 列表与导航(VSCode 风格树形 + 面包屑)
- 支持直接拖入文件 / 文件夹到文件抽屉,拖入后加入文件入口
- 保留"添加文件" / "添加文件夹"按钮,通过系统选择器加入文件入口
- 文件夹单击后检测该文件夹下的内容,并在文件列表中展示
- 文件双击 `shell.openPath`
- 最近打开显示在整个文件抽屉的上方栏位中,仅展示用户最近打开查看的文件,不展示文件夹,以图标形式呈现
- 文件和文件夹均可右键,右键菜单:打开 / 在资源管理器中显示 / 移除
- "整理"按钮 → P08 整理方式选择 → 调 Claude 整理 → 整理结果持久化并分组显示
- 自定义整理规则 CRUD(P12),持久化于 `profile/preferences.md`
- **添加文件入口只记录路径,不复制原文件**

**验收标准**:
- [ ] 拖入文件 / 文件夹到文件抽屉后,该项出现,`files/INDEX.md` append 引用
- [ ] 点击"添加文件" / "添加文件夹"后,系统选择器打开;选中后该项出现,`files/INDEX.md` append 引用
- [ ] 文件夹单击后,检测该文件夹下内容并展示在文件列表中
- [ ] 文件夹不支持双击进入
- [ ] 双击文件 → `shell.openPath` + 写回 `last_opened_at`
- [ ] 文件不可达(启动时检测) → 弹窗"文件已不可达,从工作台移除?";用户选择不移除则暂保留,下次启动再次提示,直到用户移除或文件恢复可达
- [ ] 不展示搜索框
- [ ] 最近打开栏位位于文件抽屉上方,仅展示用户最近打开查看的文件图标,不展示文件夹
- [ ] 移除后 INDEX 行消失,本地原文件不删
- [ ] 整理弹窗展示 2 内置 + 已有自定义,选某方式 → 调 Claude → 整理结果持久化并分组显示
- [ ] P12 可新增/编辑/删除规则
- [ ] 修改 INDEX(外部编辑器)后 UI 自动刷新

**不做**:全盘扫描 / 内容全文搜索 / 自动标签

---

### F06 双看板 + 统一创建窗口

**描述**:两个独立看板窗口 — **学习看板**(P14a) / **工作看板**(P14b)。各自承载"快速查看进度 + 新建条目 + 拖动改 status"。统一创建窗口(P15)在看板"新建"按钮 / Main Panel 学习/办公页空状态新建按钮触发。

**能力点**:
- 入口:Mini Dock 的`学习看板` / `办公看板` 按钮 / Main Panel 学习页的"看板"按钮(打开学习看板) / Main Panel 办公页的"看板"按钮(打开办公看板) / Main Panel 折叠条的学习看板入口(打开学习看板) / Main Panel 折叠条的工作看板入口(打开工作看板)
- 两个独立窗口,各自默认 880×640
- 显示所有条目,按 `todo` / `doing` / `done` 三组(纵向分组列表);每组内按优先级由高到低排序,优先级相同则按更新时间由新到旧排序
- `archived` 默认隐藏,顶部"显示已归档"开关可切换
- 卡片:title / 优先级(1-5) / 更新时间 / AI 状态标识;hover 浮 AI Summary
- **卡片 AI 状态**:`idle` / `generating` / `needs_reply` / `ready` / `error`
  - `generating`:P15 创建后 Claude 正在写入条目详情/计划/阶段分析;卡片显示"生成中",仍可拖拽到 Mini Dock 附着到当前正在运行的 session
  - `needs_reply`:Claude 需要用户选择资料、确认计划或补充信息;卡片显示"需回应",同时 Mini Dock 进入 `message` 态展示问题
  - `ready`:Claude 已完成首轮写入;卡片正常展示
  - `error`:Claude 首轮生成失败;卡片显示"生成失败"和"重试生成"入口;P15 文件事务失败时不创建卡片,留在 P15 显示 create_failed 并允许重试创建
- 拖动卡跨组改 status(看板内拖拽);同组内拖拽不触发状态变更,视觉反馈后弹回原位
- **卡片拖拽到Mini Dock**:卡片支持拖拽到Mini Dock区域,拖拽时卡片有视觉反馈,拖入Mini Dock区域时显示光效;释放后todo状态卡片自动变为doing状态
- 点击卡 → 弹出 P07a(只看不聊)
- 学习看板顶部"新建学习项"按钮 / 工作看板顶部"新建任务"按钮 → 触发 P15 统一创建窗口
- **统一创建窗口流程**:用户填表(含优先级) + 点"创建" → app 按顺序完成以下步骤:
  1. **在对应 BOARD.md append 一行**(含优先级和用户所选状态字段)
  2. **创建条目文件** `learning/<id>.md` 或 `tasks/<id>.md`(基于 _template,frontmatter 含优先级和用户所选状态;办公还要写入 `work_dir`)
  3. **创建第一条 session 文件**:frontmatter(含 `item_id` 或 `task_id`) + `## Context`(用户填的全部内容)
  4. **在 sessions/INDEX.md append 一行**
  5. **UI 承接**:从看板新建按钮创建 → 回到看板窗口,新条目卡片出现在所选状态对应分组中(todo→待开始,doing→进行中),不自动进入 Main Panel;从Main Panel学习/办公页空状态新建按钮创建 → 打开Main Panel对应页并切到对话tab
  6. **在该 session 中注入 `trigger=create` 消息** → Claude 基于已创建的 session 文件中的 `## Context` 开始工作,卡片进入 `generating`
  
  Claude 工作内容(写入同一个 session 对话流,并更新条目文件,**内容尽量简短**):
  - 学习:先写入`学习详情`(目标+介绍,≤100字),再写入`学习计划`(章节拆解,每章节≤50字)
  - 办公:先写入`任务详情`(目标+介绍,≤100字),再写入`阶段分析`(小目标拆解+mermaid流程图,每个小目标≤30字)
  - 若 Claude 需要用户回答,写入 Pending Question,卡片进入 `needs_reply`,Mini Dock 进入 `message` 态承接用户回复
  - 若首轮写入完成且无需用户回答,卡片进入 `ready`
  - 若用户在 `generating` 阶段把卡片拖入 Mini Dock,Mini Dock 进入 quick_session 并附着到同一条正在运行的 session,显示"生成中";不重复注入 `trigger=create`

**验收标准**:
- [ ] Mini Dock`学习看板` / `办公看板`按钮分别打开 P14a / P14b
- [ ] Main Panel 学习页的"看板"按钮打开学习看板(P14a),办公页的"看板"按钮打开办公看板(P14b)
- [ ] Main Panel 折叠条的学习看板 / 工作看板入口分别打开 P14a / P14b
- [ ] 看板从对应 BOARD.md 渲染,空 BOARD 显示空状态 + 引导新建
- [ ] 卡片显示 title / 优先级(1-5) / 更新时间 / AI 状态标识;hover 浮 AI Summary
- [ ] P15 创建后卡片进入 `generating`;Claude 需要用户回答时卡片进入 `needs_reply`,Mini Dock 进入 `message` 态
- [ ] Claude 首轮写入完成后卡片进入 `ready`;Claude 生成失败时卡片进入 `error` 并提供"重试生成"入口
- [ ] P15 事务性创建任意一步失败时不生成卡片,停留在 P15 的 create_failed 状态并允许重试创建
- [ ] `generating` 卡片拖入 Mini Dock 后只附着到正在运行的 session,不重复注入 `trigger=create`
- [ ] 每组内条目按优先级由高到低排序,优先级相同则按更新时间由新到旧排序
- [ ] 拖动条目改 status,BOARD.md 同步
- [ ] 卡片支持拖拽到Mini Dock区域,拖拽时卡片有视觉反馈
- [ ] 卡片拖入Mini Dock区域时显示光效
- [ ] todo状态卡片拖拽释放后自动变为doing状态,BOARD.md同步
- [ ] 点击卡 → P07a 只看不聊
- [ ] 看板"新建" → P15 统一创建窗口
- [ ] P15 学习版 4 字段:学习内容(必填) / 优先级(1-5,必填) / 学习资料上传(选填) / 状态(默认 todo,可选 todo/doing,写入条目frontmatter和BOARD行;不允许 done)
- [ ] P15 办公版 5 字段:任务目标(必填) / 优先级(1-5,必填) / **工作目录(必填,文件夹选择器)** / 任务内容(选填) / 状态(默认 todo,可选 todo/doing,写入条目frontmatter和BOARD行;不允许 done)
- [ ] P15 选择 todo 创建时卡片进入"待开始";选择 doing 创建时卡片进入"进行中",BOARD.md、条目 frontmatter、Main Panel 左侧列表同步
- [ ] 必填字段未填时"创建"按钮灰显
- [ ] 点击"创建"后:文件与索引创建步骤事务性同步生成(任意一步失败回滚,不生成卡片)
- [ ] 条目文件 frontmatter 含 `priority`(从创建表单填入)
- [ ] 办公任务的 task 文件 frontmatter 含 `work_dir`(从创建表单填入)
- [ ] 从看板新建按钮创建后,关闭 P15 并回到看板窗口,新条目卡片出现在对应分组,不自动进入 Main Panel
- [ ] session 文件 frontmatter 含 `item_id`(学习)或 `task_id`(办公)
- [ ] session 注入 `trigger=create` 消息后,Claude 基于 `## Context` 开始工作,**不重复问已填字段**
- [ ] 使用 mock Claude 输出或 fixture session 验证:对应条目文件两段可被写入并实时渲染;真实 Claude 写入仅作为 Demo 观测项,不作为本地硬验收
- [ ] "显示已归档"开关切换 archived 区显示
- [ ] 看板窗口关闭不影响 Main Panel

**不做**:自定义列 / 多视图 / 协作 / P15 创建模板预设(P2)

---

### F07 Claude 对话流(日常 + 多 session 切换)

**描述**:日常页、学习页和办公页的对话工作区,接 Claude Agent SDK。日常页承载普通对话;学习/办公页承载绑定 item/task 的推进型对话。Mini Dock 的 `quick_session` 态用同一引擎,共享同一份 session 上下文。

**能力点**:
- 默认启用 Claude bypass permission,工具调用自动执行无需用户手动确认
- 流式渲染助手回复 / Markdown / 代码高亮
- 工具调用折叠卡片
- 用户消息支持引用本地文件(文件选择器/输入框按钮/拖入) / 大段文本粘贴
- 日常 session 不绑定 item/task,从 Mini Dock 日常对话框发送或 Main Panel 日常页新建
- 日常页显示日常会话列表 + 当前普通对话界面
- 日常对话不触发 P15,不写 learning/task 条目文件,不进入学习/办公看板
- 每个学习/办公 session 都有自己的对话流和输入状态
- **session恢复机制**:从看板拖拽卡片到Mini Dock后,只改变条目状态并根据latest_active_session_id恢复/附着已有session上下文;拖拽本身不创建新session,不注入新消息
- **无会话处理**:若条目无任何活跃session,Mini Dock保持 `drag_wait` 等待态,提示"暂无会话,请从 Main Panel 新建会话";用户可通过放大按钮进入对应 Main Panel 页面
- **多 session 切换 UI**:学习页 / 办公页对话区支持同一 item / task 下的多 session 切换,在**输入框上方以 `1` / `2` / `3` 编号按钮**切换(不在左侧条目区展示 session 列表)
- **新会话入口**:在同一条 session 切换条的末尾提供 `+` 按钮,用户点击后为当前 item / task 创建一条新的 session,并立即切换到新 session
- Claude 流式输出结束后 chokidar 检测到 `profile/*` / `learning/<id>.md` / `tasks/<id>.md` 变化 → 对话流末尾追加"已写入记忆 / 已更新条目"chip
- **上下文注入**:
  - 所有session默认注入`profile/user.md`(含chat_style、output_language、nickname、occupation、user_details)
  - 学习 session 默认注入对应学习项的`学习详情`+`学习计划`作为上下文
  - 办公 session 默认注入对应任务的`任务详情`+`阶段分析`作为上下文
- prompt caching 启用(CLAUDE.md + mode.md + profile/user.md + profile/ai_user_preference.md + 当前条目文件作为 cacheable 前缀)

**验收标准**:
- [ ] Claude 工具调用自动执行,无需用户手动确认(bypass permission 已启用)
- [ ] 流式打字机效果,无明显卡顿
- [ ] 工具调用卡片可展开看 input/output
- [ ] cache_read_input_tokens 非零(prompt caching 生效)
- [ ] 所有session默认注入`profile/user.md`(含chat_style、output_language、nickname、occupation、user_details)
- [ ] 学习 session 默认注入对应学习项的`学习详情`+`学习计划`作为上下文
- [ ] 办公 session 默认注入对应任务的`任务详情`+`阶段分析`作为上下文
- [ ] 用户可通过文件选择器、输入框按钮或拖入方式引用本地文件
- [ ] 用户可粘贴大段文本到输入框,正常发送和显示
- [ ] 引用文件后 Claude 可读取文件内容并基于内容回复
- [ ] Mini Dock 日常对话框发送后创建日常 session,Main Panel 日常页可打开该 session
- [ ] 日常页可新建普通对话 session,并在日常会话列表中切换
- [ ] 日常 session 不要求 `item_id` / `task_id`,不出现在学习/办公看板
- [ ] learning item 切换:学习页对话流同步切到对应 item 的最近活跃 session,输入框内容随 session 保留
- [ ] 办公页选中任务后:默认进入该任务最近活跃的一条办公session;若该任务由 P15 刚创建,则直接进入其第一条办公session
- [ ] 从看板拖拽doing状态卡片到Mini Dock后,根据latest_active_session_id恢复/附着已有session上下文,不注入新消息
- [ ] 从看板拖拽todo状态卡片到MiniDock后,卡片状态先变为doing;若已有活跃session则恢复/附着最近一次会话,不注入新消息
- [ ] 从看板拖拽todo状态卡片到MiniDock后,若该条目无任何活跃session则不创建session,Mini Dock显示等待态和进入 Main Panel 的入口
- [ ] **同一 item / task 下存在多个 session 时,输入框上方出现 `1` / `2` / `3` 编号按钮**;点击切换后对话流和输入状态同步变化
- [ ] 输入框内容按 session 隔离保留,切换 session 后输入框恢复该 session 上次未发送的输入内容
- [ ] 点击 session 切换条末尾的 `+` 按钮 → 为当前 item / task 创建新 session,frontmatter 带 `item_id` 或 `task_id`,并立即切换到该新 session
- [ ] 流式结束后若 profile/* 或条目文件被修改:对话流末尾追加 chip(仅一次)
- [ ] Mini Dock `quick_session` 与 Main Panel 同 session 时双向同步
- [ ] 网络错误显示 + 重试
- [ ] 服务连接错误显示明确原因和重试入口

**不做**:多会话并行 / 模型 hot-swap

---

### F08 学习模式闭环

**描述**:**learning item + 多 session 模型**(与办公对称)。

**能力点**:
- Main Panel 学习页**左侧 240px** item 列表,与学习看板的 item 一一对应,按 `待开始` / `进行中` / `已完成` 分组(`archived` 默认隐藏)
- 进入学习页时先展示已有 item,**不自动新建**
- 用户通过 P15 统一创建窗口新建(看板"新建"按钮 / Main Panel 学习页空状态"新建"按钮)
- 主区 5 tab:`对话` / `学习详情` / `学习计划` / `Quiz` / `复盘`
- `对话` tab:用户与 Claude 对话推进;Claude 在此驱动写入或修改其他 4 tab 的内容
- `学习详情` tab:渲染 `learning/<id>.md` 的`学习详情`段
- `学习计划` tab:渲染`学习计划`段
- `Quiz` tab:闪卡模式问答练习:
  - 展示该学习项下所有问答卡,卡片属性:掌握程度(熟练<绿>/了解<黄>/不懂<红>)/问题/用户回答/正确答案
  - 顶部分类筛选:可按掌握程度(熟练/了解/不懂)筛选,只显示对应分类的卡片
  - 卡片左右滑动浏览
  - "+"新建按钮:点击后Claude根据学习内容、进度和对话内容生成新问题询问用户,用户回答后自动创建闪卡并持久化到 `learning/<id>.md` 的 `## Flashcards` 段
- `复盘` tab:
  - 点击"完成"按钮时,learning item status 立即变为 `done`,并写入 `review_round=0` 与 `next_review_date=<今天>`;随后提示用户"开始第一次复盘"
  - 复盘tab**顶部状态栏**:显示当前复盘轮次(颜色标识:复盘0次半透明灰/第1次绿/第2次蓝/第3次及以上橙)+建议下次复盘时间(第1次完成后显示"建议3天后第2次复盘",第2次完成后显示"建议7天后第3次复盘")
  - 复习时间安排(基于遗忘曲线):第1次→学习结束/第2次→3天后/第3次→7天后
  - 用户完成复盘后,Claude自动：
    - 薄弱知识点写入 `weak-topics.md`
    - 学习偏好调整写入 `profile/preferences.md`
    - 复盘总结写入条目文件的 `## Retrospective` 段
    - 第一次复盘完成后更新条目文件 frontmatter 为 `review_round=1` 和 `next_review_date=<3天后>`;后续复盘按轮次更新
- 主区头部:当前选中 item 标题 + 状态 chip + **完成**按钮 + "在学习看板查看 →"
- 起手:Claude 基于 P15 `## Context` 内容起手(不重复问已填字段)
- 资源推荐:见 `protocols/source-recommendation.md`
- **暂停按钮 P0 不做**(P1 加)
- 一个 item 可对应多条 learning session,session 状态永远跟随 item

**验收标准**:
- [ ] 打开学习页:优先展示 item 列表;无 item 时显示空状态 + "新建学习"按钮(触发 P15)
- [ ] 使用 mock Claude 输出或 fixture session 验证:P15 创建后可基于 session `## Context` 起手,且不重复问已填字段
- [ ] 无材料场景下,UI 可展示资源推荐请求和用户选择入口;真实 WebSearch 结果仅作为 Demo 观测项,不作为本地硬验收
- [ ] 使用 fixture 验证:用户选择资料后可生成 `materials/<hash>.md`(含 frontmatter);真实 WebFetch 成功率仅作为 Demo 观测项
- [ ] 学习计划段写入 ≥ 3 个章节,每章节有时间估算和 references
- [ ] 学习详情tab正确渲染 `learning/<id>.md` 的 `## Learning Detail` 段
- [ ] 学习计划tab正确渲染 `## Learning Plan` 段
- [ ] 抽查问题 ≤ 50 字,符合 socratic.md
- [ ] Quiz tab以闪卡形式展示问答卡,每张卡含:掌握程度(熟练<绿>/了解<黄>/不懂<红>)/问题/用户回答/正确答案
- [ ] Quiz tab顶部可按掌握程度(熟练/了解/不懂)筛选,只显示对应分类的卡片
- [ ] Quiz tab卡片支持左右滑动浏览
- [ ] Quiz tab点击"+"新建按钮后,Claude基于学习内容、进度和对话内容生成新问题询问用户
- [ ] 用户回答后,Claude自动创建闪卡并持久化到 `learning/<id>.md` 的 `## Flashcards` 段
- [ ] 用户点击"完成"按钮时,learning item status=`done`,并写入 `review_round=0` 与 `next_review_date=<今天>`,随后提示"开始第一次复盘"
- [ ] 复盘tab顶部状态栏显示:当前复盘轮次(颜色标识:复盘0次半透明灰/第1次绿/第2次蓝/第3次橙)+建议下次复盘时间
- [ ] 复盘后 `weak-topics.md` 至少新增 1 个 topic 段
- [ ] 复盘后 profile 中的学习偏好因反馈调整
- [ ] 第一次复盘后条目文件 frontmatter 更新为 `review_round=1` 和 `next_review_date=<3天后>`;后续复盘按轮次更新
- [ ] 看板和MainPanel学习页的"已完成"列表中,条目卡片显示颜色标识+"复盘x"文字(x=0,1,2,3):
  - 复盘0次:半透明灰色 + "复盘0"
  - 复盘1次:绿色 + "复盘1"
  - 复盘2次:蓝色 + "复盘2"
  - 复盘3次及以上:橙色 + "复盘x"(x≥3)
  - 已过建议复盘日期未复盘:红色 + 对应次数
- [ ] 用户点头部"完成"按钮 → learning item status=`done`,同步看板和左侧列表
- [ ] 只有`已完成`分组中的学习项才显示"归档"入口;归档后从看板和左侧列表消失
- [ ] **不做暂停 UI**(P1)

**不做**:视频转写 / 知网 / 学习暂停 UI(P1)

---

### F09 办公模式基础

**描述**:**一个工作目标 = 一个 task**(必带 `work_dir`),Claude 在 `阶段分析`段拆小目标。

**能力点**:

**Main Panel 办公页布局**:
- **左侧 260px task 列表**(精简):仅列任务标题 + 状态点;按 `待开始` / `进行中` / `已完成` 分组(`archived` 默认隐藏)
- **可手动隐藏 / 窗口宽 < 700px 自动隐藏 → 变左边浮动按钮**(hover 显示任务列表浮层)
- 主区头部:当前选中任务标题 + 状态 chip + **完成**按钮
- 主区 P0 为 3 tab:`对话` / `任务详情` / `阶段分析`;`审查` tab 降为 P1

**P0 3 tab 职责**:

| Tab | 功能 |
|---|---|
| 对话 | 用户与 Claude 商量办公;Claude 在此驱动新增/修改`任务详情` `阶段分析`段;**聊天窗口下方显示 work_dir**(可点击 `shell.openPath`) |
| 任务详情 | 渲染 `tasks/<id>.md` 的`任务详情`段(Goal / 要实现的功能 / Next Action,**内容简短≤100字**) |
| 阶段分析 | 渲染`阶段分析`段(小目标拆解 / mermaid 流程图 / 进展监控 / 风险阻塞,**每个小目标≤30字**) |

**Task 必带 work_dir**:
- task 文件 frontmatter 含 `work_dir: <绝对路径>`
- P15 创建窗口"工作目录"字段必填,写入 task frontmatter

**Session 管理**:
- 一个 task 可对应多条办公 session
- session 创建和承接流程见 F06 统一创建窗口
- todo 状态 task 从看板拖拽释放到 Mini Dock 后,task status `todo` → `doing`(由 app 触发)
- **上下文注入**(见 F07):对话tab session注入`任务详情`+`阶段分析`

**Claude 在阶段分析中的工作**:
- 用户答目标后(P15 创建表单已部分提供) → Claude 把目标拆为 N 个小目标 + 流程图(mermaid),写入`阶段分析`(**内容简短**:任务详情≤100字,每个小目标≤30字)
- 推进过程中:勾选小目标 / 更新进展监控 / 识别新风险

**审查 Tab 机制**(P1):
- `审查` tab 整体降为 P1,P0 不实现
- P1 用户触发:在审查tab说"对项目进行审查" → Claude开始审查
- P1 审查流程:用户发起 → Claude审查 → 返回结构化审查结果(写入session `## Review`)
- P1 可创建多条审查session,每次审查生成新session
- P1 可查看历史审查记录(切换审查session)

**验收标准**:
- [ ] 打开办公页:优先展示 task 列表;无 task 时显示空状态 + "新建任务"按钮(触发 P15)
- [ ] 使用 mock Claude 输出或 fixture session 验证:P15 创建后可写入`任务详情`和`阶段分析`段并实时渲染;真实 Claude 响应时间仅作为 Demo 观测项
- [ ] task 文件 frontmatter 含 `work_dir`(从创建表单填入)
- [ ] 对话tab正确渲染聊天界面,聊天窗口下方显示 work_dir,可点击 → `shell.openPath`
- [ ] 3 tab 切换无延迟
- [ ] `任务详情` / `阶段分析` tab 内容从 task 文件实时渲染(via chokidar)
- [ ] 任务详情≤100字,每个小目标≤30字
- [ ] 用户在`对话` tab 说"把第 2 个小目标改为 X" → Claude 更新对应段
- [ ] 对话tab session上下文注入`任务详情`+`阶段分析`
- [ ] todo 状态 task 拖拽释放到 Mini Dock 后,task 状态变为 `doing`,BOARD.md 与 Main Panel 同步
- [ ] 任务列表自动隐藏阈值生效:窗口 < 700px → 变浮动按钮
- [ ] 用户拖看板到`已完成` → task=`done`,Main Panel 同步
- [ ] 用户点头部"完成"按钮 → task status=`done`(不是 session)
- [ ] **不做暂停 UI**(P1)

**不做**(P0):审查 tab / 完整最终审查 / 办公暂停 UI / 办公模式复盘(P1,办公产出的复盘逻辑与学习差异较大——侧重代码质量/交付物而非知识掌握,需单独设计)

---

### F10 AI 主动提醒(Gentle Nudge)

**描述**:Main Panel 未打开,或当前不在 Pending Question 归属 session 时,Claude 主动提问通过 Mini Dock 的 `message` 态展示;用户回复后由 Mini Dock 的 `quick_session` 态承接。

**触发条件**(按模式区分):
- **免打扰模式**: 开启免打扰后,不触发任何主动提醒
- **日常模式**: 不触发主动提醒
- **学习模式**: 按学习计划触发:
  - 学习计划中某阶段预计时长达到时,Claude主动询问"这个阶段学完了吗?"
  - 选项:"学完了" / "还没，大概还需要x分钟"(x由Claude根据计划和用户拖延倾向估算,详见F11) / "其他回答"
  - 用户答"学完了" → Claude进行闪卡quiz提问:
    - Main Panel 未打开 → quiz在Mini Dock `quick_session` 闪卡模式进行(详见F02 quick_session态)
    - Main Panel 已打开(无论当前在哪个页) → quiz在Main Panel对应学习项的Quiz tab进行(自动切到学习页+Quiz tab)
    - 通过后进入下一阶段并更新学习计划;不通过则询问用户是否进入下一阶段,并将薄弱点加入后续学习计划
  - 用户答"还没，大概还需要x分钟" → Claude延长当前阶段x分钟
  - 用户自定义回复 → 进入quick_session详细沟通
  - **自动忽略**:Mini Dock `message` 态保持 3 分钟;用户未回复时 App 将 question 标记为 `dismissed`,Mini Dock 回到 `idle`
- **办公模式**: 按项目计划触发:
  - 项目计划中某小阶段预计时长达到时,Claude主动询问"这个小阶段完成了吗?"
  - 选项:"完成了" / "还没，大概还需要x分钟"(x由Claude根据计划和用户拖延倾向估算,详见F11) / "其他回答"
  - 用户答"完成了" → Claude记录进度,标记小阶段完成
  - 用户答"还没，大概还需要x分钟" → Claude将计划往后推x分钟
  - 用户自定义回复 → 进入quick_session详细沟通
  - **自动忽略**:Mini Dock `message` 态保持 3 分钟;用户未回复时 App 将 question 标记为 `dismissed`,Mini Dock 回到 `idle`

**与日常对话的区别**:
- 日常对话回复也使用Mini Dock message态展示,但来自用户主动在日常对话框发送消息
- Pending Question来自Claude主动触发(触发条件见上文)
- 进度提醒也显示"忽略"按钮,与其他message态展示逻辑一致

**能力点**:
- Claude写入session的`## Pending Question`(fenced yaml,含options可选)
- chokidar检测变化 → Mini Dock进入message态(展示逻辑见F02)
- question状态管理:
  - Claude 负责生成 `active` question;写新 question 前先把旧 `active` question 标记为 `superseded`
  - App 负责用户交互状态:用户回复 → `answered`;用户点击忽略或 3 分钟未回复 → `dismissed`
  - P0 不做超时重问;被 `dismissed` 的 question 不再自动追问,等待下一次阶段计时或用户主动激活
- Pending Question展示规则:
  - 当前活跃对话(Main Panel或quick_session)=归属session → 直接在对话流显示
  - 否则 → Mini Dock message态通知
- **阶段计时协议**:
  - learning item / task frontmatter 含 `active_stage_id` / `stage_started_at` / `estimated_minutes` / `timer_state`
  - `timer_state` 取值:`idle` / `running` / `completed`
  - item/task 进入 doing 且已存在 `active_stage_id` 时,无论入口来自 Mini Dock 拖拽、Main Panel 选择、P15 创建为 doing 或新 session 创建,App 都补齐/启动计时:写入 `stage_started_at` 并置 `timer_state=running`
  - Claude 首轮写入学习计划/阶段分析完成后,App 自动选择第一个未完成阶段,写入 `active_stage_id` / `estimated_minutes` / `stage_started_at=<当前时间>` / `timer_state=running`
  - 用户切换到其他 item/task 不停止原阶段计时;关闭免打扰不影响计时,但免打扰期间不弹提醒
  - 用户选择"还没,大概还需要x分钟"后,App 更新 `estimated_minutes` 或追加延长记录,并重置 `stage_started_at`
  - 用户完成阶段后,Claude 更新下一阶段,App 将新阶段写入 `active_stage_id` 并重新开始计时
  - item/task 进入 `done` 或 `archived` 时,App 写入 `timer_state=completed`,停止该条目的阶段提醒
  - 学习计划章节和办公阶段分析中的小目标都必须带阶段 id 与时间估算,否则不触发 F10 阶段提醒

**验收标准**:
- [ ] 免打扰开启状态下,不触发任何主动提醒
- [ ] 日常模式下不触发主动提醒
- [ ] 学习模式:阶段预计时长达到时,Claude写入Pending Question,选项:"学完了"/"还没，大概还需要x分钟"(x由Claude估算)/"其他回答"
- [ ] 学习模式:用户答"学完了"→Claude进行闪卡quiz,quiz位置:Main Panel未打开则在Mini Dock `quick_session` 闪卡模式进行,Main Panel已打开则自动切到对应学习页的Quiz tab
- [ ] 学习模式:quiz通过后更新学习计划进入下一阶段
- [ ] 学习模式:quiz不通过→Claude询问用户是否进入下一阶段,并将薄弱点加入后续学习计划
- [ ] 学习模式:用户答"还没，大概还需要x分钟"→Claude延长当前阶段x分钟(Claude估算值)
- [ ] 办公模式:小阶段预计时长达到时,Claude写入Pending Question,选项:"完成了"/"还没，大概还需要x分钟"(x由Claude估算)/"其他回答"
- [ ] 办公模式:用户答"完成了"→Claude记录进度,标记小阶段完成
- [ ] 办公模式:用户答"还没，大概还需要x分钟"→Claude将计划往后推x分钟(Claude估算值)
- [ ] 用户点击自定义回复 → Mini Dock进入quick_session态,输入框聚焦
- [ ] 进度提醒的Pending Question显示"忽略"按钮,点击后回到 `idle` 态
- [ ] Claude写Pending Question后1秒内Mini Dock进入message态(若当前对话未直接承接)
- [ ] Mini Dock `message` 态保持 3 分钟;用户未回复时 App 将 question 标记为 `dismissed`,Mini Dock 回到 `idle`
- [ ] 用户回复后,App 将 question status 更新为 `answered`
- [ ] 新 question 来时旧 question 被 Claude 标记为 `superseded`
- [ ] Pending Question只在归属session是当前活跃对话时才在该对话流显示
- [ ] App 负责写入 answered/dismissed;Claude 负责写入 active/superseded
- [ ] item/task frontmatter 中的 `active_stage_id` / `stage_started_at` / `estimated_minutes` / `timer_state` 可驱动阶段提醒
- [ ] item/task 通过 Mini Dock、Main Panel、P15 doing 创建或新 session 进入 doing 后,若已存在 `active_stage_id`,App 会启动/补齐阶段计时
- [ ] Claude 首轮写入学习计划/阶段分析完成后,App 自动启动第一个未完成阶段计时
- [ ] item/task 进入 `done` 或 `archived` 后,App 写入 `timer_state=completed`,不再触发阶段提醒
- [ ] 学习章节和办公小目标缺少阶段 id 或时间估算时,不触发阶段提醒

**不做**:系统级通知 / 提醒等级超过 nudge/question

---

### F11 用户拖延档案

**描述**:Claude自动维护的用户拖延倾向档案,存放于`<workspace>/profile/ai_user_preference.md`,用于F10主动提醒时估算"还需要x分钟"。

**档案内容**:
- **拖延倾向**: 根据用户每次学习/办公任务的拖延情况总结(如:经常拖延15-30分钟、偶尔准时等)

**触发整理条件**:
- 当 Mini Dock 处于**闲置状态**(`idle` 态 + 用户 ≥ 5 分钟无任何交互 + 无后台 Claude 任务在执行)时,检查以下条件,全部满足则触发整理:
  1. **时间**:距离上一次触发整理 ≥ 12 小时
  2. **询问**:在此期间内,累计出现 ≥ 3 次 Claude 主动询问"(学习/工作)阶段完成"的 Pending Question(含 answered / dismissed / superseded 状态)
  3. **锁**:当前没有其他自动触发机制正在执行(避免与其他后台任务竞争)
- 只分析学习/办公 session 中的拖延行为,日常 session 不分析
- 如果没有新对话内容(自上次整理后无新增对话) → 不触发整理

**能力点**:
- 档案文件:`profile/ai_user_preference.md`(Markdown格式)
- 自动整理:满足闲置条件(1)(2)(3)时触发,分析学习/办公 session 中的拖延行为更新档案
- 档案应用:F10主动提醒时根据拖延倾向估算更准确的"还需要x分钟"

**验收标准**:
- [ ] 档案文件存放在`<workspace>/profile/ai_user_preference.md`
- [ ] Mini Dock处于idle态且用户≥5分钟无交互且无后台任务时,若同时满足"距离上次整理≥12h""期间累计≥3次阶段完成询问""无其他自动触发在跑",Claude触发档案整理
- [ ] session含`last_profile_update_at`字段,整理时只处理该时间之后的对话内容
- [ ] 只分析学习/办公session中的拖延行为,日常session不分析
- [ ] 档案只包含拖延倾向
- [ ] F10主动提醒的"还需要x分钟"基于计划进度和拖延倾向综合估算

---

### F12 进入学习/办公模式

**描述**:用户点击Mini Dock学习/办公入口时的流程,通过拖拽任务卡到Mini Dock区域附着已有 session;拖拽只负责切换模式和改变卡片状态,不创建 session,不注入消息。

**流程**:
1. 用户点击Mini Dock学习/办公入口
2. Mini Dock进入`drag_wait`态,显示提示文字("要开启哪个学习/任务?")和拖拽接收框
3. App自动打开对应看板(学习看板/任务看板)
4. 用户将看板内的任务卡拖到Mini Dock区域
5. App查看该任务的最近活跃session(latest_active_session_id)
6. 若该任务为 todo 状态 → App 将 item/task 状态改为 doing,同步 BOARD.md 和 Main Panel
7. 有活跃session(含P15刚创建的) → 附着/恢复session上下文;无活跃session → 不创建 session,Mini Dock 保持等待态并提示用户放大到 Main Panel 新建会话
8. 有活跃 session 时,Mini Dock进入`quick_session`态

**能力点**:
- Mini Dock学习/办公入口点击 → Mini Dock进入drag_wait态显示提示文字和拖拽接收框 + 自动打开对应看板
- 拖拽目标区域:Mini Dock悬浮球区域
- 拖拽光效:卡片拖入Mini Dock区域时显示光效反馈
- 看板自动打开:学习入口→学习看板,办公入口→任务看板
- 任务卡拖拽:看板内item/task卡片支持拖拽操作
- 释放处理:
  - 获取item_id或task_id
  - todo状态卡片拖拽后自动变为doing状态
  - 查看latest_active_session_id
  - 有活跃session(含P15刚创建的) → 附着/恢复session上下文,不注入新消息
  - 无活跃session → 不创建 session,不注入消息;Mini Dock 提示用户放大到 Main Panel 新建会话
  - 有活跃 session 时 Mini Dock进入quick_session态
  - 保持Mini Dock状态,不自动打开Main Panel

**验收标准**:
- [ ] 点击学习/办公入口,Mini Dock进入drag_wait态显示提示文字和拖拽接收框,同时对应看板自动打开
- [ ] doing状态的item/task拖拽到Mini Dock后附着/恢复已有session上下文,不注入新消息
- [ ] todo状态的item/task拖拽后卡片状态变为doing;若有活跃session则附着/恢复上下文,若无则不创建session并提示进入Main Panel新建
- [ ] 有活跃session时拖拽释放后Mini Dock进入quick_session态;无活跃session时不自动打开Main Panel
- [ ] 卡片拖入Mini Dock区域时显示光效反馈

---

## 6. 用户流程

### U01 首次启动 / Onboarding

**触发**:首次启动 Atlas。

**主路径**:
1. App 后台自动检测 Claude CLI 路径、环境和可用模型(不阻塞 UI)
2. App 检测无 `onboarding_completed`,打开设置窗口(P01),进入 `个性化` 界面
3. 用户填写**必填项**:AI 对话风格(**必填**)、平均每日学习/办公时长(**必填**)
4. 用户填写**选填项**:昵称、职业、输出语言、学习偏好、用户详情(兴趣/价值观/偏好)、今日状态选项
5. 用户点"完成初始化"
6. App 保存个性化配置到 `<workspace>/profile/user.md`,写入 `onboarding_completed=true`
7. 引导态关闭,Mini Dock 出现在桌面右上方,不贴边,显示 `idle` 态

**异常**:用户未填完必填项就关闭/退出应用 → 下次启动仍进入 `个性化` 界面
**异常**:Claude 自动配置失败 → 不阻塞 Onboarding,后续在设置窗口 `配置` 页面处理

---

### U02 加文件到工作台

**触发 A**:Main Panel 已打开 → 直接切到文件页。
**触发 B**:Main Panel 未打开 → 在 Mini Dock 点击"文件"图标。

**主路径(触发 B)**:
1. 点击 Mini Dock"文件"
2. Mini Dock 内展示轻量文件入口,包含最近打开文件图标(最多 5 个,不含文件夹) + 添加按钮
3. 大量管理 → 点"前往 Main Panel"进入文件页
4. 用户将文件 / 文件夹直接拖入文件抽屉,或点击"添加文件" / "添加文件夹"打开系统选择器
5. 拖入或选中后,该路径出现在文件入口列表
6. App 写入 `files/INDEX.md`,**只记录路径,不复制原文件**
7. 用户操作:双击文件打开(`shell.openPath` + 写回 `last_opened_at`) / 单击文件夹检测并展示其下内容 / 右键加入对话上下文 / 右键移除
8. 用户点"整理" → 选择整理方式 → app 调 Claude → 整理结果持久化并分组显示

**异常**:文件不可达(启动时检测) → 弹窗"文件已不可达,从工作台移除?";用户选择不移除则暂保留,下次启动再次提示

---

### U02a Mini Dock 日常对话

**触发**:用户在 Mini Dock idle 态底部日常对话框输入内容并发送。

**主路径**:
1. App 新建一条日常 session(不绑定 item/task,不进入学习/办公看板)
2. 用户输入内容作为该日常 session 的第一条用户消息
3. Mini Dock 进入 `thinking` 态,显示形象 IP 动画和停止按钮
4. Claude 回复完成后,Mini Dock 进入 `message` 态展示回复(带选项显示选项,不带选项显示"其他回答"+ "忽略"按钮)
5. Mini Dock 不自动打开 Main Panel
6. 用户点击选项 → 直接把选项 value 发送给 Claude,Mini Dock 进入 `thinking` 态;Claude 回复后回到 `message` 态
7. 用户点击"其他回答" → Mini Dock 进入 `quick_session` 态,用户输入后再发送
8. 用户点击"忽略" → 回到 `idle` 态
9. 用户点击放大按钮 → 打开 Main Panel 的 `日常` 页,并定位到该日常 session

**异常**:用户点击 thinking 态停止按钮 → Claude 停止执行,Mini Dock 回到 `idle` 态

---

### U03 学习模式完整闭环

**触发 A**(从 Mini Dock 学习入口):
1. 用户点 Mini Dock`学习`
2. Mini Dock 进入 `drag_wait` 态,显示提示文字"要开启哪个学习?"和拖拽接收框;App 自动打开学习看板独立窗口
3. 用户将学习看板内的 item 卡拖到 Mini Dock 区域
4. todo 状态卡片拖拽后自动变为 doing 状态
5. App 查看该 item 的 `latest_active_session_id`:
   - **有活跃 session(含 P15 刚创建的)** → 附着/恢复 session 上下文,不注入新消息
   - **无任何活跃 session** → 不创建 session;Mini Dock 显示等待态,提示用户放大到 Main Panel 新建会话
6. 有活跃 session 时,Mini Dock 进入 `quick_session` 态,界面只显示对话内容;无活跃 session 时保持等待态
7. 用户通过 Mini Dock 放大按钮 → 打开 Main Panel 学习页,查看完整 5 tab(对话/学习详情/学习计划/Quiz/复盘)
8. 后续步骤同触发 B

**触发 B**(从学习看板新建):
1. 用户点 Mini Dock`学习看板` → P14a 学习看板独立窗口打开
2. 用户点"新建学习项" → P15 学习创建窗口弹出
3. 用户填学习内容(必填) + 优先级(必填) + 学习资料(选填) + 状态(todo/doing,默认 todo),点"创建"
4. App 事务性完成 6 步:BOARD.md append → 创建 `learning/<id>.md`(含 priority 和所选状态) → 创建 session 文件(含 `item_id` + `## Context`) → sessions/INDEX.md append → 新条目出现在所选状态对应分组(todo→待开始,doing→进行中) → 注入 `trigger=create` 消息
5. P15 关闭,用户回到学习看板窗口,新学习卡出现在看板上;不自动进入 Main Panel
6. 用户将新学习卡拖到 Mini Dock 区域 → todo 状态卡片变为 doing → App 附着到该学习项最近一次 session
7. 若卡片仍在 `generating`,Mini Dock 附着到当前正在运行的 session 并显示"生成中";若卡片已 `ready`,展示已生成内容并允许用户继续推进;不重复注入 `trigger=create`
8. 用户通过 Mini Dock 放大按钮进入 Main Panel 学习页,切到`学习计划` tab 看完整计划;在`对话` tab 推进
9. 用户告知"学完一章" → Claude 抽查(≤50 字,符合 socratic.md) → 反馈
10. 重复 8-9
11. 全章节完成 → Claude 出 Quiz → 用户在`Quiz` tab 以闪卡形式答题(左右滑动浏览,可按掌握程度筛选) → Claude 批改
12. 用户点头部**完成**按钮 → learning item status=`done`,写入 `review_round=0` 和 `next_review_date=<今天>`,看板和左侧列表同步移至"已完成",并提示开始第一次复盘
13. 第一次复盘完成后 → 薄弱点写入 `weak-topics.md` → 学习偏好调整写入 `profile/preferences.md` → 更新条目 frontmatter 为 `review_round=1` + `next_review_date=<3天后>` → 对话流出"已写入记忆"chip
14. 后续可手动归档

**触发 C**(Main Panel 学习页空状态新建):空状态点"新建学习"按钮触发 P15;创建后仍回到 Main Panel 学习页,选中新学习项并切到`对话` tab

**异常**:WebSearch 空 / WebFetch 失败 → Claude 提示换源;长时间无响应 → 显示重试入口

---

### U04 办公模式

**触发 A**(从 Mini Dock 办公入口):
1. 用户点 Mini Dock`办公`
2. Mini Dock 进入 `drag_wait` 态,显示提示文字"要开启哪个任务?"和拖拽接收框;App 自动打开任务看板独立窗口
3. 用户将任务看板内的 task 卡拖到 Mini Dock 区域
4. todo 状态卡片拖拽后自动变为 doing 状态
5. App 查看该 task 的 `latest_active_session_id`:
   - **有活跃 session(含 P15 刚创建的)** → 附着/恢复 session 上下文,不注入新消息
   - **无任何活跃 session** → 不创建 session;Mini Dock 显示等待态,提示用户放大到 Main Panel 新建会话
6. 有活跃 session 时,Mini Dock 进入 `quick_session` 态;无活跃 session 时保持等待态
7. 用户通过 Mini Dock 放大按钮 → 打开 Main Panel 办公页,查看 P0 3 tab(对话/任务详情/阶段分析)

**触发 B**(从工作看板新建):
1. 用户点 Mini Dock`办公看板` → P14b 工作看板独立窗口打开
2. 用户点"新建任务" → P15 办公创建窗口弹出
3. 用户填任务目标(必填) + 优先级(必填) + 工作目录(必填,文件夹选择器) + 任务内容(选填) + 状态(todo/doing,默认 todo),点"创建"
4. App 事务性完成 6 步:BOARD.md append → 创建 `tasks/<id>.md`(含 priority + work_dir + 所选状态) → 创建 session 文件(含 `task_id` + `## Context`) → sessions/INDEX.md append → 新任务出现在所选状态对应分组(todo→待开始,doing→进行中) → 注入 `trigger=create` 消息
5. P15 关闭,用户回到工作看板窗口,新任务卡出现在看板上;不自动进入 Main Panel
6. 用户将新任务卡拖到 Mini Dock 区域 → todo 状态卡片变为 doing → App 附着到该任务最近一次 session
7. 若卡片仍在 `generating`,Mini Dock 附着到当前正在运行的 session 并显示"生成中";若卡片已 `ready`,展示已生成内容并允许用户继续推进;不重复注入 `trigger=create`
8. 用户通过 Mini Dock 放大按钮进入 Main Panel 办公页,切到`任务详情` / `阶段分析` tab 查看 Claude 生成的细节
9. 用户回`对话` tab 说"我开始第 1 个小目标了"
10. Claude 提醒 next_action,推进中持续更新阶段分析(勾选完成的小目标 / 更新进展 / 识别风险)
11. 用户做完后告知 + 粘贴产出 → Claude 反馈,更新 `## Notes` / `## AI Summary`
12. 重复 9-11 直到所有小目标完成
13. 用户在工作看板拖 task 到`已完成` 或在头部点"完成" → task status=`done`
14. 后续可手动归档

**触发 C**(Main Panel 办公页空状态新建):空状态点"新建任务"按钮触发 P15;创建后仍回到 Main Panel 办公页,选中新任务并切到`对话` tab

**已有任务推进路径**(从 Mini Dock`办公`入口续接成功后切到 Main Panel,或从办公页左侧列表选已有 task):
1. 选中已有任务 → UI 切到该任务的`对话` tab
2. 默认载入最近活跃的一条 session;多 session 时通过输入框上方 `1` / `2` / `3` 编号按钮切换(输入框内容按 session 隔离保留)
3. 后续同触发 B 步骤 10-14

**异常**:用户切走任务但从未发消息 → **不创建新 session**(避免脏数据)

---

### U05 Mini Dock AI 提问 → 选项回复

**触发**:Main Panel 未打开或当前不在 question 归属 session,Claude 写了 Pending Question(免打扰开启时不触发)。

**主路径**:
1. chokidar 检测 session 变化
2. App 解析 Pending Question,Mini Dock 进入 `message` 态(若当前免打扰已开启则跳过)
3. Pending Question 带可选项 → message 态显示 AI 文本 + 选项回复 + "忽略"按钮
4. Pending Question 为进度提醒 → message 态显示 AI 文本 + 选项回复 + "忽略"按钮
5. 用户点选项回复,例如"学完了,抽查我"
6. App 把该选项 value 作为用户消息发给 Claude,旧 question status=`answered`
7. Mini Dock 不进入 `quick_session` 态;Claude 进入处理阶段时显示 `thinking` 态
8. Claude 回复结束后:
   - **若 session 出现新 active Pending Question** → Mini Dock 再次进入 `message` 态
   - **若无新** → Mini Dock 回到 `idle` 态

**异常**:点"忽略" → status=`dismissed`,回到 `idle`;新 question 来时旧 question 被标记为 `superseded`;用户 3 分钟未回应 → App 自动写入 `dismissed`,Mini Dock 回到 `idle`

---

### U06 Mini Dock AI 提问 → 其他回答

**触发**:同 U05,用户点"其他回答"。

**主路径**:
1. Mini Dock 放大进入 `quick_session` 态,自动切到该 question 归属的 session
2. Pending Question 文本以助手消息身份出现在 quick_session 对话流末尾
3. 输入框自动聚焦(输入框内容按 session 隔离保留)
4. 用户输入并发送
5. 用户消息提交给 Claude;Claude 进入处理阶段时 Mini Dock 进入 `thinking` 态
6. Claude 回复后,若无新 Pending Question,Mini Dock 可回到 `idle` 态或继续在 quick_session 对话

---

### U07 跨 session 续接

**触发**:用户启动 Atlas 非首次,通过 Mini Dock 学习/办公入口续接。

**主路径**(通过 Mini Dock 学习/办公入口):
1. App 启动,Mini Dock 进入 `idle` 态(日常模式)
2. 用户点 Mini Dock`学习` / `办公`
3. Mini Dock 进入 `drag_wait` 态,App 自动打开对应看板
4. 用户将看板内的任务卡拖到 Mini Dock 区域
5. App 查看该 item/task 的 `latest_active_session_id`:
   - **有活跃 session(含 P15 刚创建的)** → 附着/恢复上下文,不注入新消息
   - **无任何活跃 session** → 不创建 session,Mini Dock 保持等待态并提示用户放大到 Main Panel 新建会话
6. 有活跃 session 时 Mini Dock 进入 `quick_session` 态,用户可继续轻量推进;无活跃 session 时用户通过放大按钮进入 Main Panel
7. 用户通过放大按钮 → 进入 Main Panel 学习页/办公页

**异常**:对应看板为空 → 看板显示空状态 + "新建学习/任务"按钮,用户通过 P15 创建卡片;若卡片已有 active session 可拖拽续接,若无则进入 Main Panel 新建会话

---

## 7. 页面清单

### P01 统一设置窗口 - 引导态

- **入口**:首次启动自动弹出
- **布局**:独立窗口 640×560,直接进入 `个性化` 界面
- **关键元素**:
  - **必填项**:AI 对话风格 / 平均每日学习/办公时长
  - **选填项**:昵称 / 职业 / 输出语言 / 学习偏好 / 用户详情(兴趣/价值观/偏好) / 今日状态选项(预设:悠闲/放松/小忙/累了/快寄了,可自定义)
  - 底部"完成初始化"
- **后台默认配置**:自动检测 Claude CLI 路径、Claude 环境和可用模型;成功后写入默认配置,失败后在设置 `配置` 页面提示
- **状态**:编辑中 / 必填项未完成(完成初始化灰显) / 保存中 / 保存成功 / 保存失败

### P02 Mini Dock

- **入口**:启动后常驻
- **布局**:默认位于桌面右上方,不贴边;idle/message/drag_wait/thinking/muted 态为 220×260,quick_session 态为 380×500;窗口大小固定,不可拖拽改尺寸
- **模式**(互斥,与状态平行):日常模式(默认)/学习模式/办公模式;日常模式不是入口,学习/办公都关闭时自动回到日常模式;模式与状态独立,任何模式下都可能显示任何状态
- **持久化UI**(所有状态都显示):当前模式图标(日常/学习/办公)、放大按钮、今日状态、免打扰开关
- **状态/变体**:
  - **idle**:6 个入口图标(文件/学习/办公/学习看板/办公看板/设置,智能手表式上下翻页浏览) + 日常对话框(仅日常模式) + 持久化UI
  - **drag_wait**:提示文字(要开启哪个学习/任务?) + 与看板任务卡等宽的拖拽接收框 + 持久化UI
  - **message**:AI 文本 + 选项回复(如有) + "其他回答"按钮 + "忽略"按钮 + 持久化UI
  - **quick_session**(380×500):含两种显示模式——对话模式(`dialogue`:对话流+输入框+持久化UI)和闪卡模式(`flashcard`:持久化UI+闪卡卡片,用于 F10 quiz 问答)
  - **thinking**:形象 IP 动画 + 停止按钮 + 持久化UI
  - **muted**:形象 IP 动画(开启免打扰后 3 分钟无操作进入) + 持久化UI
- **边界**:复杂背景下文字必须可读;免打扰开启时 F10 主动提醒不触发

### P03 Main Panel - 容器

- **入口**:Mini Dock 放大按钮
- **布局**:屏宽 **40%(min 600,max 1200)** × 屏高 80%,默认在屏幕右侧但不贴边,上下居中,可拖动到任意位置;顶栏 48 / 主区
- **贴边 / 折叠**:
  - 拖到右侧边缘 → 进入贴边态
  - 未锁定时,贴边态鼠标离开窗口 1 秒后进入折叠态:Main Panel 主体滑出屏幕外,保留约 16px 宽折叠条贴右边缘
  - 鼠标移动到折叠条或右边缘触发区域(折叠条左右各扩展约 8px) → 展开 Main Panel
  - 锁定开启后,贴边态不自动隐藏
- **关键元素**:
  - 顶栏持久化UI:免打扰(开/关) / 当前模式(日常/学习/办公) / 今日状态 / 缩小按钮 / `日常` `文件` `学习` `办公` 页面切换按钮 / 锁定按钮
  - 折叠条中部:日常/学习/办公模式 / 文件入口 / 学习看板入口 / 工作看板入口
- **边界**:只支持右侧贴边;最小 600×600;切页时各 active item 和对话输入状态保留

### P04 Main Panel - 日常页

- **入口**:顶栏切到`日常`;Mini Dock 日常对话 message 态点击放大按钮
- **布局**:左侧日常会话列表;右侧普通对话区
- **关键元素**:
  - 新建日常对话按钮
  - 日常会话列表:标题 / 更新时间
  - 当前对话流
  - 输入框(内容按 session 隔离保留)
- **状态**:无日常会话空状态 / 已有会话列表 / 对话流加载 / 输入中 / 生成中
- **边界**:不展示学习详情、学习计划、Quiz、复盘、任务详情、阶段分析、审查;不触发 P15;日常 session 不进入学习/办公看板

### P05 Main Panel - 文件页

- **入口**:顶栏切到`文件`
- **布局**:VSCode 风格树形文件入口列表
- **关键元素**:最近打开文件图标栏(位于文件抽屉上方,仅文件不含文件夹) / "添加文件" / "添加文件夹" / 拖入文件或文件夹区域 / "整理 ▾" / 面包屑路径栏 / 文件入口列表 / 右键菜单(打开/在资源管理器中显示/移除)
- **状态**:空 / 拖放高亮 / 文件夹内容检测中 / 文件不可达(启动时检测,弹窗提示"文件已不可达,从工作台移除?") / 整理结果应用中

### P06 Main Panel - 学习页

- **入口**:顶栏切到`学习`
- **布局**:左侧 240px item 列表(可隐藏);右侧主工作区(顶部 5 tab)
- **关键元素**:
  - 左侧分组:`待开始` / `进行中` / `已完成`(`archived` 默认隐藏)
  - 空状态显示"新建学习"按钮 → 触发 P15
  - 每个 item 项:标题 + 状态点 + 更新时间
  - 主区头部:当前选中 item 标题 + 状态 chip + **完成**按钮 + "在学习看板查看 →";`归档`入口只在 `done` item 上显示
  - 主区顶部 5 tab:`对话` / `学习详情` / `学习计划` / `Quiz` / `复盘`
  - **多 session 切换**:对话 tab 内,**输入框上方 `1` / `2` / `3` 编号按钮**(同一 item 下有多 session 时显示),末尾带 `+` 新会话按钮
  - **复盘轮次颜色标识**:"已完成"列表中卡片显示颜色+"复盘x"文字(复盘0次半透明灰/第1次绿/第2次蓝/第3次及以上橙/已过建议日期未复盘红)
  - 输入框内容按 session 隔离保留
- **状态**:无 item 空 / 已有 item 列表 / tab 间切换不丢失输入 / 多 session 切换

### P07 Main Panel - 办公页

- **入口**:顶栏切到`办公`
- **布局**:左侧 260px task 列表(可手动隐藏 / 窗口宽 < 700px 自动隐藏 → 变浮动按钮);右侧主工作区(P0 顶部 3 tab)
- **关键元素**:
  - 左侧分组:`待开始` / `进行中` / `已完成`(`archived` 默认隐藏)
  - 空状态显示"新建任务"按钮 → 触发 P15
  - task 项(精简):标题 + 状态点
  - 任务区折叠/展开按钮(隐藏时变浮动按钮,hover 显示任务列表浮层)
  - 主区头部:当前 task 标题 + 状态 chip + **完成**按钮 + work_dir(可点击 `shell.openPath`) + "在工作看板查看 →";`归档`入口只在 `done` task 上显示
  - 主区顶部 P0 3 tab:`对话` / `任务详情` / `阶段分析`;`审查` tab 降为 P1
  - **多 session 切换**:对话 tab 内,**输入框上方 `1` / `2` / `3` 编号按钮**(同一 task 下有多 session 时显示),末尾带 `+` 新会话按钮
  - 输入框内容按 session 隔离保留
- **状态**:无 task 空 / 已有 task 列表 / 任务区显示/隐藏 / 浮动按钮 hover 浮层 / 多 session 切换

### P07a 条目详情弹窗

- **入口**:**只从学习看板 / 工作看板上点击条目卡触发**(不在 Main Panel 内打开)
- **布局**:居中相对屏幕,默认 600×500,支持滚动
- **关键元素**:
  - 标题 + 状态 chip
  - 顶部 2 tab:
    - 学习版:`学习详情` / `学习计划`
    - 办公版:`任务详情` / `阶段分析`
  - 关闭按钮
  - **不承载聊天**;若要聊天 → 关闭弹窗,再到 Main Panel 的学习页或办公页选择对应条目
- **状态**:加载 / 空段折叠 / 弹窗打开/关闭

### P08 文件整理方式选择弹窗

- **入口**:文件页"整理"按钮
- **布局**:居中弹窗 400×360
- **关键元素**:系统内置(按文件类型 / 按业务分类) + 用户自定义列表 + "管理整理方式 →"链接 + "取消"
- **状态**:loading / 完成自动关闭 / 失败重试

### P09 设置窗口

- **入口**:Mini Dock idle 设置图标
- **布局**:与 P01 复用同一窗口壳;独立窗口 640×560,左侧或顶部切换 `个性化` / `配置`
- **个性化关键元素**:
  - **必填项**:AI 对话风格(**必填**) / 平均每日学习/办公时长(**必填**)
  - **选填项**:昵称 / 职业 / 输出语言 / 学习偏好 / 用户详情(兴趣/价值观/偏好) / 今日状态选项
- **配置关键元素**:
  - 项目 workspace 路径,默认 `<项目工作目录>/default-workspace`
  - workspace 管理入口
  - Claude CLI 路径
  - Claude 环境设置
  - Claude 自定义变量
  - Claude 模型选择
  - Claude 自动检测 / 重新检测按钮;自动配置失败时显示明确的待配置项和手动设置入口
- **状态**:自动检测中 / 已配置 / 待手动配置 / 编辑中 / 保存中 / 保存成功 / 保存失败

### P10 Mini Dock 文件入口

- **入口**:点击 Mini Dock"文件"图标 / 折叠条文件入口
- **布局**:作为 Mini Dock 内的轻量文件入口,优先展示最近文件和"前往 Main Panel 文件页"
- **关键元素**:最近打开文件图标(最多 5,不含文件夹) / 添加文件 / 添加文件夹 / 前往 Main Panel
- **状态**:默认 / 空 / 加载

### P11 Mini Dock quick_session 态

- **入口**:拖拽任务卡到 Mini Dock 释放成功;message 态点"其他回答";日常对话回复后的继续对话入口;F10 quiz 触发
- **布局**:由 Mini Dock 从 220×260 放大至 380×500;窗口大小固定
- **关键元素**:
  - **对话模式**(`dialogue`):轻量承接 Pending Question 后续 / 续接最近 session / 日常短对话;不展示学习详情、学习计划、Quiz、复盘、任务详情、阶段分析、审查
  - **闪卡模式**(`flashcard`):持久化UI + 闪卡卡片;卡片左右滑动浏览,属性:掌握程度(熟练<绿>/了解<黄>/不懂<红>)/问题/用户回答区/正确答案;底部"下一张"/"标记掌握"按钮;数据从对应 learning item 的 `## Flashcards` 段读取
  - 用户发送内容后,Claude 进入处理阶段时 Mini Dock 进入 `thinking` 态
  - Claude 回复完成后的状态按 F02 状态转换逻辑决定
  - 输入框内容按 session 隔离保留
- **状态**:续接中 / 闪卡答题中 / 简短对话中 / 发送后退回 `idle`

### P11a Mini Dock drag_wait 态

- **入口**:点击 Mini Dock`学习` / `办公` 入口
- **布局**:220×260 紧凑界面
- **关键元素**:
  - 提示文字:学习模式"要开启哪个学习?",办公模式"要开启哪个任务?"
  - 下方显示与看板任务卡等宽的拖拽接收框
  - 同时 App 自动打开对应看板(学习看板/任务看板)
  - 持久化UI(当前模式图标/放大按钮/今日状态/免打扰开关)仍显示
  - 用户拖入任务卡释放 → todo 改 doing;有活跃 session 时进入 quick_session 态,无活跃 session 时保持等待并提示放大到 Main Panel 新建会话
  - 用户取消或再次点击当前模式入口 → 回到日常模式 idle 态
- **状态**:等待拖拽 / 拖拽中

### P12 整理规则管理弹窗

- **入口**:P08 中"管理整理方式 →"
- **布局**:居中弹窗 560×500,支持滚动
- **关键元素**:系统内置(只读) + 用户自定义(name + prompt + 编辑/删除) + "新增整理方式" + "保存" / "取消"
- **持久化**:写入 `profile/preferences.md` 的 `file_organize_rules`

### P14a 学习看板独立窗口

- **入口**:Mini Dock`学习看板` / Main Panel 学习页"在学习看板查看 →"入口 / Main Panel 折叠条学习看板入口 / F12 学习入口自动打开
- **尺寸**:独立窗口 880×640
- **布局**:顶栏 (48):标题"学习看板" / "新建学习项" / "显示已归档" toggle / 关闭;主区:三组纵向(`待开始` / `进行中` / `已完成`)
- **关键元素**:
  - 学习卡:title + 优先级(1-5) + 更新时间 + AI 状态标识;hover 浮 AI Summary
  - AI 状态:`idle` / `generating` / `needs_reply` / `ready` / `error`;`needs_reply` 时 Mini Dock 同步进入 message 态;`error` 显示重试入口
  - 拖动卡跨组改 status;同组内拖拽不触发状态变更,视觉反馈后弹回原位
  - 卡片支持拖拽到 Mini Dock 区域,拖入时显示光效反馈,释放后 todo→doing;有活跃 session 时进入 quick_session 态,无活跃 session 时不创建会话(详见F12)
  - 点击卡 → P07a(学习版)
  - "新建学习项"按钮 → P15
- **状态**:空 / 已有条目 / 拖动中 / 弹窗打开

### P14b 工作看板独立窗口

- **入口**:Mini Dock`办公看板` / Main Panel 办公页"在工作看板查看 →"入口 / Main Panel 折叠条工作看板入口 / F12 办公入口自动打开
- **尺寸 / 布局**:同 P14a(对应办公)
- **关键元素**:
  - 任务卡:title + 优先级(1-5) + 更新时间 + AI 状态标识;hover 浮 AI Summary
  - AI 状态同 P14a;`needs_reply` 时 Mini Dock 同步进入 message 态;`error` 显示重试入口
  - 拖动卡跨组改 status;同组内拖拽不触发状态变更,视觉反馈后弹回原位
  - 卡片支持拖拽到 Mini Dock 区域,拖入时显示光效反馈,释放后 todo→doing;有活跃 session 时进入 quick_session 态,无活跃 session 时不创建会话(详见F12)
  - 点击卡 → P07a(办公版)
  - "新建任务"按钮 → P15
- **状态**:同 P14a

### P15 统一创建窗口

- **入口**:看板"新建"按钮(P14a / P14b) / Main Panel 学习/办公页空状态"新建"按钮
- **布局**:居中模态对话框 480×440,标题区 + 字段区 + 按钮区
- **关键元素**:

**学习版**:
- 标题"新建学习项"
- 字段:
  - 学习内容(textarea,**必填**)
  - 优先级(1-5,**必填**,写入条目frontmatter和BOARD行)
  - 学习资料上传(文件 / 链接,选填)
  - 状态(单选,默认 todo):`todo` / `doing`(不允许创建为 done)
- "取消" / "创建"按钮

**办公版**:
- 标题"新建任务"
- 字段:
  - 任务目标(textarea,**必填**)
  - 优先级(1-5,**必填**,写入条目frontmatter和BOARD行)
  - 工作目录(文件夹选择器,**必填**,写入 task frontmatter 的 `work_dir`)
  - 任务内容(textarea,选填)
  - 状态(单选,默认 todo):`todo` / `doing`(不允许创建为 done)
- "取消" / "创建"按钮

- **状态**:编辑中 / 必填字段未填(创建按钮灰显) / 创建中(loading) / create_failed(创建失败回滚,可重试创建)

### Mini Dock 状态切换约定

| 点 | 规则 |
|---|---|
| 状态唯一性 | 同一时刻 Mini Dock 只处于一个主状态:`idle` / `message` / `drag_wait` / `quick_session` / `thinking` / `muted` |
| 模式互斥 | 日常/学习/办公三模式互斥;模式与状态独立,任何模式下都可能显示任何状态;免打扰是独立维度 |
| 持久化UI | 当前模式图标/放大按钮/今日状态/免打扰开关在所有状态下都显示 |
| thinking 入口 | 用户向 Claude 发送内容后,Claude 进入处理阶段时,Mini Dock 进入 thinking 态 |
| 日常发送 | idle 态日常对话框发送后,立即创建日常 session;Claude 进入处理阶段时进入 thinking 态 |
| 日常回复 | Claude 回复完成后 Mini Dock 进入 message 态,不自动打开 Main Panel |
| 日常放大 | 用户点击放大按钮时,Main Panel 打开到日常页并定位到当前日常 session |
| 学习/办公入口 | idle 态点击学习/办公入口 → Mini Dock 进入 drag_wait 态,同时自动打开对应看板 |
| message 超时 | Mini Dock 处于 message 态 3 分钟无回复时,App 自动按忽略处理;Pending Question 写入 dismissed,Mini Dock 回到 idle |
| quick_session 结束 | 用户关闭/取消 quick_session 后回到 `idle`;用户发送内容后进入 `thinking`,再按 Claude 回复结果进入 `message` 或 `idle` |
| 与 Main Panel 关系 | quick_session 可与 Main Panel 共享同一 session 上下文,但 Main Panel 负责完整工作区 |
| thinking 中断 | 停止按钮中断当前 Claude 执行,回到 `idle` |
| 免打扰 | 免打扰开启时,不触发任何 Pending Question → message 态转换;开启后 3 分钟无操作 → muted 态 |
| 进度提醒 | 进度提醒的 Pending Question 也显示"忽略"按钮,与其他 message 态一致 |
| 视觉 | Mini Dock 和折叠条需在复杂桌面背景下保持文字可读 |

---

## 8. MVP 范围

### 8.1 P0 必做

F01 ~ F11 的 P0 范围完整 + F12 基础进入学习/办公模式(P0)。

**特别说明**:
- F05 文件整理 P0 包含 2 内置 + 自定义规则简化 CRUD
- F06 双独立看板窗口 + P15 统一创建窗口 P0 必做(task / item 创建主入口)
- F08 / F09 暂停按钮 P1 才做
- F09 办公模式 P0 不做审查 tab / 完整最终审查 / 办公复盘(P1,办公复盘侧重代码质量/交付物而非知识掌握,需单独设计)
- F12 P0 只包含:点击学习/办公入口进入 drag_wait、自动打开对应看板、拖拽 item/task 到 Mini Dock、todo 释放后变 doing、有活跃 session 时附着/恢复并进入 quick_session、无活跃 session 时提示进入 Main Panel 新建会话

### 8.2 P1 可做

- F12 P1 仅包含续接增强:多条历史 session 选择器、session 摘要预览、`latest_active_session_id` 缺失/损坏时的修复提示、最近续接记录列表
- F09 审查 tab / 办公完整审查 / 复盘
- F08 / F09 暂停按钮 + paused 状态分组
- F05 自定义整理规则的完整 CRUD UI
- 文件加入 AI 上下文的更细颗粒控制
- 全局快捷键召唤(Ctrl+Space)
- P15 创建模板预设

### 8.3 P2 加分

- 专注模式
- 主题色 / 透明度个性化
- workspace 版本历史
- 文件预览
- 多 workspace 切换
- Mini Dock 完全自动隐藏 / Tray 化
- Mini Dock 折叠条自定义入口

### 8.4 范围紧张时降级顺序

1. 办公模式审查 / 完整复盘
2. F05 自定义整理规则编辑/新增 UI
3. F08 / F09 暂停按钮
4. 文件加入 AI 上下文的细控
5. 全局快捷键
6. 跨 session 续接的对话(Mini Dock idle 退化为只显示统计)

---

## 9. Demo 剧本

**主线场景**:大学生用 Atlas 复习"哈希冲突处理"。

**录制前预热**:先跑 1-2 次预热 session,profile 有真实数据。

**3 分钟分镜**(6 步):

1. [0:00-0:15] 桌面右上方出现 Mini Dock,idle 态如智能手表界面,可上下翻页浏览 6 个入口图标(文件/学习/办公/学习看板/办公看板/设置),同时展示今日状态和日常对话框
2. [0:15-0:30] 点击 Mini Dock`学习` → Mini Dock 进入 `drag_wait` 态,显示提示文字和拖拽接收框,学习看板自动打开;看板为空时用户点击"新建学习项"打开 P15
3. [0:30-1:10] 用户填"哈希冲突处理" → 点创建;回到学习看板,新卡出现并开始生成;用户把新卡拖进 Mini Dock 只将卡片改为 doing 并附着当前 session → Mini Dock 显示生成进度/结果 → WebSearch 推荐 → 用户选 → WebFetch → 写入学习计划
4. [1:10-1:50] 学第 1 章,折叠 Main Panel,Mini Dock 弹"第 1 节学完了吗?",点"学完了,抽查我"
5. [1:50-2:20] Mini Dock 进入 `message` 态提示新抽查问题,用户点"其他回答"后进入 `quick_session` 态作答(模拟答错),Claude 反馈 → 对话流末尾"已写入记忆"chip
6. [2:20-2:45] Quiz 5 题快速过,打分 + 薄弱点

**结尾旁白**:
> "AI 不只是聊天。它知道我学到哪、卡在哪、下次该提醒我什么。"

**办公模式镜头**:0:00-0:05 Mini Dock idle 中"进行中 2 个任务"自然展示,不展开。

---

## 10. 风险

1. **范围膨胀** — P0 12 个功能(含 P15 统一创建窗口)做不完风险,严格按 8.4 降级
2. **小窗提醒变成打扰** — 同 session 内最多 1 条 active message
3. **办公模式过度复杂** — P0 不做完整审查 / 复盘
4. **产品叙事变散** — 所有功能必须能回到"workspace 是 AI 大脑"主线
5. **Main Panel 40% 屏宽对小笔记本可能仍偏窄** — min 600 兜底
6. **AI 整理 token 成本** — F05 整理每次都调 Claude
7. **文件引用失效** — 用户外部移动/删除文件后,Atlas 内引用失效
8. **task work_dir 路径外部失效** — 打开时检测,提示用户更新
9. **选项回复后状态流转** — 用户点选项后不进 quick_session,Claude 处理阶段显示 thinking,新 question 再进入 message
10. **学习/办公 P15 字段差异** — 学习/办公字段不同,需明确文案区分,避免用户混淆
11. **Mini Dock 6 入口拥挤** — 6 入口采用上下翻页时要平衡可点性和视觉舒适度

技术风险见 `ARCHITECTURE.md`。

---

## 11. 当前最小成功标准

```text
用户从看板触发 P15 创建条目
  → AI 围绕单条目推进(学习:学习详情/计划/Quiz/复盘;办公:任务详情/阶段分析)
  → 状态沉淀到 BOARD 和 sessions
  → AI 在小窗中温和提醒
  → 用户快捷回复或展开大窗
  → 结果写入本地 workspace
```

只要这个闭环稳定,产品就有清晰差异化。
