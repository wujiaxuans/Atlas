# Mini Dock Figma Handoff

如果要用 Figma 插件导入 HTML，请用 `html` 文件夹。每个 HTML 都只包含悬浮窗本体，不包含原型页标题、说明区或外层 spec card。

`html/minidock-figma-all.html` 是所有状态的总览版；如果插件导入总览版不方便，就逐个导入下面的单状态 HTML。

## 文件

| HTML 文件 | 状态 | 设计尺寸 |
| --- | --- | --- |
| `html/01-idle-page-1.html` | Idle / 文件入口 | 220 x 260 |
| `html/01-idle-page-2.html` | Idle / 学习 + 学习看板 | 220 x 260 |
| `html/01-idle-page-3.html` | Idle / 办公 + 办公看板 | 220 x 260 |
| `html/01-idle-page-4.html` | Idle / 设置 | 220 x 260 |
| `html/02-message.html` | Message | 220 x 260 |
| `html/03-drag-wait.html` | Drag wait | 220 x 260 |
| `html/04-thinking.html` | Thinking | 220 x 260 |
| `html/05-muted.html` | Muted | 220 x 260 |
| `html/06-collapsed-bar.html` | Collapsed bar | 42 x 184 |
| `html/07-quick-session-dialogue.html` | Quick session / dialogue | 380 x 500 |
| `html/08-quick-session-flashcard.html` | Quick session / flashcard | 380 x 500 |

## Figma 使用建议

1. 用 `html.to.design` 或类似插件导入 `html/minidock-figma-all.html`。
2. 如果总览导入后不好拆，改为逐个导入单状态 HTML。
3. `html/assets` 是 HTML 依赖的本地图片资源，移动 HTML 时需要连同这个目录一起移动。
