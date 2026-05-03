export interface TimelineMessage {
  role: 'user' | 'assistant'
  text: string
  timestamp: string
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

function extractTimeline(content: string): string {
  const timelineHeading = content.match(/^## Timeline\s*$/m)
  if (!timelineHeading || timelineHeading.index === undefined) return ''

  const start = timelineHeading.index + timelineHeading[0].length
  const end = findNextHeadingIndex(content, start)
  return content.slice(start, end).trim()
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
