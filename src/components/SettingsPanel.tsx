import { useEffect, useRef, useState } from 'react'
import { HotkeySettings } from './HotkeySettings'
import { StartupToggle } from './StartupToggle'

type SettingsPanelProps = {
  hotkey: string
  hotkeyLoading: boolean
  launchOnStartup: boolean
  startupLoading: boolean
  onSaveHotkey: (shortcut: string) => void | Promise<void>
  onToggleStartup: () => void | Promise<void>
}

export function SettingsPanel({
  hotkey,
  hotkeyLoading,
  launchOnStartup,
  startupLoading,
  onSaveHotkey,
  onToggleStartup,
}: SettingsPanelProps) {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target || panelRef.current?.contains(target)) {
        return
      }

      setOpen(false)
    }

    window.addEventListener('pointerdown', handlePointerDown)
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  return (
    <div className={open ? 'settings-panel settings-panel--open' : 'settings-panel'} ref={panelRef}>
      <button
        type="button"
        className="settings-panel__trigger"
        aria-expanded={open}
        aria-label="打开设置"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="settings-panel__icon" aria-hidden="true">
          &#9881;
        </span>
        <span className="settings-panel__meta">{hotkey}</span>
      </button>

      <div className="settings-panel__body" hidden={!open}>
        <HotkeySettings current={hotkey} loading={hotkeyLoading} onSave={onSaveHotkey} />

        <StartupToggle enabled={launchOnStartup} loading={startupLoading} onToggle={onToggleStartup} />
      </div>
    </div>
  )
}
