// @vitest-environment jsdom
import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MainPanel } from '../src/renderer/components/main/WebMainPanel'

const officeItem: WorkspaceBoardItem = {
  kind: 'work',
  id: 't001',
  title: '办公 P0',
  status: 'doing',
  nextAction: '继续执行',
  files: 1,
  updatedAt: '2026-05-03T10:00:00.000Z',
  summary: '已生成办公执行计划',
  priority: 1,
  aiState: 'ready',
  file: 'tasks/t001.md',
  workDir: 'E:/tx_AIProduct/desktop-companion'
}

const officeItemB: WorkspaceBoardItem = {
  ...officeItem,
  id: 't002',
  title: '办公 P0 B',
  file: 'tasks/t002.md'
}

const officeSession: WorkspaceSession = {
  id: 's001',
  mode: 'work',
  title: '办公 P0',
  updatedAt: '2026-05-03T10:00:00.000Z',
  file: 'sessions/2026-05-03-work-t001.md',
  taskId: 't001'
}

beforeEach(() => {
  window.electron = {
    setMainPanel: vi.fn(),
    listWorkspaceBoard: vi.fn().mockResolvedValue([officeItem]),
    readWorkspaceBoardItemDetail: vi.fn().mockResolvedValue({
      item: officeItem,
      detailMarkdown: `## 任务详情

### Goal
把办公 P0 推到可验收。

### 要实现的功能
- 真实读取任务详情
- 绑定办公 session 对话

### Next Action
发送一条办公对话

## 阶段分析

### 小目标
- [ ] 完成办公闭环

### 风险与阻塞
- session 绑定缺失

### 流程图
\`\`\`text
任务目标 -> 执行检查 -> 标记完成
\`\`\`

## AI Summary

办公任务已生成。`,
      sessionMarkdown: ''
    }),
    readSessionTimeline: vi.fn().mockResolvedValue({
      session: officeSession,
      messages: [{ role: 'assistant', text: '办公 session 已加载', timestamp: '2026-05-03T10:00:00.000Z' }]
    }),
    createWorkspaceBoardItem: vi.fn().mockResolvedValue({ item: officeItem, items: [officeItem] }),
    generateWorkspaceBoardItem: vi.fn().mockResolvedValue({ status: 'ready', items: [officeItem] }),
    updateWorkspaceBoardItem: vi.fn().mockResolvedValue([{ ...officeItem, status: 'done' }]),
    sendClaudeMessage: vi.fn().mockResolvedValue({ ok: true, text: '继续推进办公任务。' }),
    openWorkspacePath: vi.fn()
  } as unknown as Window['electron']
})

afterEach(() => {
  cleanup()
})

describe('Office P0 panel', () => {
  test('requires title and work directory before creating a work item', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="office" />)

    await screen.findAllByText('办公 P0')
    await user.click(screen.getByRole('button', { name: '新建任务' }))

    const createButton = screen.getByRole('button', { name: '创建' }) as HTMLButtonElement
    expect(createButton.disabled).toBe(true)

    await user.type(screen.getByPlaceholderText('任务目标'), '新办公任务')
    expect(createButton.disabled).toBe(true)

    await user.type(screen.getByPlaceholderText(/例如：E:\/tx_AIProduct\/web/), 'E:/tx_AIProduct/desktop-companion')
    expect(createButton.disabled).toBe(false)
    await user.click(createButton)

    await waitFor(() => {
      expect(window.electron.createWorkspaceBoardItem).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'work',
        title: '新办公任务',
        workDir: 'E:/tx_AIProduct/desktop-companion'
      }))
    })
  })

  test('renders generated office sections and sends chat with task session binding', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="office" />)

    await user.click(await screen.findByRole('tab', { name: '任务详情' }))
    expect(await screen.findByText('把办公 P0 推到可验收。')).toBeTruthy()
    expect(screen.getByText('真实读取任务详情')).toBeTruthy()

    await user.click(screen.getByRole('tab', { name: '阶段分析' }))
    expect(await screen.findByText('完成办公闭环')).toBeTruthy()
    expect(screen.getByText('session 绑定缺失')).toBeTruthy()
    expect(screen.getByText('任务目标 -> 执行检查 -> 标记完成')).toBeTruthy()

    await user.click(screen.getByRole('tab', { name: '对话' }))
    await screen.findByText('办公 session 已加载')
    await user.type(screen.getByPlaceholderText('输入消息，Atlas 会写入当前 session'), '继续办公')
    await user.click(screen.getByRole('button', { name: '发送' }))

    await waitFor(() => {
      expect(window.electron.sendClaudeMessage).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'office',
        parentId: 't001',
        sessionId: 's001',
        sessionFile: 'sessions/2026-05-03-work-t001.md',
        itemTitle: '办公 P0'
      }))
      expect(window.electron.readWorkspaceBoardItemDetail).toHaveBeenCalledWith({ kind: 'work', id: 't001' })
    })
  })

  test('clears previous office detail when the next task detail fails to load', async () => {
    const user = userEvent.setup()
    vi.mocked(window.electron.listWorkspaceBoard).mockResolvedValue([officeItem, officeItemB])
    vi.mocked(window.electron.readWorkspaceBoardItemDetail).mockImplementation(async (input) => {
      if (input.id === 't002') throw new Error('detail missing')
      return {
        item: officeItem,
        detailMarkdown: `## 任务详情

### Goal
只属于任务 A 的详情。

## 阶段分析

### 小目标
- A 的阶段
`,
        sessionMarkdown: ''
      }
    })

    render(<MainPanel tab="office" />)

    await user.click(await screen.findByRole('tab', { name: '任务详情' }))
    expect(await screen.findByText('只属于任务 A 的详情。')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /办公 P0 B/ }))

    await waitFor(() => {
      expect(screen.getByText('读取任务详情失败')).toBeTruthy()
    })
    expect(screen.queryByText('只属于任务 A 的详情。')).toBeNull()
  })
})
