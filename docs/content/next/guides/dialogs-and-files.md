---
title: "Dialogs, file pickers & notifications"
description: "Open native or managed file pickers through IStorageProvider and ferroui-dialogs, show WinUI ContentDialog modals, and display toast notifications."
---

FerroUI separates **system file/folder picking** (`IStorageProvider`), **in-app modal dialogs** (`ContentDialog` and modal `Window` instances), and **transient toast notifications** (`WindowNotificationManager`) so applications work cleanly across desktop, mobile, and the browser.

## File and folder pickers (`IStorageProvider`)

Every `TopLevel` exposes `storage_provider()`, which returns an `IStorageProvider` backed by the host OS—macOS `NSOpenPanel`/`NSSavePanel`, Windows Common Item Dialog, Linux XDG Desktop Portal, mobile pickers, or the browser File System Access API.

Because sandboxed targets (macOS App Sandbox, Flatpak, mobile, and browser) do not grant raw file paths, `IStorageProvider` hands back `IStorageFile` and `IStorageFolder` handles with stream-based `open_read()` and `open_write()` methods:

```rust
use ferroui_base::platform::storage::{
    FilePickerFileType, FilePickerOpenOptions, FilePickerSaveOptions,
};

// Inside a command or click handler with access to the TopLevel:
if let Some(storage) = top_level.storage_provider() {
    let options = FilePickerOpenOptions {
        title: Some("Open project".into()),
        allow_multiple: false,
        file_type_filter: Some(vec![FilePickerFileType {
            name: "JSON files".into(),
            patterns: Some(vec!["*.json".into()]),
            ..Default::default()
        }]),
        ..Default::default()
    };

    let files = storage.open_file_picker(options).await;
    if let Some(file) = files.first() {
        let mut reader = file.open_read().await?;
        // Read bytes cleanly across desktop, mobile, and browser.
    }
}
```

Use `save_file_picker(FilePickerSaveOptions { .. })` to write a new file and `open_folder_picker(FolderPickerOpenOptions { .. })` to pick a directory. Always check `storage.can_open()`, `storage.can_save()`, and `storage.can_pick_folder()` before showing menu items on restricted platforms.

## Managed cross-platform dialogs (`ferroui-dialogs`)

When you need a consistent file chooser independent of the host desktop environment—for example on Linux framebuffer, headless/VNC sessions, or kiosk deployments—use `ferroui-dialogs`:

```toml
[dependencies]
ferroui-dialogs = "=0.6.0"
```

Register `ManagedStorageProvider` on the `AppBuilder` with `use_managed_system_dialogs()`:

```rust
use ferroui_dialogs::ManagedFileDialogExtensions;

AppBuilder::configure::<App>()
    .use_platform_detect()
    .use_managed_system_dialogs()
```

`ferroui-dialogs` provides:

- **`ManagedFileChooser`** — an in-framework file/folder browser styled by the Fluent and Simple themes, with overwrite confirmation (`ManagedFileChooserOverwritePrompt`) and `ManagedFileDialogOptions`.
- **`ManagedStorageProvider`** — implements `IStorageProvider` on top of the local filesystem (non-WASM targets).
- **`AboutFerroDialog`** — a ready-to-use compiled XAML About dialog with embedded assets.

## Modal in-app dialogs (`ContentDialog`)

For confirmations, forms, or blocking prompts inside a window, use [`ContentDialog`]({{BASE}}/controls/reference/contentdialog/):

```xml
<ContentDialog xmlns="https://github.com/ferroui"
               Title="Discard unsaved changes?"
               PrimaryButtonText="Discard"
               CloseButtonText="Keep editing"
               DefaultButton="Close">
  <TextBlock Text="Changes made since your last save will be lost." TextWrapping="Wrap" />
</ContentDialog>
```

Show a `ContentDialog` asynchronously and inspect its `ContentDialogResult` (`Primary`, `Secondary`, or `None`) before performing destructive actions. On desktop platforms, you can also open a secondary [`Window`]({{BASE}}/controls/reference/window/) modally via `show_dialog(&owner_window)` when you need a full OS window frame.

## Toast notifications (`WindowNotificationManager`)

For non-blocking status feedback—like `"File saved"` or `"Connection restored"`—attach a [`WindowNotificationManager`]({{BASE}}/controls/reference/windownotificationmanager/) to the top-level window:

```rust
use ferroui_controls::notifications::{
    Notification, NotificationPosition, NotificationType, WindowNotificationManager,
};

let manager = WindowNotificationManager::new(Some(top_level));
manager.set_position(NotificationPosition::BottomRight);
manager.set_max_items(3);

manager.show(Notification::new(
    "Saved",
    "Project changes were written to disk.",
    NotificationType::Success,
));
```

For inline, persistent banners anchored inside a layout rather than floating over the window corner, use [`InfoBar`]({{BASE}}/controls/reference/infobar/) instead.

## Public APIs

- [`ContentDialog`]({{BASE}}/controls/reference/contentdialog/), [`WindowNotificationManager`]({{BASE}}/controls/reference/windownotificationmanager/), and [`InfoBar`]({{BASE}}/controls/reference/infobar/).
- [`ferroui-dialogs`]({{BASE}}/api/ferroui-dialogs/) — `ManagedFileDialogExtensions`, `ManagedFileChooser`, `ManagedStorageProvider`, and `AboutFerroDialog`.
- [Async work & UI updates]({{BASE}}/guides/async/) for awaiting picker and dialog results on the UI dispatcher.
