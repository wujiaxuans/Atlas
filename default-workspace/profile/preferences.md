# User Preferences

本文件 onboarding 时由 app 初始化(写 source_weights),复盘时由你(Claude)根据用户反馈更新。**必须保持下方 YAML 块可解析**,app 会读它。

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
  style: moderate        # minimal | moderate | aggressive
  work_style: on_request # on_request | periodic

time_preferences:
  best_focus_hours: []   # 如 ["09:00-11:00"]
  worst_focus_hours: []

focus_protection:
  default: allow_bubble  # silent | allow_bubble | allow_all

session_defaults:
  study_duration_min: 60
  work_phase_analysis_every_n_steps: 3

# 用户自定义文件整理方式;系统内置 "按文件类型 / 按业务分类" 不在此处(app 内置)
file_organize_rules: []
# 示例条目:
#   - id: fo001
#     name: 按项目相关性
#     prompt: |
#       把以下文件按照所属项目分组。每个项目作为一个分组,组名是项目名。
```

## 复盘时的更新规则(由 Claude 执行)

- 用户反馈"这个平台资源质量高" → 对应 `source_weights.<src>` += 0.1(cap 1.0)
- 用户反馈"没用" / "不准" → -= 0.1(floor 0.1)
- 用户说"抽查太多" → `checkin.style` 降一档(aggressive → moderate → minimal)
- 用户说"想多测测" → 升一档
- 用户提到高效时段 → `best_focus_hours` append
- 用户提到低效时段 → `worst_focus_hours` append
- 修改后必须在 session Retrospective 的 Profile Delta 段列出 old → new

## file_organize_rules 的 CRUD(由 app 执行,你不动)

- 用户在 P13 整理规则管理弹窗中新增 / 编辑 / 删除自定义整理方式
- 每条规则必须有 `id` / `name` / `prompt`(给你的指令)
- 你做整理时不读本字段;**app 会把选中规则的 prompt 拼进给你的请求**

## 修改文件的注意

- 整文件读 → YAML 块就地改 → 整文件写回,不要部分拼接
- 不删除 YAML 中已有键,只改值(app 依赖完整结构)
- 可以 append 新键,但需同步到 CLAUDE.md 文档
