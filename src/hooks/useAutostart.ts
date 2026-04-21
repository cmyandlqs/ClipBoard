import { useEffect, useState } from 'react'
import {
  getLaunchOnStartup,
  setLaunchOnStartup,
} from '../services/desktop'

export function useAutostart() {
  const [enabled, setEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const nextEnabled = await getLaunchOnStartup()
        if (!cancelled) {
          setEnabled(nextEnabled)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError('暂时无法读取开机启动设置。')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [])

  const toggle = async () => {
    setLoading(true)

    try {
      const nextEnabled = await setLaunchOnStartup(!enabled)
      setEnabled(nextEnabled)
      setError(null)
    } catch {
      setError('更新开机启动设置失败。')
    } finally {
      setLoading(false)
    }
  }

  return {
    enabled,
    error,
    loading,
    toggle,
  }
}
