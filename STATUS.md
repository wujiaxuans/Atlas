# 项目状态

> 本文件是项目的活档案,随推进持续更新。产品需求见 `PRD.md`,架构见 `ARCHITECTURE.md`。

---

## 1. 项目元信息

- **应用名**:**Atlas**
- **副标题**:桌面 AI 工作台
- **参赛**:腾讯 AI 产品竞赛
- **截止**:2026-05-06
- **平台**:Windows 桌面端
- **开发**:Solo,Claude 辅助
- **当前日期**:2026-04-27
- **剩余时间**:约 9 天

## 2. 当前阶段

**🟡 PRD + 界面设计阶段**

- [x] 产品定位与差异化叙事确定
- [x] Workspace harness 架构定型
- [x] PRD 第一版结构化
- [x] default-workspace 模板初稿
- [x] PRD 第二版迭代:学习/办公 session 二元化、应用名 Atlas
- [x] PRD 第三版迭代:Quick Session 取代 mini_view_study/work
- [x] PRD 第四版迭代:任务模型重写、看板独立窗口、Main Panel 办公页 4 tab
- [x] PRD 第五版迭代:双看板(学习+工作)、统一创建窗口、学习改 board-first(item + 多 session)、创建即生成第一条 session
- [x] PRD 第六版迭代:Mini Dock 加`看板`图标(单一)、task 加 work_dir 必填字段、F13 字段定型、parent_status 实时计算
- [x] PRD 第七版迭代:**Mini Dock 6 入口**(双看板按钮分开)、**统一 next_action ≤30 字**、F01 14→17 个 md、补"Mini Dock 学习/办公续接失败 → app 弹 P15"流程、P05/P06 加多 session 切换 UI(`1`/`2`/`3` 编号按钮)、learning frontmatter 含 latest_active_session_id 注明 app 维护、modes/daily.md 改名为 protocols/idle.md
- [ ] 用户画线框图(下面 7 张)
- [ ] 进入 Phase 0 开发

## 3. 关键决策记录

| 决策 | 选项 | 决定 | 理由 |
|---|---|---|---|
| 形态 | 三态 vs 两窗口 | **Mini Dock + Main Panel** | 信息密度分配清晰 |
| 模式数 | 三模式 vs 两模式 | **两模式** | 日常态被 Mini Dock idle 吸收 |
| 协议位置 | TS 状态机 vs Markdown 协议 | **Markdown(workspace harness)** | 评委可见、用户可改 |
| 资源推荐深度 | L1 / L2 / L3 | **L2** | demo 友好 |
| 偏好学习 | 静态 / 反馈 / 浏览器扫描 | **A+B 勾选 + 反馈** | 隐私友好 |
| 持久化 | SQLite vs Markdown | **Markdown 主,electron-store 极薄** | 评委可打开档案 |
| 学习章节 vs 看板 | 进 BOARD / 不进 | **不进 BOARD** | 避免污染任务管理 |
| Pending Question 格式 | 裸字段 / fenced yaml | **fenced yaml** | parser 稳定 |
| 学习/办公 session 模型 | 同结构 / 二元化 | **二元化** | 数据模型清晰 |
| 首条 session 创建时机 | 首次发消息 / 创建即生成 | **P15 统一创建窗口点击创建时立即创建** | 创建即对话 |
| 学习/办公完成触发 | 对话识别 / UI 按钮 | **UI 按钮**(Claude 可建议) | 状态变更责任明确 |
| Main Panel 默认行为 | 默认收回 / 默认锁定 | **默认锁定 + 40% 屏宽** | 收回让用户焦虑 |
| Main Panel 位置 | 强制贴边 / 可拖动 | **可拖动到任意位置** | 贴边可隐藏,自由常驻 |
| 文件夹展示 | 简单 entry / 树形导航 | **VSCode 风格树形 + 面包屑** | 真正可用 |
| 文件整理逻辑 | App 本地 / 全 AI | **全 AI**(2 内置 + 自定义) | 无并行逻辑 |
| 学习页 / 办公页主区 | 上下分栏 / tab 切换 | **顶部 tab** | 窄宽下分栏不可用 |
| 应用名 | 待定 | **Atlas** | 简短易记 |
| 学习/办公 mini_view 形态 | 列表预览 / Quick Session | **Quick Session**(快速聊天) | 提升交互流畅度 |
| Quick Session 角色 | 浮窗版完整功能 / 快速回应 | **快速回应窗口** | 主动深度对话进 Main Panel |
| Pending Question 自定义回复 | 切 Main Panel / 切 Quick Session | **切 Quick Session** | 不打断当前主任务 |
| 建议回复后续 | 总切 Main Panel / 智能判断 | **智能判断**:有新 question 切 Quick Session,无则 Mini Dock 简短显示 | 减少不必要的窗口打开 |
| 办公任务模型 | Claude 拆解 N 任务 / 1 目标 1 任务 | **1 目标 1 任务**,Claude 在`阶段分析`段拆小目标 | 不污染 BOARD |
| 看板位置 | Main Panel 主区 / 独立窗口 | **独立窗口**(P14a + P14b 分开) | 看板与推进解耦 |
| 办公页主区 tab | 对话/审查 / 完整 4 tab | **4 tab**(对话 / 任务详情 / 阶段分析 / 审查) | 任务详情和阶段分析需常驻可见 |
| 学习页主区 tab | 4 tab / 5 tab | **5 tab**(对话 / 学习详情 / 学习计划 / Quiz / 复盘) | 与办公对称 |
| 条目详情弹窗 P07 | 主区入口 / 看板入口 | **只从看板触发** | 与 Main Panel tab 区分职责 |
| 左侧任务列表自动隐藏 | 永远显示 / 阈值隐藏 | **窗口宽 < 700px 自动隐藏成浮动按钮** | 兼顾窄屏 |
| Main Panel 默认尺寸 | 35% / 40% / 50% | **40%(min 600,max 1200)** | 兼顾各显示器 |
| **Mini Dock 入口数** | 5(单看板) / **6**(双看板) | **6**(文件/学习/办公/学习看板/办公看板/设置) | 两个看板分开,概念清晰 |
| **Mini Dock 学习/办公入口续接失败** | 只显示提示 / 触发创建窗口 | **Quick Session 起手"暂时没有" + app 1 秒内弹 P15** | 减少用户操作 |
| 统一创建窗口字段(P15) | 通用 / 学习办公差异 | **学习/办公字段不同** | 学习:学习内容必填+资料选填+状态;办公:任务目标必填+工作目录必填+任务内容选填+状态 |
| **task 必带 work_dir** | 选填 / 必填 | **必填**,P15 创建时填入 task frontmatter | 工作目录是任务的基本上下文 |
| **parent_status 存储** | session frontmatter / INDEX 实时计算 | **INDEX 实时计算,不存 frontmatter** | 写入简单,session 文件保持纯净 |
| **latest_active_session_id 维护** | app / Claude | **app**(切换 session 时写) | App 知道当前活跃,无需 Claude 介入 |
| **暂停按钮** | P0 做 / P1 做 | **P1 再做** | P0 简化:todo / doing / done / archived |
| **next_action 字数** | 20 字 / 30 字 | **≤30 字**(全文档统一) | 一致性 |
| **F01 验收 md 文件数** | 14 / 17 | **约 17**(加 learning 目录 + idle.md) | 实际数 |
| **F07 多 session 切换 UI** | 头部下拉 / 编号按钮 | **输入框上方 1/2/3 编号按钮** | 占位小,直观 |
| **modes/daily.md 命名** | 保留 / 改名 | **改名为 protocols/idle.md** | 不是用户切换的"模式" |
| **Quick Session 自动续接** | 列表选择 / 自动续接 | **自动续接**(进入学习/办公模式才触发,不会突然拉用户进对话) | 用户已主动选择模式 |

## 4. 完成情况(按功能)

| ID | 功能 | 优先级 | 状态 | 备注 |
|---|---|---|---|---|
| F01 | Workspace 引导(17 md) | P0 | ⬜ | |
| F02 | Mini Dock(6 入口)+ Quick Session × 2 + mini_view_files | P0 | ⬜ | 续接失败弹 P15 |
| F03 | Main Panel(40% 屏宽 + 锁定 + 拖动) | P0 | ⬜ | 顶栏含双看板按钮 |
| F04 | 设置窗口 | P0 | ⬜ | |
| F05 | 文件抽屉(树形 + AI 整理) | P0 | ⬜ | |
| F06 | 双看板 P14a/P14b + 统一创建窗口 P15 | P0 | ⬜ | task 创建主入口 |
| F07 | Claude 对话流(含 1/2/3 多 session 切换) | P0 | ⬜ | |
| F08 | 学习模式闭环(item + 多 session + 5 tab) | P0 | ⬜ | |
| F09 | 办公模式(单任务 + 多 session + work_dir + 4 tab) | P0 | ⬜ | |
| F10 | AI 主动提醒(superseded + 后续判断) | P0 | ⬜ | |
| F11 | 用户长期档案 | P0 | ⬜ | |
| F12 | 跨 session 续接 | P1 | ⬜ | |

## 5. 阻塞 / 待决策

- [x] ~~应用名~~ → **Atlas**
- [ ] App 图标设计
- [ ] Demo 录屏的演示场景:**预设算法复习 / 哈希冲突,但需用户最终确认**
- [ ] YouTube 在 demo 网络环境下是否稳定可达,需提前 1 次实测
- [ ] 7 张线框图

## 6. 阶段计划(草稿)

| Phase | 目标 | 核心验收 |
|---|---|---|
| 0 | 窗口骨架验证 | Mini Dock + Main Panel 透明置顶 + 拖动 + 锁定切换 |
| 1 | Workspace bootstrap + 文件抽屉(树形导航) | 首次启动 onboarding 走完;加文件 / 进文件夹 |
| 2 | 双看板独立窗口(P14a/P14b) + 条目卡 + P15 统一创建窗口 | 三组拖动 + markdown 同步 + P07 + P15 同步 5 步 |
| 3 | Claude 接入 + 大窗对话 + 工具调用卡片 | 流式 + 工具卡片 + prompt caching 命中 |
| 4 | 学习模式闭环 + 5 tab(对话/学习详情/学习计划/Quiz/复盘) | "学哈希表" demo 跑通 |
| 5 | AI 轻量提醒 + Quick Session × 2 + Pending Question 后续判断 + 续接失败弹 P15 | 自定义回复 / 建议回复后智能切 / 续接失败 1 秒内弹 P15 |
| 6 | 办公模式(单任务 + 多 session + 4 tab + 阶段分析拆小目标 + work_dir) | 工作看板新建 → Claude 写任务详情和阶段分析 |
| 7 | 文件整理(纯 AI) + UI 打磨 + 贴边隐藏 + 打包 | 干净机器装得上 + demo 可录 |

## 7. 下一步

1. 用户画 7 张线框图:
   - **Mini Dock**:6 个状态(idle / message / quick_reply / thinking / muted / view_open),idle 态展示 6 个入口图标
   - **mini_view_files**(280×360)
   - **Quick Session 学习**(360×460,含"无可续接 → P15 弹出"动画)
   - **Quick Session 办公**(360×460,同上)
   - **Main Panel 三页**(文件 / 学习 / 办公,学习页 5 tab,办公页 4 tab,主区含输入框上方 1/2/3 多 session 切换按钮)
   - **双独立看板窗口**(学习看板 P14a + 工作看板 P14b,各 880×640)
   - **P07 条目详情弹窗**(600×500,2 tab) + **P15 统一创建窗口**(480×440,学习/办公各一版)
2. 线框图确认后 → 开 `desktop-companion/` 子目录,Phase 0 起步

## 8. 风险登记

| 风险 | 等级 | 应对 |
|---|---|---|
| 范围膨胀,P0 12 功能做不完 | 高 | PRD 第 8.4 节降级顺序 |
| Workspace 模板质量不够 | 高 | Phase 4/6 跑真实场景 + 迭代 |
| 透明窗口 Windows 渲染坑 | 中 | Phase 0 先验证 |
| Mini Dock 6 入口在 220×280 拥挤 | 中 | Phase 7 调间距;必要时扩 220×320 |
| Main Panel 40% 屏宽对小笔记本偏窄 | 中 | min 600 兜底 |
| YouTube 网络不可达 | 中 | demo 录前实测 |
| AI 整理 token 成本 | 中 | demo 控频率 |
| Token 成本失控 | 中 | 必开 prompt caching |
| API key 安全 | 中 | safeStorage 三道防线 |
| 文件引用路径失效 | 低 | F05 验收已含 |
| task work_dir 路径失效 | 中 | 打开时检测,提示用户更新 |
| Demo 视频时长超 3 分钟 | 中 | 主线砍到 7-8 步 |
| Claude 不严格守 next_action ≤30 字 | 中 | UI 渲染前再做截断兜底 |
| 建议回复后切 Quick Session 的判断时延 | 中 | chokidar debounce 200ms |
| Mini Dock 续接失败弹 P15 的时延 | 中 | 1 秒内,精确定时 |
| mermaid 流程图渲染失败 | 低 | fallback 显示原文 |
| P15 事务性 8 步同步失败 | 中 | 任意一步失败回滚 |
| parent_status 实时计算性能 | 低 | N 大时需缓存 |

## 9. 变更日志

- 2026-04-25:Phase 1 PRD 初稿
- 2026-04-25:STATUS / ARCHITECTURE / PRD 三文档分立
- 2026-04-25:学习/办公 session 二元化、应用名 Atlas、Main Panel 默认锁定
- 2026-04-26:Quick Session 取代 mini_view_study/work、Pending Question 后续判断切 Quick Session、办公任务模型重写、Main Panel 办公页 4 tab、Main Panel 默认 40% 屏宽
- 2026-04-26:学习改为 board-first(learning item + 多 session)、新增学习看板、统一创建窗口、创建即生成第一条 session、续接统一改为 `latest_active_session_id`
- 2026-04-26:task 加 work_dir 必填字段、F13 字段定型、parent_status 实时计算
- 2026-04-27:**Mini Dock 6 入口**(双看板按钮分开)、统一 next_action ≤30 字、F01 14→17 个 md、补"Mini Dock 学习/办公续接失败 → app 弹 P15"流程到 F02/U03/U04、P05/P06 加多 session 切换 UI(1/2/3 编号按钮)、learning frontmatter latest_active_session_id 注明 app 维护、modes/daily.md → protocols/idle.md
