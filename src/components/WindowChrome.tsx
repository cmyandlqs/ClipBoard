import type { MouseEvent } from 'react'
import {
  hideMainWindow,
  minimizeMainWindow,
  startMainWindowDragging,
} from '../services/desktop'

type WindowChromeProps = {
  hotkey: string
  hotkeyAvailable: boolean
}

export function WindowChrome({
  hotkey,
  hotkeyAvailable,
}: WindowChromeProps) {
  const handleDragStart = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement

    if (target.closest('button')) {
      return
    }

    void startMainWindowDragging()
  }

  return (
    <header className="window-chrome" data-tauri-drag-region onMouseDown={handleDragStart}>
      <div className="window-chrome__traffic" data-tauri-drag-region>
        <button
          type="button"
          aria-label="隐藏窗口"
          className="traffic traffic--close"
          onClick={() => void hideMainWindow()}
        />
        <button
          type="button"
          aria-label="最小化窗口"
          className="traffic traffic--minimize"
          onClick={() => void minimizeMainWindow()}
        />
        <span className="traffic traffic--zoom" aria-hidden="true" />
      </div>

      <div className="window-chrome__title" data-tauri-drag-region>
        <span>ClipBoard</span>
      </div>

      <div className={hotkeyAvailable ? 'window-chrome__hotkey' : 'window-chrome__hotkey window-chrome__hotkey--error'}>
        {hotkey}
      </div>
    </header>
  )
}
