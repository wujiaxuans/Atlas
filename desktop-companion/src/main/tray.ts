/** 系统托盘 - 右键退出 */

import { Tray, Menu, nativeImage, app, BrowserWindow } from 'electron'

let tray: Tray | null = null

export function createTray(mainWindow: BrowserWindow | null): Tray {
  // TODO: 后续换成真正的 Orb 图标
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Quit', click: () => { mainWindow?.close(); app.quit() } }
  ])

  tray.setToolTip('Desktop Companion')
  tray.setContextMenu(contextMenu)

  return tray
}