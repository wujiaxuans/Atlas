import { describe, expect, test } from 'vitest'
import {
  appendTimelineEntries,
  parseTimelineMessages,
  updateMarkdownFrontmatterField
} from '../src/main/session-timeline.ts'

const baseSession = `---
id: s002
mode: study
updated_at: 2026-05-03T01:00:00.000Z
---

## Context

existing context

## Timeline

- 2026-05-03T01:01:00.000Z user: hello
- 2026-05-03T01:02:00.000Z assistant: hi there
  with detail

## Materials
`

describe('session timeline markdown helpers', () => {
  test('parseTimelineMessages reads only user and assistant turns from Timeline', () => {
    expect(parseTimelineMessages(baseSession)).toEqual([
      { role: 'user', text: 'hello', timestamp: '2026-05-03T01:01:00.000Z' },
      { role: 'assistant', text: 'hi there\nwith detail', timestamp: '2026-05-03T01:02:00.000Z' }
    ])
  })

  test('appendTimelineEntries writes user and assistant turns before next section', () => {
    const next = appendTimelineEntries(baseSession, [
      { role: 'user', text: 'new question', timestamp: '2026-05-03T01:03:00.000Z' },
      { role: 'assistant', text: 'new answer\nsecond line', timestamp: '2026-05-03T01:04:00.000Z' }
    ])

    expect(next).toMatch(/- 2026-05-03T01:03:00\.000Z user: new question/)
    expect(next).toMatch(/- 2026-05-03T01:04:00\.000Z assistant: new answer\n  second line/)
    expect(next).toMatch(/second line\n\n## Materials/)
  })

  test('updateMarkdownFrontmatterField updates existing frontmatter fields', () => {
    const next = updateMarkdownFrontmatterField(baseSession, 'updated_at', '2026-05-03T01:05:00.000Z')

    expect(next).toMatch(/updated_at: 2026-05-03T01:05:00\.000Z/)
  })
})
