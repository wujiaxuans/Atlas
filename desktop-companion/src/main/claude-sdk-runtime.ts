import { existsSync, statSync } from 'fs'
import { dirname, join, resolve } from 'path'
import { spawn } from 'child_process'
import type { Options, SpawnedProcess, SpawnOptions } from '@anthropic-ai/claude-agent-sdk'
import type { WorkspaceSettings } from './workspace'
import { CLAUDIAN_ATTRIBUTION } from './claudian-attribution'

export interface ClaudeRuntimeConfig {
  options: Options
  resolvedPath: string
  model: string
}

export interface ParsedClaudeEnv {
  env: Record<string, string>
  error?: string
}

const CLAUDE_CODE_PACKAGE = ['node_modules', '@anthropic-ai', 'claude-code']
const CLAUDE_CODE_ENTRYPOINTS = [
  ['bin', process.platform === 'win32' ? 'claude.exe' : 'claude'],
  ['cli.js'],
  ['cli-wrapper.cjs']
]

export function parseClaudeEnvironmentVariables(value: string): ParsedClaudeEnv {
  const env: Record<string, string> = {}
  const lines = value.split(/\r?\n/)

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('#')) continue

    const equals = line.indexOf('=')
    if (equals <= 0) {
      return { env: {}, error: `Invalid env line ${index + 1}: expected KEY=value` }
    }

    const key = line.slice(0, equals).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      return { env: {}, error: `Invalid env key on line ${index + 1}: ${key}` }
    }
    env[key] = line.slice(equals + 1)
  }

  return { env }
}

export function buildClaudeRuntimeConfig(settings: WorkspaceSettings, workspaceRoot: string, abortController: AbortController): ClaudeRuntimeConfig {
  const resolvedPath = resolveClaudeExecutable(settings.claudeCliPath)
  if (!resolvedPath) throw new Error('CLI not found')

  const parsedEnv = parseClaudeEnvironmentVariables(settings.claudeVariables || '')
  if (parsedEnv.error) throw new Error(parsedEnv.error)

  const env: Record<string, string | undefined> = {
    ...process.env,
    ...parsedEnv.env,
    CLAUDE_AGENT_SDK_CLIENT_APP: 'atlas-desktop-companion'
  }
  const model = normalizeClaudeModel(settings.claudeModel)
  const options: Options = {
    cwd: workspaceRoot,
    env,
    pathToClaudeCodeExecutable: resolvedPath,
    abortController,
    permissionMode: 'acceptEdits',
    allowedTools: ['Read', 'Write', 'Edit', 'MultiEdit']
  }
  if (requiresNode(resolvedPath)) {
    options.spawnClaudeCodeProcess = createCustomSpawnFunction(buildEnhancedPath(env.PATH, resolvedPath))
  }
  if (model) options.model = model

  void CLAUDIAN_ATTRIBUTION
  return {
    options,
    resolvedPath,
    model: model || 'default'
  }
}

export function normalizeClaudeModel(model: string): string {
  const value = model.trim()
  if (!value || value === 'default') return ''
  return value
}

export function resolveClaudeExecutable(input: string): string {
  const value = input && input !== 'auto-detect' ? input.trim() : ''
  const explicit = value ? resolve(value) : ''

  if (explicit) {
    const normalized = normalizeClaudePath(explicit)
    if (normalized) return normalized
  }

  const pathEntries = splitPath(process.env.PATH || '')
  const names = process.platform === 'win32'
    ? ['claude.exe', 'claude.cmd', 'claude.bat', 'claude']
    : ['claude']

  for (const dir of pathEntries) {
    for (const name of names) {
      const normalized = normalizeClaudePath(join(dir, name))
      if (normalized) return normalized
    }
  }

  return ''
}

function normalizeClaudePath(candidate: string): string {
  if (!isExistingFile(candidate)) return ''
  if (process.platform === 'win32' && /\.(cmd|bat)$/i.test(candidate)) {
    return findClaudePackageExecutable(dirname(candidate)) || ''
  }
  return candidate
}

function findClaudePackageExecutable(npmBinDir: string): string {
  const roots = [
    npmBinDir,
    join(npmBinDir, 'node_modules', '@anthropic-ai', 'claude-code'),
    join(npmBinDir, '..', 'node_modules', '@anthropic-ai', 'claude-code')
  ]

  for (const root of roots) {
    for (const entry of CLAUDE_CODE_ENTRYPOINTS) {
      const fullPath = entry.length === 1
        ? join(root, ...CLAUDE_CODE_PACKAGE, ...entry)
        : join(root, ...CLAUDE_CODE_PACKAGE, ...entry)
      if (isExistingFile(fullPath)) return fullPath

      const direct = join(root, ...entry)
      if (isExistingFile(direct)) return direct
    }
  }

  return ''
}

function isExistingFile(path: string): boolean {
  try {
    return existsSync(path) && statSync(path).isFile()
  } catch {
    return false
  }
}

function splitPath(value: string): string[] {
  return value.split(process.platform === 'win32' ? ';' : ':').map((entry) => entry.trim()).filter(Boolean)
}

function buildEnhancedPath(pathValue: string | undefined, executablePath: string): string {
  const dir = dirname(executablePath)
  const entries = [dir, ...splitPath(pathValue || '')]
  const seen = new Set<string>()
  return entries.filter((entry) => {
    const key = process.platform === 'win32' ? entry.toLowerCase() : entry
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).join(process.platform === 'win32' ? ';' : ':')
}

export function createCustomSpawnFunction(enhancedPath: string): (options: SpawnOptions) => SpawnedProcess {
  return (options: SpawnOptions): SpawnedProcess => {
    let command = options.command
    let args = options.args
    const env: Record<string, string | undefined> = { ...options.env, PATH: enhancedPath }

    if (requiresNode(command)) {
      args = [command, ...args]
      command = findNodeExecutable(enhancedPath) || 'node'
    }

    const child = spawn(command, args, {
      cwd: options.cwd,
      env,
      shell: false,
      windowsHide: true,
      stdio: ['pipe', 'pipe', env.DEBUG_CLAUDE_AGENT_SDK ? 'pipe' : 'ignore']
    })
    const abort = (): void => {
      if (!child.killed) child.kill('SIGTERM')
    }
    options.signal.addEventListener('abort', abort, { once: true })
    child.once('exit', () => options.signal.removeEventListener('abort', abort))
    return child as SpawnedProcess
  }
}

function requiresNode(command: string): boolean {
  return /\.(js|cjs|mjs)$/i.test(command)
}

function findNodeExecutable(pathValue: string): string {
  const names = process.platform === 'win32' ? ['node.exe', 'node'] : ['node']
  for (const dir of splitPath(pathValue)) {
    for (const name of names) {
      const candidate = join(dir, name)
      if (isExistingFile(candidate)) return candidate
    }
  }
  return ''
}
