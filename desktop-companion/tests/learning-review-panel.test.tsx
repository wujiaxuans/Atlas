// @vitest-environment jsdom
import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MainPanel } from '../src/renderer/components/main/WebMainPanel'

const learningItem: WorkspaceBoardItem = {
  kind: 'learning',
  id: 'l001',
  title: 'Claude Code',
  status: 'doing',
  nextAction: '完成复盘',
  files: 0,
  updatedAt: '2026-05-03T10:00:00.000Z',
  summary: '已生成学习计划',
  priority: 2,
  aiState: 'ready',
  file: 'learning/l001.md',
  reviewRound: 0
}

const reviewedItem: WorkspaceBoardItem = {
  ...learningItem,
  status: 'done',
  reviewRound: 1
}

const cards: LearningQuizCard[] = [
  {
    id: 'q001',
    question: '什么是 CLAUDE.md？',
    answer: 'CLAUDE.md 是项目级长期上下文。',
    source: '学习详情',
    createdAt: '2026-05-03T10:00:00.000Z',
    level: 'known',
    userAnswer: '项目上下文',
    answeredAt: '2026-05-03T10:10:00.000Z'
  },
  {
    id: 'q002',
    question: 'hooks 解决什么问题？',
    answer: '自动化工具调用前后检查。',
    source: '学习计划',
    createdAt: '2026-05-03T10:00:00.000Z',
    level: 'learning',
    userAnswer: '自动检查',
    answeredAt: '2026-05-03T10:11:00.000Z'
  }
]

function reviewResponse(overrides: Partial<LearningReviewResult> = {}): LearningReviewResult {
  return {
    ok: true,
    status: 'ready',
    reviewRound: 0,
    nextReviewDate: '2026-05-06',
    stats: { known: 1, learning: 1, unknown: 0, unanswered: 1 },
    weakCards: [
      cards[1],
      { ...cards[0], id: 'q003', question: '未作答题', answer: '标准答案', level: 'unknown', userAnswer: '', answeredAt: undefined }
    ],
    reviewMarkdown: '## Review\n',
    error: undefined,
    ...overrides
  }
}

beforeEach(() => {
  window.electron = {
    setMainPanel: vi.fn(),
    listWorkspaceBoard: vi.fn().mockResolvedValue([learningItem]),
    readWorkspaceBoardItemDetail: vi.fn().mockResolvedValue({ detailMarkdown: '', sessionMarkdown: '' }),
    readSessionTimeline: vi.fn().mockResolvedValue({ session: null, messages: [] }),
    ensureLearningQuiz: vi.fn().mockResolvedValue({ ok: true, generated: false, cards }),
    getLearningReview: vi.fn().mockResolvedValue(reviewResponse()),
    completeLearningReview: vi.fn().mockResolvedValue({
      ok: true,
      items: [reviewedItem],
      reviewRound: 1,
      nextReviewDate: '2026-05-04',
      summary: '本轮答题 2 张，薄弱 1 张。'
    })
  } as unknown as Window['electron']
})

afterEach(() => {
  cleanup()
})

describe('Learning review panel', () => {
  test('renders stats, weak cards, diagnoses, and recall input', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="learn" />)

    await user.click(await screen.findByRole('tab', { name: '复盘' }))

    expect(await screen.findByText('熟练 1')).toBeTruthy()
    expect(screen.getByText('了解 1')).toBeTruthy()
    expect(screen.getByText('不懂 0')).toBeTruthy()
    expect(screen.getByText('未作答 1')).toBeTruthy()
    expect(screen.getByText('hooks 解决什么问题？')).toBeTruthy()
    expect(screen.getByText('未作答题')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: '概念没懂' }).length).toBeGreaterThan(0)
    expect(screen.getByPlaceholderText('> 用自己的话重建这个主题...')).toBeTruthy()
  })

  test('disables submit until recall text is entered, then refreshes board round', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="learn" />)

    await user.click(await screen.findByRole('tab', { name: '复盘' }))
    const submit = await screen.findByRole('button', { name: '完成本轮复盘' })
    expect((submit as HTMLButtonElement).disabled).toBe(true)
    await user.type(screen.getByPlaceholderText('> 用自己的话重建这个主题...'), '我会先解释 CLAUDE.md，再说明 hooks 的用途。')
    await user.click(screen.getAllByRole('button', { name: '表达不完整' })[0])
    await user.type(screen.getByPlaceholderText('补充学习策略或上下文'), '继续练习 hooks')
    await user.click(submit)

    await waitFor(() => {
      expect(window.electron.completeLearningReview).toHaveBeenCalledWith({
        kind: 'learning',
        id: 'l001',
        recallText: '我会先解释 CLAUDE.md，再说明 hooks 的用途。',
        diagnoses: [{ cardId: 'q002', reason: '表达不完整' }],
        notes: '继续练习 hooks'
      })
    })
    expect((await screen.findAllByText('复盘1')).length).toBeGreaterThan(0)
  })

  test('shows not ready state', async () => {
    const user = userEvent.setup()
    ;(window.electron.listWorkspaceBoard as any).mockResolvedValueOnce([{ ...learningItem, aiState: 'generating' }])
    ;(window.electron.getLearningReview as any).mockResolvedValue(reviewResponse({ ok: false, status: 'not_ready', error: '先完成学习内容生成' }))
    render(<MainPanel tab="learn" />)
    await user.click(await screen.findByRole('tab', { name: '复盘' }))
    expect(await screen.findByText('先完成学习内容生成')).toBeTruthy()
  })

  test('shows no quiz cards state', async () => {
    const user = userEvent.setup()
    ;(window.electron.listWorkspaceBoard as any).mockResolvedValueOnce([learningItem])
    ;(window.electron.getLearningReview as any).mockResolvedValue(reviewResponse({ ok: false, status: 'no_quiz_cards', stats: { known: 0, learning: 0, unknown: 0, unanswered: 0 }, weakCards: [], error: '先进入 Quiz 生成/创建闪卡' }))
    render(<MainPanel tab="learn" />)
    await user.click(await screen.findByRole('tab', { name: '复盘' }))
    expect(await screen.findByText('先进入 Quiz 生成/创建闪卡')).toBeTruthy()
  })

  test('shows no attempts state', async () => {
    const user = userEvent.setup()
    ;(window.electron.listWorkspaceBoard as any).mockResolvedValueOnce([learningItem])
    ;(window.electron.getLearningReview as any).mockResolvedValue(reviewResponse({ status: 'no_attempts', stats: { known: 0, learning: 0, unknown: 0, unanswered: 2 }, weakCards: [], error: undefined }))
    render(<MainPanel tab="learn" />)
    await user.click(await screen.findByRole('tab', { name: '复盘' }))
    expect(await screen.findByText('没有有效检索记录，下次复盘设为明天')).toBeTruthy()
  })

  test('shows review load errors inline', async () => {
    const user = userEvent.setup()
    ;(window.electron.listWorkspaceBoard as any).mockResolvedValueOnce([learningItem])
    ;(window.electron.getLearningReview as any).mockRejectedValue(new Error('读取 Review 数据失败'))
    render(<MainPanel tab="learn" />)
    await user.click(await screen.findByRole('tab', { name: '复盘' }))
    expect(await screen.findByText('读取 Review 数据失败')).toBeTruthy()
  })
})
