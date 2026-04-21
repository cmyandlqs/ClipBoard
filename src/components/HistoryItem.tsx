import type { HistoryItem as HistoryEntry } from '../types/history'

type HistoryItemProps = {
  item: HistoryEntry
  active: boolean
  onActivate: () => void
  onHover: () => void
}

export function HistoryItem({
  item,
  active,
  onActivate,
  onHover,
}: HistoryItemProps) {
  return (
    <li>
      <button
        type="button"
        className={active ? 'history-item history-item--active' : 'history-item'}
        onClick={onActivate}
        onMouseEnter={onHover}
      >
        <span>{item.content}</span>
        <time>
          {new Date(item.updatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
      </button>
    </li>
  )
}
