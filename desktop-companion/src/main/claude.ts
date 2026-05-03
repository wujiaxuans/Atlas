import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk'
import { join } from 'path'
import { parseLearningQuizCards, type LearningQuizCard } from './quiz'
import { parsePendingQuestion } from './session-timeline'
import {
  appendActiveSessionTurn,
  appendActiveSessionAssistantTurn,
  getDefaultWorkspaceRoot,
  listWorkspaceBoard,
  readFileOrganizeContext,
  readActiveSessionTimeline,
  readWorkspaceBoardGenerationContext,
  readWorkspaceSettings,
  updateWorkspaceBoardItem,
  writeFileOrganizePlan,
  type FileOrganizePlanResult,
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

export interface ReplyPendingQuestionInput {
  kind: 'learning'
  id: string
  message: string
}

export interface ReplyPendingQuestionResult {
  ok: boolean
  status: 'needs_reply' | 'ready'
  items: WorkspaceBoardItem[]
  error?: string
  sdkSessionId?: string
}

export interface EnsureLearningQuizInput {
  kind: 'learning'
  id: string
}

export interface EnsureLearningQuizResult {
  ok: boolean
  generated: boolean
  cards: LearningQuizCard[]
  error?: string
  sdkSessionId?: string
}

export interface GenerateFileOrganizePlanInput {
  ruleId: string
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

const learningQuizEnsureLocks = new Map<string, Promise<EnsureLearningQuizResult>>()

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

    const status = parsePendingQuestion(after.sessionMarkdown).active ? 'needs_reply' : 'ready'
    const items = await updateWorkspaceBoardItem(input.kind, input.id, { aiState: status })
    return { status, items, text: sdk.text, sdkSessionId: sdk.sdkSessionId }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const items = await markGenerationError(input.kind, input.id)
    return { status: 'error', items, error: message }
  }
}

export async function replyPendingQuestion(input: ReplyPendingQuestionInput): Promise<ReplyPendingQuestionResult> {
  const message = input.message.trim()
  if (!message) {
    return {
      ok: false,
      status: 'needs_reply',
      items: await preserveNeedsReply(input.id),
      error: 'Reply message is required'
    }
  }

  try {
    const before = await readWorkspaceBoardGenerationContext('learning', input.id)
    const pending = parsePendingQuestion(before.sessionMarkdown)
    if (!pending.active) {
      return {
        ok: false,
        status: 'needs_reply',
        items: await preserveNeedsReply(input.id),
        error: 'No active pending question found'
      }
    }

    const settings = await readWorkspaceSettings()
    const sdk = await runClaudeSDKQuery(buildPendingReplyPrompt(before, settings, pending.raw, message), settings, 300000, 12)
    const after = await readWorkspaceBoardGenerationContext('learning', input.id)

    if (!replyMarkdownProgressed(before, after)) {
      return {
        ok: false,
        status: 'needs_reply',
        items: await preserveNeedsReply(input.id),
        error: 'Claude SDK returned but did not modify target markdown files',
        sdkSessionId: sdk.sdkSessionId
      }
    }

    const nextPending = parsePendingQuestion(after.sessionMarkdown)
    const status = nextPending.active ? 'needs_reply' : 'ready'
    const items = await updateWorkspaceBoardItem('learning', input.id, { aiState: status })
    return { ok: true, status, items, sdkSessionId: sdk.sdkSessionId }
  } catch (error) {
    return {
      ok: false,
      status: 'needs_reply',
      items: await preserveNeedsReply(input.id),
      error: error instanceof Error ? error.message : String(error)
    }
  }
}

export async function ensureLearningQuiz(input: EnsureLearningQuizInput): Promise<EnsureLearningQuizResult> {
  const lockKey = input.id
  const running = learningQuizEnsureLocks.get(lockKey)
  if (running) return running

  const promise = ensureLearningQuizUnlocked(input).finally(() => {
    if (learningQuizEnsureLocks.get(lockKey) === promise) learningQuizEnsureLocks.delete(lockKey)
  })
  learningQuizEnsureLocks.set(lockKey, promise)
  return promise
}

export async function generateFileOrganizePlan(input: GenerateFileOrganizePlanInput): Promise<FileOrganizePlanResult> {
  const context = await readFileOrganizeContext(input.ruleId)
  const planId = `plan-${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}`
  const generatedAt = new Date().toISOString()

  try {
    const settings = await readWorkspaceSettings()
    const sdk = await runClaudeSDKQuery(buildFileOrganizePrompt(context, settings), settings, 180000, 4)
    const parsed = parseClaudeFileOrganizeJSON(sdk.text)
    const groups = parsed.groups
    const groupById = new Map(groups.map((group) => [group.id, group]))
    const fileById = new Map(context.files.map((file) => [file.id, file]))
    validateFileOrganizeItems(parsed.items, fileById)
    const items = parsed.items.map((item) => {
      const file = fileById.get(item.fileId)
      const group = item.groupId ? groupById.get(item.groupId) : undefined
      return {
        fileId: item.fileId,
        fileName: file?.name || '',
        currentPath: file?.path || '',
        groupId: item.groupId,
        groupName: group?.name,
        reason: item.reason,
        skipReason: item.skipReason,
        status: item.skipReason ? 'skipped' as const : 'planned' as const
      }
    })
    const plan = await writeFileOrganizePlan({
      ok: true,
      planId,
      ruleId: context.rule.id,
      ruleName: context.rule.name,
      status: 'draft',
      generatedAt,
      groups,
      items,
      errors: [],
      sdkSessionId: sdk.sdkSessionId
    })
    return plan
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const plan = await writeFileOrganizePlan({
      ok: false,
      planId,
      ruleId: context.rule.id,
      ruleName: context.rule.name,
      status: 'error',
      generatedAt,
      groups: [],
      items: context.files.map((file) => ({
        fileId: file.id,
        fileName: file.name,
        currentPath: file.path,
        status: 'error',
        error: message
      })),
      errors: [message],
      error: message
    })
    return plan
  }
}

async function ensureLearningQuizUnlocked(input: EnsureLearningQuizInput): Promise<EnsureLearningQuizResult> {
  try {
    const before = await readWorkspaceBoardGenerationContext('learning', input.id)
    const existing = parseLearningQuizCards(before.detailMarkdown, before.sessionMarkdown)
    if (existing.length > 0) return { ok: true, generated: false, cards: existing }
    if (before.item.aiState !== 'ready') {
      return { ok: false, generated: false, cards: [], error: 'Learning item is not ready for quiz generation' }
    }

    const settings = await readWorkspaceSettings()
    const sdk = await runClaudeSDKQuery(buildLearningQuizPrompt(before, settings), settings, 300000, 8)
    const after = await readWorkspaceBoardGenerationContext('learning', input.id)
    const cards = parseLearningQuizCards(after.detailMarkdown, after.sessionMarkdown)
    if (cards.length < 5) {
      return {
        ok: false,
        generated: true,
        cards: [],
        error: 'Claude SDK returned but did not write valid quiz cards',
        sdkSessionId: sdk.sdkSessionId
      }
    }

    return { ok: true, generated: true, cards, sdkSessionId: sdk.sdkSessionId }
  } catch (error) {
    return {
      ok: false,
      generated: false,
      cards: [],
      error: error instanceof Error ? error.message : String(error)
    }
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

function replyMarkdownProgressed(
  before: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>,
  after: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>
): boolean {
  if (!targetMarkdownChanged(before, after)) return false
  if (before.sessionMarkdown === after.sessionMarkdown) return false

  const sessionProgressed = markdownSection(before.sessionMarkdown, 'Timeline') !== markdownSection(after.sessionMarkdown, 'Timeline')
    || markdownSection(before.sessionMarkdown, 'Conversation Summary') !== markdownSection(after.sessionMarkdown, 'Conversation Summary')
    || parsePendingQuestion(before.sessionMarkdown).raw !== parsePendingQuestion(after.sessionMarkdown).raw
  const detailProgressed = markdownSection(before.detailMarkdown, '学习详情') !== markdownSection(after.detailMarkdown, '学习详情')
    || markdownSection(before.detailMarkdown, '学习计划') !== markdownSection(after.detailMarkdown, '学习计划')

  return sessionProgressed && detailProgressed
}

async function preserveNeedsReply(id: string): Promise<WorkspaceBoardItem[]> {
  try {
    return await updateWorkspaceBoardItem('learning', id, { aiState: 'needs_reply' })
  } catch {
    return listWorkspaceBoard('learning')
  }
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
  if (context.item.kind === 'work') return buildWorkFirstGenerationPrompt(context, settings)

  const mode = context.item.kind === 'learning' ? '学习项' : '办公任务'
  const workspaceRoot = getDefaultWorkspaceRoot()
  const itemFile = join(workspaceRoot, context.item.file)
  const sessionFile = join(workspaceRoot, context.session.file)
  return `你是 Atlas 桌面助手，正在处理 ${mode} 的首轮生成。

用户偏好：
- 对话风格：${settings.chatStyle}
- 输出语言：${settings.outputLanguage}
- 学习偏好：${settings.learningPreference || '未设置'}

生成上下文：
- trigger=create
- board_id=${context.item.id}
- title=${context.item.title}
- session=${context.session.id} ${sessionFile}

必须修改这些 workspace Markdown 文件：
- ${itemFile}
- ${sessionFile}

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

function buildWorkFirstGenerationPrompt(
  context: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>,
  settings: Awaited<ReturnType<typeof readWorkspaceSettings>>
): string {
  const workspaceRoot = getDefaultWorkspaceRoot()
  const itemFile = join(workspaceRoot, context.item.file)
  const sessionFile = join(workspaceRoot, context.session.file)
  return `你是 Atlas 桌面助手，正在处理办公任务的首轮生成。

用户偏好：
- 对话风格：${settings.chatStyle}
- 输出语言：${settings.outputLanguage}

生成上下文：
- trigger=create
- board_id=${context.item.id}
- title=${context.item.title}
- work_dir=${context.item.workDir || '未绑定'}
- session=${context.session.id} ${sessionFile}

必须修改这些 workspace Markdown 文件：
- ${itemFile}
- ${sessionFile}

当前任务详情文件：
${context.detailMarkdown}

当前 session 文件：
${context.sessionMarkdown}

执行约束：
- 不要联网，不要打开外部 URL；只根据当前任务目标、工作目录和上下文生成一个可执行首版计划。
- 当前两个文件的内容已经完整提供，不要先调用 Read；直接使用 MultiEdit/Edit/Write 修改目标文件。
- 只更新任务详情文件的 "## 任务详情"、"## 阶段分析"、"## AI Summary"，以及当前 session 的 "## Plan" / "## Timeline"。
- 不得修改 frontmatter，包括 status、priority、work_dir、created_at、updated_at、latest_active_session_id 等 app 维护字段。
- 不要修改 tasks/BOARD.md，不要修改 board 表的 ai_state；Atlas 会根据文件状态更新。
- "## 任务详情" 必须包含 Goal、要实现的功能、Next Action。
- "## 阶段分析" 必须包含小目标、进展监控、风险与阻塞。
- session 的 "## Plan" 必须替换 placeholder，写出 2-5 条短期执行步骤。
- 完成后只回复一句 "DONE"。
`
}

function buildPendingReplyPrompt(
  context: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>,
  settings: Awaited<ReturnType<typeof readWorkspaceSettings>>,
  pendingQuestionRaw: string,
  userReply: string
): string {
  const workspaceRoot = getDefaultWorkspaceRoot()
  const itemFile = join(workspaceRoot, context.item.file)
  const sessionFile = join(workspaceRoot, context.session.file)
  return `你是 Atlas 桌面助手，正在处理学习项的 Pending Question 回复。

用户偏好：
- 对话风格：${settings.chatStyle}
- 输出语言：${settings.outputLanguage}
- 学习偏好：${settings.learningPreference || '未设置'}

生成上下文：
- trigger=reply_pending_question
- board_id=${context.item.id}
- title=${context.item.title}
- session=${context.session.id} ${sessionFile}

必须修改这些 workspace Markdown 文件：
- ${itemFile}
- ${sessionFile}

当前 active Pending Question：
${pendingQuestionRaw}

用户回复：
${userReply}

当前学习详情文件：
${context.detailMarkdown}

当前 session 文件：
${context.sessionMarkdown}

执行约束：
- 不要联网，不要打开外部 URL；只根据当前上下文和用户回复继续推进学习项。
- 当前两个文件的内容已经完整提供，不要先调用 Read；直接使用 MultiEdit/Edit/Write 修改目标文件。
- 必须修改 session 的 Timeline、Conversation Summary、Pending Question 中至少一个关键区域，并推进学习详情或学习计划。
- 如果还需要用户继续决策，请在 session 的 "## Pending Question" 中写入新的 active 问题和可选 options。
- 如果不再需要用户回复，请清空或标记 Pending Question 为 resolved/inactive。
- 不要修改 board 表的 ai_state；Atlas 会根据文件状态更新。
- 完成后只回复一句 "DONE"。
`
}

function buildLearningQuizPrompt(
  context: Awaited<ReturnType<typeof readWorkspaceBoardGenerationContext>>,
  settings: Awaited<ReturnType<typeof readWorkspaceSettings>>
): string {
  const workspaceRoot = getDefaultWorkspaceRoot()
  const itemFile = join(workspaceRoot, context.item.file)
  return `你是 Atlas 桌面助手，正在为 ready 学习项按需生成 Quiz 闪卡。

用户偏好：
- 对话风格：${settings.chatStyle}
- 输出语言：${settings.outputLanguage}
- 学习偏好：${settings.learningPreference || '未设置'}

生成上下文：
- trigger=ensure_learning_quiz
- board_id=${context.item.id}
- title=${context.item.title}

只能修改这个 Markdown 文件的顶层 "## Quiz" 区域：
- ${itemFile}

当前学习项文件：
${context.detailMarkdown}

当前 session 文件只读参考：
${context.sessionMarkdown}

执行约束：
- 不要联网，不要打开外部 URL。
- 当前文件内容已经完整提供，不要先调用 Read；直接使用 MultiEdit/Edit/Write 修改目标文件。
- 只写入顶层 "## Quiz"，不要修改 board 表、frontmatter、学习详情、学习计划或 session。
- "## Quiz" 必须是 Markdown 表，表头必须为：id | question | answer | source | created_at。
- 生成 5-7 张卡，id 从 q001 开始递增；question 和 answer 必须非空。
- source 写明来自学习详情、学习计划或 session 摘要。
- 完成后只回复一句 "DONE"。
`
}

function buildFileOrganizePrompt(
  context: Awaited<ReturnType<typeof readFileOrganizeContext>>,
  settings: Awaited<ReturnType<typeof readWorkspaceSettings>>
): string {
  return `你是 Atlas 桌面助手，正在生成文件整理方案。

用户偏好：
- 输出语言：${settings.outputLanguage}
- 对话风格：${settings.chatStyle}

整理规则：
- rule_id=${context.rule.id}
- rule_name=${context.rule.name}
- rule_prompt=${context.rule.prompt}

整理范围：
- 只整理 files/INDEX.md 登记的入口本身，不递归扫描目录。
- Claude 只产出方案，不移动文件，不修改 files/INDEX.md。

当前 files/INDEX.md：
${context.indexMarkdown}

当前文件入口 JSON：
${JSON.stringify(context.files, null, 2)}

必须只回复严格 JSON，不要 Markdown fence，不要解释。JSON 结构：
{
  "groups": [
    { "id": "group-slug", "name": "分组目录名", "reason": "为什么这样分组" }
  ],
  "items": [
    { "fileId": "f001", "groupId": "group-slug", "reason": "为什么放入该组" },
    { "fileId": "f002", "skipReason": "为什么跳过" }
  ]
}

约束：
- 每个 files/INDEX.md 入口最多出现一次。
- group id 只能使用小写字母、数字、短横线。
- group name 会成为目标目录名，必须短且适合作为本地目录。
- 如果信息不足以判断，就用 skipReason 跳过。
`
}

function parseClaudeFileOrganizeJSON(text: string): {
  groups: Array<{ id: string; name: string; reason: string }>
  items: Array<{ fileId: string; groupId?: string; reason?: string; skipReason?: string }>
} {
  const raw = extractJSONText(text)
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Claude did not return valid JSON for file organize plan')
  }
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Claude did not return valid JSON object for file organize plan')
  }
  const data = parsed as {
    groups?: unknown
    items?: unknown
  }
  if (!Array.isArray(data.groups) || !Array.isArray(data.items)) {
    throw new Error('Claude file organize JSON must include groups and items arrays')
  }
  const groups = data.groups.map((group) => {
    const item = typeof group === 'object' && group !== null ? group as Record<string, unknown> : {}
    return {
      id: String(item.id || '').trim(),
      name: String(item.name || '').trim(),
      reason: String(item.reason || '').trim()
    }
  }).filter((group) => group.id && group.name)
  const groupIds = new Set(groups.map((group) => group.id))
  const items = data.items.map((entry) => {
    const item = typeof entry === 'object' && entry !== null ? entry as Record<string, unknown> : {}
    const fileId = String(item.fileId || item.id || '').trim()
    const groupId = String(item.groupId || '').trim()
    return {
      fileId,
      groupId: groupId && groupIds.has(groupId) ? groupId : undefined,
      reason: typeof item.reason === 'string' ? item.reason.trim() : undefined,
      skipReason: typeof item.skipReason === 'string' ? item.skipReason.trim() : undefined
    }
  }).filter((item) => item.fileId && (item.groupId || item.skipReason))
  if (groups.length === 0 || items.length === 0) {
    throw new Error('Claude file organize JSON did not contain valid groups/items')
  }
  return { groups, items }
}

function validateFileOrganizeItems(
  items: Array<{ fileId: string }>,
  fileById: Map<string, unknown>
): void {
  const seen = new Set<string>()
  for (const item of items) {
    if (!fileById.has(item.fileId)) {
      throw new Error(`Unknown fileId in Claude file organize plan: ${item.fileId}`)
    }
    if (seen.has(item.fileId)) {
      throw new Error(`Duplicate fileId in Claude file organize plan: ${item.fileId}`)
    }
    seen.add(item.fileId)
  }
}

function extractJSONText(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1]?.trim()
  if (fenced) return fenced
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) return text.slice(start, end + 1)
  return text.trim()
}

async function persistClaudeTurn(input: ClaudeChatInput, userText: string, assistantText: string): Promise<string | undefined> {
  if (input.kind === 'daily') {
    if (!input.sessionId && !input.sessionFile) return undefined
    const timeline = await readActiveSessionTimeline({
      kind: 'daily',
      sessionId: input.sessionId,
      sessionFile: input.sessionFile
    })
    const isInitialUserAlreadyStored = timeline.messages.length === 1
      && timeline.messages[0]?.role === 'user'
      && timeline.messages[0]?.text === userText
    if (isInitialUserAlreadyStored) {
      return appendActiveSessionAssistantTurn({
        kind: 'daily',
        sessionId: input.sessionId,
        sessionFile: input.sessionFile,
        assistantText
      })
    }
  }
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
