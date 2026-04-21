import { invoke } from '@tauri-apps/api/core'
import type { HistoryItem } from '../types/history'

export async function readHistory() {
  return invoke<HistoryItem[]>('read_history')
}

export async function submitPrompt(content: string) {
  return invoke<HistoryItem[]>('submit_prompt', { content })
}

export async function reuseHistoryItem(itemId: string) {
  return invoke<HistoryItem[]>('reuse_history_item', { itemId })
}
