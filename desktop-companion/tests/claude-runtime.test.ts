import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { buildClaudeRuntimeConfig, resolveClaudeExecutable } from '../src/main/claude-sdk-runtime'
import type { WorkspaceSettings } from '../src/main/workspace'

let tempRoot = ''

function settings(claudeCliPath: string): WorkspaceSettings {
  return {
    onboardingCompleted: true,
    chatStyle: '直接',
    dailyAvgHours: 4,
    learningPreference: '',
    outputLanguage: '简体中文',
    nickname: '',
    occupation: '',
    userDetails: '',
    todayStatusOptions: '',
    workspacePath: tempRoot,
    claudeCliPath,
    claudeEnv: '系统环境变量',
    claudeVariables: '',
    claudeModel: 'default'
  }
}

beforeEach(async () => {
  const { mkdtemp } = await import('node:fs/promises')
  tempRoot = await mkdtemp(join(tmpdir(), 'atlas-claude-runtime-'))
})

afterEach(async () => {
  if (tempRoot) await rm(tempRoot, { recursive: true, force: true })
})

describe('Claude SDK runtime config', () => {
  test('resolves Windows npm shim to native claude executable', async () => {
    const npmRoot = join(tempRoot, 'npm')
    const cmdPath = join(npmRoot, 'claude.cmd')
    const exePath = join(npmRoot, 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')
    await mkdir(join(npmRoot, 'node_modules', '@anthropic-ai', 'claude-code', 'bin'), { recursive: true })
    await writeFile(cmdPath, '@echo off', 'utf8')
    await writeFile(exePath, '', 'utf8')

    expect(resolveClaudeExecutable(cmdPath)).toBe(exePath)
  })

  test('uses SDK default spawn for native executable', async () => {
    const exePath = join(tempRoot, 'claude.exe')
    await writeFile(exePath, '', 'utf8')

    const runtime = buildClaudeRuntimeConfig(settings(exePath), tempRoot, new AbortController())

    expect(runtime.options.spawnClaudeCodeProcess).toBeUndefined()
  })

  test('uses custom spawn for node entrypoint', async () => {
    const entryPath = join(tempRoot, 'cli.js')
    await writeFile(entryPath, '', 'utf8')

    const runtime = buildClaudeRuntimeConfig(settings(entryPath), tempRoot, new AbortController())

    expect(runtime.options.spawnClaudeCodeProcess).toBeTypeOf('function')
  })
})
