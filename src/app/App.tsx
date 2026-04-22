import { useEffect } from 'react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { StatusBanner } from '../components/StatusBanner'
import { HistoryList } from '../components/HistoryList'
import { PromptInput } from '../components/PromptInput'
import { SettingsPanel } from '../components/SettingsPanel'
import { WindowChrome } from '../components/WindowChrome'
import { WindowShell } from '../components/WindowShell'
import { useAutostart } from '../hooks/useAutostart'
import { useHistory } from '../hooks/useHistory'
import { useHotkeySettings } from '../hooks/useHotkeySettings'
import { useHotkeyStatus } from '../hooks/useHotkeyStatus'
import { hideMainWindow } from '../services/desktop'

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

  useEffect(() => {
    let unlisten: (() => void) | undefined

    void getCurrentWindow()
      .onFocusChanged(({ payload: focused }) => {
        if (!focused) {
          void hideMainWindow()
        }
      })
      .then((dispose) => {
        unlisten = dispose
      })

    return () => {
      unlisten?.()
    }
  }, [])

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
      <WindowChrome
        hotkey={hotkeyStatus.shortcut}
        hotkeyAvailable={hotkeyStatus.registered}
      />

      <PromptInput
        onSubmit={handleSubmit}
        onSelectPrevious={selectPrevious}
        onSelectNext={selectNext}
        onReuseSelected={activateCurrent}
      />

      {statusMessage ? <StatusBanner tone="error" message={statusMessage} /> : null}

      <SettingsPanel
        hotkey={hotkeyStatus.shortcut}
        hotkeyLoading={hotkeySaving}
        launchOnStartup={enabled}
        startupLoading={loading}
        onSaveHotkey={handleHotkeySave}
        onToggleStartup={toggle}
      />

      <section className="history-section" aria-label="历史记录">
        <HistoryList
          items={items}
          activeId={activeId}
          loading={historyLoading}
          onActivate={activateItem}
          onHighlight={setActiveId}
        />
      </section>
    </WindowShell>
  )
}
