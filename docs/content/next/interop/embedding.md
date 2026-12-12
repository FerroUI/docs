---
title: "Host-driven loop, embedding, and markup through the C ABI"
description: "Embed FerroUI inside an existing event loop or native window (macOS, Windows, Linux, Android, Flutter) and load XAML at run time through ferroui-capi."
---

`ferro_app_run` owns the event loop of the UI thread until the application exits. When another framework or native host already owns that loop — such as a Flutter application, an existing AppKit/Win32/GTK/Android app, or a game engine — use the **host-driven mode** of `ferroui-capi` (new on `main` toward 0.7.0) to initialize FerroUI without blocking, pump work cooperatively, and embed FerroUI views directly into host windows.

## Host-driven event loop

| Function | Purpose |
| --- | --- |
| `ferro_app_init_hosted(flags)` | Makes the calling thread the UI thread and initializes the platform (with the Fluent theme) without running a loop. Call once per process (mutually exclusive with `ferro_app_run`). |
| `ferro_app_pump(timeout_ms)` | Runs queued UI-thread work, due timers, layout, rendering, and platform events (waiting up to `timeout_ms` on pumped loops). Not reentrant. |
| `ferro_app_next_wake()` | Milliseconds until the next pump is needed: `0` when ready immediately, delay to the next timer, or `FERRO_WAKE_NONE` when idle. |
| `ferro_app_set_wake(wake, token)` | Registers a thread-safe `FerroWakeFn` callback invoked from any thread when new UI work or a timer is scheduled. The callback must only schedule a pump on the host loop — never call back into `ferroui-capi`. Pass `NULL` to remove. |
| `ferro_app_wait_handle()` | Returns a pollable file descriptor on Linux X11 (without `FERRO_HOSTED_GLIB`), or `FERRO_NOT_SUPPORTED`. |
| `ferro_app_loop_kind()` | Returns `FERRO_LOOP_SYSTEM` when the OS/host loop delivers platform events directly, or `FERRO_LOOP_PUMPED` when events arrive only through `ferro_app_pump`. |

### Platform loop integration

| Platform | Loop kind | Host responsibility |
| --- | --- | --- |
| macOS | `FERRO_LOOP_SYSTEM` | Run `NSApplication` on the main thread; FerroUI does not replace the host's application delegate, menu bar, or process name. |
| Windows | `FERRO_LOOP_SYSTEM` | Run the thread's Win32 message loop (`GetMessage` / `DispatchMessage`); a host without a message loop can pump via `ferro_app_pump`. |
| Linux (`FERRO_HOSTED_GLIB`) | `FERRO_LOOP_SYSTEM` | Run the GLib main loop (GTK / Flutter Linux runner); the X11 connection attaches as a GLib source. |
| Linux (default X11) | `FERRO_LOOP_PUMPED` | Pump when woken by `wake`, when `ferro_app_next_wake()` elapses, and when `ferro_app_wait_handle()` is readable. |
| Android (`android` feature) | `FERRO_LOOP_SYSTEM` | Set `org.ferroui.android.FerroApplication` with meta-data `org.ferroui.android.library`, then call `ferro_app_init_hosted` on the main thread. |
| No platform (`--no-default-features`) | `FERRO_LOOP_PUMPED` | Pump posted work, timers, and frames on the managed loop (no native views). |

```c
static void pump_now(void);

static void wake(int64_t token) {
    post_to_host_loop(pump_now); /* called from any thread */
}

static void pump_now(void) { /* called on the UI thread */
    ferro_app_pump(0);
    int64_t next = ferro_app_next_wake();
    if (next == 0) {
        post_to_host_loop(pump_now);
    } else if (next != FERRO_WAKE_NONE) {
        start_host_timer(next, pump_now);
    }
}

/* On the UI thread at startup: */
ferro_app_init_hosted(0);
ferro_app_set_wake(wake, 0);
pump_now();
```

## Embed FerroUI views in host windows

Once initialized in hosted mode, create one or more native-embedded FerroUI views inside your host windows:

| Function | Purpose |
| --- | --- |
| `ferro_view_create(parent, kind)` | Creates an embeddable FerroUI view and returns its root handle (set its `Content` property to your control tree). |
| `ferro_view_native_handle(view, &handle)` | Retrieves the native view handle (`NSView *`, `HWND`, X11 `Window`, or Android `FerroView` handle). |
| `ferro_view_set_bounds(view, x, y, width, height)` | Positions and sizes the view in parent coordinates (AppKit points on macOS; client pixels on Windows and X11; Android parent manages layout). |
| `ferro_view_close(view)` | Detaches the view from its parent, stops rendering, and frees internal resources (the handle remains valid until `ferro_release`). |

Supported `kind` values:

- `FERRO_VIEW_DETACHED` (`parent = NULL`): creates a detached native view that the host inserts itself (for example a macOS Flutter platform view).
- `FERRO_VIEW_NSVIEW`: attaches as a subview of an AppKit `NSView *` on macOS.
- `FERRO_VIEW_HWND`: creates a Win32 child window inside an `HWND` on Windows.
- `FERRO_VIEW_X11`: embeds an XEmbed plug inside an X11 `Window` on Linux (under Wayland sessions, run on XWayland).
- `FERRO_VIEW_ANDROID`: binds to the native handle of an Android `FerroView` (`getNativeHandle()`).

## Embed FerroUI inside a Flutter application

The repository includes a complete Flutter sample at [`samples/CApi/flutter/`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/CApi/flutter) built on the generated Dart bindings' `FerroHost` and `HostView` wrappers:

- **Initialization:** `FerroHost.init` initializes hosted mode on the merged Flutter platform/UI thread and pumps from the Dart isolate's event loop using a `NativeCallable.listener` wake callback and a `Timer`.
- **macOS & Android:** displays FerroUI as a native platform view (`NSView` via `FERRO_VIEW_DETACHED` on macOS; `FerroView` in hybrid composition via `FERRO_VIEW_ANDROID` on Android).
- **Windows & Linux:** embeds a native child window (`FERRO_VIEW_HWND` on Windows; `FERRO_VIEW_X11` with `FERRO_HOSTED_GLIB` on Linux) tracked over a placeholder Flutter widget on layout.

See [`samples/CApi/flutter/README.md`](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/samples/CApi/flutter/README.md) for per-platform runner wiring.

## Host FerroUI in C# and .NET CoreCLR hosts

:::note[New since 0.6.0]
The generated C# bindings (`FerroUI.Bindings`) wrap the host-driven loop and embedded view APIs as `FerroHost` and `FerroView`, enabling `.NET` desktop embeds (AppKit, Win32, X11/GTK) and `.NET 11` CoreCLR mobile hosts (Android/iOS):

```csharp
using FerroUI.Bindings;

FerroHost.Init();
FerroHost.SetWake(() => PostToHostUiLoop(() => FerroHost.Pump(0)));

using var view = FerroHost.CreateView(nativeParentHandle, FerroViewKind.Android);
var root = TextBlock.Create().Text("Hosted in CoreCLR").FontSize(20);
view.As<ContentControl>().Content(root);
root.Release();
```

- On Android, `FerroApplication` loads `libferroui_capi.so` and initializes the Android platform; pass `FerroView.getNativeHandle()` as `parent` with `FerroViewKind.Android`.
- On macOS, Windows, and Linux, pass `NSView*` (`FerroViewKind.NSView`), `HWND` (`FerroViewKind.Hwnd`), an X11 `Window` (`FerroViewKind.X11`), or `IntPtr.Zero` with `FerroViewKind.Detached` and insert `view.NativeHandle` into the host window hierarchy.
- When `FerroHost.LoopKind()` returns `FerroLoopKind.Pumped`, schedule `FerroHost.Pump(timeoutMs)` whenever the wake callback fires or after `FerroHost.NextWake()` milliseconds (and call `FerroHost.TryGetWaitHandle(out fd)` on Linux X11 without GLib).
- See [`samples/CApi/csharp/hosted_sample/`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/CApi/csharp/hosted_sample) (`make -C samples/CApi test-csharp-hosted`) for a runnable host-driven CoreCLR sample using a minimal core-only manifest (`"abi": []`).
:::

## Load XAML at run time through the C ABI

When `ferroui-capi` is built with the opt-in `markup` feature (off by default so code-only libraries omit the XAML compiler), any language can load XAML strings directly and look up named controls:

```c
const char *xaml =
    "<StackPanel xmlns=\"https://github.com/ferroui\" "
    "xmlns:x=\"http://schemas.microsoft.com/winfx/2006/xaml\">"
    "<TextBlock x:Name=\"Title\" Text=\"Hello\" /></StackPanel>";
FerroHandle root = ferro_markup_load(xaml, -1);
FerroHandle title = ferro_markup_find(root, "Title", -1);
ferro_set_str(title, ferro_property_id("Text", -1), "Hello from C", -1);
```

Without the `markup` feature, `ferro_markup_load` and `ferro_markup_find` stay exported and return `FERRO_NOT_SUPPORTED` so generated bindings remain ABI-compatible across builds. Generated bindings expose these as `Ferro.LoadMarkup` / `Ferro.FindMarkup` (C#), `load_markup` / `find` (Python), and `loadMarkup` / `find` (Swift, Zig).

## Public APIs

- [`ferroui-capi`]({{BASE}}/api/ferroui-capi/) — Rust API reference for the C ABI exports (`ferro_app_init_hosted`, `ferro_view_create`, `ferro_markup_load`).
- [The C ABI]({{BASE}}/interop/c-abi/) and [Using FerroUI from other languages]({{BASE}}/interop/languages/).
- The [C ABI reference](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/c-abi.md) (sections 18 and 19) in the FerroUI repository.
