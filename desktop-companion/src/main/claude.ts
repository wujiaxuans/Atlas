import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk'
import {
  appendActiveSessionTurn,
  getDefaultWorkspaceRoot,
  listWorkspaceBoard,
  readWorkspaceBoardGenerationContext,
  readWorkspaceSettings,
  updateWorkspaceBoardItem,
  type WorkspaceBoardItem,
  type WorkspaceBoardKind,
  type WorkspaceSettings,
  type WorkspaceTask
} from './workspace'
import {
  buildClaudeRuntimeConfig,
  parseClaudeEnvironmentVariables,
  resolveClaudeExecutable
} from './claude-sdk-runtime'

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
  sdkSessionId?: string
}

export interface GenerateWorkspaceBoardItemInput {
  kind: WorkspaceBoardKind
  id: string
}

export interface GenerateWorkspaceBoardItemResult {
  status: Exclude<WorkspaceTask['aiState'], 'idle' | undefined>
  items: WorkspaceBoardItem[]
  text?: string
  error?: string
  sdkSessionId?: string
}

export interface ClaudeConfigValidationResult {
  ok: boolean
  resolvedPath?: string
  model?: string
  sdkSessionId?: string
  error?: string
}

interface ClaudeSDKRunResult {
  text: string
  sdkSessionId?: string
}

type ClaudeAgentSDK = typeof import('@anthropic-ai/claude-agent-sdk')

export async function generateWorkspaceBoardItem(
  input: GenerateWorkspaceBoardItemInput
): Promise<GenerateWorkspaceBoardItemResult> {
  try {
    await updateWorkspaceBoardItem(input.kind, input.id, { aiState: 'generating' })
    const before = await readWorkspaceBoardGenerationContext(input.kind, input.id)
    const settings = await readWorkspaceSettings()
    const prompt = buildFirstGenerationPrompt(before, settings)
    const sdk = await runClaudeSDKQuery(prompt, settings, 300000, 12)
    const after = await readWorkspaceBoardGenerationContext(input.kind, input.id)

    if (!targetMarkdownChanged(before, after)) {
      throw new Error('Claude SDK returned but did not modify target markdown files')
    }
    if (!requiredGenerationSectionsReady(after)) {
      throw new Error('Claude SDK returned but did not complete required sections in target markdown files')
    }

    const status = hasActivePendingQuestion(after.sessionMarkdown) ? 'needs_reply' : 'ready'
    const items = await updateWorkspaceBoardItem(input.kind, input.id, { aiState: status })
    return { status, items, text: sdk.text, sdkSessionId: sdk.sdkSessionId }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const items = await markGenerationError(input.kind, input.id)
    return { status: 'error', items, error: message }
  }
}

export async function validateClaudeConfig(settings: WorkspaceSettings): Promise<ClaudeConfigValidationResult> {
  const parsedEnv = parseClaudeEnvironmentVariables(settings.claudeVariables || '')
  if (parsedEnv.error) return { ok: false, error: parsedEnv.error }

  try {
    const sdk = await runClaudeSDKQuery('请只回复 OK。不要读写任何文件。', settings, 45000, 1)
    const runtime = buildClaudeRuntimeConfig(settings, getDefaultWorkspaceRoot(), new AbortController())
    return {
      ok: true,
      resolvedPath: runtime.resolvedPath,
      model: runtime.model,
      sdkSessionId: sdk.sdkSessionId
    }
  } catch (error) {
    return {
      ok: false,
      resolvedPath: resolveClaudeExecutable(settings.claudeCliPath) || undefined,
      model: settings.claudeModel || 'default',
      error: error instanceof Error ? error.message : String(error)
    }
  }
}

export async function sendClaudeChat(input: ClaudeChatInput): Promise<ClaudeChatResult> {
  const message = input.message.trim()
  if (!message) {
    return { ok: false, text: '请输入要发送的内容。', error: 'empty_message' }
  }

  try {
    const settings = await readWorkspaceSettings()
    const sdk = await runClaudeSDKQuery(buildClaudePrompt(input, settings), settings, 120000)
    if (!sdk.text) {
      return { ok: false, text: 'Claude 没有返回内容。', error: 'empty_response', sdkSessionId: sdk.sdkSessionId }
    }
    const sessionUpdatedAt = await persistClaudeTurn(input, message, sdk.text)
    return { ok: true, text: sdk.text, sessionUpdatedAt, sdkSessionId: sdk.sdkSessionId }
  } catch (error) {
    return {
      ok: false,
      text: `Claude SDK 调用失败：${error instanceof Error ? error.message : String(error)}`,
      error: 'claude_failed'
    }
  }
}

async function runClaudeSDKQuery(
  prompt: string,
  settings: WorkspaceSettings,
  timeoutMs: number,
  maxTurns?: number
): Promise<ClaudeSDKRunResult> {
  const abortController = new AbortController()
  let timedOut = false
  const timeout = setTimeout(() => {
    timedOut = true
    abortController.abort()
  }, timeoutMs)

  try {
    const runtime = buildClaudeRuntimeConfig(settings, getDefaultWorkspaceRoot(), abortController)
    if (maxTurns) runtime.options.maxTurns = maxTurns
    const { query } = await loadClaudeAgentSDK()
    const messages = query({
      prompt,
      options: runtime.options
    })
    let assistantText = ''
    let resultText = ''
    let sdkSessionId: string | undefined

    for await (const message of messages) {
      sdkSessionId = readSDKSessionId(message) || sdkSessionId
      const extracted = extractSDKText(message)
      if ((message as { type?: unknown }).type === 'result') {
        resultText += extracted
      } else {
        assistantText += extracted
      }
      const error = extractSDKError(message)
      if (error) throw new Error(error)
    }

    const text = assistantText.trim() || resultText.trim()
    return { text: text.trim(), sdkSessionId }
  } catch (error) {
    if (timedOut) {
      throw new Error(`Claude SDK timed out after ${Math.round(timeoutMs / 1000)}s`)
    }
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

async function loadClaudeAgentSDK(): Promise<ClaudeAgentSDK> {
  return import('@anthropic-ai/claude-agent-sdk')
}

function extractSDKText(message: SDKMessage): string {
  const data = message as any
  if (data.type === 'assistant') {
    const content = data.message?.content
    if (!Array.isArray(content)) return ''
    return content
      .filter((part) => part?.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n')
  }
  if (data.type === 'result' && typeof data.result === 'string') return data.result
  return ''
}

function extractSDKError(message: SDKMessage): string {
  const data = message as any
  if (data.type === 'assistant' && data.error) return String(data.error)
  if (data.type === 'result' && (data.subtype === 'error' || data.is_error)) {
    return String(data.error || data.result || 'Claude SDK query failed')
  }
  if (data.type === 'auth_status' && data.error) return String(data.error)
  return ''
}

function readSDKSessionId(message: SDKMessage): string | undefined {
  const value = (message as { session_id?: unknown }).session_id
  return typeof value === 'string' ? value : undefined
}

async function markGenerationError(kind: WorkspaceBoardKind, id: string): Promise<WorkspaceBoardItem[]> {
  try {
    return await updateWorkspaceBoardItem(kind, id, { aiState: 'error' })
  } catch {
    return listWorkspaceBoard(kind)
  }
}

function targetMarkdownChanged(
  before: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>,
  after: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>
): boolean {
  return before.detailMarkdown !== after.detailMarkdown || before.sessionMarkdown !== after.sessionMarkdown
}

function requiredGenerationSectionsReady(
  context: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>
): boolean {
  const detail = context.detailMarkdown
  const session = context.sessionMarkdown
  const detailSection = markdownSection(detail, context.item.kind === 'learning' ? '学习详情' : '任务详情')
  const planSection = markdownSection(detail, context.item.kind === 'learning' ? '学习计划' : '阶段分析')
  const sessionPlan = markdownSection(session, 'Plan')

  return !containsGenerationPlaceholder(detailSection)
    && !containsGenerationPlaceholder(planSection)
    && !containsGenerationPlaceholder(sessionPlan)
    && detailSection.length > 80
    && planSection.length > 80
    && sessionPlan.length > 20
}

function markdownSection(markdown: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return markdown.match(new RegExp(`## ${escaped}\\s*\\n+([\\s\\S]*?)(?=\\n## |$)`))?.[1]?.trim() || ''
}

function containsGenerationPlaceholder(value: string): boolean {
  return /待\s*Claude\s*生成|Claude\s*待生成|<Claude\b|等待\s*Claude\s*补全/.test(value)
}

function buildFirstGenerationPrompt(
  context: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>,
  settings: Awaited<ReturnType<typeof readWorkspaceSettings>>
): string {
  const mode = context.item.kind === 'learning' ? '学习项' : '办公任务'
  return `你是 Atlas 桌面助手，正在处理 ${mode} 的首轮生成。

用户偏好：
- 对话风格：${settings.chatStyle}
- 输出语言：${settings.outputLanguage}
- 学习偏好：${settings.learningPreference || '未设置'}

生成上下文：
- trigger=create
- board_id=${context.item.id}
- title=${context.item.title}
- session=${context.session.id} ${context.session.file}

必须修改这些 workspace Markdown 文件：
- ${context.item.file}
- ${context.session.file}

当前详情文件：
${context.detailMarkdown}

当前 session 文件：
${context.sessionMarkdown}

执行约束：
- 不要联网，不要打开外部 URL；只根据当前上下文生成一个可继续迭代的首版计划。
- 当前两个文件的内容已经完整提供，不要先调用 Read；直接使用 MultiEdit/Edit/Write 修改目标文件。
- 优先一次性完成每个文件的修改，避免逐行多轮编辑。

任务：
- 必须使用文件工具修改上面两个 Markdown 文件，补全详情、计划、摘要和 session Plan。
- 如果信息不足但还能给出首版计划，先给首版计划，不要提问。
- 只有缺少用户决策导致无法继续时，才在 session 的 "## Pending Question" 中写入 active 问题。
- 如信息足够，请保持 Pending Question 为空。
- 不要修改 board 表的 ai_state；Atlas 会根据文件状态更新。
- 完成后只回复一句 "DONE"。
`
}

function hasActivePendingQuestion(sessionMarkdown: string): boolean {
  const section = sessionMarkdown.match(/## Pending Question\s*\n+([\s\S]*?)(?=\n## |$)/)?.[1]?.trim() ?? ''
  if (!section) return false
  if (/^status:\s*active\b/im.test(section)) return true
  if (/active/i.test(section) && /\?|\？|question\s*:/i.test(section)) return true
  return /^-\s+\[\s\]\s+.+/m.test(section)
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
