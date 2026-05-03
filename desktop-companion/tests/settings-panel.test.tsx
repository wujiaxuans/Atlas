// @vitest-environment jsdom
import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { SettingsPanel } from '../src/renderer/components/settings/SettingsPanel'

const baseSettings: WorkspaceSettings = {
  onboardingCompleted: true,
  chatStyle: '直接',
  dailyAvgHours: 4,
  learningPreference: '先拆目标，再用问题检查理解',
  outputLanguage: '简体中文',
  nickname: '',
  occupation: '',
  userDetails: '',
  todayStatusOptions: '悠闲 / 放松',
  workspacePath: 'E:/tx_AIProduct/default-workspace',
  claudeCliPath: 'auto-detect',
  claudeEnv: '系统环境变量',
  claudeVariables: '',
  claudeModel: 'default'
}

beforeEach(() => {
  window.electron = {
    getWorkspaceSettings: vi.fn().mockResolvedValue(baseSettings),
    saveWorkspaceSettings: vi.fn(async (settings: WorkspaceSettings) => settings),
    detectClaudeConfig: vi.fn(),
    validateClaudeConfig: vi.fn().mockResolvedValue({
      ok: true,
      resolvedPath: 'C:/Users/test/claude.exe',
      model: 'deepseek-v4-pro',
      sdkSessionId: 'sdk-test'
    })
  } as unknown as Window['electron']
})

afterEach(() => {
  cleanup()
})

describe('SettingsPanel Claude config', () => {
  test('custom model input saves DeepSeek model name', async () => {
    const user = userEvent.setup()
    render(<SettingsPanel />)

    await user.click(await screen.findByRole('button', { name: '配置' }))
    await user.selectOptions(screen.getByLabelText('Claude 模型'), 'custom')
    await user.type(screen.getByLabelText('自定义模型'), 'deepseek-v4-pro')
    await user.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => {
      expect(window.electron.saveWorkspaceSettings).toHaveBeenCalledWith(expect.objectContaining({
        claudeModel: 'deepseek-v4-pro'
      }))
    })
  })

  test('changing model after validation resets status to untested', async () => {
    const user = userEvent.setup()
    render(<SettingsPanel />)

    await user.click(await screen.findByRole('button', { name: '配置' }))
    await user.click(screen.getByRole('button', { name: '测试连接' }))
    expect(await screen.findByText(/sdk-test/)).toBeTruthy()

    await user.selectOptions(screen.getByLabelText('Claude 模型'), 'claude-sonnet-4-20250514')

    expect(screen.getByText('未验证')).toBeTruthy()
  })
})
