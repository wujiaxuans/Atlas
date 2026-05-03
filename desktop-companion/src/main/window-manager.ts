import { BrowserWindow, app, screen } from 'electron'
import type { Rectangle } from 'electron'
import { join } from 'path'

const MINI_DOCK_SIZE = { width: 236, height: 280 }
const QUICK_SESSION_SIZE = { width: 380, height: 500 }
const MAIN_PANEL_SIZE = { width: 860, height: 640 }
const MAIN_PANEL_RIGHT_GAP = 60
const MAIN_RAIL_SIZE = { width: 44 }
const HIDDEN_DOCK_SIZE = { width: 64, height: 196 }
const HIDDEN_VISIBLE_WIDTH = 40
const MINI_DOCK_RADIUS = 24
const QUICK_SESSION_RADIUS = 26
const HIDDEN_DOCK_RADIUS = 18
const SNAP_THRESHOLD = 24
const HIDE_THRESHOLD = 8
const MINI_DOCK_RESTORE_GAP = 16
const OVERLAY_SIZES = {
  'mini-files': { width: 344, height: 424 },
  'learn-board': { width: 860, height: 640 },
  'office-board': { width: 860, height: 640 },
  'settings-window': { width: 720, height: 640 }
} as const

const OVERLAY_SHAPES = {
  'mini-files': { inset: 32, radius: 14 },
  'learn-board': { inset: 40, radius: 14 },
  'office-board': { inset: 40, radius: 14 },
  'settings-window': { inset: 40, radius: 14 }
} as const

export type OverlayWindowKind = keyof typeof OVERLAY_SIZES
export type MiniDockSizeKind = 'default' | 'quick-session'

let mainWindow: BrowserWindow | null = null
const overlayWindows = new Map<OverlayWindowKind, BrowserWindow>()
let miniDockPosition: { x: number; y: number } | null = null
let hiddenEdge: 'left' | 'right' | null = null
let snapTimer: NodeJS.Timeout | null = null
let suppressMoveTracking = false
const passthroughTimers = new WeakMap<BrowserWindow, NodeJS.Timeout>()

function buildRoundedRectShape(width: number, height: number, radius: number): Rectangle[] {
  const safeRadius = Math.max(0, Math.min(radius, Math.floor(width / 2), Math.floor(height / 2)))
  if (safeRadius === 0) return [{ x: 0, y: 0, width, height }]

  const rects: Rectangle[] = []
  let current: Rectangle | null = null

  for (let y = 0; y < height; y += 1) {
    let inset = 0
    if (y < safeRadius) {
      const dy = safeRadius - y - 0.5
      inset = Math.ceil(safeRadius - Math.sqrt(safeRadius * safeRadius - dy * dy))
    } else if (y >= height - safeRadius) {
      const dy = y - (height - safeRadius) + 0.5
      inset = Math.ceil(safeRadius - Math.sqrt(safeRadius * safeRadius - dy * dy))
    }

    const row: Rectangle = { x: inset, y, width: Math.max(1, width - inset * 2), height: 1 }
    if (current && current.x === row.x && current.width === row.width && current.y + current.height === row.y) {
      current.height += 1
    } else {
      current = row
      rects.push(row)
    }
  }

  return rects
}

function applyWindowShape(window: BrowserWindow | null, width: number, height: number, radius = 0): void {
  if (!window || window.isDestroyed()) return
  window.setShape(buildRoundedRectShape(Math.round(width), Math.round(height), radius))
}

function applyOverlayWindowShape(window: BrowserWindow | null, kind: OverlayWindowKind): void {
  if (!window || window.isDestroyed()) return
  const size = OVERLAY_SIZES[kind]
  const shape = OVERLAY_SHAPES[kind]
  const width = Math.max(1, size.width - shape.inset * 2)
  const height = Math.max(1, size.height - shape.inset * 2)
  window.setShape(
    buildRoundedRectShape(width, height, shape.radius)
      .map((rect) => ({ ...rect, x: rect.x + shape.inset, y: rect.y + shape.inset }))
  )
}

function applyHiddenDockShape(window: BrowserWindow | null, edge: 'left' | 'right'): void {
  if (!window || window.isDestroyed()) return
  const offsetX = edge === 'left' ? 0 : HIDDEN_DOCK_SIZE.width - HIDDEN_VISIBLE_WIDTH
  const shape = buildRoundedRectShape(HIDDEN_VISIBLE_WIDTH, HIDDEN_DOCK_SIZE.height, HIDDEN_DOCK_RADIUS)
    .map((rect) => ({ ...rect, x: rect.x + offsetX }))
  window.setShape(shape)
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}

export function createWindow(): BrowserWindow {
  mainWindow = new BrowserWindow({
    width: MINI_DOCK_SIZE.width,
    height: MINI_DOCK_SIZE.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    const position = getDefaultMiniDockPosition()
    suppressMoveTracking = true
    mainWindow?.setPosition(position.x, position.y)
    applyWindowShape(mainWindow, MINI_DOCK_SIZE.width, MINI_DOCK_SIZE.height, MINI_DOCK_RADIUS)
    miniDockPosition = position
    mainWindow?.show()
    setTimeout(() => {
      suppressMoveTracking = false
    }, 300)

    if (!app.isPackaged && process.env['OPEN_DEVTOOLS'] === '1') {
      mainWindow?.webContents.openDevTools({ mode: 'detach' })
    }
  })

  mainWindow.on('move', () => {
    trackMiniDockMove()
  })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    loadRenderer(mainWindow)
  } else {
    loadRenderer(mainWindow)
  }

  return mainWindow
}

function loadRenderer(window: BrowserWindow, overlay?: OverlayWindowKind): void {
  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    const url = new URL(process.env['ELECTRON_RENDERER_URL'])
    if (overlay) url.searchParams.set('overlay', overlay)
    window.loadURL(url.toString())
    return
  }

  window.loadFile(join(__dirname, '../renderer/index.html'), overlay ? { query: { overlay } } : undefined)
}

export function openOverlayWindow(kind: OverlayWindowKind): void {
  const existing = overlayWindows.get(kind)
  if (existing && !existing.isDestroyed()) {
    applyOverlayWindowShape(existing, kind)
    existing.show()
    existing.focus()
    return
  }

  const size = OVERLAY_SIZES[kind]
  const position = getOverlayPosition(size.width, size.height)
  const overlayWindow = new BrowserWindow({
    x: position.x,
    y: position.y,
    width: size.width,
    height: size.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  overlayWindows.set(kind, overlayWindow)
  overlayWindow.on('closed', () => {
    overlayWindows.delete(kind)
  })
  overlayWindow.on('ready-to-show', () => {
    applyOverlayWindowShape(overlayWindow, kind)
    overlayWindow.show()
  })

  loadRenderer(overlayWindow, kind)
}

export function closeWindow(window: BrowserWindow | null): void {
  if (!window || window.isDestroyed()) return
  if (window === mainWindow) {
    setMiniDockState()
    return
  }
  window.close()
}

export function passThroughMouseEvents(window: BrowserWindow | null, durationMs = 900): void {
  if (!window || window.isDestroyed()) return

  const previousTimer = passthroughTimers.get(window)
  if (previousTimer) clearTimeout(previousTimer)

  window.setIgnoreMouseEvents(true, { forward: true })
  passthroughTimers.set(window, setTimeout(() => {
    if (!window.isDestroyed()) window.setIgnoreMouseEvents(false)
    passthroughTimers.delete(window)
  }, Math.max(200, Math.min(durationMs, 3000))))
}

export function setMousePassthrough(window: BrowserWindow | null, enabled: boolean): void {
  if (!window || window.isDestroyed()) return

  const previousTimer = passthroughTimers.get(window)
  if (previousTimer) clearTimeout(previousTimer)
  passthroughTimers.delete(window)
  window.setIgnoreMouseEvents(enabled, enabled ? { forward: true } : undefined)
}

function restoreMouseEvents(window: BrowserWindow | null): void {
  if (!window || window.isDestroyed()) return
  const previousTimer = passthroughTimers.get(window)
  if (previousTimer) clearTimeout(previousTimer)
  passthroughTimers.delete(window)
  window.setIgnoreMouseEvents(false)
}

function getOverlayPosition(windowWidth: number, windowHeight: number): { x: number; y: number } {
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea
  const anchor = mainWindow && !mainWindow.isDestroyed()
    ? mainWindow.getBounds()
    : {
      x: x + width - MINI_DOCK_SIZE.width - 16,
      y: y + Math.floor((height - MINI_DOCK_SIZE.height) / 2),
      width: MINI_DOCK_SIZE.width,
      height: MINI_DOCK_SIZE.height
    }

  const leftOfAnchor = anchor.x - windowWidth - 12
  const rightOfAnchor = anchor.x + anchor.width + 12
  const nextX = leftOfAnchor >= x + 12
    ? leftOfAnchor
    : Math.min(rightOfAnchor, x + width - windowWidth - 12)
  const nextY = Math.max(y + 12, Math.min(anchor.y, y + height - windowHeight - 12))

  return { x: nextX, y: nextY }
}

function isMiniDockSized(): boolean {
  if (!mainWindow) return false
  const [width, height] = mainWindow.getSize()
  return Math.abs(width - MINI_DOCK_SIZE.width) <= 8 && Math.abs(height - MINI_DOCK_SIZE.height) <= 8
}

function trackMiniDockMove(): void {
  if (!mainWindow || suppressMoveTracking || !isMiniDockSized()) return

  const [x, y] = mainWindow.getPosition()
  const clamped = clampToWorkArea(x, y)
  if (clamped.x !== x || clamped.y !== y) {
    updateWindowBounds(() => {
      mainWindow?.setPosition(clamped.x, clamped.y)
    })
  }
  miniDockPosition = clamped
  hiddenEdge = null

  if (snapTimer) clearTimeout(snapTimer)
  snapTimer = setTimeout(() => {
    if (!mainWindow || !isMiniDockSized()) return
    const [latestX, latestY] = mainWindow.getPosition()
    const snapped = snapToEdge(latestX, latestY)
    mainWindow.setPosition(snapped.x, snapped.y)
    miniDockPosition = snapped
    const result = hideMiniDockIfNearEdge()
    if (result.hidden) {
      mainWindow?.webContents.send('window:mini-dock-hidden', result)
    }
  }, 220)
}

function updateWindowBounds(update: () => void): void {
  suppressMoveTracking = true
  update()
  setTimeout(() => {
    suppressMoveTracking = false
  }, 0)
}

function getDefaultMiniDockPosition(): { x: number; y: number } {
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea
  return {
    x: x + width - MINI_DOCK_SIZE.width - 16,
    y: y + Math.floor((height - MINI_DOCK_SIZE.height) / 2)
  }
}

function clampToWorkArea(x: number, y: number): { x: number; y: number } {
  const [windowWidth, windowHeight] = mainWindow?.getSize() ?? [MINI_DOCK_SIZE.width, MINI_DOCK_SIZE.height]
  const area = screen.getDisplayMatching({ x, y, width: windowWidth, height: windowHeight }).workArea

  return {
    x: Math.max(area.x, Math.min(x, area.x + area.width - windowWidth)),
    y: Math.max(area.y, Math.min(y, area.y + area.height - windowHeight))
  }
}

function clampYForHeight(y: number, windowHeight: number, area = screen.getPrimaryDisplay().workArea): number {
  return Math.max(area.y, Math.min(y, area.y + area.height - windowHeight))
}

function snapToEdge(x: number, y: number): { x: number; y: number } {
  const [windowWidth, windowHeight] = mainWindow?.getSize() ?? [MINI_DOCK_SIZE.width, MINI_DOCK_SIZE.height]
  const clamped = clampToWorkArea(x, y)
  const area = screen.getDisplayMatching({ x: clamped.x, y: clamped.y, width: windowWidth, height: windowHeight }).workArea

  const distances = [
    { dist: clamped.x - area.x, pos: { x: area.x, y: clamped.y } },
    { dist: area.x + area.width - clamped.x - windowWidth, pos: { x: area.x + area.width - windowWidth, y: clamped.y } },
    { dist: clamped.y - area.y, pos: { x: clamped.x, y: area.y } },
    { dist: area.y + area.height - clamped.y - windowHeight, pos: { x: clamped.x, y: area.y + area.height - windowHeight } }
  ]

  const nearest = distances.reduce((a, b) => (a.dist < b.dist ? a : b))
  return nearest.dist <= SNAP_THRESHOLD ? nearest.pos : clamped
}

export function getWindowPosition(): { x: number; y: number } {
  if (!mainWindow) return { x: 0, y: 0 }
  const [x, y] = mainWindow.getPosition()
  return { x, y }
}

export function setWindowPosition(x: number, y: number): void {
  if (!mainWindow) return
  const snapped = snapToEdge(x, y)
  updateWindowBounds(() => {
    mainWindow?.setPosition(snapped.x, snapped.y)
  })
  miniDockPosition = snapped
  hiddenEdge = null
}

export function setMiniDockState(): void {
  setMiniDockSize('default')
}

export function setMiniDockSize(kind: MiniDockSizeKind = 'default'): void {
  if (!mainWindow) return
  restoreMouseEvents(mainWindow)
  const size = kind === 'quick-session' ? QUICK_SESSION_SIZE : MINI_DOCK_SIZE
  const display = screen.getDisplayMatching(mainWindow.getBounds())
  const area = display.workArea
  const currentY = miniDockPosition?.y ?? getDefaultMiniDockPosition().y
  const restoredX = hiddenEdge === 'left'
    ? area.x + MINI_DOCK_RESTORE_GAP
    : area.x + area.width - size.width - MINI_DOCK_RESTORE_GAP
  const nextPosition = hiddenEdge
    ? {
      x: Math.max(area.x, Math.min(restoredX, area.x + area.width - size.width)),
      y: clampYForHeight(currentY, size.height, area)
    }
    : clampToSize(miniDockPosition ?? getDefaultMiniDockPosition(), size.width, size.height)
  const radius = kind === 'quick-session' ? QUICK_SESSION_RADIUS : MINI_DOCK_RADIUS

  updateWindowBounds(() => {
    mainWindow?.setResizable(true)
    mainWindow?.setMinimumSize(HIDDEN_DOCK_SIZE.width, HIDDEN_DOCK_SIZE.height)
    mainWindow?.setBounds({
      x: nextPosition.x,
      y: nextPosition.y,
      width: size.width,
      height: size.height
    })
    applyWindowShape(mainWindow, size.width, size.height, radius)
    mainWindow?.setResizable(false)
  })
  miniDockPosition = nextPosition
  hiddenEdge = null
}

function clampToSize(position: { x: number; y: number }, windowWidth: number, windowHeight: number): { x: number; y: number } {
  const area = screen.getDisplayMatching({ x: position.x, y: position.y, width: windowWidth, height: windowHeight }).workArea
  return {
    x: Math.max(area.x, Math.min(position.x, area.x + area.width - windowWidth)),
    y: Math.max(area.y, Math.min(position.y, area.y + area.height - windowHeight))
  }
}

export function hideMiniDockIfNearEdge(): { hidden: boolean; edge: 'left' | 'right' | null } {
  if (!mainWindow) return { hidden: false, edge: null }

  const [x, y] = mainWindow.getPosition()
  const [windowWidth, windowHeight] = mainWindow.getSize()
  const area = screen.getDisplayMatching({ x, y, width: windowWidth, height: windowHeight }).workArea
  const leftDistance = x - area.x
  const rightDistance = area.x + area.width - x - windowWidth

  if (leftDistance > HIDE_THRESHOLD && rightDistance > HIDE_THRESHOLD) {
    return { hidden: false, edge: null }
  }

  const edge = leftDistance <= rightDistance ? 'left' : 'right'
  hiddenEdge = edge
  const fullDockY = windowHeight === MINI_DOCK_SIZE.height
    ? y
    : clampYForHeight(y - Math.floor((MINI_DOCK_SIZE.height - HIDDEN_DOCK_SIZE.height) / 2), MINI_DOCK_SIZE.height, area)
  miniDockPosition = {
    x: edge === 'left' ? area.x : area.x + area.width - MINI_DOCK_SIZE.width,
    y: fullDockY
  }

  const hiddenY = clampYForHeight(
    fullDockY + Math.floor((MINI_DOCK_SIZE.height - HIDDEN_DOCK_SIZE.height) / 2),
    HIDDEN_DOCK_SIZE.height,
    area
  )

  updateWindowBounds(() => {
    mainWindow?.setResizable(true)
    mainWindow?.setMinimumSize(HIDDEN_DOCK_SIZE.width, HIDDEN_DOCK_SIZE.height)
    mainWindow?.setBounds({
      x: edge === 'left' ? area.x : area.x + area.width - HIDDEN_DOCK_SIZE.width,
      y: hiddenY,
      width: HIDDEN_DOCK_SIZE.width,
      height: HIDDEN_DOCK_SIZE.height
    })
    applyHiddenDockShape(mainWindow, edge)
    mainWindow?.setResizable(false)
  })
  return { hidden: true, edge }
}

export function setMainPanelState(): void {
  if (!mainWindow) return
  restoreMouseEvents(mainWindow)
  const display = screen.getDisplayMatching(mainWindow.getBounds())
  const { x, y, width, height } = display.workArea
  const [currentX, currentY] = mainWindow.getPosition()
  const [currentWidth, currentHeight] = mainWindow.getSize()

  if (currentWidth <= MINI_DOCK_SIZE.width + 8 && currentHeight <= MINI_DOCK_SIZE.height + 8) {
    miniDockPosition = { x: currentX, y: currentY }
  }

  const nextX = x + Math.max(0, width - MAIN_PANEL_SIZE.width - MAIN_PANEL_RIGHT_GAP)
  const nextY = y + Math.max(0, Math.floor((height - MAIN_PANEL_SIZE.height) / 2))

  updateWindowBounds(() => {
    mainWindow?.setResizable(true)
    mainWindow?.setMinimumSize(720, 520)
    mainWindow?.setBounds({
      x: nextX,
      y: nextY,
      width: MAIN_PANEL_SIZE.width,
      height: MAIN_PANEL_SIZE.height
    })
    applyWindowShape(mainWindow, MAIN_PANEL_SIZE.width, MAIN_PANEL_SIZE.height)
    mainWindow?.setResizable(false)
  })
  hiddenEdge = null
}

export function setMainRailState(side: 'left' | 'right' = 'right'): void {
  if (!mainWindow) return
  restoreMouseEvents(mainWindow)
  const display = screen.getDisplayMatching(mainWindow.getBounds())
  const { x, y, width, height } = display.workArea

  updateWindowBounds(() => {
    mainWindow?.setResizable(true)
    mainWindow?.setMinimumSize(MAIN_RAIL_SIZE.width, height)
    mainWindow?.setBounds({
      x: side === 'left' ? x : x + width - MAIN_RAIL_SIZE.width,
      y,
      width: MAIN_RAIL_SIZE.width,
      height
    })
    applyWindowShape(mainWindow, MAIN_RAIL_SIZE.width, height)
    mainWindow?.setResizable(false)
  })
}

// Backward-compatible aliases while old components are being retired.
export const setOrbState = setMiniDockState
export const setInfoCardState = setMiniDockState
export const setChatPanelState = setMainPanelState
