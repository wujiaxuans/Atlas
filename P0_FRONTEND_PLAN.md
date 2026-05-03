# P0 Frontend And Codebase Plan

> Scope: desktop-companion existing Electron app  
> Goal: reuse the current codebase and reshape it into the new Desktop AI Workbench MVP.

## 1. Current Codebase Assessment

The existing project in `desktop-companion/` is a usable starting point. It should be kept as the main codebase.

Current strengths:

- Electron + Vite + React + TypeScript is already set up.
- Tailwind, framer-motion, zustand, and electron-builder are already installed.
- Main process and renderer are already separated.
- Window state switching already exists.
- The existing `Orb`, `InfoCard`, and `ChatPanel` are close to the previous product direction and can be renamed or reshaped.
- `npm run build` currently passes.

Current limitations:

- The UI still follows the old three-state product shape.
- `InfoCard` is no longer the right core concept for the new PRD.
- There is no file shelf, task board, settings panel, workspace parser, or Claude integration.
- `WindowState` is too narrow for the new product. It only has `orb`, `infoCard`, and `chatPanel`.
- Window sizing is fixed and not yet ready for resizable Main Panel.
- Electron API types are duplicated inside components instead of being centralized.
- There are no domain stores for files, tasks, sessions, or AI nudges.

## 2. Keep, Rename, Replace

### Keep

- `src/main/index.ts`
- `src/main/ipc.ts`
- `src/main/window-manager.ts`
- `src/main/tray.ts`
- `src/preload.ts`
- `src/renderer/store/ui.ts`
- Tailwind and framer-motion setup
- Existing build scripts

### Rename Or Reshape

| Current | New | Notes |
|---|---|---|
| `Orb.tsx` | `MiniDock.tsx` | Keep drag behavior, replace visual and entry buttons |
| `InfoCard.tsx` | remove or split into `MiniDockPanel.tsx` | Old InfoCard does not match the new product |
| `ChatPanel.tsx` | `MainPanel.tsx` | Keep as shell, replace layout with side nav + chat + detail drawer |
| `windowState: orb/infoCard/chatPanel` | `mini/main/settings` plus mini substates | The new product has two main window sizes, not three equal product states |

### Add

Main process:

- `src/main/workspace/bootstrap.ts`
- `src/main/workspace/parsers.ts`
- `src/main/workspace/files.ts`
- `src/main/workspace/tasks.ts`
- `src/main/workspace/watcher.ts`
- `src/main/store.ts`

Renderer:

- `src/renderer/components/mini/MiniDock.tsx`
- `src/renderer/components/mini/MiniNudge.tsx`
- `src/renderer/components/mini/QuickReplyPanel.tsx`
- `src/renderer/components/main/MainPanel.tsx`
- `src/renderer/components/main/SideNav.tsx`
- `src/renderer/components/files/FileShelf.tsx`
- `src/renderer/components/tasks/WorkflowBoard.tsx`
- `src/renderer/components/tasks/TaskCard.tsx`
- `src/renderer/components/tasks/TaskDetail.tsx`
- `src/renderer/components/chat/ChatView.tsx`
- `src/renderer/components/chat/ToolCallCard.tsx`
- `src/renderer/components/settings/SettingsPanel.tsx`
- `src/renderer/store/files.ts`
- `src/renderer/store/tasks.ts`
- `src/renderer/store/sessions.ts`
- `src/renderer/store/nudges.ts`

Shared types:

- `src/shared/types.ts`
- `src/shared/window.ts`

## 3. P0 Product Flow

P0 should prove one complete loop:

```text
Mini Dock appears on desktop
  -> user opens File Shelf
  -> user adds a file or folder
  -> user opens Workflow Board
  -> user creates or asks AI to create tasks
  -> tasks appear in todo/doing/done columns
  -> user folds back to Mini Dock
  -> AI asks a lightweight question
  -> Mini Dock shows the question with Ignore
  -> user opens quick replies
  -> user either sends a quick reply or opens Main Panel for custom reply
  -> workspace markdown reflects files/tasks/sessions
```

## 4. Frontend Information Architecture

### 4.1 Mini Dock

Mini Dock has five states:

```text
idle
message
quick_reply
thinking
muted
```

Idle layout:

```text
+----------------------+
| Desktop Workbench    |
| Current workspace    |
|                      |
| [Files] [Mode]       |
| [Tasks] [Settings]   |
|                      |
| 2 doing  | 1 nudge   |
+----------------------+
```

Message layout:

```text
+----------------------+
| Claude               |
| First section done?  |
|                      |
| [Ignore]             |
+----------------------+
```

Quick reply layout:

```text
+----------------------+
| First section done?  |
|                      |
| [Done, quiz me]      |
| [Not yet, later]     |
| [Custom reply]       |
+----------------------+
```

Rules:

- Only one active nudge is shown.
- `Ignore` dismisses the mini message but keeps it in chat history.
- Quick replies send user text directly to Claude.
- Custom reply opens Main Panel and focuses the input.

### 4.2 Main Panel

Main Panel layout:

```text
+----------------------------------------------------------------+
| Workspace name                         [Mode] [Settings] [Fold] |
+------+---------------------+-----------------------------------+
|      | Files / Tasks /     | Chat view                         |
| nav  | Sessions list       |                                   |
|      |                     | - assistant/user messages         |
|      |                     | - tool call cards                 |
|      |                     | - quick replies                   |
|      |                     |                                   |
|      |                     | Input area                        |
+------+---------------------+-----------------------------------+
```

Recommended widths:

- Main Panel: 860 x 640
- Side nav: 56
- List pane: 240
- Chat pane: remaining width
- Optional detail drawer: 320

### 4.3 File Shelf

File Shelf layout:

```text
+-----------------------------+
| Files                 [+]    |
| [Search files...]            |
|                             |
| PRD.md                       |
| desktop-companion/           |
| default-workspace/           |
|                             |
| Actions:                    |
| - Open                       |
| - Add to AI context          |
| - Remove from workbench      |
+-----------------------------+
```

P0 behaviors:

- Add file
- Add folder
- Search by name
- Open with system default app
- Remove from workbench
- Add to current AI context as metadata

P0 does not need full-text file search.

### 4.4 Workflow Board

Board layout:

```text
+-------------------------------------------------------------+
| Workflow                                      [+ New Task]   |
+-------------------+-------------------+---------------------+
| Todo              | Doing             | Done                |
|                   |                   |                     |
| Task card         | Task card         | Task card           |
| next action       | next action       | completed summary   |
| files/session     | files/session     | files/session       |
+-------------------+-------------------+---------------------+
```

Task card fields:

- title
- next action
- related file count
- updated time
- AI summary

Task detail layout:

```text
+-----------------------------+
| Task title            status |
| Next action                 |
|                             |
| Checklist                   |
| - [ ] step                  |
| - [ ] step                  |
|                             |
| Related files               |
| AI summary                  |
| Open chat about this task   |
+-----------------------------+
```

P0 behaviors:

- Create task manually
- Render tasks from markdown
- Drag or click to change status
- Open detail
- Link a task to a session

### 4.5 Settings

Settings sections:

```text
AI
- Claude API key
- Test connection

Workspace
- Workspace path
- Open local archive

Window
- Always on top
- Edge hide
- Opacity

Data
- Export
- Clear local session
```

## 5. Suggested Visual Direction

The app should feel like a compact desktop tool, not a landing page and not a large web dashboard.

Principles:

- Compact spacing
- Clear hierarchy
- Text readability over glass effect
- Neutral base with blue and orange accents
- Cards only for repeated items, task cards, tool call cards, and modal-like panels
- No decorative gradient blobs
- Use icons for core actions

Palette:

```text
background: rgba(248, 250, 252, 0.88)
panel border: rgba(148, 163, 184, 0.28)
text primary: #111827
text secondary: #64748b
accent blue: #2563eb
accent orange: #f97316
success: #16a34a
warning: #d97706
```

Typography:

- Windows-friendly fallback: `Inter, "Microsoft YaHei UI", "Segoe UI", sans-serif`
- Do not scale font size with viewport width.
- Keep labels short.

Motion:

- Mini/Main transition under 240ms.
- Nudge appearance: fade + slight vertical slide.
- Avoid busy background animation.

## 6. Dependencies To Add Later

Only add these when the corresponding feature starts:

```text
lucide-react                 icons
@dnd-kit/core                task card drag/drop
@dnd-kit/sortable            sortable task columns
react-resizable-panels       Main Panel panes
gray-matter                  markdown frontmatter
remark                       markdown parsing
remark-gfm                   tables/task list parsing
chokidar                     workspace file watching
electron-store               app settings
```

Do not add Claude SDK until the UI and markdown contracts are stable enough for a fake-data flow.

## 7. Implementation Order

### Step 1: Rename mental model, not files yet

Keep the existing filenames for one small pass, but change UI store concepts:

- `orb` -> mini dock collapsed/idle
- `chatPanel` -> main panel
- retire `infoCard` after Mini Dock panel exists

Verification:

- Build passes.
- Current window switching still works.

### Step 2: Replace renderer shell with P0 static UI

Use fake local data:

- sample files
- sample tasks
- sample nudge
- sample chat messages

Verification:

- Mini Dock idle/message/quick reply states are visible.
- Main Panel has side nav, list pane, chat pane.
- File Shelf and Workflow Board can be switched in UI.

### Step 3: Add workspace markdown sample files

Create or update:

- `default-workspace/files/INDEX.md`
- `default-workspace/tasks/BOARD.md`
- `default-workspace/tasks/t001.md`
- `default-workspace/sessions/INDEX.md`
- `default-workspace/sessions/demo-session.md`

Verification:

- Parser can read files/tasks/session samples.
- UI can render parsed data.

### Step 4: Add main-process file APIs

IPC APIs:

- `workspace:getPath`
- `files:list`
- `files:add`
- `files:open`
- `tasks:list`
- `tasks:updateStatus`
- `settings:get`
- `settings:set`

Verification:

- Adding a file updates `files/INDEX.md`.
- Opening a file calls system open.
- Moving a task updates `tasks/BOARD.md`.

### Step 5: Add Gentle Nudge flow

Start with fake nudge data, then wire it to `## Pending Question`.

Verification:

- Nudge appears in Mini Dock when Main Panel is folded.
- Ignore works.
- Quick reply creates a user message.
- Custom reply opens Main Panel.

### Step 6: Add Claude integration

Only after the static flow and markdown flow work.

Verification:

- Claude can receive current workspace context.
- Claude can write session markdown.
- App can parse and render updates.

## 8. First Code Change Recommendation

The first actual code change should be small:

1. Centralize Electron preload types in one declaration file.
2. Replace old `InfoCard` usage with a static `MiniDockPanel` mock.
3. Add static `MainPanel` layout with side nav, file list, task board, and chat placeholder.

Do not start with Claude SDK.
Do not start with drag/drop.
Do not start with high-fidelity UI.

The immediate target is a convincing clickable low-fidelity shell.
