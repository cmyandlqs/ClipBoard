import type { HistoryItem as HistoryEntry } from '../types/history'
import { HistoryItem } from './HistoryItem'

type HistoryListProps = {
  items: HistoryEntry[]
  activeId: string | null
  loading: boolean
  onActivate: (item: HistoryEntry) => void | Promise<void>
  onHighlight: (id: string | null) => void
}

export function HistoryList({
  items,
  activeId,
  loading,
  onActivate,
  onHighlight,
}: HistoryListProps) {
  if (loading) {
    return (
      <div className="history-empty">
        <p>载入中...</p>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="history-empty">
        <p>暂无记录</p>
      </div>
    )
  }

  return (
    <ul className="history-list">
      {items.map((item) => (
        <HistoryItem
          key={item.id}
          item={item}
          active={item.id === activeId}
          onActivate={() => void onActivate(item)}
          onHover={() => onHighlight(item.id)}
        />
      ))}
    </ul>
  )
}
