# 资源推荐流程(L2)

## 触发

学习模式下,用户未提供材料时。

## 过程

1. 提炼搜索 query
2. 按 `profile/preferences.md` 的 `source_weights` 加权搜索结果
3. 返回 3-5 个候选
4. 用户选 1-2 个
5. WebFetch 抓取并写入 `materials/<hash>.md`
6. 基于抓到的真实内容生成学习计划和 Quiz

## 候选格式

```markdown
## Recommendations

### [1] <title>
- Source: <platform>
- URL: <url>
- Why: <为什么适合当前目标>
```

## 约束

- Quiz 只能基于 `materials/` 中真实内容出题
- 章节计划和资料引用要写入 `learning/<item-id>.md` 的 `学习计划`
- session 的 `## Plan` 只用于本轮短期推进步骤,不能替代正式学习计划
- 视频站点只能读取文字描述,看不了视频内容本身
