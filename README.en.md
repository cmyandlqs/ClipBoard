# ClipBoard

> A lightweight prompt launcher for Windows.

[简体中文](./README.md)

ClipBoard is a compact desktop utility for quickly reusing prompts and text snippets.

Press a global shortcut, type or pick a recent entry, hit `Enter`, and the content is copied to the system clipboard instantly. It is designed for speed, low friction, and a clean desktop workflow rather than full clipboard management.

## Highlights

- Global shortcut to open the window
- Tray-based background app
- Multi-line input with `Enter` to submit
- Local history with deduplication
- Quick reuse from recent entries
- Startup toggle and preset hotkey switching
- Context-aware popup positioning with mouse fallback

## Stack

- Tauri 2
- React 19
- Vite
- TypeScript
- Rust

## Development

```bash
npm install
npm run tauri dev
```

## Build

```bash
npm run tauri build
```

Typical build outputs:

- `src-tauri/target/release/clipboard.exe`
- `src-tauri/target/release/bundle/nsis/ClipBoard_0.1.0_x64-setup.exe`
- `src-tauri/target/release/bundle/msi/ClipBoard_0.1.0_x64_en-US.msi`
