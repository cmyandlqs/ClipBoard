use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::{
  fs,
  path::{Path, PathBuf},
};
use tauri::{AppHandle, Manager, WebviewWindow};
use tauri_plugin_clipboard_manager::ClipboardExt;

const MAX_HISTORY_ITEMS: usize = 8;
const HISTORY_FILE_NAME: &str = "history.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryItem {
  pub id: String,
  pub content: String,
  pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct HistoryStore {
  items: Vec<HistoryItem>,
}

#[tauri::command]
pub fn read_history(app: AppHandle) -> Result<Vec<HistoryItem>, String> {
  load_history(&app)
}

#[tauri::command]
pub fn submit_prompt(
  app: AppHandle,
  window: WebviewWindow,
  content: String,
) -> Result<Vec<HistoryItem>, String> {
  let normalized = content.trim();
  if normalized.is_empty() {
    return load_history(&app);
  }

  app
    .clipboard()
    .write_text(normalized.to_string())
    .map_err(|error| error.to_string())?;

  let items = upsert_history_item(load_history(&app)?, normalized);
  save_history(&app, &items)?;
  window.hide().map_err(|error| error.to_string())?;

  Ok(items)
}

#[tauri::command]
pub fn reuse_history_item(
  app: AppHandle,
  window: WebviewWindow,
  item_id: String,
) -> Result<Vec<HistoryItem>, String> {
  let items = load_history(&app)?;
  let selected = items
    .iter()
    .find(|item| item.id == item_id)
    .cloned()
    .ok_or_else(|| "History item not found".to_string())?;

  app
    .clipboard()
    .write_text(selected.content.clone())
    .map_err(|error| error.to_string())?;

  let next_items = upsert_history_item(items, &selected.content);
  save_history(&app, &next_items)?;
  window.hide().map_err(|error| error.to_string())?;

  Ok(next_items)
}

fn load_history(app: &AppHandle) -> Result<Vec<HistoryItem>, String> {
  let history_path = history_file_path(app)?;

  if !history_path.exists() {
    let initial = seed_history();
    save_store(&history_path, &HistoryStore {
      items: initial.clone(),
    })?;
    return Ok(initial);
  }

  let content = fs::read_to_string(&history_path).map_err(|error| error.to_string())?;
  let store = serde_json::from_str::<HistoryStore>(&content).unwrap_or(HistoryStore {
    items: seed_history(),
  });

  Ok(store.items.into_iter().take(MAX_HISTORY_ITEMS).collect())
}

fn save_history(app: &AppHandle, items: &[HistoryItem]) -> Result<(), String> {
  let history_path = history_file_path(app)?;
  save_store(
    &history_path,
    &HistoryStore {
      items: items.to_vec(),
    },
  )
}

fn save_store(path: &Path, store: &HistoryStore) -> Result<(), String> {
  if let Some(parent) = path.parent() {
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
  }

  let content = serde_json::to_string_pretty(store).map_err(|error| error.to_string())?;
  fs::write(path, content).map_err(|error| error.to_string())
}

fn history_file_path(app: &AppHandle) -> Result<PathBuf, String> {
  let mut path = app.path().app_data_dir().map_err(|error| error.to_string())?;
  path.push(HISTORY_FILE_NAME);
  Ok(path)
}

fn upsert_history_item(items: Vec<HistoryItem>, content: &str) -> Vec<HistoryItem> {
  let normalized = content.trim();
  let now = iso_now();

  let mut next_items = vec![HistoryItem {
    id: format!("history-{}", Utc::now().timestamp_millis()),
    content: normalized.to_string(),
    updated_at: now,
  }];

  for item in items {
    if item.content != normalized {
      next_items.push(item);
    }
  }

  next_items.truncate(MAX_HISTORY_ITEMS);
  next_items
}

fn seed_history() -> Vec<HistoryItem> {
  vec![
    HistoryItem {
      id: "seed-1".to_string(),
      content: "帮我把下面的会议纪要整理成结论、风险、下一步行动三部分。".to_string(),
      updated_at: iso_now(),
    },
    HistoryItem {
      id: "seed-2".to_string(),
      content: "将这段英文翻译成自然、专业的中文，保留技术术语。".to_string(),
      updated_at: iso_now(),
    },
  ]
}

fn iso_now() -> String {
  Utc::now().to_rfc3339()
}
