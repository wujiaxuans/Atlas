import { execFile } from 'child_process'
import { promisify } from 'util'
import { appendActiveSessionTurn, getDefaultWorkspaceRoot, readWorkspaceSettings } from './workspace'

const execFileAsync = promisify(execFile)

interface ClaudeCommandInvocation {
  command: string
  args: string[]
  label: string
}

export interface ClaudeChatInput {
  kind: 'daily' | 'learn' | 'office'
  message: string
  parentId?: string
  sessionId?: string
  sessionFile?: string
  itemTitle?: string
  itemSummary?: string
}

export interface ClaudeChatResult {
  text: string
  ok: boolean
  error?: string
  sessionUpdatedAt?: string
}

export async function sendClaudeChat(input: ClaudeChatInput): Promise<ClaudeChatResult> {
  const message = input.message.trim()
  if (!message) {
    return { ok: false, text: '请输入要发送的内容。', error: 'empty_message' }
  }

  const settings = await readWorkspaceSettings()
  const command = getClaudeCommand(settings.claudeCliPath)
  if (!command) {
    return { ok: false, text: 'Claude CLI 路径无效，请在设置中重新检测或填写绝对路径。', error: 'invalid_claude_cli_path' }
  }
  const claudeArgs = [
    '-p',
    '--model',
    settings.claudeModel || 'sonnet',
    buildClaudePrompt(input, settings)
  ]

  try {
    const invocation = buildClaudeCommandInvocation(command, claudeArgs)
    const { stdout, stderr } = await execFileAsync(invocation.command, invocation.args, {
      cwd: getDefaultWorkspaceRoot(),
      windowsHide: true,
      windowsVerbatimArguments: invocation.command === 'cmd.exe',
      timeout: 120000,
      maxBuffer: 1024 * 1024 * 4
    })
    const text = String(stdout || '').trim()
    const warning = String(stderr || '').trim()

    if (text) {
      const sessionUpdatedAt = await persistClaudeTurn(input, message, text)
      return { ok: true, text, sessionUpdatedAt }
    }
    return {
      ok: false,
      text: warning || 'Claude 没有返回内容。',
      error: warning || 'empty_response'
    }
  } catch (error) {
    return {
      ok: false,
      text: `Claude 调用失败（${command.label}）：${error instanceof Error ? error.message : String(error)}`,
      error: 'claude_failed'
    }
  }
}

async function persistClaudeTurn(input: ClaudeChatInput, userText: string, assistantText: string): Promise<string | undefined> {
  if (input.kind !== 'learn' && input.kind !== 'office') return undefined
  return appendActiveSessionTurn({
    kind: input.kind,
    parentId: input.parentId,
    sessionId: input.sessionId,
    sessionFile: input.sessionFile,
    userText,
    assistantText
  })
}

function getClaudeCommand(claudeCliPath: string): { path: string, label: string } | null {
  const command = claudeCliPath && claudeCliPath !== 'auto-detect' ? claudeCliPath.trim() : 'claude'
  const label = command === 'claude' ? 'claude' : command
  if (command === 'claude') return { path: command, label }
  if (process.platform === 'win32') {
    return /^[a-zA-Z]:[\\/]/.test(command) || command.startsWith('\\\\') ? { path: command, label } : null
  }
  return command.startsWith('/') ? { path: command, label } : null
}

function buildClaudeCommandInvocation(command: { path: string, label: string }, args: string[]): ClaudeCommandInvocation {
  if (process.platform !== 'win32') {
    return { command: command.path, args, label: command.label }
  }

  const lowerCommand = command.path.toLowerCase()
  if (lowerCommand === 'claude' || lowerCommand.endsWith('.cmd') || lowerCommand.endsWith('.bat')) {
    return {
      command: 'cmd.exe',
      args: ['/d', '/s', '/c', `"${[quoteCmdArg(command.path), ...args.map(quoteCmdArg)].join(' ')}"`],
      label: command.label
    }
  }

  return { command: command.path, args, label: command.label }
}

function quoteCmdArg(value: string): string {
  return `"${value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/g, '$1$1')}"`
}

function buildClaudePrompt(input: ClaudeChatInput, settings: Awaited<ReturnType<typeof readWorkspaceSettings>>): string {
  const mode = input.kind === 'learn' ? '学习' : input.kind === 'office' ? '办公' : '日常'
  const title = input.itemTitle ? `\n当前条目：${input.itemTitle}` : ''
  const summary = input.itemSummary ? `\n当前摘要：${input.itemSummary}` : ''
  const parent = input.parentId ? `\n父级 ID：${input.parentId}` : ''
  const session = input.sessionId || input.sessionFile ? `\n当前 session：${input.sessionId || input.sessionFile}` : ''

  return `你是 Atlas 桌面助手，当前模式：${mode}。
用户偏好：
- 对话风格：${settings.chatStyle}
- 输出语言：${settings.outputLanguage}
- 学习偏好：${settings.learningPreference || '未设置'}
${title}${summary}${parent}${session}

边界：
- 只回答当前用户消息。
- 不要自动修改学习项、任务详情、next_action 或 ai_state。

请直接回答用户，不要解释系统实现。

用户消息：
${input.message}`
}
