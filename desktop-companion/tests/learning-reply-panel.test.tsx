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
  status: 'todo',
  nextAction: '回答追问',
  files: 0,
  updatedAt: '2026-05-03T10:00:00.000Z',
  summary: '等待回复',
  priority: 2,
  aiState: 'needs_reply',
  file: 'learning/l001.md'
}

beforeEach(() => {
  window.electron = {
    setMainPanel: vi.fn(),
    listWorkspaceBoard: vi.fn().mockResolvedValue([learningItem]),
    readSessionTimeline: vi.fn().mockResolvedValue({
      session: { id: 's001', mode: 'study', title: 'Claude Code', updatedAt: 'now', file: 'sessions/s001.md', itemId: 'l001' },
      messages: [],
      pendingQuestion: {
        active: true,
        question: '你想先学命令还是配置？',
        options: ['先学命令', '先学配置'],
        raw: 'status: active\nquestion: 你想先学命令还是配置？'
      }
    }),
    replyPendingQuestion: vi.fn().mockResolvedValue({
      ok: true,
      status: 'ready',
      items: [{ ...learningItem, aiState: 'ready' }]
    })
  } as unknown as Window['electron']
})

afterEach(() => {
  cleanup()
})

describe('Learning pending question reply panel', () => {
  test('shows active pending question and submits reply through IPC', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="learn" />)

    expect(await screen.findByText('你想先学命令还是配置？')).toBeTruthy()
    await user.click(screen.getByText('先学配置'))
    await user.click(screen.getByRole('button', { name: '回复追问' }))

    await waitFor(() => {
      expect(window.electron.replyPendingQuestion).toHaveBeenCalledWith({
        kind: 'learning',
        id: 'l001',
        message: '先学配置'
      })
    })
  })
})
