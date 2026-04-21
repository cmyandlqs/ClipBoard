import { HotkeySettings } from '../components/HotkeySettings'
import { QuickTips } from '../components/QuickTips'
import { StatusBanner } from '../components/StatusBanner'
import { StartupToggle } from '../components/StartupToggle'
import { HistoryList } from '../components/HistoryList'
import { PromptInput } from '../components/PromptInput'
import { WindowShell } from '../components/WindowShell'
import { useAutostart } from '../hooks/useAutostart'
import { useHistory } from '../hooks/useHistory'
import { useHotkeySettings } from '../hooks/useHotkeySettings'
import { useHotkeyStatus } from '../hooks/useHotkeyStatus'

export default function App() {
  const {
    items,
    submitItem,
    activateItem,
    activateCurrent,
    activeId,
    error: historyError,
    loading: historyLoading,
    selectNext,
    selectPrevious,
    setActiveId,
  } = useHistory()
  const { enabled, error: startupError, loading, toggle } = useAutostart()
  const { setStatus: setHotkeyStatus, status: hotkeyStatus } = useHotkeyStatus()
  const { save: saveHotkey, saving: hotkeySaving } = useHotkeySettings()
  const statusMessage = historyError ?? startupError ?? hotkeyStatus.message

  const handleSubmit = async (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) {
      return
    }

    try {
      await submitItem(trimmed)
    } catch {
      throw new Error('submit_failed')
    }
  }

  const handleHotkeySave = async (shortcut: string) => {
    const nextStatus = await saveHotkey(shortcut)
    setHotkeyStatus(nextStatus)
  }

  return (
    <WindowShell>
      <header className="app-header">
        <div>
          <p className="eyebrow">ClipBoard</p>
          <h1>一键呼出，快速复制。</h1>
        </div>
        <p className="header-meta">
          {hotkeyStatus.registered
            ? `快捷键 ${hotkeyStatus.shortcut}`
            : `快捷键 ${hotkeyStatus.shortcut} 不可用`}
        </p>
      </header>

      <PromptInput
        onSubmit={handleSubmit}
        onSelectPrevious={selectPrevious}
        onSelectNext={selectNext}
        onReuseSelected={activateCurrent}
      />

      {statusMessage ? (
        <StatusBanner tone="error" message={statusMessage} />
      ) : (
        <StatusBanner message="内容仅保存在本机，历史只保留最近 8 条。" />
      )}

      <StartupToggle
        enabled={enabled}
        loading={loading}
        onToggle={toggle}
      />

      <HotkeySettings
        current={hotkeyStatus.shortcut}
        loading={hotkeySaving}
        onSave={handleHotkeySave}
      />

      <section className="history-section">
        <div className="section-heading">
          <h2>最近记录</h2>
          <span>{items.length}/8</span>
        </div>

        <HistoryList
          items={items}
          activeId={activeId}
          loading={historyLoading}
          onActivate={activateItem}
          onHighlight={setActiveId}
        />
      </section>

      <QuickTips />
    </WindowShell>
  )
}
