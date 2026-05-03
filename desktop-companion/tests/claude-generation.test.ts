import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

let tempRoot = ''
let workspaceRoot = ''
let userDataRoot = ''
let queryMock: ReturnType<typeof vi.fn>
let onQuery: ((input: { prompt: string; options?: Record<string, unknown> }) => Promise<unknown[]> | unknown[]) | undefined
let failNextFileIndexWrite = false
let gateFirstOrganizeRename = false
let organizeRenameCalls = 0

async function loadModules() {
  vi.resetModules()
  vi.doMock('fs/promises', async () => {
    const actual = await vi.importActual<typeof import('fs/promises')>('fs/promises')
    return {
      ...actual,
      writeFile: async (path: Parameters<typeof actual.writeFile>[0], data: Parameters<typeof actual.writeFile>[1], options?: Parameters<typeof actual.writeFile>[2]) => {
        if (failNextFileIndexWrite && String(path).endsWith(join('files', 'INDEX.md'))) {
          failNextFileIndexWrite = false
          throw new Error('mock file index write failed')
        }
        return actual.writeFile(path, data, options)
      },
      rename: async (oldPath: Parameters<typeof actual.rename>[0], newPath: Parameters<typeof actual.rename>[1]) => {
        if (gateFirstOrganizeRename && String(oldPath).endsWith('research.md')) {
          organizeRenameCalls += 1
          if (organizeRenameCalls === 1) {
            await new Promise((resolve) => setTimeout(resolve, 25))
          }
        }
        return actual.rename(oldPath, newPath)
      }
    }
  })
  queryMock = vi.fn((input: { prompt: string; options?: Record<string, unknown> }) => ({
    async *[Symbol.asyncIterator]() {
      const messages = await onQuery?.(input) ?? [
        { type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-session-1' }
      ]
      for (const message of messages) yield message
    },
    interrupt: vi.fn()
  }))
  vi.doMock('@anthropic-ai/claude-agent-sdk', () => ({ query: queryMock }))
  vi.doMock('electron', () => ({
    app: {
      getAppPath: () => tempRoot,
      getPath: (name: string) => {
        if (name !== 'userData') throw new Error(`unexpected app path: ${name}`)
        return userDataRoot
      }
    },
    dialog: {},
    shell: { openPath: vi.fn() }
  }))

  await mkdir(userDataRoot, { recursive: true })
  await writeSettings({ claudeModel: 'default' })

  const workspace = await import('../src/main/workspace.ts')
  const claude = await import('../src/main/claude.ts')
  return { workspace, claude }
}

async function writeSettings(settings: Record<string, unknown>) {
  await writeFile(
    join(userDataRoot, 'atlas-settings.json'),
    JSON.stringify({ workspacePath: workspaceRoot, claudeCliPath: 'claude', ...settings }),
    'utf8'
  )
}

beforeEach(async () => {
  const { mkdtemp } = await import('node:fs/promises')
  tempRoot = await mkdtemp(join(tmpdir(), 'atlas-claude-test-'))
  workspaceRoot = join(tempRoot, 'workspace')
  userDataRoot = join(tempRoot, 'userData')
  onQuery = undefined
  failNextFileIndexWrite = false
  gateFirstOrganizeRename = false
  organizeRenameCalls = 0
  await mkdir(workspaceRoot, { recursive: true })
})

afterEach(async () => {
  vi.doUnmock('fs/promises')
  vi.doUnmock('@anthropic-ai/claude-agent-sdk')
  vi.doUnmock('electron')
  if (tempRoot) await rm(tempRoot, { recursive: true, force: true })
})

async function createLearningFixture(workspace: Awaited<ReturnType<typeof loadModules>>['workspace']) {
  return workspace.createWorkspaceBoardItem({
    kind: 'learning',
    title: '首轮生成',
    status: 'todo',
    priority: 2
  })
}

async function createWorkFixture(workspace: Awaited<ReturnType<typeof loadModules>>['workspace']) {
  return workspace.createWorkspaceBoardItem({
    kind: 'work',
    title: '办公 P0',
    status: 'doing',
    priority: 1,
    workDir: join(tempRoot, 'workdir'),
    content: '交付一个可验证办公闭环'
  })
}

async function patchGeneratedSections(itemId: string, pendingQuestion = '') {
  const itemFile = join(workspaceRoot, 'learning', `${itemId}.md`)
  const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-${itemId}.md`)
  const item = await readFile(itemFile, 'utf8')
  await writeFile(
    itemFile,
    item
      .replace('Claude 待生成学习详情与学习计划。', 'SDK 已生成学习摘要，包含目标、掌握点、章节计划和复盘重点。')
      .replace('- 待 Claude 生成', '- SDK 已生成掌握点一\n- SDK 已生成掌握点二\n- SDK 已生成掌握点三')
      .replace('待开始，等待 Claude 补全学习计划。', '首轮生成已完成，后续按章节推进并记录复盘结果。')
      .replace('确认学习范围', '阅读第一章并整理关键问题')
      .replace('- 待 Claude 生成', '- 第一章：建立概念边界\n- 第二章：完成最小实践\n- 第三章：复盘薄弱点')
      .replace('- 待 Claude 生成', '- 核心定义\n- 关键流程\n- 易错点')
      .replace('- 待 Claude 生成', '- 未掌握概念\n- 实践卡点\n- 下次复盘日期'),
    'utf8'
  )
  const session = await readFile(sessionFile, 'utf8')
  await writeFile(
    sessionFile,
    session
      .replace('<Claude 基于 Context 生成短期推进步骤>', '- SDK 已生成第一步：确认学习目标\n- SDK 已生成第二步：拆分章节计划\n- SDK 已生成第三步：准备 Quiz 和复盘重点')
      .replace('## Pending Question\n', `## Pending Question\n${pendingQuestion}`),
    'utf8'
  )
}

async function patchSessionOnly(itemId: string) {
  const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-${itemId}.md`)
  const session = await readFile(sessionFile, 'utf8')
  await writeFile(
    sessionFile,
    session.replace('<Claude 基于 Context 生成短期推进步骤>', '- 只修改了 session'),
    'utf8'
  )
}

async function patchWorkGeneratedSections(taskId: string) {
  const taskFile = join(workspaceRoot, 'tasks', `${taskId}.md`)
  const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-work-${taskId}.md`)
  const task = await readFile(taskFile, 'utf8')
  await writeFile(
    taskFile,
    task
      .replace('- 待 Claude 生成', '- 明确工作目录中的可交付文件\n- 补齐办公详情阅读面板\n- 验证办公对话绑定 session')
      .replace('确认任务范围', '打开任务详情并继续办公对话')
      .replace('- [ ] 待 Claude 生成', '- [ ] 读取当前任务详情\n- [ ] 推进 P0 执行闭环\n- [ ] 完成验证并标记 done')
      .replace('Claude 待生成任务详情与阶段分析。', 'SDK 已生成办公任务摘要，包含任务详情、阶段分析、风险和下一步。'),
    'utf8'
  )
  const session = await readFile(sessionFile, 'utf8')
  await writeFile(
    sessionFile,
    session.replace('<Claude 基于 Context 生成短期推进步骤>', '- SDK 已生成办公执行步骤\n- 先阅读任务详情\n- 再推进当前阶段'),
    'utf8'
  )
}

async function patchWorkSessionOnly(taskId: string) {
  const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-work-${taskId}.md`)
  const session = await readFile(sessionFile, 'utf8')
  await writeFile(sessionFile, session.replace('<Claude 基于 Context 生成短期推进步骤>', '- 只修改了办公 session'), 'utf8')
}

async function patchReplyResult(itemId: string, pendingQuestion = '') {
  const itemFile = join(workspaceRoot, 'learning', `${itemId}.md`)
  const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-${itemId}.md`)
  const item = await readFile(itemFile, 'utf8')
  await writeFile(itemFile, item.replace('阅读第一章并整理关键问题', '根据用户回复推进下一步学习'), 'utf8')
  const session = await readFile(sessionFile, 'utf8')
  await writeFile(
    sessionFile,
    session
      .replace('status: active\nquestion: 你想先学哪部分？\n', pendingQuestion)
      .replace('## Conversation Summary\n', '## Conversation Summary\n\n用户已回复 pending question，Claude 已继续推进学习计划。\n'),
    'utf8'
  )
}

async function patchQuizCards(itemId: string) {
  const itemFile = join(workspaceRoot, 'learning', `${itemId}.md`)
  const item = await readFile(itemFile, 'utf8')
  const quizTable = `## Quiz

| id | question | answer | source | created_at |
|---|---|---|---|---|
| q001 | 什么是 Claude Code 的项目记忆？ | 项目记忆是写入 CLAUDE.md 的长期上下文。 | 学习详情 | 2026-05-03T10:00:00.000Z |
| q002 | hooks 适合解决什么问题？ | hooks 适合把工具调用前后的检查自动化。 | 学习计划 | 2026-05-03T10:00:00.000Z |
| q003 | MCP 的核心作用是什么？ | MCP 把外部工具和数据源接入 Claude。 | 学习计划 | 2026-05-03T10:00:00.000Z |
| q004 | 为什么要限制权限？ | 权限限制能降低误写文件和越权操作风险。 | 学习详情 | 2026-05-03T10:00:00.000Z |
| q005 | slash command 的价值是什么？ | slash command 将重复工作流封装成可复用入口。 | 学习计划 | 2026-05-03T10:00:00.000Z |
`
  await writeFile(itemFile, `${item.trimEnd()}\n\n${quizTable}`, 'utf8')
}

describe('Claude SDK generation state loop', () => {
  test('marks board item ready when SDK modifies target markdown without active pending question', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    onQuery = async () => {
      await patchGeneratedSections(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-session-ready' }]
    }

    const result = await claude.generateWorkspaceBoardItem({ kind: 'learning', id: created.item.id })

    expect(result.status).toBe('ready')
    expect(result.sdkSessionId).toBe('sdk-session-ready')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('ready')
    expect(queryMock).toHaveBeenCalledOnce()
  })

  test('marks board item needs_reply when generated session has active Pending Question', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    onQuery = async () => {
      await patchGeneratedSections(created.item.id, 'status: active\nquestion: 你想先学哪部分？\n')
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-session-question' }]
    }

    const result = await claude.generateWorkspaceBoardItem({ kind: 'learning', id: created.item.id })

    expect(result.status).toBe('needs_reply')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('needs_reply')
  })

  test('marks board item error when SDK returns text but does not modify files', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    onQuery = () => [
      { type: 'assistant', message: { content: [{ type: 'text', text: '我会生成计划。' }] }, session_id: 'sdk-session-text-only' },
      { type: 'result', subtype: 'success', result: '我会生成计划。', session_id: 'sdk-session-text-only' }
    ]

    const result = await claude.generateWorkspaceBoardItem({ kind: 'learning', id: created.item.id })

    expect(result.status).toBe('error')
    expect(result.error).toContain('did not modify')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('error')
  })

  test('marks board item error when SDK leaves detail placeholders intact', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    onQuery = async () => {
      await patchSessionOnly(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-session-placeholder' }]
    }

    const result = await claude.generateWorkspaceBoardItem({ kind: 'learning', id: created.item.id })

    expect(result.status).toBe('error')
    expect(result.error).toContain('required sections')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('error')
  })

  test('passes custom model through SDK options', async () => {
    const { workspace, claude } = await loadModules()
    await writeSettings({ claudeModel: 'deepseek-v4-pro' })
    const created = await createLearningFixture(workspace)
    onQuery = async () => {
      await patchGeneratedSections(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-session-model' }]
    }

    await claude.generateWorkspaceBoardItem({ kind: 'learning', id: created.item.id })

    expect(queryMock.mock.calls[0][0].options.model).toBe('deepseek-v4-pro')
    expect(queryMock.mock.calls[0][0].options.maxTurns).toBe(12)
    expect(queryMock.mock.calls[0][0].prompt).toContain('不要先调用 Read')
    expect(queryMock.mock.calls[0][0].prompt).toContain('不要联网')
  })

  test('generation prompt uses absolute workspace target paths', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    onQuery = async () => {
      await patchGeneratedSections(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-session-paths' }]
    }

    await claude.generateWorkspaceBoardItem({ kind: 'learning', id: created.item.id })

    const prompt = queryMock.mock.calls[0][0].prompt
    expect(prompt).toContain(join(workspaceRoot, 'learning', `${created.item.id}.md`))
    expect(prompt).toContain(join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-${created.item.id}.md`))
  })

  test('generates ready office task only when task detail, phase analysis, and session plan are replaced', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createWorkFixture(workspace)
    onQuery = async () => {
      await patchWorkGeneratedSections(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-work-ready' }]
    }

    const result = await claude.generateWorkspaceBoardItem({ kind: 'work', id: created.item.id })

    expect(result.status).toBe('ready')
    expect(result.sdkSessionId).toBe('sdk-work-ready')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('ready')
    const prompt = queryMock.mock.calls[0][0].prompt
    expect(prompt).toContain(join(workspaceRoot, 'tasks', `${created.item.id}.md`))
    expect(prompt).toContain(join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-work-${created.item.id}.md`))
    expect(prompt).toContain(join(tempRoot, 'workdir'))
    expect(prompt).toContain('不得修改 frontmatter')
    expect(prompt).toContain('只更新任务详情文件的 "## 任务详情"、"## 阶段分析"、"## AI Summary"')
  })

  test('marks office generation error when SDK only changes session', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createWorkFixture(workspace)
    onQuery = async () => {
      await patchWorkSessionOnly(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-work-session-only' }]
    }

    const result = await claude.generateWorkspaceBoardItem({ kind: 'work', id: created.item.id })

    expect(result.status).toBe('error')
    expect(result.error).toContain('required sections')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('error')
  })

  test('does not leave board item generating when SDK rejects model', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    onQuery = () => {
      throw new Error('model rejected')
    }

    const result = await claude.generateWorkspaceBoardItem({ kind: 'learning', id: created.item.id })

    expect(result.status).toBe('error')
    expect(result.error).toContain('model rejected')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('error')
  })

  test('uses result text only when assistant text is empty', async () => {
    const { claude } = await loadModules()
    onQuery = () => [
      { type: 'assistant', message: { content: [{ type: 'text', text: 'OK' }] }, session_id: 'sdk-session-chat' },
      { type: 'result', subtype: 'success', result: 'OK', session_id: 'sdk-session-chat' }
    ]

    const result = await claude.sendClaudeChat({ kind: 'daily', message: 'ping' })

    expect(result.error).toBeUndefined()
    expect(result.ok).toBe(true)
    expect(result.text).toBe('OK')
  })

  test('persists daily chat turns when a session id is provided', async () => {
    const { workspace, claude } = await loadModules()
    const daily = await workspace.createDailySession({ message: '今天整理一下' })
    onQuery = () => [
      { type: 'assistant', message: { content: [{ type: 'text', text: '可以，先列三件事。' }] }, session_id: 'sdk-session-daily' }
    ]

    const result = await claude.sendClaudeChat({
      kind: 'daily',
      message: '继续',
      sessionId: daily.session.id,
      sessionFile: daily.session.file
    })
    const timeline = await workspace.readActiveSessionTimeline({ kind: 'daily', sessionId: daily.session.id })

    expect(result.ok).toBe(true)
    expect(result.sessionUpdatedAt).toBeTruthy()
    expect(timeline.messages.map((message) => message.text)).toEqual(expect.arrayContaining(['继续', '可以，先列三件事。']))
  })

  test('does not duplicate initial daily user turn when replying to a newly created session', async () => {
    const { workspace, claude } = await loadModules()
    const daily = await workspace.createDailySession({ message: '今天整理一下' })
    onQuery = () => [
      { type: 'assistant', message: { content: [{ type: 'text', text: '先列三件事。' }] }, session_id: 'sdk-session-daily-first' }
    ]

    await claude.sendClaudeChat({
      kind: 'daily',
      message: '今天整理一下',
      sessionId: daily.session.id,
      sessionFile: daily.session.file
    })
    const timeline = await workspace.readActiveSessionTimeline({ kind: 'daily', sessionId: daily.session.id })

    expect(timeline.messages.filter((message) => message.role === 'user' && message.text === '今天整理一下')).toHaveLength(1)
    expect(timeline.messages.map((message) => message.text)).toContain('先列三件事。')
  })

  test('generates and persists a Claude file organize plan from strict JSON', async () => {
    const { workspace, claude } = await loadModules()
    const sourceDir = join(tempRoot, 'source')
    await mkdir(sourceDir, { recursive: true })
    await writeFile(join(sourceDir, 'research.md'), 'research', 'utf8')
    await writeFile(join(sourceDir, 'logo.pdf'), 'pdf', 'utf8')
    await workspace.addWorkspacePathEntries([join(sourceDir, 'research.md'), join(sourceDir, 'logo.pdf')])
    onQuery = () => [
      {
        type: 'assistant',
        message: {
          content: [{
            type: 'text',
            text: JSON.stringify({
              groups: [{ id: 'docs', name: '研究资料', reason: '研究和文档归档' }],
              items: [
                { fileId: 'f001', groupId: 'docs', reason: 'Markdown 研究记录' },
                { fileId: 'f002', groupId: 'docs', reason: 'PDF 资料' }
              ]
            })
          }]
        },
        session_id: 'sdk-file-plan'
      }
    ]

    const result = await claude.generateFileOrganizePlan({ ruleId: 'type' })
    const saved = await workspace.readFileOrganizePlan()

    expect(result.ok).toBe(true)
    expect(result.status).toBe('draft')
    expect(result.sdkSessionId).toBe('sdk-file-plan')
    expect(result.groups[0]).toMatchObject({ id: 'docs', name: '研究资料' })
    expect(saved?.planId).toBe(result.planId)
    expect(await readFile(join(workspaceRoot, 'files', 'ORGANIZE.md'), 'utf8')).toContain('"fileId": "f001"')
    expect(queryMock.mock.calls[0][0].prompt).toContain('严格 JSON')
    expect(queryMock.mock.calls[0][0].prompt).toContain('只整理 files/INDEX.md 登记的入口本身')
  })

  test('returns error for invalid Claude file organize JSON without changing file index', async () => {
    const { workspace, claude } = await loadModules()
    const sourceDir = join(tempRoot, 'source')
    await mkdir(sourceDir, { recursive: true })
    await writeFile(join(sourceDir, 'research.md'), 'research', 'utf8')
    await workspace.addWorkspacePathEntries([join(sourceDir, 'research.md')])
    const indexBefore = await readFile(join(workspaceRoot, 'files', 'INDEX.md'), 'utf8')
    onQuery = () => [{ type: 'assistant', message: { content: [{ type: 'text', text: 'not json' }] }, session_id: 'sdk-file-error' }]

    const result = await claude.generateFileOrganizePlan({ ruleId: 'type' })

    expect(result.ok).toBe(false)
    expect(result.status).toBe('error')
    expect(result.error).toContain('valid JSON')
    expect(await readFile(join(workspaceRoot, 'files', 'INDEX.md'), 'utf8')).toBe(indexBefore)
  })

  test('rejects duplicate file ids in Claude file organize plan', async () => {
    const { workspace, claude } = await loadModules()
    const sourceDir = join(tempRoot, 'source')
    await mkdir(sourceDir, { recursive: true })
    await writeFile(join(sourceDir, 'research.md'), 'research', 'utf8')
    await workspace.addWorkspacePathEntries([join(sourceDir, 'research.md')])
    onQuery = () => [{
      type: 'assistant',
      message: {
        content: [{
          type: 'text',
          text: JSON.stringify({
            groups: [
              { id: 'docs', name: '研究资料', reason: '文档' },
              { id: 'archive', name: '归档', reason: '归档' }
            ],
            items: [
              { fileId: 'f001', groupId: 'docs', reason: '第一次' },
              { fileId: 'f001', groupId: 'archive', reason: '重复' }
            ]
          })
        }]
      }
    }]

    const result = await claude.generateFileOrganizePlan({ ruleId: 'type' })

    expect(result.ok).toBe(false)
    expect(result.status).toBe('error')
    expect(result.error).toContain('Duplicate fileId')
  })

  test('applies a persisted file organize plan and updates files index paths', async () => {
    const { workspace } = await loadModules()
    const sourceDir = join(tempRoot, 'source')
    const targetDir = join(tempRoot, 'target')
    await mkdir(sourceDir, { recursive: true })
    await mkdir(join(targetDir, '研究资料'), { recursive: true })
    await writeFile(join(sourceDir, 'research.md'), 'research', 'utf8')
    await writeFile(join(targetDir, '研究资料', 'research.md'), 'existing', 'utf8')
    await workspace.addWorkspacePathEntries([join(sourceDir, 'research.md')])
    await workspace.writeFileOrganizePlan({
      planId: 'plan-test',
      ruleId: 'type',
      ruleName: '按文件类型',
      status: 'draft',
      generatedAt: '2026-05-03T10:00:00.000Z',
      groups: [{ id: 'docs', name: '研究资料', reason: '研究和文档归档' }],
      items: [{ fileId: 'f001', groupId: 'docs', reason: 'Markdown 研究记录' }],
      errors: []
    })

    const result = await workspace.applyFileOrganizePlan({ planId: 'plan-test', targetDir })

    expect(result.status).toBe('applied')
    expect(result.items[0]).toMatchObject({ fileId: 'f001', status: 'moved' })
    expect(await stat(join(targetDir, '研究资料', 'research-1.md'))).toBeTruthy()
    await expect(stat(join(sourceDir, 'research.md'))).rejects.toThrow()
    const files = await workspace.listWorkspaceFiles()
    expect(files[0]).toMatchObject({ id: 'f001', name: 'research-1.md', path: join(targetDir, '研究资料', 'research-1.md') })
  })

  test('rolls back moved files when files index write fails during apply', async () => {
    const { workspace } = await loadModules()
    const sourceDir = join(tempRoot, 'source')
    const targetDir = join(tempRoot, 'target')
    await mkdir(sourceDir, { recursive: true })
    await writeFile(join(sourceDir, 'research.md'), 'research', 'utf8')
    await workspace.addWorkspacePathEntries([join(sourceDir, 'research.md')])
    await workspace.writeFileOrganizePlan({
      planId: 'plan-rollback',
      ruleId: 'type',
      ruleName: '按文件类型',
      status: 'draft',
      generatedAt: '2026-05-03T10:00:00.000Z',
      groups: [{ id: 'docs', name: '研究资料', reason: '研究和文档归档' }],
      items: [{ fileId: 'f001', groupId: 'docs', reason: 'Markdown 研究记录' }],
      errors: []
    })
    const indexBefore = await readFile(join(workspaceRoot, 'files', 'INDEX.md'), 'utf8')
    failNextFileIndexWrite = true

    await expect(workspace.applyFileOrganizePlan({ planId: 'plan-rollback', targetDir })).rejects.toThrow('mock file index write failed')

    expect(await readFile(join(sourceDir, 'research.md'), 'utf8')).toBe('research')
    await expect(stat(join(targetDir, '研究资料', 'research.md'))).rejects.toThrow()
    expect(await readFile(join(workspaceRoot, 'files', 'INDEX.md'), 'utf8')).toBe(indexBefore)
    expect((await workspace.readFileOrganizePlan())?.status).toBe('draft')
  })

  test('serializes concurrent apply calls for the same file organize plan', async () => {
    const { workspace } = await loadModules()
    const sourceDir = join(tempRoot, 'source')
    const targetDir = join(tempRoot, 'target')
    await mkdir(sourceDir, { recursive: true })
    await writeFile(join(sourceDir, 'research.md'), 'research', 'utf8')
    await workspace.addWorkspacePathEntries([join(sourceDir, 'research.md')])
    await workspace.writeFileOrganizePlan({
      planId: 'plan-concurrent',
      ruleId: 'type',
      ruleName: '按文件类型',
      status: 'draft',
      generatedAt: '2026-05-03T10:00:00.000Z',
      groups: [{ id: 'docs', name: '研究资料', reason: '研究和文档归档' }],
      items: [{ fileId: 'f001', groupId: 'docs', reason: 'Markdown 研究记录' }],
      errors: []
    })
    gateFirstOrganizeRename = true

    const results = await Promise.all([
      workspace.applyFileOrganizePlan({ planId: 'plan-concurrent', targetDir }),
      workspace.applyFileOrganizePlan({ planId: 'plan-concurrent', targetDir })
    ])

    expect(results.map((result) => result.status)).toEqual(['applied', 'applied'])
    expect(organizeRenameCalls).toBe(1)
    expect(await readFile(join(targetDir, '研究资料', 'research.md'), 'utf8')).toBe('research')
    await expect(stat(join(sourceDir, 'research.md'))).rejects.toThrow()
    await expect(stat(join(targetDir, '研究资料', 'research-1.md'))).rejects.toThrow()
    const files = await workspace.listWorkspaceFiles()
    expect(files).toHaveLength(1)
    expect(files[0]).toMatchObject({ id: 'f001', name: 'research.md', path: join(targetDir, '研究资料', 'research.md') })
    expect((await workspace.readFileOrganizePlan())?.status).toBe('applied')
  })

  test('reply pending question clears active question and marks item ready', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    await patchGeneratedSections(created.item.id, 'status: active\nquestion: 你想先学哪部分？\n')
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'needs_reply' })
    onQuery = async () => {
      await patchReplyResult(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-reply-ready' }]
    }

    const result = await claude.replyPendingQuestion({ kind: 'learning', id: created.item.id, message: '先学配置' })

    expect(result.error).toBeUndefined()
    expect(result.ok).toBe(true)
    expect(result.status).toBe('ready')
    expect(result.sdkSessionId).toBe('sdk-reply-ready')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('ready')
  })

  test('reply pending question keeps item needs_reply when Claude asks another active question', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    await patchGeneratedSections(created.item.id, 'status: active\nquestion: 你想先学哪部分？\n')
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'needs_reply' })
    onQuery = async () => {
      await patchReplyResult(created.item.id, 'status: active\nquestion: 每天能投入多久？\n')
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-reply-question' }]
    }

    const result = await claude.replyPendingQuestion({ kind: 'learning', id: created.item.id, message: '先学配置' })

    expect(result.ok).toBe(true)
    expect(result.status).toBe('needs_reply')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('needs_reply')
  })

  test('reply pending question returns error and preserves needs_reply when SDK does not modify files', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    await patchGeneratedSections(created.item.id, 'status: active\nquestion: 你想先学哪部分？\n')
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'needs_reply' })
    onQuery = () => [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-reply-noop' }]

    const result = await claude.replyPendingQuestion({ kind: 'learning', id: created.item.id, message: '先学配置' })

    expect(result.ok).toBe(false)
    expect(result.status).toBe('needs_reply')
    expect(result.error).toContain('did not modify')
    expect(result.items.find((item) => item.id === created.item.id)?.aiState).toBe('needs_reply')
  })

  test('ensure learning quiz triggers SDK when ready item has no cards', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    await patchGeneratedSections(created.item.id)
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'ready' })
    onQuery = async () => {
      await patchQuizCards(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-quiz-cards' }]
    }

    const result = await claude.ensureLearningQuiz({ kind: 'learning', id: created.item.id })

    expect(result.ok).toBe(true)
    expect(result.generated).toBe(true)
    expect(result.sdkSessionId).toBe('sdk-quiz-cards')
    expect(result.cards).toHaveLength(5)
    expect(result.cards[0]).toMatchObject({ id: 'q001', level: 'unknown' })
    expect(queryMock).toHaveBeenCalledOnce()
  })

  test('ensure learning quiz shares one SDK generation across concurrent calls', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    await patchGeneratedSections(created.item.id)
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'ready' })
    onQuery = async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
      await patchQuizCards(created.item.id)
      return [{ type: 'result', subtype: 'success', result: 'ok', session_id: 'sdk-quiz-shared' }]
    }

    const [first, second] = await Promise.all([
      claude.ensureLearningQuiz({ kind: 'learning', id: created.item.id }),
      claude.ensureLearningQuiz({ kind: 'learning', id: created.item.id })
    ])

    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    expect(first.cards).toHaveLength(5)
    expect(second.cards).toHaveLength(5)
    expect(queryMock).toHaveBeenCalledOnce()
  })

  test('ensure learning quiz reuses existing cards without SDK', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    await patchGeneratedSections(created.item.id)
    await patchQuizCards(created.item.id)
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'ready' })

    const result = await claude.ensureLearningQuiz({ kind: 'learning', id: created.item.id })

    expect(result.ok).toBe(true)
    expect(result.generated).toBe(false)
    expect(result.cards).toHaveLength(5)
    expect(queryMock).not.toHaveBeenCalled()
  })

  test('ensure learning quiz returns error when SDK does not write cards', async () => {
    const { workspace, claude } = await loadModules()
    const created = await createLearningFixture(workspace)
    await patchGeneratedSections(created.item.id)
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'ready' })
    onQuery = () => [{ type: 'result', subtype: 'success', result: 'I made cards', session_id: 'sdk-quiz-noop' }]

    const result = await claude.ensureLearningQuiz({ kind: 'learning', id: created.item.id })

    expect(result.ok).toBe(false)
    expect(result.error).toContain('did not write valid quiz cards')
    expect(result.cards).toEqual([])
  })
})
