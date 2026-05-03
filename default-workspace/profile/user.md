# User Profile

本文件由 app 在 Onboarding 和设置窗口中维护。所有 session 默认注入本文件作为个性化上下文。

```yaml
onboarding_completed: false
chat_style: ""
output_language: "简体中文"
nickname: ""
occupation: ""
user_details: ""
daily_avg_hours:
today_status_options:
  - 悠闲
  - 放松
  - 小忙
  - 累了
  - 快寄了
```

## 写入规则

- app 写入和更新本文件
- Claude 只读取,不直接修改
- API key、Claude CLI 路径和本地机密不写入本文件
