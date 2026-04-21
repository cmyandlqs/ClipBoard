mod commands;

use commands::app::{get_launch_on_startup, hide_main_window, reveal_main_window, set_launch_on_startup, show_main_window};
use commands::app::{get_hotkey_status, initialize_hotkey, set_hotkey, HotkeyState, HotkeyStatus};
use commands::history::{read_history, reuse_history_item, submit_prompt};
use tauri::{
  menu::{Menu, MenuItem},
  tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
  AppHandle, Manager, WindowEvent,
};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_global_shortcut::ShortcutState;

fn create_tray(app: &AppHandle) -> tauri::Result<()> {
  let show = MenuItem::with_id(app, "show", "打开 ClipBoard", true, None::<&str>)?;
  let quit = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?;
  let menu = Menu::with_items(app, &[&show, &quit])?;

  let icon = app.default_window_icon().cloned();
  let mut tray = TrayIconBuilder::new()
    .menu(&menu)
    .show_menu_on_left_click(false)
    .tooltip("ClipBoard")
    .on_menu_event(|app, event| match event.id.as_ref() {
      "show" => {
        let _ = reveal_main_window(app);
      }
      "quit" => {
        app.exit(0);
      }
      _ => {}
    })
    .on_tray_icon_event(|tray, event| {
      if let TrayIconEvent::Click {
        button: MouseButton::Left,
        button_state: MouseButtonState::Up,
        ..
      } = event
      {
        let _ = reveal_main_window(tray.app_handle());
      }
    });

  if let Some(icon) = icon {
    tray = tray.icon(icon);
  }

  tray.build(app)?;
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let global_shortcut_plugin =
    tauri_plugin_global_shortcut::Builder::new()
      .with_handler(move |app, _shortcut, event| {
        if event.state() == ShortcutState::Pressed {
          let _ = reveal_main_window(app);
        }
      })
      .build();

  let builder = tauri::Builder::default()
    .manage(HotkeyState(std::sync::Mutex::new(HotkeyStatus {
      shortcut: "F12".to_string(),
      registered: false,
      message: Some("正在初始化快捷键。".to_string()),
    })))
    .plugin(tauri_plugin_clipboard_manager::init())
    .plugin(tauri_plugin_autostart::init(
      MacosLauncher::LaunchAgent,
      None::<Vec<&str>>,
    ))
    .plugin(global_shortcut_plugin)
    .invoke_handler(tauri::generate_handler![
      get_launch_on_startup,
      get_hotkey_status,
      set_hotkey,
      set_launch_on_startup,
      hide_main_window,
      show_main_window,
      read_history,
      submit_prompt,
      reuse_history_item
    ])
    .on_window_event(|window, event| {
      if let WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        let _ = window.hide();
      }
    })
    .setup(|app| {
      create_tray(app.handle())?;
      let hotkey_state = app.state::<HotkeyState>();
      initialize_hotkey(app.handle(), hotkey_state)?;

      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    });

  builder
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
