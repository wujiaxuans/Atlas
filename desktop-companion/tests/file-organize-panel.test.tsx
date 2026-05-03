// @vitest-environment jsdom
import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MainPanel } from '../src/renderer/components/main/WebMainPanel'

const fileEntry: WorkspaceFile = {
  id: 'f001',
  name: 'research.md',
  type: 'file',
  path: 'E:/tmp/research.md',
  lastOpened: '2026-05-03T10:00:00.000Z'
}

const plan: FileOrganizePlanResult = {
  ok: true,
  planId: 'plan-20260503',
  ruleId: 'type',
  ruleName: '按文件类型',
  status: 'draft',
  generatedAt: '2026-05-03T10:10:00.000Z',
  groups: [{ id: 'docs', name: '研究资料', reason: '研究和文档归档' }],
  items: [{
    fileId: 'f001',
    fileName: 'research.md',
    currentPath: 'E:/tmp/research.md',
    groupId: 'docs',
    groupName: '研究资料',
    reason: 'Markdown 研究记录',
    status: 'planned'
  }],
  errors: []
}

beforeEach(() => {
  window.electron = {
    setMainPanel: vi.fn(),
    listWorkspaceFiles: vi.fn().mockResolvedValue([fileEntry]),
    listFileOrganizeRules: vi.fn().mockResolvedValue([]),
    readFileOrganizePlan: vi.fn().mockResolvedValue(null),
    generateFileOrganizePlan: vi.fn().mockResolvedValue(plan),
    applyFileOrganizePlan: vi.fn().mockResolvedValue({
      ...plan,
      status: 'applied',
      items: [{ ...plan.items[0], status: 'moved', targetPath: 'E:/target/研究资料/research.md' }]
    }),
    addWorkspacePaths: vi.fn().mockResolvedValue([fileEntry]),
    openWorkspacePath: vi.fn().mockResolvedValue(''),
    saveFileOrganizeRules: vi.fn().mockResolvedValue([])
  } as unknown as Window['electron']
})

afterEach(() => {
  cleanup()
})

describe('Files organize panel', () => {
  test('generates a persisted Claude organize plan and applies it', async () => {
    const user = userEvent.setup()
    render(<MainPanel tab="files" />)

    await screen.findByText('research.md')
    await user.click(screen.getByRole('button', { name: /整理/ }))
    await user.click(await screen.findByText('按文件类型'))

    expect(await screen.findByText('研究资料')).toBeTruthy()
    expect(screen.getByText('Markdown 研究记录')).toBeTruthy()
    expect(screen.queryByText(/前端模拟状态/)).toBeNull()
    expect(window.electron.generateFileOrganizePlan).toHaveBeenCalledWith({ ruleId: 'type' })

    await user.click(screen.getByRole('button', { name: /应用整理/ }))

    await waitFor(() => {
      expect(window.electron.applyFileOrganizePlan).toHaveBeenCalledWith({ planId: 'plan-20260503' })
      expect(window.electron.listWorkspaceFiles).toHaveBeenCalledTimes(2)
    })
  })
})
