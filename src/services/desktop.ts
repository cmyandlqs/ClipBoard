import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

export type HotkeyStatus = {
  shortcut: string
  registered: boolean
  message: string | null
}

export async function getLaunchOnStartup() {
  try {
    return await invoke<boolean>('get_launch_on_startup')
  } catch {
    return false
  }
}

export async function setLaunchOnStartup(enabled: boolean) {
  return invoke<boolean>('set_launch_on_startup', { enabled })
}

export async function getHotkeyStatus() {
  return invoke<HotkeyStatus>('get_hotkey_status')
}

export async function setHotkey(shortcut: string) {
  return invoke<HotkeyStatus>('set_hotkey', { shortcut })
}

export async function hideMainWindow() {
  return invoke('hide_main_window')
}

export async function minimizeMainWindow() {
  return getCurrentWindow().minimize()
}

export async function startMainWindowDragging() {
  return getCurrentWindow().startDragging()
}
