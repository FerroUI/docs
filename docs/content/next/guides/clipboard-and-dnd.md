---
title: "Clipboard, drag-and-drop & system services"
description: "Exchange clipboard data, implement drag and drop, launch URLs, inspect monitors, manage tray icons and native menus, respect mobile safe areas, and host native OS controls."
---

FerroUI exposes host operating system services through platform-agnostic contracts on `TopLevel` and `Application` so application code rarely needs per-OS conditional compilation.

## Clipboard (`IClipboard`)

Retrieve the clipboard from the active `TopLevel` via `top_level.clipboard()`:

```rust
if let Some(clipboard) = top_level.clipboard() {
    clipboard.set_text(Some("Copied from FerroUI".into())).await?;
    if let Some(text) = clipboard.get_text().await? {
        // Use clipboard text on the UI thread.
    }
}
```

For rich or custom formats (such as HTML, files, or application-defined payloads), construct a `DataObject` with `DataFormat` entries and pass it to `set_data_object(...)`. On macOS, enabling the `chromium-clipboard-map` feature on `ferroui-native` adds Chromium custom-format pasteboard mapping for web/editor interoperability (enabled automatically by `ferroui-edit`).

## Drag and drop (`DragDrop`)

FerroUI routes drag-and-drop through attached properties and routed events in `ferroui_controls::input::DragDrop`:

1. **Accept drops on a target control** by setting `DragDrop.AllowDrop="True"` in XAML (or `DragDrop::set_allow_drop(&target, true)` in Rust).
2. **Handle `DragEnter`, `DragOver`, `DragLeave`, and `Drop`** on the target control, inspecting `e.data` (`IDataObject`) and setting `e.drag_effects` (`DragDropEffects::Copy`, `Move`, `Link`, or `None`).
3. **Start an outgoing drag** from a pointer-pressed/moved handler by calling `DragDrop::do_drag_drop(&pointer_event, data_object, DragDropEffects::Copy | DragDropEffects::Move)`.

Keep `DragOver` handlers lightweight—they run continuously as the pointer moves over the drop target—and defer file reads or heavy parsing until `Drop`.

## Opening URLs and files (`ILauncher`)

Use `top_level.launcher()` to open `https://` links or local files with the system's default handler without shelling out to `open`, `xdg-open`, or `cmd`:

```rust
if let Some(launcher) = top_level.launcher() {
    launcher.launch_uri("https://ferroui.com/docs/").await;
}
```

## Screens and multi-monitor layout (`Screens`)

Desktop `Window` instances expose `window.screens()`, listing connected displays with their physical `bounds`, `working_area` (excluding taskbars/docks), `scaling` factor, and `is_primary` flag. Use `screen_from_window` or `screen_from_point` when restoring saved window positions so windows never reopen off-screen after a monitor is disconnected.

## System tray (`TrayIcon`) and native menus (`NativeMenu`)

- **`NativeMenu` / `NativeMenuItem`:** attaches a native top-of-screen menu bar on macOS (and native menu integration where supported) while staying synchronized with your commands and keyboard gestures.
- **`TrayIcon`:** registers a status-bar / notification-area icon with tooltip text, click handler, and attached `NativeMenu` for background desktop utilities.

## Mobile safe areas and software keyboard insets (`IInsetsManager`)

On iOS and Android, notches, rounded corners, status bars, and software keyboards can obscure edge-to-edge layouts. Query `top_level.insets_manager()` (`IInsetsManager`) and `top_level.input_pane()` (`IInputPane`) to read `safe_area_padding()`, subscribe to `safe_area_changed`, and adjust root container padding cleanly. See [`samples/SafeAreaDemo`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/SafeAreaDemo) for a complete desktop, iOS, and Android walkthrough.

## Hosting native OS views (`NativeControlHost`)

When you must embed an existing platform view (such as a native map widget, WebView, or legacy toolkit control), subclass [`NativeControlHost`]({{BASE}}/controls/reference/nativecontrolhost/) and override `create_native_control_core` and `destroy_native_control_core` to return an `IPlatformHandle` (`NSView*` on macOS, `HWND` on Windows, X11 window ID on Linux). Remember that native child views sit in an airspace layer managed by the OS compositor, so FerroUI popups or overlays cannot draw on top of them on all platforms.

## Related guides

- [Dialogs, file pickers & notifications]({{BASE}}/guides/dialogs-and-files/)
- [Input & routed events]({{BASE}}/concepts/input/)
- [iOS]({{BASE}}/platforms/ios/), [Android]({{BASE}}/platforms/android/), and [macOS]({{BASE}}/platforms/macos/)
