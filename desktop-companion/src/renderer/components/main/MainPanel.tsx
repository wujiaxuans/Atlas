import { useState } from 'react'
import { useUIStore } from '../../store/ui'
import {
  LearningBoardWindow,
  MiniViewFiles,
  SettingsWindow,
  WorkBoardWindow
} from '../mini/WebMiniViews'
import { MainPanel as WebMainPanel } from './WebMainPanel'

export function MainPanel() {
  const mainView = useUIStore((s) => s.mainView)
  const overlayView = useUIStore((s) => s.overlayView)
  const setMainView = useUIStore((s) => s.setMainView)
  const setOverlayView = useUIStore((s) => s.setOverlayView)
  const setWindowState = useUIStore((s) => s.setWindowState)
  const [filesPos, setFilesPos] = useState({ top: 72, right: 28 })
  const [learnBoardPos, setLearnBoardPos] = useState({ top: 40, right: 24 })
  const [officeBoardPos, setOfficeBoardPos] = useState({ top: 52, right: 24 })
  const [settingsPos, setSettingsPos] = useState({ top: 48, right: 36 })

  return (
    <>
      <WebMainPanel
        tab={mainView}
        onTab={setMainView}
        onClose={() => setWindowState('mini')}
        onOpenBoard={(kind: string) => {
          const view = kind === 'office' ? 'office-board' : 'learn-board'
          void window.electron?.openOverlayWindow(view)
          setOverlayView(view)
        }}
      />

      {overlayView === 'mini-files' && (
        <MiniViewFiles
          position={filesPos}
          onPositionChange={setFilesPos}
          onClose={() => setOverlayView(null)}
        />
      )}

      {overlayView === 'learn-board' && (
        <LearningBoardWindow
          position={learnBoardPos}
          onPositionChange={setLearnBoardPos}
          onClose={() => setOverlayView(null)}
        />
      )}

      {overlayView === 'office-board' && (
        <WorkBoardWindow
          position={officeBoardPos}
          onPositionChange={setOfficeBoardPos}
          onClose={() => setOverlayView(null)}
        />
      )}

      {overlayView === 'settings-window' && (
        <SettingsWindow
          position={settingsPos}
          onPositionChange={setSettingsPos}
          onClose={() => setOverlayView(null)}
        />
      )}
    </>
  )
}
