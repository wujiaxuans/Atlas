import { useEffect, useRef, useState } from 'react'
import { MainPanel } from './components/main/MainPanel'
import { MiniDock } from './components/mini/MiniDock'
import {
  LearningBoardWindow,
  MiniViewFiles,
  SettingsWindow,
  WorkBoardWindow
} from './components/mini/WebMiniViews'
import { useUIStore } from './store/ui'

type OverlayKind = 'mini-files' | 'learn-board' | 'office-board' | 'settings-window'

const OVERLAY_CONTENT_INSET: Record<OverlayKind, number> = {
  'mini-files': 32,
  'learn-board': 40,
  'office-board': 40,
  'settings-window': 40
}

const INTERACTIVE_WINDOW_SELECTOR = [
  '.mini-dock-window-surface',
  '.mdv2',
  '.dock.strip',
  '.mp2-panel',
  '.mp2-rail',
  '.mp2-edge-hotspot',
  '.mini-view',
  '.board-window',
  '.settings-window',
  '.mv-context-menu',
  '.mp2-modal-backdrop'
].join(',')

function App() {
  useTransparentMousePassthrough()

  const overlayParam = new URLSearchParams(window.location.search).get('overlay')
  const overlay = isOverlayKind(overlayParam) ? overlayParam : null

  if (overlay) {
    return <OverlayApp kind={overlay} />
  }

  return <MainApp />
}

function useTransparentMousePassthrough() {
  const passthroughRef = useRef(false)

  useEffect(() => {
    if (!window.electron?.setMousePassthrough) return

    function setPassthrough(enabled: boolean) {
      if (passthroughRef.current === enabled) return
      passthroughRef.current = enabled
      void window.electron.setMousePassthrough(enabled)
    }

    function isInteractivePoint(clientX: number, clientY: number) {
      const target = document.elementFromPoint(clientX, clientY)
      return Boolean(target?.closest(INTERACTIVE_WINDOW_SELECTOR))
    }

    function syncFromPoint(event: MouseEvent | PointerEvent | WheelEvent) {
      setPassthrough(!isInteractivePoint(event.clientX, event.clientY))
    }

    function keepInteractive() {
      setPassthrough(false)
    }

    function passThroughOutside(event: WheelEvent) {
      if (!isInteractivePoint(event.clientX, event.clientY)) {
        void window.electron.passThroughMouseEvents?.(1200)
      }
    }

    window.addEventListener('mousemove', syncFromPoint, true)
    window.addEventListener('pointermove', syncFromPoint, true)
    window.addEventListener('pointerdown', syncFromPoint, true)
    window.addEventListener('wheel', passThroughOutside, true)
    window.addEventListener('dragenter', keepInteractive, true)
    window.addEventListener('dragover', keepInteractive, true)

    return () => {
      window.removeEventListener('mousemove', syncFromPoint, true)
      window.removeEventListener('pointermove', syncFromPoint, true)
      window.removeEventListener('pointerdown', syncFromPoint, true)
      window.removeEventListener('wheel', passThroughOutside, true)
      window.removeEventListener('dragenter', keepInteractive, true)
      window.removeEventListener('dragover', keepInteractive, true)
      void window.electron.setMousePassthrough(false)
    }
  }, [])
}

function isOverlayKind(kind: string | null): kind is OverlayKind {
  return kind === 'mini-files'
    || kind === 'learn-board'
    || kind === 'office-board'
    || kind === 'settings-window'
}

function MainApp() {
  const windowState = useUIStore((s) => s.windowState)

  return (
    <div className="h-full w-full overflow-hidden bg-transparent">
      {windowState === 'mini' ? <MiniDock /> : <MainPanel />}
    </div>
  )
}

function OverlayApp({ kind }: { kind: OverlayKind }) {
  const inset = OVERLAY_CONTENT_INSET[kind]
  const [position, setPosition] = useState({ top: inset, right: inset })
  const close = () => window.electron?.closeCurrentWindow()

  return (
    <div className="h-full w-full overflow-hidden bg-transparent">
      {kind === 'mini-files' && (
        <MiniViewFiles position={position} onPositionChange={setPosition} onClose={close} />
      )}
      {kind === 'learn-board' && (
        <LearningBoardWindow position={position} onPositionChange={setPosition} onClose={close} />
      )}
      {kind === 'office-board' && (
        <WorkBoardWindow position={position} onPositionChange={setPosition} onClose={close} />
      )}
      {kind === 'settings-window' && (
        <SettingsWindow position={position} onPositionChange={setPosition} onClose={close} />
      )}
    </div>
  )
}

export default App
