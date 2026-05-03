export interface TimelineMessage {
  role: 'user' | 'assistant'
  text: string
  timestamp: string
}

export interface WorkspacePendingQuestion {
  active: boolean
  question: string
  options: string[]
  raw: string
}

export function parseTimelineMessages(content: string): TimelineMessage[] {
  const timeline = extractTimeline(content)
  if (!timeline) return []

  const messages: TimelineMessage[] = []
  let current: TimelineMessage | null = null

  for (const line of timeline.split(/\r?\n/)) {
    const match = line.match(/^- ([^\s]+) (user|assistant):\s?(.*)$/)
    if (match) {
      current = {
        timestamp: match[1],
        role: match[2] as TimelineMessage['role'],
        text: match[3].trimEnd()
      }
      messages.push(current)
      continue
    }

    if (current && /^  \S/.test(line)) {
      current.text = `${current.text}\n${line.slice(2).trimEnd()}`
    }
  }

  return messages
}

export function appendTimelineEntries(content: string, entries: TimelineMessage[]): string {
  if (entries.length === 0) return content

  const block = entries.map(formatTimelineEntry).join('\n')
  const timelineHeading = content.match(/^## Timeline\s*$/m)
  if (!timelineHeading || timelineHeading.index === undefined) {
    return `${content.trimEnd()}\n\n## Timeline\n\n${block}\n`
  }

  const insertAt = findNextHeadingIndex(content, timelineHeading.index + timelineHeading[0].length)
  const before = content.slice(0, insertAt).trimEnd()
  const after = content.slice(insertAt)
  return `${before}\n\n${block}\n${after.startsWith('\n') ? after : `\n${after}`}`
}

export function updateMarkdownFrontmatterField(content: string, key: string, value: string): string {
  const frontmatter = content.match(/^---\s*([\s\S]*?)\s*---/)
  if (!frontmatter) return content

  const block = frontmatter[1]
  const linePattern = new RegExp(`^${escapeRegExp(key)}:.*$`, 'm')
  const nextBlock = linePattern.test(block)
    ? block.replace(linePattern, `${key}: ${value}`)
    : `${block.trimEnd()}\n${key}: ${value}\n`

  return content.replace(frontmatter[0], `---\n${nextBlock.trimEnd()}\n---`)
}

export function parsePendingQuestion(content: string): WorkspacePendingQuestion {
  const raw = extractSection(content, 'Pending Question')
  if (!raw) return { active: false, question: '', options: [], raw: '' }

  const question = raw.match(/^question:\s*(.+)$/im)?.[1]?.trim()
    || raw.match(/^-\s+\[\s\]\s+(.+)$/m)?.[1]?.trim()
    || ''
  const options = parsePendingOptions(raw)
  const active = /^status:\s*active\b/im.test(raw)
    || (Boolean(question) && !/^status:\s*(resolved|closed|done|inactive)\b/im.test(raw))
    || /^-\s+\[\s\]\s+.+/m.test(raw)

  return {
    active,
    question,
    options,
    raw
  }
}

function extractTimeline(content: string): string {
  return extractSection(content, 'Timeline')
}

function extractSection(content: string, heading: string): string {
  const sectionHeading = content.match(new RegExp(`^## ${escapeRegExp(heading)}\\s*$`, 'm'))
  if (!sectionHeading || sectionHeading.index === undefined) return ''

  const start = sectionHeading.index + sectionHeading[0].length
  const end = findNextHeadingIndex(content, start)
  return content.slice(start, end).trim()
}

function parsePendingOptions(raw: string): string[] {
  const lines = raw.split(/\r?\n/)
  const options: string[] = []
  let inOptions = false

  for (const line of lines) {
    if (/^options:\s*$/i.test(line.trim())) {
      inOptions = true
      continue
    }
    if (inOptions) {
      const option = line.match(/^-\s+(.+)$/)?.[1]?.trim()
      if (option) {
        options.push(option)
        continue
      }
      if (line.trim()) break
    }
  }

  return options
}

function findNextHeadingIndex(content: string, start: number): number {
  const nextHeading = content.slice(start).match(/\n## /)
  return nextHeading && nextHeading.index !== undefined ? start + nextHeading.index : content.length
}

function formatTimelineEntry(entry: TimelineMessage): string {
  const lines = entry.text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
  const first = lines[0]?.trimEnd() ?? ''
  const rest = lines.slice(1).map((line) => `  ${line.trimEnd()}`).join('\n')
  return `- ${entry.timestamp} ${entry.role}: ${first}${rest ? `\n${rest}` : ''}`
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
