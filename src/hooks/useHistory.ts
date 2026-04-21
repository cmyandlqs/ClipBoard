import { useEffect, useMemo, useState } from 'react'
import { readHistory, reuseHistoryItem, submitPrompt } from '../services/history'
import type { HistoryItem } from '../types/history'

export function useHistory() {
  const [items, setItems] = useState<HistoryItem[]>([])
  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const activeItem = useMemo(
    () => items.find((item) => item.id === activeId) ?? null,
    [activeId, items],
  )

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const nextItems = await readHistory()
        if (!cancelled) {
          setItems(nextItems)
          setActiveId(nextItems[0]?.id ?? null)
          setError(null)
        }
      } catch {
        if (!cancelled) {
          setError('暂时无法读取本地历史记录。')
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

  const submitItem = async (content: string) => {
    try {
      const nextItems = await submitPrompt(content)
      setItems(nextItems)
      setActiveId(nextItems[0]?.id ?? null)
      setError(null)
    } catch {
      setError('复制或保存失败，请重试。')
      throw new Error('submit_failed')
    }
  }

  const activateItem = async (item: HistoryItem) => {
    try {
      const nextItems = await reuseHistoryItem(item.id)
      setItems(nextItems)
      setActiveId(nextItems[0]?.id ?? null)
      setError(null)
    } catch {
      setError('复用历史记录失败，请重试。')
      throw new Error('reuse_failed')
    }
  }

  const selectPrevious = () => {
    if (!items.length) {
      return
    }

    const currentIndex = items.findIndex((item) => item.id === activeId)
    const nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1
    setActiveId(items[nextIndex]?.id ?? null)
  }

  const selectNext = () => {
    if (!items.length) {
      return
    }

    const currentIndex = items.findIndex((item) => item.id === activeId)
    const nextIndex = currentIndex === -1 || currentIndex === items.length - 1 ? 0 : currentIndex + 1
    setActiveId(items[nextIndex]?.id ?? null)
  }

  const activateCurrent = async () => {
    if (!activeItem) {
      return
    }

    await activateItem(activeItem)
  }

  return {
    items,
    activeItem,
    activeId,
    error,
    loading,
    setActiveId,
    submitItem,
    activateItem,
    activateCurrent,
    selectPrevious,
    selectNext,
  }
}
