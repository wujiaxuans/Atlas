# Atlas Desktop Companion

Atlas Desktop Companion 是一个 Windows 桌面端 AI 学习与办公伴侣应用，面向日常学习、资料整理、工作任务推进和 AI 辅助对话场景。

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
