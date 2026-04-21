import { useEffect, useState } from 'react'
import { getHotkeyStatus, type HotkeyStatus } from '../services/desktop'

const initialStatus: HotkeyStatus = {
  shortcut: 'F12',
  registered: false,
  message: null,
}

export function useHotkeyStatus() {
  const [status, setStatus] = useState<HotkeyStatus>(initialStatus)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const nextStatus = await getHotkeyStatus()
        if (!cancelled) {
          setStatus(nextStatus)
        }
      } catch {
        if (!cancelled) {
          setStatus({
            shortcut: 'F12',
            registered: false,
            message: '暂时无法读取快捷键状态。',
          })
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [])

  return {
    setStatus,
    status,
  }
}
