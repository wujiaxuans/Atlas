// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MiniDock } from '../src/renderer/components/mini/MiniDock'
import { useUIStore } from '../src/renderer/store/ui'

const session = {
  id: 's001',
  mode: 'study' as const,
  title: 'Claude Code session',
  updatedAt: '2026-05-03T10:00:00.000Z',
  file: 'sessions/2026-05-03-study-l001.md',
  itemId: 'l001'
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

function resetStore() {
  useUIStore.setState({
    windowState: 'mini',
    miniState: 'idle',
    dockMode: 'daily',
    mainView: 'daily',
    overlayView: null,
    quickSession: null
  })
}

function dataTransferFor(kind: 'learn' | 'office', id: string, title: string) {
  const dragKey = kind === 'learn' ? 'text/learning-item-id' : 'text/work-task-id'
  return {
    types: [dragKey, 'application/x-atlas-card-title'],
    dropEffect: 'move',
    getData: (key: string) => {
      if (key === dragKey) return id
      if (key === 'application/x-atlas-card-title') return title
      return ''
    }
  }
}

beforeEach(() => {
  resetStore()
  window.electron = {
    setMiniDockSize: vi.fn(),
    setMiniDock: vi.fn(),
    setMainPanel: vi.fn(),
    hideMiniDockIfNearEdge: vi.fn(),
    onMiniDockHidden: vi.fn(),
    openOverlayWindow: vi.fn(),
    updateWorkspaceBoardItem: vi.fn().mockResolvedValue([]),
    readSessionTimeline: vi.fn().mockResolvedValue({
      session,
      messages: [{ role: 'assistant', text: '真实 session 已加载', timestamp: '2026-05-03T10:00:00.000Z' }]
    }),
    sendClaudeMessage: vi.fn().mockResolvedValue({ ok: true, text: '继续推进学习计划。' }),
    createDailySession: vi.fn().mockResolvedValue({
      session: { ...session, id: 'sDaily', mode: 'daily', file: 'sessions/2026-05-03-daily-sDaily.md', itemId: undefined },
      sessions: []
    }),
    ensureLearningQuiz: vi.fn().mockResolvedValue({ ok: true, generated: false, cards }),
    saveLearningQuizAttempt: vi.fn().mockResolvedValue({ ok: true, cards: [{ ...cards[0], level: 'known' }] })
  } as unknown as Window['electron']
})

afterEach(() => {
  cleanup()
})

describe('MiniDock workspace sync', () => {
  test('loads dropped learning session and sends replies with parent/session identity', async () => {
    const user = userEvent.setup()
    useUIStore.setState({ miniState: 'drag_wait', dockMode: 'learn' })
    render(<MiniDock />)

    fireEvent.drop(screen.getByText('拖入学习看板卡片，或打开学习页'), {
      dataTransfer: dataTransferFor('learn', 'l001', 'Claude Code')
    })

    expect(await screen.findByText('真实 session 已加载')).toBeTruthy()
    await user.type(screen.getByPlaceholderText('输入轻量回复'), '继续')
    await user.click(screen.getByRole('button', { name: 'SEND' }))

    await waitFor(() => {
      expect(window.electron.readSessionTimeline).toHaveBeenCalledWith({ kind: 'learn', parentId: 'l001' })
      expect(window.electron.sendClaudeMessage).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'learn',
        parentId: 'l001',
        sessionId: 's001',
        sessionFile: 'sessions/2026-05-03-study-l001.md',
        itemTitle: 'Claude Code',
        message: '继续'
      }))
    })
  })

  test('opens real flashcards from an attached learning session', async () => {
    const user = userEvent.setup()
    useUIStore.setState({ miniState: 'drag_wait', dockMode: 'learn' })
    render(<MiniDock />)

    fireEvent.drop(screen.getByText('拖入学习看板卡片，或打开学习页'), {
      dataTransfer: dataTransferFor('learn', 'l001', 'Claude Code')
    })

    await user.click(await screen.findByRole('button', { name: '抽查闪卡' }))
    expect(await screen.findByText('什么是 CLAUDE.md？')).toBeTruthy()

    expect(window.electron.ensureLearningQuiz).toHaveBeenCalledWith({ kind: 'learning', id: 'l001' })
  })

  test('loads dropped office session and shows send failures inline', async () => {
    const user = userEvent.setup()
    ;(window.electron.readSessionTimeline as any).mockResolvedValueOnce({
      session: { ...session, mode: 'work', taskId: 'w001', itemId: undefined, file: 'sessions/2026-05-03-work-w001.md' },
      messages: [{ role: 'assistant', text: '办公 session 已加载', timestamp: '2026-05-03T10:00:00.000Z' }]
    })
    ;(window.electron.sendClaudeMessage as any).mockRejectedValueOnce(new Error('Claude failed'))
    useUIStore.setState({ miniState: 'drag_wait', dockMode: 'office' })
    render(<MiniDock />)

    fireEvent.drop(screen.getByText('拖入工作看板卡片，或打开办公页'), {
      dataTransfer: dataTransferFor('office', 'w001', 'Demo Task')
    })

    expect(await screen.findByText('办公 session 已加载')).toBeTruthy()
    await user.type(screen.getByPlaceholderText('输入轻量回复'), '继续办公')
    await user.click(screen.getByRole('button', { name: 'SEND' }))

    await waitFor(() => {
      expect(window.electron.sendClaudeMessage).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'office',
        parentId: 'w001'
      }))
      expect(screen.getByText('Claude 调用失败，请检查设置里的 CLI 配置。')).toBeTruthy()
    })
  })

  test('daily message sends Claude chat with created session id', async () => {
    const user = userEvent.setup()
    render(<MiniDock />)

    await user.type(screen.getByPlaceholderText('和 Atlas 说点什么'), '今天整理一下')
    await user.click(screen.getByRole('button', { name: 'SEND' }))

    await waitFor(() => {
      expect(window.electron.createDailySession).toHaveBeenCalledWith({ message: '今天整理一下' })
      expect(window.electron.sendClaudeMessage).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'daily',
        message: '今天整理一下',
        sessionId: 'sDaily',
        sessionFile: 'sessions/2026-05-03-daily-sDaily.md'
      }))
    })
  })

  test('active nudge custom reply enters learning selection instead of unbound quick session', async () => {
    const user = userEvent.setup()
    useUIStore.setState({ miniState: 'message', dockMode: 'learn' })
    render(<MiniDock />)

    await user.click(screen.getByRole('button', { name: /其他回答/ }))

    expect(await screen.findByText('拖入学习看板卡片，或打开学习页')).toBeTruthy()
    expect(screen.queryByPlaceholderText('输入轻量回复')).toBeNull()
  })

  test('loads real learning quiz cards and saves MiniDock mastery attempts', async () => {
    const user = userEvent.setup()
    useUIStore.setState({
      miniState: 'quick_session',
      dockMode: 'learn',
      quickSession: {
        kind: 'learn',
        mode: 'flashcard',
        title: 'Claude Code',
        parentId: 'l001',
        messages: []
      }
    })
    render(<MiniDock />)

    expect(await screen.findByText('什么是 CLAUDE.md？')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '熟练' }))

    await waitFor(() => {
      expect(window.electron.ensureLearningQuiz).toHaveBeenCalledWith({ kind: 'learning', id: 'l001' })
      expect(window.electron.saveLearningQuizAttempt).toHaveBeenCalledWith({
        kind: 'learning',
        id: 'l001',
        cardId: 'q001',
        level: 'known',
        userAnswer: ''
      })
    })
  })
})
