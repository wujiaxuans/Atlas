export type LearningQuizLevel = 'unknown' | 'learning' | 'known'

export interface LearningQuizCard {
  id: string
  question: string
  answer: string
  source: string
  createdAt: string
  level: LearningQuizLevel
  userAnswer: string
  answeredAt?: string
}

export interface LearningQuizAttempt {
  cardId: string
  level: LearningQuizLevel
  userAnswer: string
  answeredAt: string
}

const quizHeaders = ['id', 'question', 'answer', 'source', 'created_at']
const attemptHeaders = ['card_id', 'level', 'user_answer', 'answered_at']
const validLevels = new Set<LearningQuizLevel>(['unknown', 'learning', 'known'])

export function parseLearningQuizCards(itemMarkdown: string, sessionMarkdown = ''): LearningQuizCard[] {
  const attempts = new Map(parseLearningQuizAttempts(sessionMarkdown).map((attempt) => [attempt.cardId, attempt]))
  return parseMarkdownTable(extractSection(itemMarkdown, 'Quiz'))
    .filter((row) => row.id && row.question && row.answer)
    .map((row) => {
      const attempt = attempts.get(row.id)
      return {
        id: row.id,
        question: row.question,
        answer: row.answer,
        source: row.source || '',
        createdAt: row.created_at || '',
        level: attempt?.level || 'unknown',
        userAnswer: attempt?.userAnswer || '',
        answeredAt: attempt?.answeredAt
      }
    })
}

export function parseLearningQuizAttempts(sessionMarkdown: string): LearningQuizAttempt[] {
  return parseMarkdownTable(extractSection(sessionMarkdown, 'Quiz'))
    .map((row) => ({
      cardId: row.card_id || '',
      level: normalizeLevel(row.level),
      userAnswer: row.user_answer || '',
      answeredAt: row.answered_at || ''
    }))
    .filter((attempt) => attempt.cardId && attempt.answeredAt)
}

export function writeLearningQuizCards(itemMarkdown: string, cards: LearningQuizCard[]): string {
  const rows = cards.map((card) => ({
    id: card.id,
    question: card.question,
    answer: card.answer,
    source: card.source,
    created_at: card.createdAt
  }))
  return replaceSection(itemMarkdown, 'Quiz', formatMarkdownTable(quizHeaders, rows))
}

export function writeLearningQuizAttempt(sessionMarkdown: string, attempt: LearningQuizAttempt): string {
  const attempts = parseLearningQuizAttempts(sessionMarkdown)
  const next = [
    ...attempts.filter((item) => item.cardId !== attempt.cardId),
    attempt
  ]
  const rows = next.map((item) => ({
    card_id: item.cardId,
    level: item.level,
    user_answer: item.userAnswer,
    answered_at: item.answeredAt
  }))
  return replaceSection(sessionMarkdown, 'Quiz', formatMarkdownTable(attemptHeaders, rows))
}

export function nextLearningQuizCardId(cards: LearningQuizCard[]): string {
  const max = cards.reduce((value, card) => {
    const match = card.id.match(/^q(\d+)$/)
    return match ? Math.max(value, Number(match[1])) : value
  }, 0)
  return `q${String(max + 1).padStart(3, '0')}`
}

export function normalizeLevel(value: unknown): LearningQuizLevel {
  return typeof value === 'string' && validLevels.has(value as LearningQuizLevel)
    ? value as LearningQuizLevel
    : 'unknown'
}

function extractSection(markdown: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return markdown.match(new RegExp(`(?:^|\\n)## ${escaped}[ \\t]*\\r?\\n+([\\s\\S]*?)(?=\\r?\\n## |$)`))?.[1]?.trim() || ''
}

function replaceSection(markdown: string, heading: string, body: string): string {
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

function parseMarkdownTable(section: string): Record<string, string>[] {
  const lines = section.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.startsWith('|'))
  if (lines.length < 2) return []

  const headers = splitRow(lines[0])
  return lines.slice(2).map((line) => {
    const cells = splitRow(line)
    return headers.reduce<Record<string, string>>((row, header, index) => {
      row[header] = cells[index] || ''
      return row
    }, {})
  })
}

function formatMarkdownTable(headers: string[], rows: Record<string, string>[]): string {
  return [
    `| ${headers.join(' | ')} |`,
    `|${headers.map(() => '---').join('|')}|`,
    ...rows.map((row) => `| ${headers.map((header) => cleanCell(row[header] || '')).join(' | ')} |`)
  ].join('\n')
}

function splitRow(line: string): string[] {
  return line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
}

function cleanCell(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '/').trim()
}
