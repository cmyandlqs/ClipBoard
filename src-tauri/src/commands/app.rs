use serde::Serialize;
use std::mem::size_of;
use std::{fs, path::PathBuf, sync::Mutex};
use tauri::{AppHandle, Manager, PhysicalPosition, Position, WebviewWindow};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};
#[cfg(target_os = "windows")]
use windows_sys::Win32::{
  Foundation::{HWND, POINT, RECT},
  UI::WindowsAndMessaging::{
    GetCursorPos, GetGUIThreadInfo, GetWindowRect, GUITHREADINFO,
  },
};

pub struct HotkeyState(pub Mutex<HotkeyStatus>);
const SETTINGS_FILE_NAME: &str = "settings.json";

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HotkeyStatus {
  pub shortcut: String,
  pub registered: bool,
  pub message: Option<String>,
}

#[derive(serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct AppSettings {
  hotkey: String,
}

#[tauri::command]
pub fn get_hotkey_status(state: tauri::State<'_, HotkeyState>) -> Result<HotkeyStatus, String> {
  state
    .0
    .lock()
    .map(|status| status.clone())
    .map_err(|_| "无法读取快捷键状态。".to_string())
}

#[tauri::command]
pub fn set_hotkey(
  app: AppHandle,
  state: tauri::State<'_, HotkeyState>,
  shortcut: String,
) -> Result<HotkeyStatus, String> {
  let normalized = shortcut.trim();
  let next_shortcut =
    parse_shortcut(normalized).ok_or_else(|| "暂不支持这个快捷键格式。".to_string())?;

  let mut guard = state
    .0
    .lock()
    .map_err(|_| "无法更新快捷键状态。".to_string())?;

  let previous_shortcut = parse_shortcut(&guard.shortcut);
  let was_registered = guard.registered;

  if let Some(previous) = previous_shortcut {
    if was_registered {
      let _ = app.global_shortcut().unregister(previous);
    }
  }

  let next_status = match app.global_shortcut().register(next_shortcut) {
    Ok(_) => {
      save_settings(&app, normalized)?;
      HotkeyStatus {
        shortcut: normalized.to_string(),
        registered: true,
        message: None,
      }
    }
    Err(_) => {
      if let Some(previous) = previous_shortcut {
        if was_registered {
          let _ = app.global_shortcut().register(previous);
        }
      }

      HotkeyStatus {
        shortcut: guard.shortcut.clone(),
        registered: guard.registered,
        message: Some(format!("{normalized} 已被占用，请换一个快捷键。")),
      }
    }
  };

  *guard = next_status.clone();
  Ok(next_status)
}

#[tauri::command]
pub fn get_launch_on_startup(app: AppHandle) -> Result<bool, String> {
  app
    .autolaunch()
    .is_enabled()
    .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn set_launch_on_startup(app: AppHandle, enabled: bool) -> Result<bool, String> {
  let manager = app.autolaunch();

  if enabled {
    manager.enable().map_err(|error| error.to_string())?;
  } else {
    manager.disable().map_err(|error| error.to_string())?;
  }

  manager.is_enabled().map_err(|error| error.to_string())
}

#[tauri::command]
pub fn hide_main_window(window: WebviewWindow) -> Result<(), String> {
  window.hide().map_err(|error| error.to_string())
}

#[tauri::command]
pub fn show_main_window(app: AppHandle) -> Result<(), String> {
  reveal_main_window(&app).map_err(|error| error.to_string())
}

pub fn reveal_main_window(app: &AppHandle) -> tauri::Result<()> {
  if let Some(window) = app.get_webview_window("main") {
    let _ = window.unminimize();
    position_window_with_context(&window)?;
    window.show()?;
    window.set_focus()?;
  }

  Ok(())
}

fn position_window_with_context(window: &WebviewWindow) -> tauri::Result<()> {
  let Some(anchor) = anchor_position() else {
    return Ok(());
  };

  let Some((monitor_pos, monitor_size)) = monitor_for_point(window, anchor)? else {
    return Ok(());
  };

  let window_size = window.outer_size()?;

  let margin_x = 18i32;
  let margin_y = 18i32;

  let min_x = monitor_pos.x;
  let min_y = monitor_pos.y;
  let max_x = monitor_pos.x + monitor_size.width as i32 - window_size.width as i32 - margin_x;
  let max_y = monitor_pos.y + monitor_size.height as i32 - window_size.height as i32 - margin_y;

  let desired_x = anchor.x + 14;
  let desired_y = anchor.y + 16;

  let x = desired_x.clamp(min_x + margin_x, max_x.max(min_x + margin_x));
  let y = desired_y.clamp(min_y + margin_y, max_y.max(min_y + margin_y));

  window.set_position(Position::Physical(PhysicalPosition::new(x, y)))
}

fn monitor_for_point(
  window: &WebviewWindow,
  point: PhysicalPosition<i32>,
) -> tauri::Result<Option<(PhysicalPosition<i32>, tauri::PhysicalSize<u32>)>> {
  for monitor in window.available_monitors()? {
    let position = monitor.position();
    let size = monitor.size();
    let max_x = position.x + size.width as i32;
    let max_y = position.y + size.height as i32;

    if point.x >= position.x && point.x < max_x && point.y >= position.y && point.y < max_y {
      return Ok(Some((*position, *size)));
    }
  }

  Ok(window.current_monitor()?.map(|monitor| (*monitor.position(), *monitor.size())))
}

fn anchor_position() -> Option<PhysicalPosition<i32>> {
  focused_input_anchor().or_else(cursor_position)
}

fn cursor_position() -> Option<PhysicalPosition<i32>> {
  #[cfg(target_os = "windows")]
  unsafe {
    let mut point = POINT { x: 0, y: 0 };
    if GetCursorPos(&mut point) != 0 {
      return Some(PhysicalPosition::new(point.x, point.y));
    }
  }

  None
}

pub fn initialize_hotkey(
  app: &AppHandle,
  state: tauri::State<'_, HotkeyState>,
) -> Result<(), String> {
  let configured_hotkey = load_settings(app).unwrap_or_else(|| "F12".to_string());
  let desired_shortcut = parse_shortcut(&configured_hotkey)
    .or_else(|| parse_shortcut("F12"))
    .ok_or_else(|| "无法初始化默认快捷键。".to_string())?;

  let status = match app.global_shortcut().register(desired_shortcut) {
    Ok(_) => HotkeyStatus {
      shortcut: configured_hotkey,
      registered: true,
      message: None,
    },
    Err(_) => HotkeyStatus {
      shortcut: configured_hotkey,
      registered: false,
      message: Some("默认快捷键已被占用，应用已正常启动，请在下方改成其他快捷键。".to_string()),
    },
  };

  let mut guard = state
    .0
    .lock()
    .map_err(|_| "无法写入快捷键状态。".to_string())?;
  *guard = status;
  Ok(())
}

fn parse_shortcut(value: &str) -> Option<Shortcut> {
  match value.to_ascii_uppercase().as_str() {
    "F8" => Some(Shortcut::new(None, Code::F8)),
    "F9" => Some(Shortcut::new(None, Code::F9)),
    "F10" => Some(Shortcut::new(None, Code::F10)),
    "F11" => Some(Shortcut::new(None, Code::F11)),
    "F12" => Some(Shortcut::new(None, Code::F12)),
    "CTRL+SHIFT+SPACE" => Some(Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::Space)),
    "CTRL+ALT+V" => Some(Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyV)),
    "ALT+Q" => Some(Shortcut::new(Some(Modifiers::ALT), Code::KeyQ)),
    _ => None,
  }
}

fn load_settings(app: &AppHandle) -> Option<String> {
  let path = settings_file_path(app).ok()?;
  let content = fs::read_to_string(path).ok()?;
  let settings = serde_json::from_str::<AppSettings>(&content).ok()?;
  Some(settings.hotkey)
}

fn save_settings(app: &AppHandle, hotkey: &str) -> Result<(), String> {
  let path = settings_file_path(app)?;
  if let Some(parent) = path.parent() {
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
  }

  let settings = AppSettings {
    hotkey: hotkey.to_string(),
  };
  let content = serde_json::to_string_pretty(&settings).map_err(|error| error.to_string())?;
  fs::write(path, content).map_err(|error| error.to_string())
}

fn settings_file_path(app: &AppHandle) -> Result<PathBuf, String> {
  let mut path = app.path().app_data_dir().map_err(|error| error.to_string())?;
  path.push(SETTINGS_FILE_NAME);
  Ok(path)
}

fn focused_input_anchor() -> Option<PhysicalPosition<i32>> {
  #[cfg(target_os = "windows")]
  unsafe {
    let mut info = GUITHREADINFO {
      cbSize: size_of::<GUITHREADINFO>() as u32,
      flags: 0,
      hwndActive: std::ptr::null_mut(),
      hwndFocus: std::ptr::null_mut(),
      hwndCapture: std::ptr::null_mut(),
      hwndMenuOwner: std::ptr::null_mut(),
      hwndMoveSize: std::ptr::null_mut(),
      hwndCaret: std::ptr::null_mut(),
      rcCaret: RECT {
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
      },
    };

    if GetGUIThreadInfo(0, &mut info) == 0 {
      return None;
    }

    if let Some(point) = caret_anchor(info.hwndCaret, info.rcCaret) {
      return Some(point);
    }

    if let Some(point) = window_rect_anchor(info.hwndFocus) {
      return Some(point);
    }
  }

  None
}

#[cfg(target_os = "windows")]
unsafe fn caret_anchor(hwnd: HWND, rect: RECT) -> Option<PhysicalPosition<i32>> {
  if hwnd.is_null() {
    return None;
  }

  let mut window_rect = RECT {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  };

  if GetWindowRect(hwnd, &mut window_rect) == 0 {
    return None;
  }

  Some(PhysicalPosition::new(
    window_rect.left + rect.left,
    window_rect.top + rect.bottom,
  ))
}

#[cfg(target_os = "windows")]
unsafe fn window_rect_anchor(hwnd: HWND) -> Option<PhysicalPosition<i32>> {
  if hwnd.is_null() {
    return None;
  }

  let mut rect = RECT {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  };

  if GetWindowRect(hwnd, &mut rect) == 0 {
    return None;
  }

  let width = rect.right - rect.left;
  let height = rect.bottom - rect.top;

  // Ignore large container windows. For MVP, if we can't locate a plausible
  // focused input control, it's better to fall back to the mouse position.
  if width > 900 || height > 220 {
    return None;
  }

  Some(PhysicalPosition::new(rect.left, rect.bottom))
}
