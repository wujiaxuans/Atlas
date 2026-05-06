# Atlas Desktop Companion

Atlas Desktop Companion 是一个 Windows 桌面端 AI 学习与办公伴侣应用，面向日常学习、资料整理、工作任务推进和 AI 辅助对话场景。

## 下载安装

普通用户不需要自己编译源码，请直接到 GitHub Release 下载可运行版本：

https://github.com/wujiaxuans/Atlas/releases/tag/v0.0.1

推荐下载：

- `Desktop.Companion.Setup.0.0.1.exe`：Windows 安装版。
- `Desktop.Companion.0.0.1.exe`：Windows 便携版，可直接运行。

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
