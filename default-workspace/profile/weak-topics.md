# Weak Topics

本文件由你(Claude)维护。每次 session 复盘时按下方规则更新。

## 格式

每个薄弱点一个 H2 section:

```markdown
## <topic name>

- count: <出现次数>
- last_seen: <ISO8601>
- status: active | resolved
- contexts:
  - <第 1 次遇到的场景简述,引用 session id>
  - <第 2 次遇到的场景简述,引用 session id>
- notes: <任何有用观察,如"用户对递归终止条件反复回查">
```

## 更新规则

- 本次 session 中发现新卡点 → append 新 H2 段,count=1
- 已有 topic 再次出现 → count +1,last_seen 更新,contexts append 一行
- 用户在后续 session 中**连续 3 次**答对相关题 → 可标 `status: resolved`,不自动降级
- 学习模式起手时,若存在 `status: active` 且 `count ≥ 2` 的 topic → 可在首问中主动提起(见 `modes/study.md`)

## 命名规则

- 用概念名,不用 session 描述。例:"递归终止条件" ✅ / "第三步卡住了" ❌
- 颗粒度:够具体以便复现,不至于太碎。"二叉树遍历" 优于 "算法"
- 重复 topic 合并,不要近义重复("递归终止" 和 "递归结束条件" 合一个)

## 当前列表

_(初始为空,Claude 自行填充)_
