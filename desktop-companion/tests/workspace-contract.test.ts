import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

let tempRoot = ''
let workspaceRoot = ''
let userDataRoot = ''
let failNextBoardWrite = false

function expectedReviewDate(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

async function loadWorkspace(options: { writeSettings?: boolean } = {}) {
  const writeSettings = options.writeSettings ?? true
  vi.resetModules()
  vi.doMock('fs/promises', async () => {
    const actual = await vi.importActual<typeof import('fs/promises')>('fs/promises')
    return {
      ...actual,
      writeFile: async (path: Parameters<typeof actual.writeFile>[0], data: Parameters<typeof actual.writeFile>[1], options?: Parameters<typeof actual.writeFile>[2]) => {
        if (failNextBoardWrite && String(path).endsWith(join('learning', 'BOARD.md'))) {
          failNextBoardWrite = false
          throw new Error('mock board write failed')
        }
        return actual.writeFile(path, data, options)
      }
    }
  })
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
  if (writeSettings) {
    await writeFile(
      join(userDataRoot, 'atlas-settings.json'),
      JSON.stringify({ workspacePath: workspaceRoot }),
      'utf8'
    )
  }

  return import('../src/main/workspace.ts')
}

beforeEach(async () => {
  tempRoot = await vi.fn(async () => '').mockImplementation(async () => {
    const { mkdtemp } = await import('node:fs/promises')
    return mkdtemp(join(tmpdir(), 'atlas-workspace-test-'))
  })()
  workspaceRoot = join(tempRoot, 'workspace')
  userDataRoot = join(tempRoot, 'userData')
  failNextBoardWrite = false
  await mkdir(workspaceRoot, { recursive: true })
})

afterEach(async () => {
  vi.doUnmock('electron')
  vi.doUnmock('fs/promises')
  if (tempRoot) await rm(tempRoot, { recursive: true, force: true })
})

describe('workspace board contract', () => {
  test('creates a learning item without work_dir and keeps ai_state visible', async () => {
    const workspace = await loadWorkspace()

    const result = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '中文 Markdown 表格',
      status: 'todo',
      priority: 2,
      content: '学习目标',
      materials: '资料 A | 资料 B'
    })

    expect(result.item.aiState).toBe('generating')
    expect(result.item.kind).toBe('learning')
    const itemFile = await readFile(join(workspaceRoot, result.item.file), 'utf8')
    expect(itemFile).not.toContain('work_dir:')
    expect(itemFile).toContain('review_round: 0')

    const board = await readFile(join(workspaceRoot, 'learning', 'BOARD.md'), 'utf8')
    expect(board).toContain('| l001 | 中文 Markdown 表格 | todo | 2 | generating |')
  })

  test('requires workDir for work items and writes it to task frontmatter', async () => {
    const workspace = await loadWorkspace()

    await expect(workspace.createWorkspaceBoardItem({
      kind: 'work',
      title: '办公任务',
      status: 'doing',
      priority: 1,
      content: '交付说明',
      materials: 'E:/legacy-should-not-be-workdir'
    })).rejects.toThrow('workDir is required')

    const result = await workspace.createWorkspaceBoardItem({
      kind: 'work',
      title: '办公任务',
      status: 'doing',
      priority: 1,
      content: '交付说明',
      workDir: 'E:/tx_AIProduct/desktop-companion'
    })

    const taskFile = await readFile(join(workspaceRoot, result.item.file), 'utf8')
    expect(taskFile).toContain('work_dir: "E:/tx_AIProduct/desktop-companion"')
    expect(taskFile).not.toContain('E:/legacy-should-not-be-workdir')

    const today = new Date().toISOString().slice(0, 10)
    const sessionIndex = await readFile(join(workspaceRoot, 'sessions', 'INDEX.md'), 'utf8')
    expect(sessionIndex).toContain('| s001 | work |  | t001 | 办公任务 |')
    const sessionFile = await readFile(join(workspaceRoot, 'sessions', `${today}-work-${result.item.id}.md`), 'utf8')
    expect(sessionFile).toContain('task_id: t001')

    const updatedItems = await workspace.updateWorkspaceBoardItem('work', result.item.id, { status: 'done', aiState: 'ready' })
    expect(updatedItems.find((item) => item.id === result.item.id)?.status).toBe('done')
    expect(updatedItems.find((item) => item.id === result.item.id)?.aiState).toBe('ready')

    const updatedTaskFile = await readFile(join(workspaceRoot, result.item.file), 'utf8')
    expect(updatedTaskFile).toContain('status: done')
    expect(updatedTaskFile).toContain('work_dir: "E:/tx_AIProduct/desktop-companion"')
    const board = await readFile(join(workspaceRoot, 'tasks', 'BOARD.md'), 'utf8')
    expect(board).toContain('| t001 | 办公任务 | done | 1 | ready |')
  })

  test('rolls back item files when session creation fails mid-transaction', async () => {
    const workspace = await loadWorkspace()
    await writeFile(join(workspaceRoot, 'sessions'), 'not a directory', 'utf8')

    await expect(workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '需要回滚',
      status: 'todo',
      priority: 3
    })).rejects.toThrow()

    await expect(stat(join(workspaceRoot, 'learning', 'l001.md'))).rejects.toThrow()
    await expect(readFile(join(workspaceRoot, 'learning', 'BOARD.md'), 'utf8')).rejects.toThrow()
  })

  test('restores sessions index when board write fails after session creation', async () => {
    const workspace = await loadWorkspace()
    await mkdir(join(workspaceRoot, 'learning', 'BOARD.md'), { recursive: true })

    await expect(workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '索引回滚',
      status: 'todo',
      priority: 3
    })).rejects.toThrow()

    const sessionIndex = await readFile(join(workspaceRoot, 'sessions', 'INDEX.md'), 'utf8')
    expect(sessionIndex).not.toContain('| s001 |')
    await expect(stat(join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-l001.md`))).rejects.toThrow()
  })

  test('restores existing board and session rows when later board write fails', async () => {
    const workspace = await loadWorkspace()
    const existing = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '既有学习项',
      status: 'todo',
      priority: 2
    })
    const originalBoard = await readFile(join(workspaceRoot, 'learning', 'BOARD.md'), 'utf8')
    const originalSessions = await readFile(join(workspaceRoot, 'sessions', 'INDEX.md'), 'utf8')
    failNextBoardWrite = true

    await expect(workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '失败新学习项',
      status: 'todo',
      priority: 3
    })).rejects.toThrow()

    expect(await readFile(join(workspaceRoot, 'learning', 'BOARD.md'), 'utf8')).toBe(originalBoard)
    expect(await readFile(join(workspaceRoot, 'sessions', 'INDEX.md'), 'utf8')).toBe(originalSessions)
    await expect(stat(join(workspaceRoot, 'learning', 'l002.md'))).rejects.toThrow()
    await expect(stat(join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-l002.md`))).rejects.toThrow()
    expect(existing.item.id).toBe('l001')
  })

  test('updates ai_state through board service without patching unsupported states', async () => {
    const workspace = await loadWorkspace()
    const created = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '状态更新',
      status: 'todo',
      priority: 3
    })

    const items = await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'ready' })

    expect(items.find((item) => item.id === created.item.id)?.aiState).toBe('ready')
    const board = await readFile(join(workspaceRoot, 'learning', 'BOARD.md'), 'utf8')
    expect(board).toContain('| l001 | 状态更新 | todo | 3 | ready |')
  })

  test('default workspace template contains no live generated board rows', async () => {
    const defaultWorkspace = resolve(__dirname, '..', '..', 'default-workspace')
    const learningBoard = await readFile(join(defaultWorkspace, 'learning', 'BOARD.md'), 'utf8')
    const sessionsIndex = await readFile(join(defaultWorkspace, 'sessions', 'INDEX.md'), 'utf8')
    const learningFiles = await readdir(join(defaultWorkspace, 'learning'))
    const sessionFiles = await readdir(join(defaultWorkspace, 'sessions'))

    expect(learningBoard).not.toMatch(/\| l\d+/)
    expect(learningBoard).not.toMatch(/\|.*\| generating \|/)
    expect(sessionsIndex).not.toMatch(/\| s\d+ \| study /)
    expect(learningFiles.filter((name) => /^l\d+\.md$/.test(name))).toEqual([])
    expect(sessionFiles.filter((name) => /-study-l\d+\.md$/.test(name))).toEqual([])
    await expect(stat(join(defaultWorkspace, 'files', 'ORGANIZE.md'))).rejects.toThrow()
  })

  test('runtime fallback seeds a userData workspace instead of writing default template', async () => {
    const templateRoot = join(resolve(tempRoot, '..'), 'default-workspace')
    await mkdir(join(templateRoot, 'learning'), { recursive: true })
    await mkdir(join(templateRoot, 'sessions'), { recursive: true })
    await writeFile(join(templateRoot, 'learning', 'BOARD.md'), '# Learning Board\n\n## 当前列表\n\n| id | title | status | priority | ai_state | next_action | updated_at | file |\n|---|---|---|---|---|---|---|---|\n', 'utf8')
    await writeFile(join(templateRoot, 'sessions', 'INDEX.md'), '# Sessions Index\n\n## 当前列表\n\n| id | mode | item_id | task_id | title | parent_status | started_at | updated_at | file |\n|---|---|---|---|---|---|---|---|---|\n', 'utf8')

    const workspace = await loadWorkspace({ writeSettings: false })
    const result = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '运行态隔离',
      status: 'todo',
      priority: 2
    })

    const runtimeBoard = await readFile(join(userDataRoot, 'workspace', 'learning', 'BOARD.md'), 'utf8')
    const templateBoard = await readFile(join(templateRoot, 'learning', 'BOARD.md'), 'utf8')
    expect(result.item.id).toBe('l001')
    expect(runtimeBoard).toContain('| l001 | 运行态隔离 | todo | 2 | generating |')
    expect(templateBoard).not.toContain('| l001 |')
    expect(workspace.getDefaultWorkspaceRoot()).toBe(join(userDataRoot, 'workspace'))
  })

  test('creates learning quiz cards in item markdown', async () => {
    const workspace = await loadWorkspace()
    const created = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '真实闪卡',
      status: 'todo',
      priority: 2
    })

    const result = await workspace.createLearningQuizCard({
      kind: 'learning',
      id: created.item.id,
      question: '什么是持久化闪卡？',
      answer: '写入学习项 Markdown 的 Quiz 表。',
      source: '手动新增'
    })

    expect(result.cards).toHaveLength(1)
    expect(result.cards[0]).toMatchObject({ id: 'q001', question: '什么是持久化闪卡？', level: 'unknown' })
    const itemFile = await readFile(join(workspaceRoot, created.item.file), 'utf8')
    expect(itemFile).toContain('## Quiz')
    expect(itemFile).toContain('| q001 | 什么是持久化闪卡？ | 写入学习项 Markdown 的 Quiz 表。 | 手动新增 |')
  })

  test('saves learning quiz attempts in active session markdown', async () => {
    const workspace = await loadWorkspace()
    const created = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '练习记录',
      status: 'todo',
      priority: 2
    })

    const result = await workspace.saveLearningQuizAttempt({
      kind: 'learning',
      id: created.item.id,
      cardId: 'q001',
      level: 'known',
      userAnswer: '我的回答'
    })

    expect(result.ok).toBe(true)
    const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-${created.item.id}.md`)
    const session = await readFile(sessionFile, 'utf8')
    expect(session).toContain('| card_id | level | user_answer | answered_at |')
    expect(session).toContain('| q001 | known | 我的回答 |')
  })

  test('gets learning review stats, weak cards, and existing review markdown', async () => {
    const workspace = await loadWorkspace()
    const created = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '复盘读取',
      status: 'doing',
      priority: 2
    })
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'ready' })
    await workspace.createLearningQuizCard({ kind: 'learning', id: created.item.id, question: '已掌握题', answer: 'A', source: '测试' })
    await workspace.createLearningQuizCard({ kind: 'learning', id: created.item.id, question: '薄弱题', answer: 'B', source: '测试' })
    await workspace.createLearningQuizCard({ kind: 'learning', id: created.item.id, question: '未作答题', answer: 'C', source: '测试' })
    await workspace.saveLearningQuizAttempt({ kind: 'learning', id: created.item.id, cardId: 'q001', level: 'known', userAnswer: 'A' })
    await workspace.saveLearningQuizAttempt({ kind: 'learning', id: created.item.id, cardId: 'q002', level: 'learning', userAnswer: '不完整' })

    const review = await workspace.getLearningReview({ kind: 'learning', id: created.item.id })

    expect(review.ok).toBe(true)
    expect(review.reviewRound).toBe(0)
    expect(review.stats).toMatchObject({ known: 1, learning: 1, unknown: 0, unanswered: 1 })
    expect(review.weakCards.map((card) => card.id)).toEqual(['q002', 'q003'])
    expect(review.reviewMarkdown).toContain('## Review')
  })

  test('completes learning review and updates frontmatter, board, and session review', async () => {
    const workspace = await loadWorkspace()
    const created = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '复盘完成',
      status: 'doing',
      priority: 2
    })
    await workspace.updateWorkspaceBoardItem('learning', created.item.id, { aiState: 'ready' })
    await workspace.createLearningQuizCard({
      kind: 'learning',
      id: created.item.id,
      question: '什么是复盘？',
      answer: '基于练习记录总结掌握状态。',
      source: '学习详情'
    })
    await workspace.saveLearningQuizAttempt({
      kind: 'learning',
      id: created.item.id,
      cardId: 'q001',
      level: 'learning',
      userAnswer: '总结掌握状态'
    })

    const result = await workspace.completeLearningReview({
      kind: 'learning',
      id: created.item.id,
      recallText: '复盘是基于练习结果重新解释主题并安排下一次间隔。',
      diagnoses: [{ cardId: 'q001', reason: '表达不完整' }],
      notes: '需要继续练习术语解释'
    })

    expect(result.ok).toBe(true)
    expect(result.reviewRound).toBe(1)
    expect(result.nextReviewDate).toBe(expectedReviewDate(3))
    expect(result.items.find((item) => item.id === created.item.id)).toMatchObject({ status: 'done', aiState: 'ready', reviewRound: 1 })
    const itemFile = await readFile(join(workspaceRoot, created.item.file), 'utf8')
    expect(itemFile).toContain('status: done')
    expect(itemFile).toContain('review_round: 1')
    expect(itemFile).toContain(`next_review_date: ${result.nextReviewDate}`)
    const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-${created.item.id}.md`)
    const session = await readFile(sessionFile, 'utf8')
    expect(session).toContain('## Review')
    expect(session).toContain('known: 0')
    expect(session).toContain('learning: 1')
    expect(session).toContain('unknown: 0')
    expect(session).toContain('unanswered: 0')
    expect(session).toContain('复盘是基于练习结果重新解释主题')
    expect(session).toContain('q001: 表达不完整')
    expect(session).toContain('需要继续练习术语解释')
    expect(session).toContain('q001')
    expect(session).toContain('## Retrospective')
  })

  test('completes learning review with zero quiz attempts', async () => {
    const workspace = await loadWorkspace()
    const created = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '无答题复盘',
      status: 'doing',
      priority: 2
    })

    const result = await workspace.completeLearningReview({
      kind: 'learning',
      id: created.item.id,
      recallText: '没有答题记录时，先用自己的话记录当前理解。',
      diagnoses: [],
      notes: '先记录一次手动复盘'
    })

    expect(result.ok).toBe(true)
    expect(result.reviewRound).toBe(1)
    expect(result.nextReviewDate).toBe(expectedReviewDate(1))
    const sessionFile = join(workspaceRoot, 'sessions', `${new Date().toISOString().slice(0, 10)}-study-${created.item.id}.md`)
    const session = await readFile(sessionFile, 'utf8')
    expect(session).toContain('total_answered: 0')
    expect(session).toContain('known: 0')
    expect(session).toContain('learning: 0')
    expect(session).toContain('unknown: 0')
    expect(session).toContain('先记录一次手动复盘')
  })

  test('schedules all-known reviews by current review round', async () => {
    const workspace = await loadWorkspace()
    const created = await workspace.createWorkspaceBoardItem({
      kind: 'learning',
      title: '全熟练复盘',
      status: 'doing',
      priority: 2
    })
    await workspace.createLearningQuizCard({ kind: 'learning', id: created.item.id, question: '熟练题', answer: 'A', source: '测试' })
    await workspace.saveLearningQuizAttempt({ kind: 'learning', id: created.item.id, cardId: 'q001', level: 'known', userAnswer: 'A' })

    const first = await workspace.completeLearningReview({ kind: 'learning', id: created.item.id, recallText: '第一次主动回忆', diagnoses: [] })
    const second = await workspace.completeLearningReview({ kind: 'learning', id: created.item.id, recallText: '第二次主动回忆', diagnoses: [] })
    const third = await workspace.completeLearningReview({ kind: 'learning', id: created.item.id, recallText: '第三次主动回忆', diagnoses: [] })

    expect(first.nextReviewDate).toBe(expectedReviewDate(7))
    expect(second.nextReviewDate).toBe(expectedReviewDate(7))
    expect(third.nextReviewDate).toBe(expectedReviewDate(14))
  })
})
