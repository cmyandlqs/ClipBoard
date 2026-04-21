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
        <p>正在加载最近记录...</p>
        <span>本地历史马上就绪。</span>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="history-empty">
        <p>还没有历史记录。</p>
        <span>你最近使用的 8 条内容会显示在这里。</span>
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
