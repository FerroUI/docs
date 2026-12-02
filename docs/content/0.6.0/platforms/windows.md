---
title: "Windows"
description: "Build and ship on Windows: the Win32 platform, rendering and composition modes, backdrops, input methods, UI Automation, ARM64, and hosting FerroUI content in a WinUI 3 application."
---

On Windows, `use_platform_detect` selects the Win32 platform, `ferroui-win32`. It supports windows, input, input methods and the touch keyboard's input pane, the clipboard and drag and drop over OLE, file dialogs, tray icons, the native control host, an extended client area that draws into the title bar, and UI Automation for screen readers. It runs on x64 and ARM64.

## Requirements

Build with the MSVC toolchain. The default renderer uses ANGLE, which needs `libclang` at build time. The `vulkan` feature builds Skia from source. The [Direct2D renderer]({{BASE}}/rendering/native/#direct2d-on-windows) needs the Windows SDK's shader compiler.

## Rendering and composition

`Win32PlatformOptions` sets how a window draws and how it is composed with the desktop:

| Option | Values | Default |
| --- | --- | --- |
| `rendering_mode` | `AngleEgl`, `Wgl`, `Vulkan`, `Direct3D11`, `Software` | `AngleEgl`, then `Software`; `Direct3D11` alone with the Direct2D renderer |
| `composition_mode` | `WinUIComposition`, `DirectComposition`, `RedirectionSurface` | In that order |

Windows.UI.Composition gives a window the system backdrops: set `TransparencyLevelHint` to `Mica`, `AcrylicBlur`, or `Blur` and make the window's background transparent; see [effects and materials]({{BASE}}/theming/effects/#window-backdrops-and-materials). The WinUI theme with Mica is the look of the ControlCatalog on Windows 11.

Text is drawn with ClearType contrast and gamma, the platform's text rendering settings.

## High contrast

The platform reports Windows high contrast themes and their system colors as WinUI reads them, and applies a change of the contrast theme while the application runs. The WinUI theme follows it; see [themes]({{BASE}}/theming/themes/#high-contrast).

## Host FerroUI in a WinUI 3 application

`ferroui-winui` puts FerroUI content into a swap chain panel of a WinUI 3 window, with pointer, keyboard, and text input, cursors, drag and drop, and automation. Use it to bring FerroUI views into an application of the Windows App SDK, beside WinUI's own controls. It needs the Windows App SDK 1.6 runtime and its bootstrap library beside the executable. The samples `ControlGallery.WinUI` and `WinUIEmbedSample` in the repository show both arrangements.

## Package

Ship the `dist` build of your application with its assets, and test the package on a clean machine. A Direct2D build imports only system libraries. Sign the executable and its installer as part of your own release process.

## Public APIs

- [`ferroui-win32`]({{BASE}}/api/ferroui-win32/) — `Win32PlatformOptions`, `Win32RenderingMode`, `Win32CompositionMode`.
- [`ferroui-winui`]({{BASE}}/api/ferroui-winui/) — hosting in WinUI 3.
- The [Windows platform record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/win32-platform.md) and the [WinUI integration record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/winui.md).
