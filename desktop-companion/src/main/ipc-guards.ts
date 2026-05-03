import type {
  CreateWorkspaceBoardItemInput,
  UpdateWorkspaceBoardItemInput,
  WorkspaceBoardKind,
  WorkspacePathKind,
  WorkspaceSessionLookup,
  WorkspaceSettings,
  CreateLearningQuizCardInput,
  SaveLearningQuizAttemptInput,
  CompleteLearningReviewInput
} from './workspace'
import type { ClaudeChatInput, EnsureLearningQuizInput, GenerateFileOrganizePlanInput, GenerateWorkspaceBoardItemInput, ReplyPendingQuestionInput } from './claude'

const boardKinds = new Set<WorkspaceBoardKind>(['learning', 'work'])
const pathKinds = new Set<WorkspacePathKind>(['file', 'folder', 'both'])
const boardStatuses = new Set(['todo', 'doing'])
const updateStatuses = new Set(['todo', 'doing', 'done'])
const aiStates = new Set(['idle', 'generating', 'needs_reply', 'ready', 'error'])
const claudeKinds = new Set<ClaudeChatInput['kind']>(['daily', 'learn', 'office'])
const quizLevels = new Set(['unknown', 'learning', 'known'])

function asRecord(input: unknown): Record<string, unknown> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('IPC payload must be an object')
  }
  return input as Record<string, unknown>
}

function stringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback
}

function limitedString(value: unknown, maxLength: number): string {
  return stringValue(value).slice(0, maxLength)
}

function finiteNumber(value: unknown, fallback: number): number {
  const next = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(next) ? next : fallback
}

export function isWorkspaceBoardKind(kind: unknown): kind is WorkspaceBoardKind {
  return typeof kind === 'string' && boardKinds.has(kind as WorkspaceBoardKind)
}

export function normalizePathKind(kind: unknown): WorkspacePathKind {
  return typeof kind === 'string' && pathKinds.has(kind as WorkspacePathKind) ? kind as WorkspacePathKind : 'both'
}

export function normalizePathList(input: unknown): string[] {
  if (!Array.isArray(input)) return []
  return input
    .filter((path): path is string => typeof path === 'string')
    .map((path) => path.trim())
    .filter(Boolean)
    .slice(0, 100)
}

export function normalizeBoardCreateInput(input: unknown): CreateWorkspaceBoardItemInput {
  const data = asRecord(input)
  if (!isWorkspaceBoardKind(data.kind)) {
    throw new Error(`Unknown board kind: ${String(data.kind)}`)
  }

  const title = limitedString(data.title, 120)
  if (!title) throw new Error('Board item title is required')

  const status = typeof data.status === 'string' && boardStatuses.has(data.status) ? data.status : 'todo'
  return {
    kind: data.kind,
    title,
    status: status as CreateWorkspaceBoardItemInput['status'],
    priority: Math.max(1, Math.min(5, Math.round(finiteNumber(data.priority, 3)))),
    content: limitedString(data.content, 20000),
    ...(data.kind === 'learning'
      ? { materials: limitedString(data.materials, 20000) }
      : { workDir: limitedString(data.workDir, 1000) })
  } as CreateWorkspaceBoardItemInput
}

export function normalizeBoardGenerationInput(input: unknown): GenerateWorkspaceBoardItemInput {
  const data = asRecord(input)
  if (!isWorkspaceBoardKind(data.kind)) {
    throw new Error(`Unknown board kind: ${String(data.kind)}`)
  }
  const id = limitedString(data.id, 200)
  if (!id) throw new Error('Board item id is required')
  return { kind: data.kind, id }
}

export function normalizeReplyPendingQuestionInput(input: unknown): ReplyPendingQuestionInput {
  const data = asRecord(input)
  if (data.kind !== 'learning') {
    throw new Error(`Unknown pending question kind: ${String(data.kind)}`)
  }
  const id = limitedString(data.id, 200)
  if (!id) throw new Error('Board item id is required')
  const message = limitedString(data.message, 20000)
  if (!message) throw new Error('Reply message is required')
  return { kind: 'learning', id, message }
}

export function normalizeEnsureLearningQuizInput(input: unknown): EnsureLearningQuizInput {
  const data = asRecord(input)
  if (data.kind !== 'learning') throw new Error(`Unknown quiz kind: ${String(data.kind)}`)
  const id = limitedString(data.id, 200)
  if (!id) throw new Error('Board item id is required')
  return { kind: 'learning', id }
}

export function normalizeCreateLearningQuizCardInput(input: unknown): CreateLearningQuizCardInput {
  const data = asRecord(input)
  if (data.kind !== 'learning') throw new Error(`Unknown quiz kind: ${String(data.kind)}`)
  const id = limitedString(data.id, 200)
  const question = limitedString(data.question, 2000)
  const answer = limitedString(data.answer, 4000)
  if (!id) throw new Error('Board item id is required')
  if (!question) throw new Error('Quiz question is required')
  if (!answer) throw new Error('Quiz answer is required')
  return { kind: 'learning', id, question, answer, source: limitedString(data.source, 500) }
}

export function normalizeSaveLearningQuizAttemptInput(input: unknown): SaveLearningQuizAttemptInput {
  const data = asRecord(input)
  if (data.kind !== 'learning') throw new Error(`Unknown quiz kind: ${String(data.kind)}`)
  const id = limitedString(data.id, 200)
  const cardId = limitedString(data.cardId, 80)
  const level = typeof data.level === 'string' && quizLevels.has(data.level) ? data.level : 'unknown'
  if (!id) throw new Error('Board item id is required')
  if (!cardId) throw new Error('Quiz card id is required')
  return {
    kind: 'learning',
    id,
    cardId,
    level: level as SaveLearningQuizAttemptInput['level'],
    userAnswer: limitedString(data.userAnswer, 4000)
  }
}

export function normalizeGetLearningReviewInput(input: unknown): { kind: 'learning'; id: string } {
  const data = asRecord(input)
  if (data.kind !== 'learning') throw new Error(`Unknown review kind: ${String(data.kind)}`)
  const id = limitedString(data.id, 200)
  if (!id) throw new Error('Board item id is required')
  return { kind: 'learning', id }
}

export function normalizeCompleteLearningReviewInput(input: unknown): CompleteLearningReviewInput {
  const data = asRecord(input)
  if (data.kind !== 'learning') throw new Error(`Unknown review kind: ${String(data.kind)}`)
  const id = limitedString(data.id, 200)
  if (!id) throw new Error('Board item id is required')
  const recallText = limitedString(data.recallText, 20000)
  if (!recallText) throw new Error('Recall text is required')
  const diagnoses = Array.isArray(data.diagnoses)
    ? data.diagnoses.slice(0, 50).map((value) => {
      const diagnosis = asRecord(value)
      return {
        cardId: limitedString(diagnosis.cardId, 80),
        reason: limitedString(diagnosis.reason, 200)
      }
    }).filter((diagnosis) => diagnosis.cardId && diagnosis.reason)
    : []
  return {
    kind: 'learning',
    id,
    recallText,
    diagnoses,
    notes: limitedString(data.notes, 8000)
  }
}

export function normalizeBoardUpdateInput(input: unknown): UpdateWorkspaceBoardItemInput {
  const data = asRecord(input)
  const patch: UpdateWorkspaceBoardItemInput = {}
  if (typeof data.status === 'string' && updateStatuses.has(data.status)) {
    patch.status = data.status as UpdateWorkspaceBoardItemInput['status']
  }
  if (data.priority !== undefined) {
    patch.priority = Math.max(1, Math.min(5, Math.round(finiteNumber(data.priority, 3))))
  }
  if (typeof data.aiState === 'string' && aiStates.has(data.aiState)) {
    patch.aiState = data.aiState as UpdateWorkspaceBoardItemInput['aiState']
  }
  return patch
}

export function normalizeSettingsInput(input: unknown): Partial<WorkspaceSettings> {
  const data = asRecord(input)
  return {
    onboardingCompleted: typeof data.onboardingCompleted === 'boolean' ? data.onboardingCompleted : undefined,
    chatStyle: limitedString(data.chatStyle, 80),
    dailyAvgHours: Math.max(1, Math.min(16, finiteNumber(data.dailyAvgHours, 4))),
    learningPreference: limitedString(data.learningPreference, 500),
    outputLanguage: limitedString(data.outputLanguage, 80),
    nickname: limitedString(data.nickname, 80),
    occupation: limitedString(data.occupation, 120),
    userDetails: limitedString(data.userDetails, 2000),
    todayStatusOptions: limitedString(data.todayStatusOptions, 500),
    workspacePath: limitedString(data.workspacePath, 1000),
    claudeCliPath: limitedString(data.claudeCliPath, 1000),
    claudeEnv: limitedString(data.claudeEnv, 120),
    claudeVariables: limitedString(data.claudeVariables, 4000),
    claudeModel: limitedString(data.claudeModel, 120)
  }
}

export function normalizeClaudeChatInput(input: unknown): ClaudeChatInput {
  const data = asRecord(input)
  const kind = typeof data.kind === 'string' && claudeKinds.has(data.kind as ClaudeChatInput['kind'])
    ? data.kind as ClaudeChatInput['kind']
    : 'daily'
  const message = limitedString(data.message, 20000)
  if (!message) throw new Error('Claude message is required')
  return {
    kind,
    message,
    parentId: limitedString(data.parentId, 200),
    sessionId: limitedString(data.sessionId, 200),
    sessionFile: limitedString(data.sessionFile, 1000),
    itemTitle: limitedString(data.itemTitle, 200),
    itemSummary: limitedString(data.itemSummary, 1000)
  }
}

export function normalizeSessionLookupInput(input: unknown): WorkspaceSessionLookup {
  const data = asRecord(input)
  const kind = typeof data.kind === 'string' && claudeKinds.has(data.kind as ClaudeChatInput['kind'])
    ? data.kind as ClaudeChatInput['kind']
    : 'daily'
  return {
    kind,
    parentId: limitedString(data.parentId, 200),
    sessionId: limitedString(data.sessionId, 200),
    sessionFile: limitedString(data.sessionFile, 1000)
  }
}

export function normalizeGenerateFileOrganizePlanInput(input: unknown): GenerateFileOrganizePlanInput {
  const data = asRecord(input)
  const ruleId = limitedString(data.ruleId, 120)
  if (!ruleId) throw new Error('File organize rule id is required')
  return { ruleId }
}

export function normalizeApplyFileOrganizePlanInput(input: unknown): { planId: string } {
  const data = asRecord(input)
  const planId = limitedString(data.planId, 200)
  if (!planId) throw new Error('File organize plan id is required')
  return { planId }
}
