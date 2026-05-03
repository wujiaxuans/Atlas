import { app, dialog, shell } from 'electron'
import { execFile } from 'child_process'
import { cpSync, existsSync, mkdirSync, readFileSync } from 'fs'
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'fs/promises'
import { basename, dirname, extname, isAbsolute, join, parse as parsePath, relative, resolve } from 'path'
import { promisify } from 'util'
import {
  appendTimelineEntries,
  parsePendingQuestion,
  parseTimelineMessages,
  updateMarkdownFrontmatterField,
  type TimelineMessage,
  type WorkspacePendingQuestion
} from './session-timeline'
import {
  nextLearningQuizCardId,
  normalizeLevel,
  parseLearningQuizCards,
  writeLearningQuizAttempt,
  writeLearningQuizCards,
  type LearningQuizCard,
  type LearningQuizLevel
} from './quiz'

const APP_WORKSPACE_ROOT = resolve(process.env.ATLAS_WORKSPACE_ROOT || join(app.getAppPath(), '..'))
const FALLBACK_WORKSPACE_ROOT = join(APP_WORKSPACE_ROOT, 'default-workspace')
const IGNORED_NAMES = new Set(['.git', 'node_modules', 'out', 'dist', 'release'])
const execFileAsync = promisify(execFile)

export interface WorkspaceFile {
  id: string
  name: string
  type: 'file' | 'folder'
  path: string
  lastOpened: string
}

export type WorkspacePathKind = 'file' | 'folder' | 'both'

export interface WorkspaceTask {
  id: string
  title: string
  status: 'todo' | 'doing' | 'done'
  nextAction: string
  files: number
  updatedAt: string
  summary: string
  priority?: number
  aiState?: 'idle' | 'generating' | 'needs_reply' | 'ready' | 'error'
}

export type WorkspaceBoardKind = 'learning' | 'work'

export interface WorkspaceBoardItem extends WorkspaceTask {
  kind: WorkspaceBoardKind
  file: string
  workDir?: string
  reviewRound?: number
}

export type CreateWorkspaceBoardItemInput = {
  kind: 'learning'
  title: string
  status: 'todo' | 'doing'
  priority: number
  content?: string
  materials?: string
} | {
  kind: 'work'
  title: string
  status: 'todo' | 'doing'
  priority: number
  workDir: string
  content?: string
}

export interface WorkspaceBoardGenerationContext {
  item: WorkspaceBoardItem
  session: WorkspaceSession
  sessionMarkdown: string
  detailMarkdown: string
}

export interface WorkspaceBoardItemDetail {
  item: WorkspaceBoardItem
  detailMarkdown: string
  sessionMarkdown: string
}

export interface CreateLearningQuizCardInput {
  kind: 'learning'
  id: string
  question: string
  answer: string
  source?: string
}

export interface CreateLearningQuizCardResult {
  ok: boolean
  card: LearningQuizCard
  cards: LearningQuizCard[]
}

export interface SaveLearningQuizAttemptInput {
  kind: 'learning'
  id: string
  cardId: string
  level: LearningQuizLevel
  userAnswer: string
}

export interface SaveLearningQuizAttemptResult {
  ok: boolean
  card?: LearningQuizCard
  cards: LearningQuizCard[]
}

export interface CompleteLearningReviewInput {
  kind: 'learning'
  id: string
  recallText: string
  diagnoses: ReviewDiagnosis[]
  notes?: string
}

export interface ReviewDiagnosis {
  cardId: string
  reason: string
}

export interface LearningReviewStats {
  known: number
  learning: number
  unknown: number
  unanswered: number
}

export type LearningReviewStatus = 'ready' | 'not_ready' | 'no_quiz_cards' | 'no_attempts'

export interface LearningReviewResult {
  ok: boolean
  status: LearningReviewStatus
  reviewRound: number
  nextReviewDate: string
  stats: LearningReviewStats
  weakCards: LearningQuizCard[]
  reviewMarkdown: string
  error?: string
}

export interface CompleteLearningReviewResult {
  ok: boolean
  items: WorkspaceBoardItem[]
  reviewRound: number
  nextReviewDate: string
  summary: string
  error?: string
}

interface BoardItemCommonInput {
  kind: WorkspaceBoardKind
  title: string
  status: 'todo' | 'doing'
  priority: number
  content?: string
  materials?: string
  workDir?: string
}

export interface UpdateWorkspaceBoardItemInput {
  status?: 'todo' | 'doing' | 'done'
  priority?: number
  aiState?: WorkspaceTask['aiState']
}

export interface WorkspaceSettings {
  onboardingCompleted?: boolean
  chatStyle: string
  dailyAvgHours: number
  learningPreference: string
  outputLanguage: string
  nickname: string
  occupation: string
  userDetails: string
  todayStatusOptions: string
  workspacePath: string
  claudeCliPath: string
  claudeEnv: string
  claudeVariables: string
  claudeModel: string
  claudeAvailable?: boolean
  claudeDetectedPath?: string
}

export interface FileOrganizeRule {
  id: string
  name: string
  prompt: string
}

export type FileOrganizePlanStatus = 'draft' | 'applied' | 'error'
export type FileOrganizeItemStatus = 'planned' | 'skipped' | 'moved' | 'error'

export interface FileOrganizePlanGroup {
  id: string
  name: string
  reason: string
}

export interface FileOrganizePlanItem {
  fileId: string
  fileName: string
  currentPath: string
  groupId?: string
  groupName?: string
  targetPath?: string
  reason?: string
  skipReason?: string
  error?: string
  status: FileOrganizeItemStatus
}

export interface FileOrganizePlanResult {
  ok: boolean
  planId: string
  ruleId: string
  ruleName: string
  status: FileOrganizePlanStatus
  generatedAt: string
  appliedAt?: string
  groups: FileOrganizePlanGroup[]
  items: FileOrganizePlanItem[]
  errors: string[]
  error?: string
  sdkSessionId?: string
}

export interface ApplyFileOrganizePlanInput {
  planId: string
  targetDir?: string
}

export interface FileOrganizeContext {
  rule: FileOrganizeRule
  files: WorkspaceFile[]
  indexMarkdown: string
}

export interface WorkspaceSession {
  id: string
  mode: 'daily' | 'study' | 'work'
  title: string
  updatedAt: string
  file: string
  itemId?: string
  taskId?: string
  summary?: string
}

export interface WorkspaceSessionTimeline {
  session: WorkspaceSession | null
  messages: TimelineMessage[]
  pendingQuestion?: WorkspacePendingQuestion
}

export interface WorkspaceSessionLookup {
  kind: 'daily' | 'learn' | 'office'
  parentId?: string
  sessionId?: string
  sessionFile?: string
}

export interface CreateDailySessionResult {
  session: WorkspaceSession
  sessions: WorkspaceSession[]
}

const VALID_AI_STATES = new Set(['idle', 'generating', 'needs_reply', 'ready', 'error'])
const VALID_BOARD_KINDS = new Set(['learning', 'work'])
const fileOrganizeApplyLocks = new Map<string, Promise<FileOrganizePlanResult>>()

const settingsDefaults: WorkspaceSettings = {
  onboardingCompleted: false,
  chatStyle: '直接',
  dailyAvgHours: 4,
  learningPreference: '先拆目标，再用问题检查理解',
  outputLanguage: '简体中文',
  nickname: '',
  occupation: '',
  userDetails: '',
  todayStatusOptions: '悠闲 / 放松 / 小忙 / 累了 / 快寄了',
  workspacePath: getUserWorkspaceRoot(),
  claudeCliPath: 'auto-detect',
  claudeEnv: '系统环境变量',
  claudeVariables: '',
  claudeModel: 'default'
}

function assertBoardKind(kind: WorkspaceBoardKind): void {
  if (!VALID_BOARD_KINDS.has(kind)) {
    throw new Error(`Unknown board kind: ${String(kind)}`)
  }
}

function getBoardPath(kind: WorkspaceBoardKind): string {
  assertBoardKind(kind)
  return kind === 'learning' ? getLearningBoardPath() : getTasksBoardPath()
}

function getBoardDir(kind: WorkspaceBoardKind): 'learning' | 'tasks' {
  return kind === 'learning' ? 'learning' : 'tasks'
}

function getBoardTitle(kind: WorkspaceBoardKind): string {
  return kind === 'learning' ? 'Learning Board' : 'Tasks Board'
}

function getLocalSettingsPath(): string {
  return join(app.getPath('userData'), 'atlas-settings.json')
}

function getUserWorkspaceRoot(): string {
  return join(app.getPath('userData'), 'workspace')
}

function ensureUserWorkspaceRoot(): string {
  const userWorkspaceRoot = getUserWorkspaceRoot()
  if (existsSync(userWorkspaceRoot)) return userWorkspaceRoot

  if (existsSync(FALLBACK_WORKSPACE_ROOT)) {
    cpSync(FALLBACK_WORKSPACE_ROOT, userWorkspaceRoot, { recursive: true })
  } else {
    mkdirSync(userWorkspaceRoot, { recursive: true })
  }

  return userWorkspaceRoot
}

function resolveConfiguredWorkspaceRoot(value: unknown): string {
  const workspacePath = typeof value === 'string' ? value.trim() : ''
  if (!workspacePath) return ensureUserWorkspaceRoot()

  const resolved = resolve(workspacePath)
  if (resolved === FALLBACK_WORKSPACE_ROOT) return ensureUserWorkspaceRoot()
  return resolved
}

function getWorkspaceRoot(): string {
  try {
    const parsed = JSON.parse(readFileSync(getLocalSettingsPath(), 'utf8')) as { workspacePath?: unknown }
    return resolveConfiguredWorkspaceRoot(parsed.workspacePath)
  } catch {
    return ensureUserWorkspaceRoot()
  }
}

function getFileShelfPath(): string {
  return join(getWorkspaceRoot(), 'file-shelf.json')
}

function getFilesIndexPath(): string {
  return join(getWorkspaceRoot(), 'files', 'INDEX.md')
}

function getFileOrganizePlanPath(): string {
  return join(getWorkspaceRoot(), 'files', 'ORGANIZE.md')
}

function getLearningBoardPath(): string {
  return join(getWorkspaceRoot(), 'learning', 'BOARD.md')
}

function getTasksBoardPath(): string {
  return join(getWorkspaceRoot(), 'tasks', 'BOARD.md')
}

function getSessionsIndexPath(): string {
  return join(getWorkspaceRoot(), 'sessions', 'INDEX.md')
}

function getUserProfilePath(): string {
  return join(getWorkspaceRoot(), 'profile', 'user.md')
}

function getPreferencesPath(): string {
  return join(getWorkspaceRoot(), 'profile', 'preferences.md')
}

function parseTable(content: string): Record<string, string>[] {
  const currentListIndex = content.indexOf('## 当前列表')
  const tableContent = currentListIndex >= 0 ? content.slice(currentListIndex) : content
  const lines = tableContent.split(/\r?\n/)
  let headerIdx = -1
  let sepIdx = -1

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim()
    if (headerIdx === -1 && trimmed.startsWith('|') && trimmed.endsWith('|')) {
      headerIdx = i
    } else if (headerIdx !== -1 && /^\|[\s\-:|]+\|$/.test(trimmed)) {
      sepIdx = i
      break
    }
  }

  if (headerIdx === -1 || sepIdx === -1) return []

  const headers = splitCells(lines[headerIdx])
  const rows: Record<string, string>[] = []

  for (const line of lines.slice(sepIdx + 1)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|')) break

    const cells = splitCells(trimmed)
    const row: Record<string, string> = {}
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? ''
    })
    if (Object.values(row).some((value) => value !== '')) rows.push(row)
  }

  return rows
}

function splitCells(line: string): string[] {
  return line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
}

function formatISOTime(iso: string): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function formatTime(date: Date): string {
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function parsePriority(value: string): number | undefined {
  const priority = Number(value)
  return Number.isFinite(priority) && priority >= 1 && priority <= 5 ? priority : undefined
}

function parseAIState(value: string): WorkspaceTask['aiState'] {
  return VALID_AI_STATES.has(value) ? (value as WorkspaceTask['aiState']) : undefined
}

function mapStatus(status: string): 'todo' | 'doing' | 'done' {
  if (status === 'done') return 'done'
  if (status === 'doing') return 'doing'
  return 'todo'
}

function sortBoardItems(items: WorkspaceBoardItem[]): WorkspaceBoardItem[] {
  return [...items].sort((a, b) => {
    const priorityA = a.priority ?? 3
    const priorityB = b.priority ?? 3
    if (priorityA !== priorityB) return priorityA - priorityB
    return String(b.updatedAt).localeCompare(String(a.updatedAt))
  })
}

async function readAISummary(workspaceRelPath: string): Promise<string> {
  if (!workspaceRelPath) return ''

  try {
    const fullPath = join(getWorkspaceRoot(), workspaceRelPath)
    const content = await readFile(fullPath, 'utf8')
    const match = content.match(/## AI Summary\s*\n+([\s\S]*?)(?=\n## |$)/)
    if (!match) return ''

    const text = match[1].trim()
    if (!text || /^<[^>]*>/.test(text)) return ''
    return text.split('\n\n')[0].replace(/\n/g, ' ').slice(0, 120)
  } catch {
    return ''
  }
}

async function readWorkspaceMarkdown(workspaceRelPath: string): Promise<string> {
  return readFile(join(getWorkspaceRoot(), workspaceRelPath), 'utf8')
}

async function writeWorkspaceMarkdown(workspaceRelPath: string, content: string): Promise<void> {
  const path = join(getWorkspaceRoot(), workspaceRelPath)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content, 'utf8')
}

async function readFrontmatterValue(workspaceRelPath: string, key: string): Promise<string> {
  try {
    const content = await readWorkspaceMarkdown(workspaceRelPath)
    const match = content.match(/^---\s*([\s\S]*?)\s*---/)
    if (!match) return ''
    const line = match[1].split(/\r?\n/).find((item) => item.trim().startsWith(`${key}:`))
    if (!line) return ''
    return unquoteYamlValue(line.slice(line.indexOf(':') + 1).trim())
  } catch {
    return ''
  }
}

function unquoteYamlValue(value: string): string {
  if (value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\')
  }
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1)
  }
  return value
}

function quoteYamlValue(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ')}"`
}

async function listFilesFromIndex(): Promise<WorkspaceFile[] | null> {
  try {
    const content = await readFile(getFilesIndexPath(), 'utf8')
    const rows = parseTable(content)
    return rows.map((row) => ({
      id: row.id || row.path,
      name: row.name || basename(row.path),
      type: row.type === 'folder' ? 'folder' : 'file',
      path: row.path,
      lastOpened: formatISOTime(row.last_opened_at)
    }))
  } catch {
    return null
  }
}

async function listBoardFromMarkdown(kind: WorkspaceBoardKind): Promise<WorkspaceBoardItem[] | null> {
  try {
    const content = await readFile(getBoardPath(kind), 'utf8')
    const rows = parseTable(content)
    const activeRows = rows.filter((row) => row.status && row.status !== 'archived')

    if (activeRows.length === 0) return []

    return Promise.all(activeRows.map(async (row) => {
      const summary = await readAISummary(row.file)
      const workDir = kind === 'work' ? await readFrontmatterValue(row.file, 'work_dir') : ''
      const reviewRound = kind === 'learning' ? Number(await readFrontmatterValue(row.file, 'review_round')) : undefined
      return {
        id: row.id,
        title: row.title,
        kind,
        status: mapStatus(row.status),
        nextAction: row.next_action || '',
        files: 1,
        updatedAt: formatISOTime(row.updated_at),
        summary: summary || row.title || '暂无摘要',
        priority: parsePriority(row.priority),
        aiState: parseAIState(row.ai_state),
        file: row.file,
        workDir: workDir || undefined,
        reviewRound: Number.isFinite(reviewRound) ? reviewRound : undefined
      }
    }))
  } catch {
    return null
  }
}

export async function listWorkspaceFiles(): Promise<WorkspaceFile[]> {
  const fromIndex = await listFilesFromIndex()
  if (fromIndex) return fromIndex
  return fallbackFileScan()
}

export function getDefaultWorkspaceRoot(): string {
  return getWorkspaceRoot()
}

export async function listWorkspaceTasks(): Promise<WorkspaceTask[]> {
  const fromBoard = await listBoardFromMarkdown('work')
  if (fromBoard) return fromBoard

  const markdownFiles = (await listWorkspaceFiles()).filter((file) => file.type === 'file' && extname(file.name) === '.md')
  const parsedTasks = (await Promise.all(markdownFiles.map(parseMarkdownTasks))).flat()

  if (parsedTasks.length > 0) return parsedTasks
  return fallbackTasks(markdownFiles)
}

export async function listWorkspaceBoard(kind: WorkspaceBoardKind): Promise<WorkspaceBoardItem[]> {
  const fromBoard = await listBoardFromMarkdown(kind)
  if (fromBoard) {
    return sortBoardItems(fromBoard)
  }
  return []
}

export async function listDailySessions(): Promise<WorkspaceSession[]> {
  const rows = await readSessionRows()
  const dailyRows = rows
    .filter((row) => row.mode === 'daily')
    .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))

  return Promise.all(dailyRows.map(async (row) => ({
    ...rowToWorkspaceSession(row),
    summary: await readDailySessionSummary(row.file) || row.title || undefined
  })))
}

export async function readActiveSessionTimeline(input: WorkspaceSessionLookup): Promise<WorkspaceSessionTimeline> {
  const row = await findSessionRow(input)
  if (!row?.file) return { session: null, messages: [] }

  try {
    const content = await readFile(join(getWorkspaceRoot(), row.file), 'utf8')
    return {
      session: rowToWorkspaceSession(row),
      messages: parseTimelineMessages(content),
      pendingQuestion: parsePendingQuestion(content)
    }
  } catch {
    return {
      session: rowToWorkspaceSession(row),
      messages: [],
      pendingQuestion: { active: false, question: '', options: [], raw: '' }
    }
  }
}

export async function readWorkspaceBoardGenerationContext(
  kind: WorkspaceBoardKind,
  id: string
): Promise<WorkspaceBoardGenerationContext> {
  assertBoardKind(kind)
  const item = (await listWorkspaceBoard(kind)).find((candidate) => candidate.id === id)
  if (!item) throw new Error(`Board item not found: ${id}`)

  const sessionLookup: WorkspaceSessionLookup = {
    kind: kind === 'learning' ? 'learn' : 'office',
    parentId: id
  }
  const sessionRow = await findSessionRow(sessionLookup)
  if (!sessionRow?.file) throw new Error(`Active session not found for board item: ${id}`)

  return {
    item,
    session: rowToWorkspaceSession(sessionRow),
    sessionMarkdown: await readWorkspaceMarkdown(sessionRow.file),
    detailMarkdown: await readWorkspaceMarkdown(item.file)
  }
}

export async function readWorkspaceBoardItemDetail(
  kind: WorkspaceBoardKind,
  id: string
): Promise<WorkspaceBoardItemDetail> {
  const context = await readWorkspaceBoardGenerationContext(kind, id)
  return {
    item: context.item,
    detailMarkdown: context.detailMarkdown,
    sessionMarkdown: context.sessionMarkdown
  }
}

export async function createLearningQuizCard(input: CreateLearningQuizCardInput): Promise<CreateLearningQuizCardResult> {
  if (input.kind !== 'learning') throw new Error('Only learning quiz cards are supported')
  const question = input.question.trim()
  const answer = input.answer.trim()
  if (!question) throw new Error('Quiz question is required')
  if (!answer) throw new Error('Quiz answer is required')

  const context = await readWorkspaceBoardGenerationContext('learning', input.id)
  const cards = parseLearningQuizCards(context.detailMarkdown, context.sessionMarkdown)
  const card: LearningQuizCard = {
    id: nextLearningQuizCardId(cards),
    question,
    answer,
    source: input.source?.trim() || '手动新增',
    createdAt: new Date().toISOString(),
    level: 'unknown',
    userAnswer: ''
  }
  const nextCards = [...cards, card]
  await writeWorkspaceMarkdown(context.item.file, writeLearningQuizCards(context.detailMarkdown, nextCards))
  return { ok: true, card, cards: nextCards }
}

export async function saveLearningQuizAttempt(input: SaveLearningQuizAttemptInput): Promise<SaveLearningQuizAttemptResult> {
  if (input.kind !== 'learning') throw new Error('Only learning quiz attempts are supported')
  const context = await readWorkspaceBoardGenerationContext('learning', input.id)
  const level = normalizeLevel(input.level)
  const answeredAt = new Date().toISOString()
  const sessionMarkdown = writeLearningQuizAttempt(context.sessionMarkdown, {
    cardId: input.cardId.trim(),
    level,
    userAnswer: input.userAnswer.trim(),
    answeredAt
  })
  await writeWorkspaceMarkdown(context.session.file, sessionMarkdown)
  await touchSessionRow({
    id: context.session.id,
    mode: context.session.mode,
    item_id: context.session.itemId || '',
    task_id: context.session.taskId || '',
    title: context.session.title,
    parent_status: '',
    started_at: '',
    updated_at: context.session.updatedAt,
    file: context.session.file
  }, answeredAt)

  const cards = parseLearningQuizCards(context.detailMarkdown, sessionMarkdown)
  return {
    ok: true,
    card: cards.find((card) => card.id === input.cardId),
    cards
  }
}

export async function getLearningReview(input: { kind: 'learning'; id: string }): Promise<LearningReviewResult> {
  if (input.kind !== 'learning') throw new Error('Only learning reviews are supported')
  const context = await readWorkspaceBoardGenerationContext('learning', input.id)
  const currentRound = Number(await readFrontmatterValue(context.item.file, 'review_round')) || 0
  const cards = parseLearningQuizCards(context.detailMarkdown, context.sessionMarkdown)
  const stats = buildLearningReviewStats(cards)
  const weakCards = learningReviewWeakCards(cards)
  const nextReviewDate = nextReviewDateForReviewState(currentRound, stats)
  const reviewMarkdown = extractMarkdownSection(context.sessionMarkdown, 'Review')

  if (context.item.aiState !== 'ready') {
    return {
      ok: false,
      status: 'not_ready',
      reviewRound: currentRound,
      nextReviewDate,
      stats,
      weakCards,
      reviewMarkdown,
      error: '先完成学习内容生成'
    }
  }

  if (!cards.length) {
    return {
      ok: false,
      status: 'no_quiz_cards',
      reviewRound: currentRound,
      nextReviewDate,
      stats,
      weakCards,
      reviewMarkdown,
      error: '先进入 Quiz 生成/创建闪卡'
    }
  }

  return {
    ok: true,
    status: hasLearningReviewAttempts(stats) ? 'ready' : 'no_attempts',
    reviewRound: currentRound,
    nextReviewDate,
    stats,
    weakCards,
    reviewMarkdown
  }
}

export async function completeLearningReview(input: CompleteLearningReviewInput): Promise<CompleteLearningReviewResult> {
  if (input.kind !== 'learning') throw new Error('Only learning reviews are supported')
  const recallText = input.recallText.trim()
  if (!recallText) throw new Error('Recall text is required')

  const context = await readWorkspaceBoardGenerationContext('learning', input.id)
  const currentRound = Number(await readFrontmatterValue(context.item.file, 'review_round')) || 0
  const reviewRound = currentRound + 1
  const cards = parseLearningQuizCards(context.detailMarkdown, context.sessionMarkdown)
  const stats = buildLearningReviewStats(cards)
  const weakCards = learningReviewWeakCards(cards)
  const nextReviewDate = nextReviewDateForReviewState(currentRound, stats)
  const notes = input.notes?.trim() || ''
  const completedAt = new Date().toISOString()
  const diagnoses = input.diagnoses.map((diagnosis) => ({
    cardId: diagnosis.cardId.trim(),
    reason: diagnosis.reason.trim()
  })).filter((diagnosis) => diagnosis.cardId && diagnosis.reason)
  const summary = buildReviewSummary(stats, weakCards.length)
  const sessionMarkdown = updateMarkdownFrontmatterField(
    replaceMarkdownSection(
      replaceMarkdownSection(context.sessionMarkdown, 'Review', formatReviewSection({
        completedAt,
        reviewRound,
        nextReviewDate,
        recallText,
        diagnoses,
        notes,
        stats,
        weakCards
      })),
      'Retrospective',
      summary
    ),
    'updated_at',
    completedAt
  )

  await writeWorkspaceMarkdown(context.session.file, sessionMarkdown)
  await touchSessionRow({ id: context.session.id, file: context.session.file }, completedAt)
  await patchWorkspaceItemFile(context.item.file, {
    review_round: String(reviewRound),
    next_review_date: nextReviewDate
  })
  await updateWorkspaceBoardItem('learning', input.id, { status: 'done', aiState: 'ready' })
  const items = await listWorkspaceBoard('learning')
  return { ok: true, items, reviewRound, nextReviewDate, summary }
}

export async function appendActiveSessionTurn(input: WorkspaceSessionLookup & {
  userText: string
  assistantText: string
}): Promise<string | undefined> {
  const row = await findSessionRow(input)
  if (!row?.file) return undefined

  const now = new Date().toISOString()
  const sessionPath = join(getWorkspaceRoot(), row.file)
  const content = await readFile(sessionPath, 'utf8')
  const nextContent = updateMarkdownFrontmatterField(
    appendTimelineEntries(content, [
      { role: 'user', text: input.userText, timestamp: now },
      { role: 'assistant', text: input.assistantText, timestamp: now }
    ]),
    'updated_at',
    now
  )

  await writeFile(sessionPath, nextContent, 'utf8')
  await touchSessionRow(row, now)
  return now
}

export async function appendActiveSessionAssistantTurn(input: WorkspaceSessionLookup & {
  assistantText: string
}): Promise<string | undefined> {
  const row = await findSessionRow(input)
  if (!row?.file) return undefined

  const now = new Date().toISOString()
  const sessionPath = join(getWorkspaceRoot(), row.file)
  const content = await readFile(sessionPath, 'utf8')
  const nextContent = updateMarkdownFrontmatterField(
    appendTimelineEntries(content, [
      { role: 'assistant', text: input.assistantText, timestamp: now }
    ]),
    'updated_at',
    now
  )

  await writeFile(sessionPath, nextContent, 'utf8')
  await touchSessionRow(row, now)
  return now
}

export async function createDailySession(input: unknown): Promise<CreateDailySessionResult> {
  const message = normalizeDailyMessage(input)
  const rows = await readSessionRows()
  const id = nextSessionId(rows)
  const now = new Date().toISOString()
  const title = buildDailySessionTitle(message)
  const file = `sessions/${now.slice(0, 10)}-daily-${id}.md`

  await writeDailySessionFile({ id, title, file, now, message })
  rows.push({
    id,
    mode: 'daily',
    item_id: '',
    task_id: '',
    title,
    parent_status: '',
    started_at: now,
    updated_at: now,
    file
  })
  await writeSessionRows(rows)

  const sessions = await listDailySessions()
  const session = {
    ...rowToWorkspaceSession(rows[rows.length - 1]),
    summary: message
  }
  return {
    session,
    sessions
  }
}

export async function createWorkspaceBoardItem(input: CreateWorkspaceBoardItemInput): Promise<{
  item: WorkspaceBoardItem
  items: WorkspaceBoardItem[]
}> {
  assertBoardKind(input.kind)

  const title = input.title.trim()
  if (!title) throw new Error('Board item title is required')
  if (input.status !== 'todo' && input.status !== 'doing') throw new Error('Board item status must be todo or doing')
  if (input.kind === 'work' && !input.workDir?.trim()) throw new Error('workDir is required for work board items')

  const boardPath = getBoardPath(input.kind)
  const boardExisted = await isExistingFile(boardPath)
  const rows = await readBoardRows(input.kind)
  const originalBoardRows = rows.map((row) => ({ ...row }))
  const id = nextBoardItemId(input.kind, rows)
  const now = new Date().toISOString()
  const dir = getBoardDir(input.kind)
  const file = `${dir}/${id}.md`
  const summary = buildBoardSummary(input)
  const nextAction = input.kind === 'learning' ? '确认学习范围' : '确认交付范围'
  const row = {
    id,
    title,
    status: input.status,
    priority: String(clampPriority(input.priority)),
    ai_state: 'generating',
    next_action: nextAction,
    updated_at: now,
    file
  }

  let session: { id: string; file: string } | undefined
  const originalSessionRows = await readSessionRows()

  try {
    await writeWorkspaceItemFile(input, id, file, now, summary, nextAction)
    session = await createInitialSession(input, id, title, now)
    await patchWorkspaceItemFile(file, {
      latest_active_session_id: session.id
    })
    rows.push(row)
    await writeBoardRows(input.kind, rows)
  } catch (error) {
    await rollbackCreatedBoardItem(input.kind, file, session?.file, originalSessionRows, originalBoardRows, boardExisted)
    throw error
  }

  const items = await listWorkspaceBoard(input.kind)
  return {
    item: items.find((candidate) => candidate.id === id) ?? {
      id,
      title,
      kind: input.kind,
      status: input.status,
      nextAction,
      files: 1,
      updatedAt: formatISOTime(now),
      summary,
      priority: clampPriority(input.priority),
      aiState: 'generating',
      file,
      workDir: input.kind === 'work' ? input.workDir.trim() : undefined,
      reviewRound: input.kind === 'learning' ? 0 : undefined
    },
    items
  }
}

export async function updateWorkspaceBoardItem(
  kind: WorkspaceBoardKind,
  id: string,
  patch: UpdateWorkspaceBoardItemInput
): Promise<WorkspaceBoardItem[]> {
  assertBoardKind(kind)

  const rows = await readBoardRows(kind)
  const row = rows.find((item) => item.id === id)
  if (!row) throw new Error(`Board item not found: ${id}`)

  const now = new Date().toISOString()
  if (patch.status) row.status = mapStatus(patch.status)
  if (typeof patch.priority === 'number') row.priority = String(clampPriority(patch.priority))
  if (patch.aiState && VALID_AI_STATES.has(patch.aiState)) row.ai_state = patch.aiState
  row.updated_at = now

  await writeBoardRows(kind, rows)
  await patchWorkspaceItemFile(row.file, {
    status: row.status,
    priority: row.priority,
    updated_at: now
  })

  return listWorkspaceBoard(kind)
}

export async function openWorkspacePath(path: string): Promise<string> {
  const fullPath = resolve(path)
  if (!await isRegisteredWorkspacePath(fullPath)) {
    throw new Error('Path is not registered in the workspace')
  }
  await touchFileIndexLastOpened(fullPath)
  return shell.openPath(fullPath)
}

async function isRegisteredWorkspacePath(path: string): Promise<boolean> {
  const targetPath = resolve(path)
  const fileRows = await readFileIndexRows()
  const boardRows = [
    ...await readBoardRows('learning'),
    ...await readBoardRows('work')
  ]
  const workItemDirs = await readWorkItemDirectories()
  const candidates = [
    ...fileRows.map((row) => row.path),
    ...boardRows.map((row) => row.work_dir),
    ...workItemDirs
  ].filter((value): value is string => Boolean(value))

  for (const candidate of candidates) {
    const basePath = resolve(candidate)
    if (samePath(targetPath, basePath)) return true

    try {
      const info = await stat(basePath)
      if (info.isDirectory() && isPathInside(targetPath, basePath)) return true
    } catch {
      if (isPathInside(targetPath, basePath)) return true
    }
  }

  return false
}

async function readWorkItemDirectories(): Promise<string[]> {
  const rows = await readBoardRows('work')
  const files = rows.map((row) => row.file).filter((value): value is string => Boolean(value))
  return Promise.all(files.map((file) => readFrontmatterValue(file, 'work_dir')))
}

function samePath(left: string, right: string): boolean {
  return process.platform === 'win32'
    ? left.toLowerCase() === right.toLowerCase()
    : left === right
}

function isPathInside(path: string, basePath: string): boolean {
  const rel = relative(basePath, path)
  return Boolean(rel) && !rel.startsWith('..') && !isAbsolute(rel)
}

export async function addWorkspacePaths(kind: WorkspacePathKind = 'both'): Promise<WorkspaceFile[]> {
  const result = await dialog.showOpenDialog({
    title: kind === 'folder' ? '添加文件夹' : kind === 'file' ? '添加文件' : '添加文件或文件夹',
    properties: getDialogProperties(kind)
  })

  if (result.canceled || result.filePaths.length === 0) {
    return listWorkspaceFiles()
  }

  return addWorkspacePathEntries(result.filePaths)
}

export async function addWorkspacePathEntries(paths: string[]): Promise<WorkspaceFile[]> {
  const candidatePaths = paths
    .filter((path): path is string => typeof path === 'string' && path.trim().length > 0)
    .map((path) => resolve(path))

  if (candidatePaths.length === 0) {
    return listWorkspaceFiles()
  }

  const rows = await readFileIndexRows()
  const existingPaths = new Set(rows.map((row) => row.path).filter(Boolean).map((path) => resolve(path)))
  const now = new Date().toISOString()
  let nextNumber = nextFileIndexNumber(rows)

  for (const selectedPath of candidatePaths) {
    if (existingPaths.has(selectedPath)) continue

    const file = await pathToWorkspaceFile(selectedPath)
    if (!file) continue

    rows.push({
      id: `f${String(nextNumber).padStart(3, '0')}`,
      name: file.name,
      type: file.type,
      path: selectedPath,
      added_at: now,
      last_opened_at: ''
    })
    existingPaths.add(selectedPath)
    nextNumber += 1
  }

  await writeFileIndexRows(rows)
  return listWorkspaceFiles()
}

function getDialogProperties(kind: WorkspacePathKind): Array<'openFile' | 'openDirectory' | 'multiSelections'> {
  if (kind === 'file') return ['openFile', 'multiSelections']
  if (kind === 'folder') return ['openDirectory', 'multiSelections']
  return ['openFile', 'openDirectory', 'multiSelections']
}

async function readBoardRows(kind: WorkspaceBoardKind): Promise<Record<string, string>[]> {
  try {
    return parseTable(await readFile(getBoardPath(kind), 'utf8'))
  } catch {
    return []
  }
}

async function isExistingFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

function nextBoardItemId(kind: WorkspaceBoardKind, rows: Record<string, string>[]): string {
  const prefix = kind === 'learning' ? 'l' : 't'
  const maxId = rows.reduce((max, row) => {
    const match = row.id?.match(new RegExp(`^${prefix}(\\d+)$`))
    if (!match) return max
    return Math.max(max, Number(match[1]))
  }, 0)

  return `${prefix}${String(maxId + 1).padStart(3, '0')}`
}

function clampPriority(priority: number): number {
  if (!Number.isFinite(priority)) return 3
  return Math.max(1, Math.min(5, Math.round(priority)))
}

function cleanTableCell(value: string | undefined): string {
  return String(value ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '/').trim()
}

async function writeBoardRows(kind: WorkspaceBoardKind, rows: Record<string, string>[]): Promise<void> {
  const path = getBoardPath(kind)
  await mkdir(dirname(path), { recursive: true })

  const tableRows = rows
    .map((row) => `| ${cleanTableCell(row.id)} | ${cleanTableCell(row.title)} | ${cleanTableCell(row.status)} | ${cleanTableCell(row.priority)} | ${cleanTableCell(row.ai_state)} | ${cleanTableCell(row.next_action)} | ${cleanTableCell(row.updated_at)} | ${cleanTableCell(row.file)} |`)
    .join('\n')

  await writeFile(path, `${formatBoardHeader(kind)}${tableRows ? `${tableRows}\n` : ''}`, 'utf8')
}

function formatBoardHeader(kind: WorkspaceBoardKind): string {
  const subject = kind === 'learning' ? '学习看板索引' : '工作看板索引'
  const itemLabel = kind === 'learning' ? '学习项' : '任务'
  const fileExample = kind === 'learning' ? 'learning/l001.md' : 'tasks/t001.md'

  return `# ${getBoardTitle(kind)}

${subject}。只承载**${itemLabel}级**工作单元,不承载小目标,也不承载 session。

## 格式

| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|

字段约束:

- \`status\`: \`todo\` / \`doing\` / \`done\` / \`archived\`
- \`priority\`: 1-5,1 最高,5 最低
- \`ai_state\`: \`idle\` / \`generating\` / \`needs_reply\` / \`ready\` / \`error\`
- \`next_action\`: 单行,动词起手,<=30 字
- \`file\`: 相对路径,如 \`${fileExample}\`

## 写入分工

- **app 写**: 创建条目、拖动改状态、更新优先级和 AI 状态
- **Claude 写**: 推进中更新 \`title\` / \`next_action\` / \`updated_at\`

## 当前列表

| id | title | status | priority | ai_state | next_action | updated_at | file |
|---|---|---|---|---|---|---|---|
`
}

function buildBoardSummary(input: BoardItemCommonInput): string {
  const body = input.content?.trim()
  if (body) return body.slice(0, 180)

  const materialText = input.kind === 'learning' ? input.materials?.trim() : input.workDir?.trim()
  if (materialText) {
    return input.kind === 'learning'
      ? `已记录资料：${materialText}。Claude 待生成学习详情与学习计划。`
      : `工作目录：${materialText}。Claude 待生成任务详情与阶段分析。`
  }

  return input.kind === 'learning'
    ? 'Claude 待生成学习详情与学习计划。'
    : 'Claude 待生成任务详情与阶段分析。'
}

async function rollbackCreatedBoardItem(
  kind: WorkspaceBoardKind,
  itemFile: string,
  sessionFile: string | undefined,
  sessionRows: Record<string, string>[],
  boardRows: Record<string, string>[],
  boardExisted: boolean
): Promise<void> {
  await Promise.all([
    rm(join(getWorkspaceRoot(), itemFile), { force: true }),
    sessionFile ? rm(join(getWorkspaceRoot(), sessionFile), { force: true }) : Promise.resolve(),
    rm(getBoardPath(kind), { recursive: true, force: true })
  ])
  if (boardExisted) await writeBoardRows(kind, boardRows)
  await writeSessionRows(sessionRows)
}

async function writeWorkspaceItemFile(
  input: BoardItemCommonInput,
  id: string,
  workspaceRelPath: string,
  now: string,
  summary: string,
  nextAction: string
): Promise<void> {
  const path = join(getWorkspaceRoot(), workspaceRelPath)
  await mkdir(dirname(path), { recursive: true })

  const title = input.title.trim()
  const priority = clampPriority(input.priority)
  const materials = input.kind === 'learning' ? input.materials?.trim() ?? '' : ''
  const workDir = input.kind === 'work' ? input.workDir?.trim() ?? '' : ''
  const content = input.content?.trim() ?? ''

  await writeFile(
    path,
    input.kind === 'learning'
      ? formatLearningItemMarkdown({ id, title, status: input.status, priority, now, materials, content, summary, nextAction })
      : formatWorkItemMarkdown({ id, title, status: input.status, priority, now, workDir, content, summary, nextAction }),
    'utf8'
  )
}

function formatLearningItemMarkdown(data: {
  id: string
  title: string
  status: string
  priority: number
  now: string
  materials: string
  content: string
  summary: string
  nextAction: string
}): string {
  return `---
id: ${data.id}
title: ${quoteYamlValue(data.title)}
status: ${data.status}
priority: ${data.priority}
created_at: ${data.now}
updated_at: ${data.now}
latest_active_session_id:
review_round: 0
next_review_date:
active_stage_id:
stage_started_at:
estimated_minutes:
timer_state: idle
related_files: []
related_sessions: []
---

## 学习详情

### 学习目标
${data.content || data.title}

### 预期掌握点
- 待 Claude 生成

### 当前进度
${data.status === 'doing' ? '正在推进，等待 Claude 补全学习计划。' : '待开始，等待 Claude 补全学习计划。'}

### Next Action
${data.nextAction}

## 学习计划

### 章节计划
- 待 Claude 生成

### 资料
${data.materials ? `- ${data.materials}` : '- 待补充'}

### Quiz 范围
- 待 Claude 生成

### 复盘重点
- 待 Claude 生成

## AI Summary

${data.summary}
`
}

function formatWorkItemMarkdown(data: {
  id: string
  title: string
  status: string
  priority: number
  now: string
  workDir: string
  content: string
  summary: string
  nextAction: string
}): string {
  return `---
id: ${data.id}
title: ${quoteYamlValue(data.title)}
status: ${data.status}
priority: ${data.priority}
work_dir: ${quoteYamlValue(data.workDir)}
created_at: ${data.now}
updated_at: ${data.now}
latest_active_session_id:
active_stage_id:
stage_started_at:
estimated_minutes:
timer_state: idle
related_files: []
related_sessions: []
---

## 任务详情

### Goal
${data.content || data.title}

### 要实现的功能
- 待 Claude 生成

### Next Action
${data.nextAction}

## 阶段分析

### 小目标
- [ ] 待 Claude 生成

### 流程图
\`\`\`mermaid
graph TD
  A[确认范围] --> B[生成计划]
\`\`\`

### 进展监控
- 当前完成度: 0/1
- 最近事件: ${data.now} 创建任务

### 风险与阻塞
- (暂无识别风险)

## Notes

${data.content || '(暂无)'}

## AI Summary

${data.summary}

## Retrospective
`
}

async function patchWorkspaceItemFile(workspaceRelPath: string, fields: Record<string, string>): Promise<void> {
  if (!workspaceRelPath) return

  try {
    const path = join(getWorkspaceRoot(), workspaceRelPath)
    let content = await readFile(path, 'utf8')
    Object.entries(fields).forEach(([key, value]) => {
      content = replaceFrontmatterField(content, key, value)
    })
    await writeFile(path, content, 'utf8')
  } catch {
    // The board is the source of truth for card status. Missing detail files are tolerated.
  }
}

function replaceFrontmatterField(content: string, key: string, value: string): string {
  const frontmatter = content.match(/^---\s*([\s\S]*?)\s*---/)
  if (!frontmatter) return content

  const block = frontmatter[1]
  const linePattern = new RegExp(`^${key}:.*$`, 'm')
  const nextBlock = linePattern.test(block)
    ? block.replace(linePattern, `${key}: ${value}`)
    : `${block.trimEnd()}\n${key}: ${value}\n`

  return content.replace(frontmatter[0], `---\n${nextBlock.trimEnd()}\n---`)
}

function replaceMarkdownSection(markdown: string, heading: string, body: string): string {
  const next = `## ${heading}\n\n${body.trimEnd()}\n`
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trim() === `## ${heading}`)
  if (start >= 0) {
    const end = lines.findIndex((line, index) => index > start && line.startsWith('## '))
    const before = lines.slice(0, start).join('\n').trimEnd()
    const after = end >= 0 ? lines.slice(end).join('\n').trimStart() : ''
    return [before, next.trimEnd(), after].filter(Boolean).join('\n\n')
  }
  return `${markdown.trimEnd()}\n\n${next}`
}

function extractMarkdownSection(markdown: string, heading: string): string {
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trim() === `## ${heading}`)
  if (start < 0) return `## ${heading}\n`
  const end = lines.findIndex((line, index) => index > start && line.startsWith('## '))
  return lines.slice(start, end >= 0 ? end : undefined).join('\n').trimEnd()
}

function buildLearningReviewStats(cards: LearningQuizCard[]): LearningReviewStats {
  const attempted = cards.filter((card) => Boolean(card.answeredAt))
  return {
    known: attempted.filter((card) => card.level === 'known').length,
    learning: attempted.filter((card) => card.level === 'learning').length,
    unknown: attempted.filter((card) => card.level === 'unknown').length,
    unanswered: cards.length - attempted.length
  }
}

function learningReviewWeakCards(cards: LearningQuizCard[]): LearningQuizCard[] {
  return cards.filter((card) => !card.answeredAt || card.level === 'learning' || card.level === 'unknown')
}

function hasLearningReviewAttempts(stats: LearningReviewStats): boolean {
  return stats.known + stats.learning + stats.unknown > 0
}

function nextReviewDateForReviewState(currentRound: number, stats: LearningReviewStats): string {
  const days = nextReviewIntervalDays(currentRound, stats)
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function nextReviewIntervalDays(currentRound: number, stats: LearningReviewStats): number {
  if (!hasLearningReviewAttempts(stats)) return 1
  if (stats.unknown > 0 || stats.unanswered > 0) return 1
  if (stats.learning > 0) return 3
  return currentRound < 2 ? 7 : 14
}

function buildReviewSummary(
  stats: LearningReviewStats,
  weakCount: number
): string {
  const total = stats.known + stats.learning + stats.unknown
  if (total === 0) return '本轮复盘未记录 Quiz 答题；已保存主动回忆和备注，并安排下一次复盘。'
  return `本轮完成 ${total} 张 Quiz：熟练 ${stats.known}，了解 ${stats.learning}，不懂 ${stats.unknown}，未作答 ${stats.unanswered}；薄弱卡片 ${weakCount} 张。`
}

function formatReviewSection(input: {
  completedAt: string
  reviewRound: number
  nextReviewDate: string
  recallText: string
  diagnoses: ReviewDiagnosis[]
  notes: string
  stats: LearningReviewStats
  weakCards: LearningQuizCard[]
}): string {
  const total = input.stats.known + input.stats.learning + input.stats.unknown
  const weakCards = input.weakCards.length
    ? input.weakCards.map((card) => `- ${card.id} [${card.level}] ${card.question}`).join('\n')
    : '- none'
  const diagnoses = input.diagnoses.length
    ? input.diagnoses.map((diagnosis) => `- ${diagnosis.cardId}: ${diagnosis.reason}`).join('\n')
    : '- none'
  return [
    `completed_at: ${input.completedAt}`,
    `review_round: ${input.reviewRound}`,
    `next_review_date: ${input.nextReviewDate}`,
    `total_answered: ${total}`,
    `known: ${input.stats.known}`,
    `learning: ${input.stats.learning}`,
    `unknown: ${input.stats.unknown}`,
    `unanswered: ${input.stats.unanswered}`,
    '',
    'active_recall:',
    input.recallText || '-',
    `notes: ${input.notes || '-'}`,
    '',
    'diagnoses:',
    diagnoses,
    '',
    'weak_cards:',
    weakCards
  ].join('\n')
}

async function createInitialSession(
  input: BoardItemCommonInput,
  itemId: string,
  title: string,
  now: string
): Promise<{ id: string; file: string }> {
  const rows = await readSessionRows()
  const id = nextSessionId(rows)
  const mode = input.kind === 'learning' ? 'study' : 'work'
  const file = `sessions/${now.slice(0, 10)}-${mode}-${itemId}.md`
  const status = input.status

  await writeSessionFile({
    id,
    mode,
    itemId: input.kind === 'learning' ? itemId : '',
    taskId: input.kind === 'work' ? itemId : '',
    title,
    status,
    file,
    now,
    input
  })

  rows.push({
    id,
    mode,
    item_id: input.kind === 'learning' ? itemId : '',
    task_id: input.kind === 'work' ? itemId : '',
    title,
    parent_status: '',
    started_at: now,
    updated_at: now,
    file
  })
  await writeSessionRows(rows)
  return { id, file }
}

async function readSessionRows(): Promise<Record<string, string>[]> {
  try {
    return parseTable(await readFile(getSessionsIndexPath(), 'utf8'))
  } catch {
    return []
  }
}

async function findSessionRow(input: WorkspaceSessionLookup): Promise<Record<string, string> | undefined> {
  const rows = await readSessionRows()
  const sessionId = input.sessionId?.trim()
  const sessionFile = input.sessionFile?.trim()
  const parentId = input.parentId?.trim()

  if (sessionId) return rows.find((row) => row.id === sessionId)
  if (sessionFile) return rows.find((row) => row.file === sessionFile)

  if (!parentId) return undefined

  const mode = input.kind === 'learn' ? 'study' : input.kind === 'office' ? 'work' : 'daily'
  const parentKey = input.kind === 'learn' ? 'item_id' : input.kind === 'office' ? 'task_id' : ''
  return rows
    .filter((row) => row.mode === mode && (parentKey ? row[parentKey] === parentId : row.id === parentId))
    .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))[0]
}

async function touchSessionRow(row: Record<string, string>, updatedAt: string): Promise<void> {
  const rows = await readSessionRows()
  const target = rows.find((candidate) => (
    (row.id && candidate.id === row.id) ||
    (row.file && candidate.file === row.file)
  ))
  if (!target) return

  target.updated_at = updatedAt
  await writeSessionRows(rows)
}

function nextSessionId(rows: Record<string, string>[]): string {
  const maxId = rows.reduce((max, row) => {
    const match = row.id?.match(/^s(\d+)$/)
    if (!match) return max
    return Math.max(max, Number(match[1]))
  }, 0)
  return `s${String(maxId + 1).padStart(3, '0')}`
}

async function writeSessionRows(rows: Record<string, string>[]): Promise<void> {
  const sessionsIndexPath = getSessionsIndexPath()
  await mkdir(dirname(sessionsIndexPath), { recursive: true })
  const tableRows = rows
    .map((row) => `| ${cleanTableCell(row.id)} | ${cleanTableCell(row.mode)} | ${cleanTableCell(row.item_id)} | ${cleanTableCell(row.task_id)} | ${cleanTableCell(row.title)} | ${cleanTableCell(row.parent_status)} | ${cleanTableCell(row.started_at)} | ${cleanTableCell(row.updated_at)} | ${cleanTableCell(row.file)} |`)
    .join('\n')

  await writeFile(
    sessionsIndexPath,
    `# Sessions Index

会话索引文件。app 和 Claude 都会读取它。它反映的是**多 session 归属到单个学习项或任务**的关系。

## 格式

| id | mode | item_id | task_id | title | parent_status | started_at | updated_at | file |
|---|---|---|---|---|---|---|---|---|

字段约束:

- \`mode\`: \`daily\` / \`study\` / \`work\`
- \`item_id\` / \`task_id\`: 日常 session 均为空;学习填 item_id;办公填 task_id
- \`updated_at\`: 用于选择最近活跃 session
- \`file\`: 相对路径,如 \`sessions/2026-04-22-study-hash-table-1.md\`

## 当前列表

| id | mode | item_id | task_id | title | parent_status | started_at | updated_at | file |
|---|---|---|---|---|---|---|---|---|
${tableRows ? `${tableRows}\n` : ''}`,
    'utf8'
  )
}

async function writeSessionFile(data: {
  id: string
  mode: 'study' | 'work'
  itemId: string
  taskId: string
  title: string
  status: string
  file: string
  now: string
  input: BoardItemCommonInput
}): Promise<void> {
  const path = join(getWorkspaceRoot(), data.file)
  await mkdir(dirname(path), { recursive: true })
  const materialsLabel = data.input.kind === 'learning' ? '学习资料' : '工作目录'
  const materialsValue = data.input.kind === 'learning'
    ? data.input.materials?.trim()
    : data.input.workDir?.trim()

  await writeFile(
    path,
    `---
id: ${data.id}
mode: ${data.mode}
item_id: ${data.itemId}
task_id: ${data.taskId}
title: ${quoteYamlValue(data.title)}
started_at: ${data.now}
updated_at: ${data.now}
related_files: []
---

## Context

- ${data.input.kind === 'learning' ? '学习内容' : '任务目标'}: ${data.title}
- 优先级: ${clampPriority(data.input.priority)}
- ${materialsLabel}: ${materialsValue || '未填写'}
- 状态: ${data.status}
- 补充内容: ${data.input.content?.trim() || '未填写'}
- trigger: create

## Plan

<Claude 基于 Context 生成短期推进步骤>

## Timeline

## Materials

## Conversation Summary

## Pending Question

## Quiz

## Review

## Retrospective
`,
    'utf8'
  )
}

function rowToWorkspaceSession(row: Record<string, string>): WorkspaceSession {
  return {
    id: row.id,
    mode: row.mode === 'study' || row.mode === 'work' ? row.mode : 'daily',
    title: row.title || '日常对话',
    updatedAt: formatISOTime(row.updated_at),
    file: row.file,
    itemId: row.item_id || undefined,
    taskId: row.task_id || undefined,
    summary: row.title || undefined
  }
}

function normalizeDailyMessage(input: unknown): string {
  const value = typeof input === 'string'
    ? input
    : typeof input === 'object' && input
      ? String((input as { message?: unknown }).message ?? '')
      : ''
  const message = value.trim()
  if (!message) throw new Error('Daily session message is required')
  return message
}

function buildDailySessionTitle(message: string): string {
  const title = message.replace(/\s+/g, ' ').trim()
  if (!title) return '日常对话'
  return title.length > 24 ? `${title.slice(0, 24)}...` : title
}

async function writeDailySessionFile(data: {
  id: string
  title: string
  file: string
  now: string
  message: string
}): Promise<void> {
  const target = join(getWorkspaceRoot(), data.file)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(
    target,
    `---
id: ${data.id}
mode: daily
item_id:
task_id:
title: ${quoteYamlValue(data.title)}
started_at: ${data.now}
updated_at: ${data.now}
related_files: []
---

## Context

- 日常问题: ${data.message}

## Plan

<普通日常对话,不绑定学习项或任务>

## Timeline

- ${data.now} user: ${data.message}

## Materials

## Conversation Summary

## Pending Question

## Quiz

## Review

## Retrospective
`,
    'utf8'
  )
}

async function readDailySessionSummary(file: string): Promise<string> {
  if (!file) return ''
  try {
    const content = await readFile(join(getWorkspaceRoot(), file), 'utf8')
    return content.match(/^- 日常问题:\s*(.+)$/m)?.[1]?.trim() || ''
  } catch {
    return ''
  }
}

export async function readWorkspaceSettings(): Promise<WorkspaceSettings> {
  const profile = await readUserProfileSettings()
  const local = await readLocalSettings()
  return {
    ...settingsDefaults,
    ...profile,
    ...local,
    onboardingCompleted: profile.onboardingCompleted ?? false,
    workspacePath: resolveConfiguredWorkspaceRoot(local.workspacePath || settingsDefaults.workspacePath)
  }
}

export async function saveWorkspaceSettings(settings: WorkspaceSettings): Promise<WorkspaceSettings> {
  const next = normalizeSettings(settings)
  await writeLocalSettings(next)
  await writeUserProfileSettings(next)
  return readWorkspaceSettings()
}

export async function detectClaudeConfig(): Promise<WorkspaceSettings> {
  const current = await readWorkspaceSettings()
  const detectedPath = await findClaudeExecutable()
  const next = {
    ...current,
    claudeAvailable: Boolean(detectedPath),
    claudeDetectedPath: detectedPath,
    claudeCliPath: detectedPath || current.claudeCliPath || 'auto-detect'
  }
  await writeLocalSettings(next)
  return next
}

export async function readFileOrganizeRules(): Promise<FileOrganizeRule[]> {
  try {
    const content = await readFile(getPreferencesPath(), 'utf8')
    return parseFileOrganizeRules(extractYamlBlock(content))
  } catch {
    return []
  }
}

export async function saveFileOrganizeRules(input: unknown): Promise<FileOrganizeRule[]> {
  const rules = normalizeFileOrganizeRules(input)
  let content = ''

  try {
    content = await readFile(getPreferencesPath(), 'utf8')
  } catch {
    content = defaultPreferencesContent()
  }

  const yaml = extractYamlBlock(content)
  const nextYaml = replaceFileOrganizeRulesBlock(yaml, rules)
  const nextContent = replaceYamlBlock(content, nextYaml)

  const preferencesPath = getPreferencesPath()
  await mkdir(dirname(preferencesPath), { recursive: true })
  await writeFile(preferencesPath, nextContent, 'utf8')
  return rules
}

const builtinFileOrganizeRules: FileOrganizeRule[] = [
  { id: 'type', name: '按文件类型', prompt: '按文档、设计稿、代码、PDF 等文件类型整理。' },
  { id: 'business', name: '按业务分类', prompt: '按产品、设计、工程、研究等业务上下文整理。' }
]

export async function readFileOrganizeContext(ruleId: string): Promise<FileOrganizeContext> {
  const files = await listWorkspaceFiles()
  const rules = [...builtinFileOrganizeRules, ...await readFileOrganizeRules()]
  const rule = rules.find((item) => item.id === ruleId) || rules[0]
  if (!rule) throw new Error('File organize rule not found')

  let indexMarkdown = ''
  try {
    indexMarkdown = await readFile(getFilesIndexPath(), 'utf8')
  } catch {
    indexMarkdown = ''
  }

  return { rule, files, indexMarkdown }
}

export async function readFileOrganizePlan(): Promise<FileOrganizePlanResult | null> {
  try {
    return normalizeFileOrganizePlan(JSON.parse(extractJsonBlock(await readFile(getFileOrganizePlanPath(), 'utf8'))))
  } catch {
    return null
  }
}

export async function writeFileOrganizePlan(plan: FileOrganizePlanResult): Promise<FileOrganizePlanResult> {
  const normalized = normalizeFileOrganizePlan(plan)
  const path = getFileOrganizePlanPath()
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, formatFileOrganizePlanMarkdown(normalized), 'utf8')
  return normalized
}

export async function applyFileOrganizePlan(input: ApplyFileOrganizePlanInput): Promise<FileOrganizePlanResult> {
  const planId = input.planId.trim()
  if (!planId) throw new Error('File organize plan id is required')
  const running = fileOrganizeApplyLocks.get(planId)
  if (running) return running

  const promise = applyFileOrganizePlanUnlocked({ ...input, planId }).finally(() => {
    if (fileOrganizeApplyLocks.get(planId) === promise) fileOrganizeApplyLocks.delete(planId)
  })
  fileOrganizeApplyLocks.set(planId, promise)
  return promise
}

async function applyFileOrganizePlanUnlocked(input: ApplyFileOrganizePlanInput): Promise<FileOrganizePlanResult> {
  const plan = await readFileOrganizePlan()
  if (!plan) throw new Error('No file organize plan found')
  if (plan.planId !== input.planId) throw new Error('File organize plan id mismatch')
  if (plan.status !== 'draft') return plan

  const targetDir = input.targetDir?.trim() || await chooseFileOrganizeTargetDir()
  if (!targetDir) return plan

  const resolvedTarget = resolve(targetDir)
  const rows = await readFileIndexRows()
  const originalRows = rows.map((row) => ({ ...row }))
  const rowById = new Map(rows.map((row) => [row.id, row]))
  const groupById = new Map(plan.groups.map((group) => [group.id, group]))
  const nextItems: FileOrganizePlanItem[] = []
  const errors: string[] = []
  const moves: Array<{
    row: Record<string, string>
    item: FileOrganizePlanItem
    sourcePath: string
    targetPath: string
    targetName: string
    targetType: 'file' | 'folder'
    groupName: string
  }> = []
  const reservedTargets = new Set<string>()

  for (const item of plan.items) {
    const row = rowById.get(item.fileId)
    const group = item.groupId ? groupById.get(item.groupId) : undefined
    const sourcePath = resolve(row?.path || item.currentPath || '')
    const skipped = item.status === 'skipped' || item.skipReason || !item.groupId

    if (skipped) {
      nextItems.push({ ...item, status: 'skipped' })
      continue
    }
    if (!row) {
      nextItems.push({ ...item, status: 'error', error: 'File entry not found in files/INDEX.md' })
      errors.push(`${item.fileId}: File entry not found`)
      continue
    }
    if (!group) {
      nextItems.push({ ...item, status: 'error', error: 'Target group not found' })
      errors.push(`${item.fileId}: Target group not found`)
      continue
    }

    try {
      const info = await stat(sourcePath)
      const groupDir = join(resolvedTarget, safePathSegment(group.name))
      if (info.isDirectory() && isPathInside(groupDir, sourcePath)) {
        throw new Error('Cannot move a folder into itself')
      }
      if (process.platform === 'win32' && parsePath(sourcePath).root.toLowerCase() !== parsePath(groupDir).root.toLowerCase()) {
        throw new Error('Cross-drive moves are not supported')
      }
      const targetPath = await uniqueTargetPath(groupDir, basename(sourcePath), reservedTargets)
      reservedTargets.add(targetPath)
      moves.push({
        row,
        item,
        sourcePath,
        targetPath,
        targetName: basename(targetPath),
        targetType: info.isDirectory() ? 'folder' : 'file',
        groupName: group.name
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      nextItems.push({ ...item, status: 'error', error: message })
      errors.push(`${item.fileId}: ${message}`)
    }
  }

  const moved: Array<{ sourcePath: string; targetPath: string }> = []
  const nextPlan: FileOrganizePlanResult = {
    ...plan,
    status: errors.length > 0 ? 'error' : 'applied',
    appliedAt: new Date().toISOString(),
    items: nextItems,
    errors
  }

  try {
    for (const move of moves) {
      await mkdir(dirname(move.targetPath), { recursive: true })
      await rename(move.sourcePath, move.targetPath)
      moved.push({ sourcePath: move.sourcePath, targetPath: move.targetPath })
      move.row.path = move.targetPath
      move.row.name = move.targetName
      move.row.type = move.targetType
      nextPlan.items.push({
        ...move.item,
        fileName: move.targetName,
        currentPath: move.sourcePath,
        groupName: move.groupName,
        targetPath: move.targetPath,
        status: 'moved',
        error: ''
      })
    }
    await writeFileIndexRows(rows)
    return await writeFileOrganizePlan(nextPlan)
  } catch (error) {
    await rollbackFileOrganizeApply(moved, originalRows, plan)
    throw error
  }
}

async function chooseFileOrganizeTargetDir(): Promise<string> {
  const result = await dialog.showOpenDialog({
    title: '选择整理目标目录',
    properties: ['openDirectory']
  })
  return result.canceled ? '' : result.filePaths[0] || ''
}

async function rollbackFileOrganizeApply(
  moved: Array<{ sourcePath: string; targetPath: string }>,
  originalRows: Record<string, string>[],
  originalPlan: FileOrganizePlanResult
): Promise<void> {
  for (const move of [...moved].reverse()) {
    try {
      await mkdir(dirname(move.sourcePath), { recursive: true })
      if (await pathExists(move.targetPath)) await rename(move.targetPath, move.sourcePath)
    } catch {
      // Best-effort rollback; preserve the original failure for the caller.
    }
  }
  try {
    await writeFileIndexRows(originalRows)
  } catch {
    // Best-effort rollback.
  }
  try {
    await writeFileOrganizePlan(originalPlan)
  } catch {
    // Best-effort rollback.
  }
}

async function uniqueTargetPath(dir: string, name: string, reservedTargets = new Set<string>()): Promise<string> {
  const parsed = parsePath(name)
  let candidate = join(dir, name)
  let suffix = 1
  while (reservedTargets.has(candidate) || await pathExists(candidate)) {
    candidate = join(dir, `${parsed.name}-${suffix}${parsed.ext}`)
    suffix += 1
  }
  return candidate
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

function safePathSegment(value: string): string {
  const cleaned = value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim()
  return cleaned || '未分组'
}

function extractJsonBlock(content: string): string {
  return content.match(/```json\s*([\s\S]*?)```/)?.[1]?.trim() || content.trim()
}

function normalizeFileOrganizePlan(input: unknown): FileOrganizePlanResult {
  const data = typeof input === 'object' && input !== null ? input as Partial<FileOrganizePlanResult> : {}
  const groups = Array.isArray(data.groups)
    ? data.groups.map(normalizeFileOrganizeGroup).filter((group) => group.id && group.name)
    : []
  const groupById = new Map(groups.map((group) => [group.id, group]))
  const items = Array.isArray(data.items)
    ? data.items.map((item) => normalizeFileOrganizeItem(item, groupById)).filter((item) => item.fileId)
    : []
  const status = data.status === 'applied' || data.status === 'error' ? data.status : 'draft'
  return {
    ok: data.ok !== false && status !== 'error',
    planId: String(data.planId || `plan-${Date.now()}`).trim(),
    ruleId: String(data.ruleId || '').trim(),
    ruleName: String(data.ruleName || '').trim(),
    status,
    generatedAt: String(data.generatedAt || new Date().toISOString()),
    appliedAt: typeof data.appliedAt === 'string' ? data.appliedAt : undefined,
    groups,
    items,
    errors: Array.isArray(data.errors) ? data.errors.map(String).filter(Boolean) : [],
    error: typeof data.error === 'string' ? data.error : undefined,
    sdkSessionId: typeof data.sdkSessionId === 'string' ? data.sdkSessionId : undefined
  }
}

function normalizeFileOrganizeGroup(input: unknown): FileOrganizePlanGroup {
  const data = typeof input === 'object' && input !== null ? input as Partial<FileOrganizePlanGroup> : {}
  return {
    id: String(data.id || data.name || '').trim(),
    name: String(data.name || data.id || '').trim(),
    reason: String(data.reason || '').trim()
  }
}

function normalizeFileOrganizeItem(
  input: unknown,
  groupById: Map<string, FileOrganizePlanGroup>
): FileOrganizePlanItem {
  const data = typeof input === 'object' && input !== null ? input as Partial<FileOrganizePlanItem> : {}
  const groupId = String(data.groupId || '').trim()
  const group = groupById.get(groupId)
  const status = data.status === 'moved' || data.status === 'error' || data.status === 'skipped'
    ? data.status
    : data.skipReason ? 'skipped' : 'planned'
  return {
    fileId: String(data.fileId || '').trim(),
    fileName: String(data.fileName || '').trim(),
    currentPath: String(data.currentPath || '').trim(),
    groupId: groupId || undefined,
    groupName: String(data.groupName || group?.name || '').trim() || undefined,
    targetPath: typeof data.targetPath === 'string' ? data.targetPath : undefined,
    reason: typeof data.reason === 'string' ? data.reason.trim() : undefined,
    skipReason: typeof data.skipReason === 'string' ? data.skipReason.trim() : undefined,
    error: typeof data.error === 'string' ? data.error.trim() : undefined,
    status
  }
}

function formatFileOrganizePlanMarkdown(plan: FileOrganizePlanResult): string {
  return `---
plan_id: ${quoteYamlValue(plan.planId)}
rule_id: ${quoteYamlValue(plan.ruleId)}
status: ${plan.status}
generated_at: ${plan.generatedAt}
${plan.appliedAt ? `applied_at: ${plan.appliedAt}\n` : ''}---

# File Organize Plan

本文件由 app 维护,保存最新一次文件整理方案。Claude 只生成方案,不直接移动文件。

\`\`\`json
${JSON.stringify(plan, null, 2)}
\`\`\`
`
}

function normalizeSettings(settings: WorkspaceSettings): WorkspaceSettings {
  return {
    ...settingsDefaults,
    ...settings,
    chatStyle: String(settings.chatStyle || settingsDefaults.chatStyle).trim(),
    dailyAvgHours: Math.max(1, Math.min(16, Number(settings.dailyAvgHours) || settingsDefaults.dailyAvgHours)),
    learningPreference: String(settings.learningPreference || '').trim(),
    outputLanguage: String(settings.outputLanguage || settingsDefaults.outputLanguage).trim(),
    nickname: String(settings.nickname || '').trim(),
    occupation: String(settings.occupation || '').trim(),
    userDetails: String(settings.userDetails || '').trim(),
    todayStatusOptions: String(settings.todayStatusOptions || settingsDefaults.todayStatusOptions).trim(),
    workspacePath: resolveConfiguredWorkspaceRoot(settings.workspacePath),
    claudeCliPath: String(settings.claudeCliPath || 'auto-detect').trim(),
    claudeEnv: String(settings.claudeEnv || settingsDefaults.claudeEnv).trim(),
    claudeVariables: String(settings.claudeVariables || '').trim(),
    claudeModel: String(settings.claudeModel || settingsDefaults.claudeModel).trim()
  }
}

async function readUserProfileSettings(): Promise<Partial<WorkspaceSettings>> {
  try {
    const content = await readFile(getUserProfilePath(), 'utf8')
    const yaml = extractYamlBlock(content)
    const dailyAvgHours = Number(readYamlScalar(yaml, 'daily_avg_hours'))
    return {
      chatStyle: readYamlScalar(yaml, 'chat_style') || undefined,
      onboardingCompleted: readYamlScalar(yaml, 'onboarding_completed') === 'true',
      outputLanguage: readYamlScalar(yaml, 'output_language') || undefined,
      nickname: readYamlScalar(yaml, 'nickname') || undefined,
      occupation: readYamlScalar(yaml, 'occupation') || undefined,
      userDetails: readYamlScalar(yaml, 'user_details') || undefined,
      learningPreference: readYamlScalar(yaml, 'learning_preference') || undefined,
      dailyAvgHours: Number.isFinite(dailyAvgHours) && dailyAvgHours > 0 ? dailyAvgHours : undefined,
      todayStatusOptions: readYamlList(yaml, 'today_status_options').join(' / ') || undefined
    }
  } catch {
    return {}
  }
}

async function readLocalSettings(): Promise<Partial<WorkspaceSettings>> {
  try {
    const parsed = JSON.parse(await readFile(getLocalSettingsPath(), 'utf8')) as Partial<WorkspaceSettings>
    return {
      workspacePath: typeof parsed.workspacePath === 'string' ? parsed.workspacePath : undefined,
      claudeCliPath: typeof parsed.claudeCliPath === 'string' ? parsed.claudeCliPath : undefined,
      claudeEnv: typeof parsed.claudeEnv === 'string' ? parsed.claudeEnv : undefined,
      claudeVariables: typeof parsed.claudeVariables === 'string' ? parsed.claudeVariables : undefined,
      claudeModel: typeof parsed.claudeModel === 'string' ? parsed.claudeModel : undefined,
      claudeAvailable: typeof parsed.claudeAvailable === 'boolean' ? parsed.claudeAvailable : undefined,
      claudeDetectedPath: typeof parsed.claudeDetectedPath === 'string' ? parsed.claudeDetectedPath : undefined
    }
  } catch {
    return {}
  }
}

async function writeUserProfileSettings(settings: WorkspaceSettings): Promise<void> {
  const userProfilePath = getUserProfilePath()
  await mkdir(dirname(userProfilePath), { recursive: true })
  const options = splitOptions(settings.todayStatusOptions)
  const yamlOptions = options.map((option) => `  - ${option}`).join('\n')

  await writeFile(
    userProfilePath,
    `# User Profile

本文件由 app 在 Onboarding 和设置窗口中维护。所有 session 默认注入本文件作为个性化上下文。

\`\`\`yaml
onboarding_completed: true
chat_style: ${quoteYamlValue(settings.chatStyle)}
output_language: ${quoteYamlValue(settings.outputLanguage)}
nickname: ${quoteYamlValue(settings.nickname)}
occupation: ${quoteYamlValue(settings.occupation)}
user_details: ${quoteYamlValue(settings.userDetails)}
learning_preference: ${quoteYamlValue(settings.learningPreference)}
daily_avg_hours: ${settings.dailyAvgHours}
today_status_options:
${yamlOptions}
\`\`\`

## 写入规则

- app 写入和更新本文件
- Claude 只读取,不直接修改
- API key、Claude CLI 路径和本地机密不写入本文件
`,
    'utf8'
  )
}

async function writeLocalSettings(settings: WorkspaceSettings): Promise<void> {
  const path = getLocalSettingsPath()
  await mkdir(dirname(path), { recursive: true })
  await writeFile(
    path,
    JSON.stringify({
      workspacePath: settings.workspacePath,
      claudeCliPath: settings.claudeCliPath,
      claudeEnv: settings.claudeEnv,
      claudeVariables: settings.claudeVariables,
      claudeModel: settings.claudeModel,
      claudeAvailable: settings.claudeAvailable,
      claudeDetectedPath: settings.claudeDetectedPath
    }, null, 2),
    'utf8'
  )
}

function extractYamlBlock(content: string): string {
  const match = content.match(/```yaml\s*([\s\S]*?)```/)
  return match ? match[1] : ''
}

function replaceYamlBlock(content: string, yaml: string): string {
  const fenced = `\`\`\`yaml\n${yaml.trimEnd()}\n\`\`\``
  const match = content.match(/```yaml\s*([\s\S]*?)```/)
  return match ? content.replace(match[0], fenced) : `${content.trimEnd()}\n\n${fenced}\n`
}

function readYamlScalar(yaml: string, key: string): string {
  const match = yaml.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'))
  return match ? unquoteYamlValue(match[1].trim()) : ''
}

function readYamlList(yaml: string, key: string): string[] {
  const start = yaml.match(new RegExp(`^${key}:\\s*$`, 'm'))
  if (!start || start.index === undefined) return []

  return yaml
    .slice(start.index + start[0].length)
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*-\s+(.+)$/)?.[1]?.trim())
    .filter((value): value is string => Boolean(value))
}

function parseFileOrganizeRules(yaml: string): FileOrganizeRule[] {
  const lines = yaml.split(/\r?\n/)
  const start = lines.findIndex((line) => /^file_organize_rules:\s*(\[\])?\s*$/.test(line))
  if (start < 0) return []

  const rules: FileOrganizeRule[] = []
  let current: Partial<FileOrganizeRule> | null = null
  let promptBlock = false

  const pushCurrent = (): void => {
    if (!current) return
    const id = String(current.id || '').trim()
    const name = String(current.name || '').trim()
    const prompt = String(current.prompt || '').trim()
    if (id && name && prompt) rules.push({ id, name, prompt })
  }

  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i]
    if (!line.startsWith(' ') && line.trim() && !line.trim().startsWith('#')) break

    const nextItem = line.match(/^\s*-\s+id:\s*(.+)$/)
    if (nextItem) {
      pushCurrent()
      current = { id: unquoteYamlValue(nextItem[1].trim()), name: '', prompt: '' }
      promptBlock = false
      continue
    }

    if (!current) continue

    const field = line.match(/^\s+(id|name|prompt):\s*(.*)$/)
    if (field) {
      const key = field[1] as keyof FileOrganizeRule
      const raw = field[2].trim()
      promptBlock = key === 'prompt' && raw === '|'
      current[key] = promptBlock ? '' : unquoteYamlValue(raw)
      continue
    }

    if (promptBlock && /^\s{6,}/.test(line)) {
      current.prompt = `${current.prompt || ''}${line.slice(6)}\n`
    }
  }

  pushCurrent()
  return rules
}

function normalizeFileOrganizeRules(input: unknown): FileOrganizeRule[] {
  if (!Array.isArray(input)) return []

  const seen = new Set<string>()
  return input
    .map((rule, index) => {
      const item = rule as Partial<FileOrganizeRule>
      const fallbackId = `custom-${Date.now()}-${index}`
      const id = String(item.id || fallbackId).trim()
      return {
        id,
        name: String(item.name || '').trim(),
        prompt: String(item.prompt || '').trim()
      }
    })
    .filter((rule) => {
      if (!rule.id || !rule.name || !rule.prompt || seen.has(rule.id)) return false
      seen.add(rule.id)
      return true
    })
    .slice(0, 20)
}

function replaceFileOrganizeRulesBlock(yaml: string, rules: FileOrganizeRule[]): string {
  const lines = yaml.split(/\r?\n/)
  const start = lines.findIndex((line) => /^file_organize_rules:\s*/.test(line))
  const replacement = formatFileOrganizeRulesYaml(rules).split('\n')

  if (start < 0) {
    return `${yaml.trimEnd()}\n\n# 用户自定义文件整理方式;系统内置 "按文件类型 / 按业务分类" 不在此处(app 内置)\n${replacement.join('\n')}\n`
  }

  let end = start + 1
  while (end < lines.length) {
    const line = lines[end]
    if (!line.trim() || line.trim().startsWith('#') || (!line.startsWith(' ') && line.trim())) break
    end += 1
  }

  lines.splice(start, end - start, ...replacement)
  return lines.join('\n')
}

function formatFileOrganizeRulesYaml(rules: FileOrganizeRule[]): string {
  if (rules.length === 0) return 'file_organize_rules: []'

  return [
    'file_organize_rules:',
    ...rules.flatMap((rule) => [
      `  - id: ${quoteYamlValue(rule.id)}`,
      `    name: ${quoteYamlValue(rule.name)}`,
      `    prompt: ${quoteYamlValue(rule.prompt)}`
    ])
  ].join('\n')
}

function defaultPreferencesContent(): string {
  return `# User Preferences

本文件 onboarding 时由 app 初始化(写 source_weights),复盘时由你(Claude)根据用户反馈更新。**必须保持下方 YAML 块可解析**,app 会读它。

\`\`\`yaml
source_weights:
  bilibili: 0.5
  youtube: 0.5
  zhihu: 0.5
  juejin: 0.5
  csdn: 0.5
  medium: 0.5
  arxiv: 0.5
  semantic_scholar: 0.5

checkin:
  default_enabled: true
  style: moderate
  work_style: on_request

time_preferences:
  best_focus_hours: []
  worst_focus_hours: []

focus_protection:
  default: allow_bubble

session_defaults:
  study_duration_min: 60
  work_phase_analysis_every_n_steps: 3

file_organize_rules: []
\`\`\`
`
}

function splitOptions(value: string): string[] {
  const options = value
    .split(/[\/,，、\n]/)
    .map((option) => option.trim())
    .filter(Boolean)
  return options.length > 0 ? options : splitOptions(settingsDefaults.todayStatusOptions)
}

async function findClaudeExecutable(): Promise<string> {
  try {
    if (process.platform === 'win32') {
      const { stdout } = await execFileAsync('where.exe', ['claude'], { windowsHide: true })
      const candidates = stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      return candidates.find((candidate) => candidate.endsWith('.cmd')) ?? candidates[0] ?? ''
    }

    const { stdout } = await execFileAsync('which', ['claude'], { windowsHide: true })
    return stdout.trim().split(/\r?\n/)[0] ?? ''
  } catch {
    return ''
  }
}

async function fallbackFileScan(): Promise<WorkspaceFile[]> {
  const workspaceRoot = getWorkspaceRoot()
  const entries = await readdir(workspaceRoot, { withFileTypes: true })
  const workspaceFiles = await Promise.all(
    entries
      .filter((entry) => !IGNORED_NAMES.has(entry.name))
      .map((entry) => pathToWorkspaceFile(join(workspaceRoot, entry.name)))
  )
  const shelfFiles = await Promise.all((await readShelfPaths()).map(pathToWorkspaceFile))
  const byPath = new Map<string, WorkspaceFile>()

  shelfFiles.forEach((file) => {
    if (file) byPath.set(file.path, file)
  })
  workspaceFiles.forEach((file) => {
    if (file) byPath.set(file.path, file)
  })

  return Array.from(byPath.values())
    .sort((a, b) => Number(b.type === 'file') - Number(a.type === 'file'))
    .slice(0, 24)
}

async function readFileIndexRows(): Promise<Record<string, string>[]> {
  try {
    return parseTable(await readFile(getFilesIndexPath(), 'utf8'))
  } catch {
    return []
  }
}

function nextFileIndexNumber(rows: Record<string, string>[]): number {
  const maxId = rows.reduce((max, row) => {
    const match = row.id?.match(/^f(\d+)$/)
    if (!match) return max
    return Math.max(max, Number(match[1]))
  }, 0)

  return maxId + 1
}

async function touchFileIndexLastOpened(path: string): Promise<void> {
  const rows = await readFileIndexRows()
  const targetPath = resolve(path)
  const row = rows.find((item) => resolve(item.path) === targetPath)
  if (!row) return

  row.last_opened_at = new Date().toISOString()
  await writeFileIndexRows(rows)
}

async function writeFileIndexRows(rows: Record<string, string>[]): Promise<void> {
  const filesIndexPath = getFilesIndexPath()
  await mkdir(dirname(filesIndexPath), { recursive: true })
  const tableRows = rows
    .map((row) => `| ${row.id} | ${row.name} | ${row.type} | ${row.path} | ${row.added_at} | ${row.last_opened_at ?? ''} |`)
    .join('\n')

  await writeFile(
    filesIndexPath,
    `# Files Index

用户加入工作台的文件和文件夹列表。**app 维护本文档，Claude 一般只读不写**。

## 格式(Markdown 表格，严格遵守)

| id | name | type | path | added_at | last_opened_at |
|---|---|---|---|---|---|

字段:

- \`id\`: 文件入口 id(由 app 生成，如 \`f001\`)
- \`name\`: 展示名称
- \`type\`: \`file\` 或 \`folder\`
- \`path\`: 本地绝对路径
- \`added_at\`: 加入时间(ISO8601)
- \`last_opened_at\`: 最近打开时间(ISO8601)，可为空

## App 与 Claude 的分工

- **app 写**: 用户在文件抽屉做“添加 / 移除 / 打开”操作时 app 修改本表
- **Claude 读**: Claude 在学习/办公 session 中需要了解当前上下文时读取本表
- **Claude 写**: 仅当用户在对话中明确说“把 X 加进文件抽屉”时，Claude 可写本表

## 当前列表

| id | name | type | path | added_at | last_opened_at |
|---|---|---|---|---|---|
${tableRows ? `${tableRows}\n` : ''}`,
    'utf8'
  )
}

async function pathToWorkspaceFile(path: string): Promise<WorkspaceFile | null> {
  try {
    const info = await stat(path)

    return {
      id: path,
      name: basename(path),
      type: info.isDirectory() ? 'folder' : 'file',
      path,
      lastOpened: formatTime(info.mtime)
    }
  } catch {
    return null
  }
}

async function readShelfPaths(): Promise<string[]> {
  try {
    const content = await readFile(getFileShelfPath(), 'utf8')
    const parsed = JSON.parse(content) as { paths?: unknown }

    if (!Array.isArray(parsed.paths)) return []
    return parsed.paths.filter((path): path is string => typeof path === 'string').map((path) => resolve(path))
  } catch {
    return []
  }
}

async function parseMarkdownTasks(file: WorkspaceFile): Promise<WorkspaceTask[]> {
  const content = await readFile(file.path, 'utf8')
  const lines = content.split(/\r?\n/)
  const tasks: WorkspaceTask[] = []

  lines.forEach((line, index) => {
    const match = line.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.+)$/)
    if (!match) return

    const title = match[2].replace(/\s+\|.*$/, '').trim()
    if (!title) return

    tasks.push({
      id: `${file.path}:${index + 1}`,
      title,
      status: match[1].toLowerCase() === 'x' ? 'done' : 'todo',
      nextAction: '打开关联文档继续处理',
      files: 1,
      updatedAt: file.lastOpened,
      summary: `${basename(file.path)} 第 ${index + 1} 行`
    })
  })

  return tasks
}

function fallbackTasks(markdownFiles: WorkspaceFile[]): WorkspaceTask[] {
  return markdownFiles.slice(0, 4).map((file, index) => ({
    id: file.path,
    title: `整理 ${file.name}`,
    status: index === 0 ? 'doing' : index === 1 ? 'done' : 'todo',
    nextAction: index === 0 ? '继续拆解下一步交付' : '打开文档确认状态',
    files: 1,
    updatedAt: file.lastOpened,
    summary: `来自 ${relative(getWorkspaceRoot(), file.path)}`
  }))
}
