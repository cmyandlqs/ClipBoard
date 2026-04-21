import { useState } from 'react'
import { setHotkey } from '../services/desktop'

export function useHotkeySettings() {
  const [saving, setSaving] = useState(false)

  const save = async (shortcut: string) => {
    setSaving(true)

    try {
      return await setHotkey(shortcut)
    } finally {
      setSaving(false)
    }
  }

  return {
    save,
    saving,
  }
}
