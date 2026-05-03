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
  nextAction: '练习闪卡',
  files: 0,
  updatedAt: '2026-05-03T10:00:00.000Z',
  summary: '已生成学习计划',
  priority: 2,
  aiState: 'ready',
  file: 'learning/l001.md'
}

const cards: LearningQuizCard[] = [{
  id: 'q001',
  question: '什么是 CLAUDE.md？',
  answer: 'CLAUDE.md 是项目级长期上下文。',
  source: '学习详情',
  createdAt: '2026-05-03T10:00:00.000Z',
  level: 'unknown',
  userAnswer: ''
}]

beforeEach(() => {
  window.electron = {
    setMainPanel: vi.fn(),
    listWorkspaceBoard: vi.fn().mockResolvedValue([learningItem]),
    readWorkspaceBoardItemDetail: vi.fn().mockResolvedValue({ detailMarkdown: '', sessionMarkdown: '' }),
    readSessionTimeline: vi.fn().mockResolvedValue({ session: null, messages: [] }),
    ensureLearningQuiz: vi.fn().mockResolvedValue({ ok: true, generated: false, cards }),
    saveLearningQuizAttempt: vi.fn().mockResolvedValue({
      ok: true,
      card: { ...cards[0], level: 'known', userAnswer: '项目上下文' },
      cards: [{ ...cards[0], level: 'known', userAnswer: '项目上下文' }]
    }),
    createLearningQuizCard: vi.fn().mockResolvedValue({
      ok: true,
      card: { ...cards[0], id: 'q002', question: '什么是 hooks？', answer: '自动化工具调用前后检查。' },
      cards: [...cards, { ...cards[0], id: 'q002', question: '什么是 hooks？', answer: '自动化工具调用前后检查。' }]
    })
  } as unknown as Window['electron']
})

afterEach(() => {
  cleanup()
})

describe('Learning Quiz panel', () => {
  test('loads persisted cards and saves mastery attempts', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="learn" />)

    await user.click(await screen.findByRole('tab', { name: 'Quiz' }))

    expect(await screen.findByText('什么是 CLAUDE.md？')).toBeTruthy()
    expect(screen.queryByText(/FRONTEND MOCK/)).toBeNull()
    await user.type(screen.getByPlaceholderText('先写下你的答案，再翻面。'), '项目上下文')
    await user.click(screen.getByRole('button', { name: '熟练' }))

    await waitFor(() => {
      expect(window.electron.ensureLearningQuiz).toHaveBeenCalledWith({ kind: 'learning', id: 'l001' })
      expect(window.electron.saveLearningQuizAttempt).toHaveBeenCalledWith({
        kind: 'learning',
        id: 'l001',
        cardId: 'q001',
        level: 'known',
        userAnswer: '项目上下文'
      })
    })
  })

  test('creates manual persisted quiz card', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="learn" />)

    await user.click(await screen.findByRole('tab', { name: 'Quiz' }))
    await user.click(await screen.findByTitle('新建闪卡'))
    await user.type(screen.getByPlaceholderText('问题'), '什么是 hooks？')
    await user.type(screen.getByPlaceholderText('标准答案'), '自动化工具调用前后检查。')
    await user.type(screen.getByPlaceholderText('来源'), '手动新增')
    await user.click(screen.getByRole('button', { name: '创建闪卡' }))

    await waitFor(() => {
      expect(window.electron.createLearningQuizCard).toHaveBeenCalledWith({
        kind: 'learning',
        id: 'l001',
        question: '什么是 hooks？',
        answer: '自动化工具调用前后检查。',
        source: '手动新增'
      })
    })
  })
})
