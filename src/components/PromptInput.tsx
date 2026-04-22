import { useEffect, useRef } from 'react'
import { hideMainWindow } from '../services/desktop'

type PromptInputProps = {
  onSubmit: (value: string) => void | Promise<void>
  onSelectPrevious: () => void
  onSelectNext: () => void
  onReuseSelected: () => void | Promise<void>
}

export function PromptInput({
  onSubmit,
  onSelectPrevious,
  onSelectNext,
  onReuseSelected,
}: PromptInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const focusTextarea = () => {
      textareaRef.current?.focus()
      const valueLength = textareaRef.current?.value.length ?? 0
      textareaRef.current?.setSelectionRange(valueLength, valueLength)
    }

    focusTextarea()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        focusTextarea()
      }
    }

    window.addEventListener('focus', focusTextarea)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('focus', focusTextarea)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const handleKeyDown = async (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const currentValue = event.currentTarget.value

    if (event.key === 'Escape') {
      event.preventDefault()
      await hideMainWindow()
      return
    }

    if (event.key === 'ArrowUp' && !currentValue.trim()) {
      event.preventDefault()
      onSelectPrevious()
      return
    }

    if (event.key === 'ArrowDown' && !currentValue.trim()) {
      event.preventDefault()
      onSelectNext()
      return
    }

    if (event.key !== 'Enter' || event.shiftKey) {
      return
    }

    event.preventDefault()

    if (!currentValue.trim()) {
      await onReuseSelected()
      return
    }

    await onSubmit(currentValue)
    event.currentTarget.value = ''
  }

  return (
    <label className="prompt-input">
      <span className="sr-only">快捷输入框</span>
      <div className="prompt-input__header">
        <span>输入</span>
        <span>Enter</span>
      </div>
      <textarea
        ref={textareaRef}
        rows={4}
        placeholder="输入内容..."
        onKeyDown={handleKeyDown}
      />
    </label>
  )
}
