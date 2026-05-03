/** Electron 主进程入口 */

import { app, BrowserWindow } from 'electron'
import { createWindow, getMainWindow } from './window-manager'
import { createTray } from './tray'
import { registerIpcHandlers } from './ipc'

app.whenReady().then(() => {
  app.setAppUserModelId('com.desktop-companion')
  registerIpcHandlers()
  createWindow()
  createTray(getMainWindow())

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})