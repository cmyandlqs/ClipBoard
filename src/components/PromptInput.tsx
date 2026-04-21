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
    textareaRef.current?.focus()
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
      <textarea
        ref={textareaRef}
        rows={5}
        placeholder="输入内容后按 Enter 提交，Shift+Enter 换行，空输入时可用上下键切换历史。"
        onKeyDown={handleKeyDown}
      />
    </label>
  )
}
