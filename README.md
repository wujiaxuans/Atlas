# Atlas Desktop Companion

Atlas 是一个贴在桌面边缘的 AI 工作台。它把用户正在做的项目、文件、任务、学习计划和 AI 对话聚合到同一个本地 workspace 中，让用户不用在文件夹、聊天窗口、任务清单和学习笔记之间来回切换。

项目面向学生、知识工作者和项目型用户，重点解决“上下文太分散、任务推进靠脑记、学习计划停在聊天记录里”的问题。

## 产品展示

### 总览

![Atlas 产品总览](docs/GitHub/总览.png)

### 学习流程

![Atlas 学习流程](docs/GitHub/学习流程.png)

### 学习对话

![Atlas 学习对话](docs/GitHub/学习对话.png)

### 文件系统

![Atlas 文件系统](docs/GitHub/文件系统.png)

### 产品架构

![Atlas 产品架构图](docs/GitHub/产品架构图.png)

## 用户痛点

日常学习和办公并不缺工具，真正的问题是上下文被切碎了：

- 文件分散在不同文件夹、窗口和聊天记录里，用户缺少一个“当前工作上下文”的统一入口。
- 学习目标经常只有一个模糊方向，不知道从哪里开始，也不知道学完后如何验证掌握程度。
- 工作任务堆积时，整理任务状态本身就会变成负担，用户需要 AI 帮忙拆目标、追问阻塞、推进下一步。
- 普通 AI 对话很容易停留在一次性问答，任务状态、学习记录、偏好和薄弱点难以沉淀成长期记忆。

## Atlas 的职责

Atlas 不是单纯的聊天窗口，而是一个本地优先的桌面 AI 工作台。它负责：

- 聚合上下文：把文件入口、学习项、办公任务、会话和设置统一放进本机 workspace。
- 推进学习：围绕学习目标生成学习详情、学习计划、Quiz、复盘记录和薄弱点跟踪。
- 推进办公：围绕工作任务生成任务详情、阶段分析、小目标拆解、风险阻塞和下一步行动。
- 管理状态：通过学习看板和工作看板记录 `todo`、`doing`、`done`、`archived` 等状态。
- 承接对话：区分日常对话、学习 session 和办公 session，让 Claude 在对应上下文里持续协作。
- 适度提醒：通过 Mini Dock、Pending Question 和 Gentle Nudge 在需要用户回应时轻量出现，而不是强打扰。

## 核心能力

- Mini Dock：桌面常驻入口，提供文件、学习、办公、看板、设置和快速对话入口。
- Main Panel：完整工作台，承载日常、文件、学习、办公等页面。
- 文件抽屉：记录用户加入工作台的文件/文件夹路径引用，不复制原文件。
- 双看板：学习看板和工作看板独立存在，分别管理 learning item 和 work task。
- 统一创建窗口：用同一套流程创建学习项或办公任务，并交给 Claude 生成初始拆解。
- Claude 对话流：基于本地 Claude Code / Claude CLI，在日常、学习、办公场景中运行不同上下文的 AI 协作。
- 本地 workspace：AI 生成的计划、任务状态、会话记录和复盘内容沉淀在本机 markdown 文件中。

## 创新点

- Markdown-first 的 AI 工作协议：Atlas 把 AI 行为、任务状态和学习记录暴露为本地 markdown，用户可以阅读、备份和修改。
- 学习与办公对称建模：learning item 和 work task 都采用 board-first 模型，分别有看板、详情、session 和推进状态。
- 桌面在场而非网页停留：Mini Dock 常驻桌面边缘，Main Panel 承接深度工作，适合碎片提醒和长任务推进并存。
- 从一次性问答变成持续陪跑：Claude 不只回答问题，还负责拆目标、追问、维护计划、更新进展和复盘薄弱点。
- 本地优先的隐私边界：发布包不携带开发者工作区，用户的文件路径、学习内容、办公内容和偏好配置默认留在本机。

## 下载安装

普通用户不需要自己编译源码，请直接到 GitHub Release 下载可运行版本：

https://github.com/wujiaxuans/Atlas/releases/tag/v0.0.1

推荐下载：

- `Desktop.Companion.Setup.0.0.1.exe`：Windows 安装版。
- `Desktop.Companion.0.0.1.exe`：Windows 便携版，可直接运行。

## 运行前准备

Atlas 需要本机准备好 AI 运行环境。下载安装后，请先在应用的 `SETTINGS` 页面完成配置。

必须准备：

- 本地 Claude Code / Claude CLI：应用通过本机 Claude CLI 调用 Claude。请先在电脑上安装并登录 Claude Code，让命令行里的 `claude` 可用；也可以在设置中手动填写 Claude CLI 路径。
- Claude 运行配置：在 `SETTINGS -> RUNTIME` 中检查 `Claude CLI 路径`、`Claude 模型`、`Claude 环境设置`、`Claude 自定义环境变量`，然后点击 `测试连接`。
- 工作区路径：默认会使用当前用户本机应用数据目录中的空白工作区；如需自定义资料存放位置，可在 `Workspace 路径` 中修改。

可选准备：

- QQ 连接插件：如果要使用 QQ 推送/总结，需要本机 Claude Code 环境能加载连接 QQ 的插件或开发通道 `server:qqbot`。
- QQ 推送配置：在 `SETTINGS -> RUNTIME` 中填写 `QQ 推送类型`，可选 `c2c` 或 `group`，并填写对应的 `QQ OpenID`。
- 个人偏好：在 `PROFILE` 和 `BEHAVIOR` 中填写昵称、职业、输出语言、学习偏好、每日学习/办公时长等信息，Atlas 会用这些内容调整协作方式。

不要把 API Key、OpenID、个人资料、学习内容或办公内容提交到 Git 仓库；这些内容只应保存在本机设置和本机工作区中。

## 隐私说明

发布包不会包含开发者本机的设置、文件、学习内容、办公内容、会话记录或个人资料。首次运行时，应用会在当前用户的本机应用数据目录中创建空白工作区。

## 项目状态

当前 release 为 `v0.0.1` 预发布版本，适合下载体验和演示。测试套件仍有失败项，正式使用前建议关注后续 release。

## 本地开发

主线应用代码位于 `desktop-companion/`。

```bash
cd desktop-companion
npm install
npm run dev
```

构建 Windows 发布包：

```bash
cd desktop-companion
npm run package:win
```
