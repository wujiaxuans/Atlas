# Atlas Design Brief

> Purpose: give `huashu-design` a clear design brief. Product logic still lives in `prd.md`; this file only resolves visual direction and design priorities.

## 1. Source Of Truth

- Product behavior, state machines, feature scope: `prd.md`
- Visual style and UI atmosphere: `design.md`
- Technical architecture: `ARCHITECTURE.md`
- Current implementation status: `STATUS.md`

If `P0_FRONTEND_PLAN.md` or `PAGE.md` conflicts with `prd.md` or `design.md`, treat those conflicting parts as older references. Use `prd.md` for product logic and `design.md` for visual direction.

## 2. Product One-Liner

Atlas is a desktop-edge AI workbench that gathers the user's current projects, files, tasks, learning progress, and AI conversations into one local workspace.

It should feel less like a web dashboard and more like a small always-present AI terminal living at the edge of the desktop.

## 3. Visual Direction

Primary direction: **Terminal Ambient**

Keywords:

- late-night terminal
- calm desktop companion
- local workspace memory
- low interruption
- focused, compact, readable
- black surface, warm text, mint phosphor accent

Avoid:

- generic SaaS dashboard
- light blue/orange productivity palette
- glassmorphism as the main style
- colorful gradients
- emoji-heavy UI
- decorative charts or fake metrics
- oversized landing-page composition
- excessive cards inside cards

## 4. First Impression

Within the first 3 seconds, the user should understand:

1. Atlas is always present on the desktop but does not demand attention.
2. The Mini Dock is the product's signature object.
3. Atlas is not just chat; it tracks workspace, learning, tasks, and AI memory.
4. Learning and work are symmetric board-first flows.

## 5. Must-Polish Screens

Prioritize quality here before expanding the rest of the app:

1. **Mini Dock**
   - `idle`
   - `message`
   - `drag_wait`
   - `quick_session`
   - `thinking`

2. **Main Panel - Learning Page**
   - item list
   - conversation tab
   - learning detail tab
   - learning plan tab
   - session switcher

3. **Learning Board Window**
   - todo / doing / done columns
   - learning cards
   - AI status
   - drag affordance toward Mini Dock

4. **Work Board Window**
   - same structure as Learning Board
   - task-specific fields such as `work_dir`

5. **Unified Create Dialog**
   - new learning item
   - new work task
   - required fields and disabled states

## 6. Visual Signature

Use at least 4 of these consistently:

- black or near-black base surface
- subtle dotted grid background
- global mono influence, especially for labels, timestamps, status, and controls
- warm off-white primary text
- mint green only for active/current/online states
- uppercase status labels with wide letter spacing
- top or bottom thin status bar
- terminal-style input prefix such as `>` or `$`
- low-contrast 1px borders
- quiet breathing indicator for live AI state

## 7. Layout Rules

- Compact desktop tool, not a marketing site.
- Mini Dock should remain visually iconic at `220x260`.
- Main Panel should feel like a focused workbench, not a full web app.
- Cards are allowed for repeated items only: board cards, message blocks, task summaries, modal panels.
- Do not put cards inside cards.
- Prefer clear density over decorative emptiness.
- Preserve text readability on complex desktop backgrounds.

## 8. Color And Type

Use `design.md` as the exact visual source. Default tokens:

```css
--bg-base: #0A0A0B;
--bg-surface: #111114;
--bg-elevated: #16161A;
--text-primary: #E8E6DF;
--text-secondary: #9A9A93;
--text-muted: #5A5A55;
--accent: #7CFFB2;
--accent-soft: rgba(124, 255, 178, 0.12);
--accent-glow: rgba(124, 255, 178, 0.35);
--border-line: rgba(255, 255, 255, 0.08);
--border-strong: rgba(255, 255, 255, 0.16);
```

Typography:

- UI / labels / numbers: JetBrains Mono, IBM Plex Mono, Geist Mono, or equivalent.
- Chinese text: modern lightweight sans-serif such as PingFang SC, HarmonyOS Sans, MiSans, or Microsoft YaHei UI.
- Avoid bold-heavy typography.
- Do not use viewport-based font scaling.

## 9. Demo Data

Use this sample data instead of generic placeholders:

### Current User State

- Today status: 小忙
- Active mode: Learning
- Do not disturb: off
- Workspace: `default-workspace`

### Learning Item

- Title: 哈希冲突处理
- Status: doing
- Priority: 1
- Current chapter: 开放寻址法
- Next action: 完成线性探测和二次探测对比
- AI summary: 已理解链地址法，开放寻址法还需要通过题目验证。
- Pending question: 第 1 节学完了吗？
- Quick replies:
  - 学完了，抽查我
  - 还没，20 分钟后提醒

### Work Task

- Title: 整理 AI 产品竞赛 Demo
- Status: doing
- Priority: 2
- Work dir: `E:\tx_AIProduct`
- Next action: 收束 3 分钟演示主线
- AI summary: PRD 已完成，当前风险是范围过大和视觉叙事不聚焦。

### Files

- `prd.md`
- `ARCHITECTURE.md`
- `STATUS.md`
- `design.md`
- `default-workspace/learning/`
- `default-workspace/tasks/`

## 10. Huashu-Design Prompt

Recommended prompt:

```text
请使用 huashu-design 为 Atlas 做高保真界面设计。

先读取：
- prd.md
- design.md
- DESIGN_BRIEF.md

规则：
- prd.md 是产品逻辑 source of truth。
- design.md 是视觉 source of truth。
- DESIGN_BRIEF.md 是本次设计任务 brief。
- 如果 P0_FRONTEND_PLAN.md 或 PAGE.md 与上述文件冲突，以 prd.md / design.md / DESIGN_BRIEF.md 为准。

本次先做核心体验，不要铺完整产品：
1. Mini Dock idle / message / drag_wait / quick_session / thinking
2. Main Panel 学习页
3. 学习看板窗口
4. P15 统一创建窗口

目标不是普通 dashboard，而是 Terminal Ambient 桌面 AI 工作台。
先给 3 个视觉方向 variation，再进入 HTML 原型。
```

## 11. Acceptance Criteria

A good design output should pass these checks:

- Mini Dock has a memorable silhouette and does not look like a generic card.
- The app reads as a desktop companion, not a web landing page.
- The visual language clearly follows `design.md`.
- Learning and work feel symmetric but not identical.
- The sample data appears real and product-specific.
- Mint green is used sparingly.
- No conflicting light dashboard / glassmorphism direction leaks into the result.
