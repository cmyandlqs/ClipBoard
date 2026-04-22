import { useState } from 'react'

const HOTKEY_OPTIONS = ['F8', 'F9', 'F10', 'F11', 'F12', 'Ctrl+Shift+Space', 'Ctrl+Alt+V', 'Alt+Q']

type HotkeySettingsProps = {
  current: string
  loading: boolean
  onSave: (shortcut: string) => void | Promise<void>
}

export function HotkeySettings({
  current,
  loading,
  onSave,
}: HotkeySettingsProps) {
  const [selected, setSelected] = useState(current)

  return (
    <section className="hotkey-settings" key={current}>
      <div className="hotkey-settings__copy">
        <p className="hotkey-settings__label">快捷键</p>
      </div>

      <div className="hotkey-settings__controls">
        <select
          value={selected}
          disabled={loading}
          onChange={(event) => setSelected(event.target.value)}
        >
          {HOTKEY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={loading}
          onClick={() => void onSave(selected)}
        >
          {loading ? '...' : '应用'}
        </button>
      </div>
    </section>
  )
}
