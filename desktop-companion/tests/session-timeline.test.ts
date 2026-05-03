import assert from 'node:assert/strict'
import test from 'node:test'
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

test('parseTimelineMessages reads only user and assistant turns from Timeline', () => {
  assert.deepEqual(parseTimelineMessages(baseSession), [
    { role: 'user', text: 'hello', timestamp: '2026-05-03T01:01:00.000Z' },
    { role: 'assistant', text: 'hi there\nwith detail', timestamp: '2026-05-03T01:02:00.000Z' }
  ])
})

test('appendTimelineEntries writes user and assistant turns before next section', () => {
  const next = appendTimelineEntries(baseSession, [
    { role: 'user', text: 'new question', timestamp: '2026-05-03T01:03:00.000Z' },
    { role: 'assistant', text: 'new answer\nsecond line', timestamp: '2026-05-03T01:04:00.000Z' }
  ])

  assert.match(next, /- 2026-05-03T01:03:00\.000Z user: new question/)
  assert.match(next, /- 2026-05-03T01:04:00\.000Z assistant: new answer\n  second line/)
  assert.match(next, /second line\n\n## Materials/)
})

test('updateMarkdownFrontmatterField updates existing frontmatter fields', () => {
  const next = updateMarkdownFrontmatterField(baseSession, 'updated_at', '2026-05-03T01:05:00.000Z')

  assert.match(next, /updated_at: 2026-05-03T01:05:00\.000Z/)
})
