# Nightly QQ Learning and Work Summary Design

## Goal

When the desktop companion app is running, send the user a QQ message every day at local time 23:59 with Claude's summary of that day's learning and office work.

The feature does not need to run when the app is closed. It does not summarize ordinary daily chat sessions.

## Assumptions

- The QQ bot is already connected through Claude's MCP development channel.
- The app does not store a QQ recipient. Claude and the connected `qqbot` MCP server use their existing default user/bot context.
- "Today" means the machine's local calendar day.
- Only sessions with `mode` equal to `study` or `work` are included.

## Recommended Approach

Add a small main-process nightly summary service.

On app ready, the service schedules a timeout for the next local 23:59. When it fires, it:

1. Checks whether today's report was already sent.
2. Reads `sessions/INDEX.md`.
3. Selects `study` and `work` sessions whose `updated_at` falls on today's local date.
4. Reads the matching session markdown files.
5. Calls Claude with a prompt that asks for a concise QQ-friendly learning/work report and instructs Claude to send it through the connected `qqbot` MCP.
6. Marks the day as sent only after the Claude call completes successfully.
7. Schedules the next day.

The service should live under `desktop-companion/src/main/` and be started from `src/main/index.ts` after existing startup tasks.

## Claude Runtime

Do not expand the normal chat runtime permissions.

The nightly report uses a dedicated Claude invocation that starts from the existing runtime config, then adds only what the QQ delivery needs:

- `extraArgs: { "dangerously-load-development-channels": "server:qqbot" }`
- an allow list for the qqbot MCP send tool if the SDK exposes a stable tool name in this environment

If the exact MCP tool name is not discoverable statically, the prompt should explicitly instruct Claude to use the connected `qqbot` tool to send the message, and tests should assert that the runtime includes the development channel flag.

## Prompt Shape

The prompt should include:

- user's language and profile settings
- the selected session metadata
- the relevant session markdown content
- a strict instruction to summarize only today's learning and office work
- a strict instruction to send one QQ message via `qqbot`
- a fallback message when there is no learning/work activity today

The QQ message should be brief and scannable:

- title line with date
- learning section if learning sessions exist
- office work section if work sessions exist
- next focus or reminder if supported by session content

## De-Duplication

Persist a lightweight local state file in Electron `userData`, for example `nightly-summary-state.json`.

The state records the last successfully sent local date:

```json
{ "lastSentDate": "2026-05-06" }
```

This prevents duplicate sends during dev reloads or multiple timer starts. Failed sends are not marked as sent, so the app can retry on the next scheduled trigger or manual test hook if one is added later.

## Error Handling

- Missing or unreadable session files are skipped.
- If the session index is missing or no relevant sessions exist, Claude still sends a short "today has no learning/office report" message.
- Claude or qqbot failure is logged in the main process and does not crash the app.
- The next day's timer is always scheduled after a trigger attempt.

## Testing

Add focused unit coverage for pure logic:

- next trigger calculation for before and after 23:59
- same-day de-duplication
- session filtering excludes `daily` and non-today rows
- prompt construction includes study/work content and omits daily content

Run:

```bash
npm run typecheck
npm test
```

## Out of Scope

- Running while the app is closed.
- QQ recipient selection UI.
- Manual resend UI.
- Summarizing ordinary daily chat sessions.
- Changing default Claude chat MCP/tool permissions.
