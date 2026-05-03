# Design.md — 终端美学 / Terminal Ambient 风格设计规范

## 1. 设计理念 (Design Philosophy)

整体气质可以概括为 **"深夜终端 + 环境氛围"** 的结合体，融合了三种视觉血统：

- **CRT/磷光显示器复古感**：让人想起 80–90 年代的绿色字符终端，但去掉了刺眼感
- **Lo-Fi 极简主义**：大面积留黑、克制的元素密度、几乎没有装饰性图形
- **氛围式 UI（Ambient UI）**：界面像是"陪伴在桌面一角"的轻量伙伴，而不是抢注意力的工具

核心关键词：**冷静 / 留白 / 单色为主 / 一抹荧光 / 软边缘**

设计基调要避开的反例：拟物质感、彩色渐变、毛玻璃 Aero、亮色系 Material 风。

---

## 2. 色彩系统 (Color System)

整套设计基本是 **"深黑 + 暖白 + 一抹荧光绿"** 的三色系统。

### 2.1 主色板

| 角色 | 建议色值 | 说明 |
|---|---|---|
| `--bg-base` | `#0A0A0B` ~ `#000000` | 接近纯黑的画布底色，略带一点蓝灰倾向，避免死黑 |
| `--bg-surface` | `#111114` | 卡片/面板背景，仅比底色亮一点点 |
| `--bg-elevated` | `#16161A` | 输入框、悬浮元素的更亮一档 |
| `--text-primary` | `#E8E6DF` | 主文本，**带极轻的暖米色**，不是纯白 |
| `--text-secondary` | `#9A9A93` | 次级文本（时间戳、副标题） |
| `--text-muted` | `#5A5A55` | 弱化文本（占位符、标签） |
| `--accent` | `#7CFFB2` ~ `#5AE89B` | 标志性的薄荷/磷光绿，是整个界面唯一的"亮点" |
| `--accent-soft` | `rgba(124, 255, 178, 0.12)` | 用于背景高亮、选中态 |
| `--accent-glow` | `rgba(124, 255, 178, 0.35)` | 用于发光描边、轻微光晕 |
| `--border-line` | `rgba(255, 255, 255, 0.08)` | 卡片/按钮的描边，低对比度 |
| `--border-strong` | `rgba(255, 255, 255, 0.16)` | 输入框激活态、强调描边 |
| `--ambient-violet` | `rgba(107, 78, 158, 0.08)` | 背景远端紫色雾感，唯一允许出现的第二种"颜色" |
| `--ambient-violet-deep` | `rgba(72, 51, 120, 0.06)` | 角落更深的紫色雾团 |

### 2.2 用色铁律

1. **荧光绿是稀缺资源**：整个界面里只能出现 1–2 处，用于标记"当前状态/选中项/在线指示"。如果到处都是绿色，复古终端味就废了。
2. **拒绝纯白 `#FFFFFF`**：所有"白"都要往米色/暖灰偏一点，模仿老显示器的发光字符。
3. **拒绝任何饱和彩色**：除了荧光绿，全局禁止出现红、蓝、橙等彩色（错误状态除外，且需用低饱和暗红如 `#C46A6A`）。
4. **依靠亮度而非色相分层**：层级感全部用 `bg-base → surface → elevated` 这种亮度阶梯实现。

---

## 3. 字体系统 (Typography)

整张图传达出的最核心特征就是 **全局等宽字体（Monospace）**。这是这个风格的灵魂，不能换。

### 3.1 字体选择

- **主字体（英文/数字/UI）**：`JetBrains Mono`、`IBM Plex Mono`、`Berkeley Mono`、`Geist Mono` 任选其一
- **像素感标题字体（可选点缀）**：`VT323`、`Departure Mono`、`PixelMplus` —— 仅用于品牌标识或极少数装饰性标题（图中 "Claudio" 字样就属于此类）
- **中文字体**：`PingFang SC`、`HarmonyOS Sans`、`MiSans` 之类的现代无衬线，但**字重要偏轻**（300–400），避免和等宽英文产生过强对比

### 3.2 字号阶梯（建议用于 Windows 桌面端）

| Token | 字号 | 行高 | 用途 |
|---|---|---|---|
| `text-xs` | 11px | 16px | 状态标签 (LIVE / CONNECTED) |
| `text-sm` | 12px | 18px | 时间戳、副标题 |
| `text-base` | 13px | 20px | 主正文 |
| `text-md` | 14px | 22px | 强调正文 |
| `text-lg` | 16px | 24px | 卡片标题 |
| `text-xl` | 20px | 28px | 页面标题 |
| `text-display` | 28px | 36px | 品牌字、空状态主标题 |

### 3.3 排版细节

- **字距 (letter-spacing)**：所有大写英文标签（如 `LIVE`、`FAV`、`CONNECTED`）加 `0.08em ~ 0.12em`，模拟终端字符间隙
- **大写约定**：状态、按钮标签、章节小标题一律用全大写英文 + 字距，作为风格记号
- **数字**：所有时间、进度数字用 tabular-nums（等宽数字），保证滚动时不抖动
- **字重**：全局只用两档 —— Regular (400) 和 Medium (500)，**不用 Bold**，粗体会破坏终端感

---

## 4. 间距与布局 (Spacing & Layout)

### 4.1 间距尺度（8px 基础栅格）

```
4 / 8 / 12 / 16 / 20 / 24 / 32 / 48 / 64
```

但要注意这个风格倾向于使用**偏大的内外边距**，让元素"呼吸"。卡片内边距通常 16–20px，卡片之间间距 12–16px。

### 4.2 布局原则

- **单列优先**：内容流以纵向为主，类似聊天/日志的时间线感
- **左右非对称**：信息块左对齐、用户输入右对齐，形成"对话感"，即使你的产品不是聊天产品，也可以借用这种节奏
- **大量留黑**：上下左右至少留出 24–32px 的安全区，画面不要顶满
- **顶部时间/状态栏**：保留一行细窄的顶部信息条，用 `text-xs` 显示当前状态、时间、连接信息，强化"实时运行中"的氛围

---

## 5. 边框与圆角 (Borders & Radius)

### 5.1 圆角系统

| Token | 值 | 用途 |
|---|---|---|
| `radius-sm` | 4px | 小标签、徽章 |
| `radius-md` | 8px | 输入框、小卡片 |
| `radius-lg` | 12px | 主卡片、按钮 |
| `radius-xl` | 16px | 大型容器、模态框 |
| `radius-pill` | 999px | 胶囊按钮（图中的 LIST / FAV / VOL 控件） |
| `radius-circle` | 50% | 图标按钮 |

### 5.2 边框细节

- 描边一律 **1px**，不要用 2px 以上
- 颜色用 `--border-line`（极低对比度），仅在 hover/active 时升到 `--border-strong`
- **选中态**用绿色描边 + `--accent-soft` 背景（参考图中 "If Bread" 那一项被选中的样子）
- 按钮和图标控件**默认无背景**，只有边框；hover 时才填充极淡的白色 `rgba(255,255,255,0.04)`

---

## 6. 背景与纹理 (Background & Texture)

这是这个风格最容易被忽略、但最有辨识度的细节。

### 6.1 点状网格背景

整个画布**叠加一层极淡的点状栅格**，模拟旧显示器的像素阵列感。

- 点的颜色：`rgba(255, 255, 255, 0.025)` ~ `0.04`
- 点的尺寸：1px × 1px
- 间距：16px 或 20px
- 实现方式：CSS `background-image: radial-gradient(...)` 或 SVG pattern

```css
background-image: radial-gradient(
  circle,
  rgba(255, 255, 255, 0.03) 1px,
  transparent 1px
);
background-size: 16px 16px;
```

### 6.2 远端紫色 Ambient 光晕（关键氛围层）

这是把界面从"复古绿屏"拽到"当代 lo-fi"的决定性细节。在画布**远端 / 边缘**叠加 1–2 个超大的低饱和紫色径向光团，模拟"深夜屋里有一盏紫色灯漏过来"的氛围。

**配置参数：**
- 颜色：`--ambient-violet`（灰紫，不能用饱和紫）
- 形状：`radial-gradient` 椭圆，长轴 800–1200px
- 位置：**靠边、靠角**，不要居中（参考位置：左上 -10% / -10%、右下 110% / 90%）
- 不透明度：**全局 ≤ 10%**，超过就破坏氛围
- 数量：**最多 2 个光团**，且不能颜色不同（不要紫+蓝双光，会变成 Vibe 风）
- 状态：**静态**，不要做呼吸/流动动画

**实现示例（与点阵网格叠加）：**
```css
.app-canvas {
  background-color: var(--bg-base);
  background-image:
    radial-gradient(
      ellipse 1000px 600px at -5% -10%,
      var(--ambient-violet) 0%,
      transparent 50%
    ),
    radial-gradient(
      ellipse 800px 500px at 110% 90%,
      var(--ambient-violet-deep) 0%,
      transparent 60%
    ),
    radial-gradient(
      circle,
      rgba(255, 255, 255, 0.03) 1px,
      transparent 1px
    );
  background-size: 100% 100%, 100% 100%, 16px 16px;
}
```

**为什么需要它：**
1. 紫色与荧光绿在色环上接近对角，能反衬出绿色 accent 的锐度
2. 纯黑画布看久了眼睛疲劳，远端紫雾给视觉一个柔和的"远景"
3. 把界面从"80 年代终端复古"推到"2020s 暗色现代设计"，避免被误读为 retro 玩具

**禁止事项：**
- ❌ 不要让紫色出现在前景元素（按钮、文本、卡片描边）上
- ❌ 不要用饱和紫如 `#9B59FF`、`#8B5CF6`，只用灰紫
- ❌ 不要做颜色循环动画，会变成音乐可视化
- ❌ 不要叠加第三种 ambient 颜色（蓝、粉、青都不行）

### 6.3 可选氛围层

- **极淡的扫描线（scanline）**：每隔 2–3px 一条 1% 不透明度的水平线，加强 CRT 感（用得过头会很 lo-fi，慎用）
- **角落渐隐**：四角加一层径向 vignette，让画面中心更聚焦

### 6.4 卡片/面板的"膜感"

卡片背景不要纯色填充，建议：
```
background: linear-gradient(
  180deg,
  rgba(255, 255, 255, 0.02),
  rgba(255, 255, 255, 0.01)
);
```
模拟一层"半透明哑光膜"叠在画布上的感觉。

---

## 7. 组件样式 (Component Styles)

### 7.1 按钮 (Button)

**胶囊式控件**（参考图中 LIST / FAV）：
- 圆角 999px、1px 描边、无填充
- 内边距：horizontal 12px / vertical 6px
- 文字大写 + 字距 `0.1em`
- hover：边框升级到 `--border-strong` + 背景 `rgba(255,255,255,0.04)`

**圆形图标按钮**（参考图中播放/暂停）：
- 直径 32–36px、1px 描边、无填充
- icon 用 line 风格，stroke-width: 1.5
- 当前激活态：图标变 `--accent`，描边保留白色

**主操作按钮**（如发送）：
- 圆形或胶囊、`--accent` 填充、深色图标
- 是全局唯一允许使用绿色填充的位置

### 7.2 卡片 (Card)

- `--bg-surface` 背景 + 1px `--border-line` 描边
- 圆角 12px
- 内边距 16–20px
- 选中态：边框换 `--accent`，背景叠 `--accent-soft`，可选左侧加一个绿色 ★ 或圆点指示

### 7.3 输入框 (Input)

- `--bg-elevated` 背景，圆角 8–12px
- 占位符用 `--text-muted`，且**用等宽字体保留前缀符号**（如 `> ` 或 `$ ` 或 `_`），强化终端感
- 聚焦态：边框变 `--accent`，外加一层 `box-shadow: 0 0 0 3px rgba(124,255,178,0.15)` 的柔和光晕

### 7.4 进度条 / 滑块

- 极细 (2–3px 高)、纯白 trail、白色或绿色 fill
- 滑块圆点直径 8–10px、纯白
- 不要用渐变色 fill

### 7.5 列表项

- 紧凑型：每行 36–44px 高
- 左侧用一个三角 `▶` 或图标作为状态前缀
- hover：背景 `rgba(255,255,255,0.03)`
- 当前项：`--accent-soft` 背景 + 1px `--accent` 边框

### 7.6 状态指示器

- 角落小标签：`LIVE` / `CONNECTED` / `IDLE` 这类，用 `text-xs` 大写 + 字距
- 配一个 6px 的圆点：在线 = 绿、忙碌 = 黄、离线 = 灰
- 圆点可以加一个 1.5s 的呼吸动画 (opacity 0.4 → 1.0)

---

## 8. 图标系统 (Iconography)

- 风格：**Line icon、stroke-width 1.5**，圆角端点
- 推荐图标库：Lucide、Phosphor (Light/Regular)、Tabler
- 严格禁止：填充式图标、彩色图标、emoji 风格
- 尺寸：16 / 20 / 24px 三档

---

## 9. 动效原则 (Motion)

整体动效要"克制、轻、慢一拍"：

| 场景 | 时长 | 缓动 |
|---|---|---|
| hover 反馈 | 120ms | `ease-out` |
| 元素切换 | 200ms | `cubic-bezier(0.2, 0, 0, 1)` |
| 模态/抽屉进入 | 280ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| 状态指示呼吸 | 1500ms | `ease-in-out` infinite |

特征性动效：
- **打字机效果**：长文本可以用 character-by-character 出现，强化"终端在响应"的感觉
- **闪烁光标**：输入框 caret 用 1s 间隔的方块光标 `▍`（CSS 动画）
- **进度条不要 spring 弹性**：保持线性，更像系统监控仪表

---

## 10. 视觉细节钩子 (Signature Details)

这些是让用户一眼认出"这就是那个风格"的标志性细节，建议至少保留 3–4 个：

1. ✅ **等宽字体贯穿全局**（最重要）
2. ✅ **薄荷绿 ★ 作为选中标记**
3. ✅ **背景点阵网格**
4. ✅ **大写 + 宽字距的状态标签**
5. ✅ **顶部/底部的细信息条**（显示状态、时间、连接信息）
6. ✅ **占位符里保留 `>` `$` 这类终端前缀符号**
7. ✅ **左侧绿色音频/活动条状指示**（图中左上角 visualizer）—— 桌面端可改为 CPU/活动指示
8. ✅ **远端紫色 ambient 光晕**（不饱和、靠边、≤10% 不透明度）
9. ✅ **拒绝任何 emoji 和彩色 UI 元素**（紫色 ambient 不算"UI 颜色"，它是大气层）

---

## 11. Windows 桌面端适配建议（仅设计层面）

- **窗口圆角**：Win11 风格的外层 8px 圆角即可，不要做无边框全自定义 chrome（那样和这个 lo-fi 风格反而冲突）
- **标题栏**：建议自绘极简标题栏，左侧放 mono 字体的 app 名 + 状态点，右侧标准 minimize/close
- **DPI 缩放**：所有尺寸用 px 但通过系统 DPI 适配，**线条粗细不要小于 1px 物理像素**，否则在 1080p 屏幕上会消失
- **暗色锁定**：这个风格不需要做亮色模式，亮色模式会彻底破坏氛围。如果必须支持，做"米白底 + 深绿字"的纸质终端变体，而不是简单反色

---

## 附：CSS 变量速查

```css
:root {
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

  --ambient-violet: rgba(107, 78, 158, 0.08);
  --ambient-violet-deep: rgba(72, 51, 120, 0.06);

  --font-mono: 'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace;
  --font-cn: 'PingFang SC', 'HarmonyOS Sans', 'MiSans', sans-serif;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-pill: 999px;
}
```