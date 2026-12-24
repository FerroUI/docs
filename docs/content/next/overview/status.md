---
title: "Status and support"
description: "What this version covers: the release, the renderers, the platforms and how each was verified, the parts built from the repository, and what is new on the development branch."
---

This page records the state of FerroUI for this documentation version in one place: what is released, which parts are opt-in or in development, and how each platform was verified. The other pages describe features as they work and link here for their status.

## Releases

- **0.6.0** is the current release, published on 2026-12-01 as 138 crates on crates.io. Within 0.6 the public API is kept; 0.7.0 may change it.
- **next** documents the main branch at framework version `{{PACKAGE_VERSION}}` (commit [`{{COMMIT}}`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}})), the development toward 0.7.0. Use 0.6.0 for production.

Every FerroUI crate of an application names the same version. See [versions & migration]({{BASE}}/releases/versions/) and the [release policy]({{BASE}}/releases/policy/).

## Renderers

| Renderer | State | Notes |
| --- | --- | --- |
| Skia | Default and reference | Graphite on Metal and opt-in Graphite on Vulkan (`graphite-vulkan`); Ganesh on OpenGL, ANGLE, WebGL, and Vulkan; software. Every other renderer is measured against it. |
| Vello | Opt-in, experimental | CPU, hybrid, and GPU modes on the desktop; hybrid (WebGL2) and CPU in the browser. An application built with it links no Skia. Some WebGL2 routes (page transitions, application shader effects, frames on 3D meshes, the 3D GL executor) are compiled and tested in CI but have not yet run in a browser. |
| ProGPU | Opt-in, experimental (repository) | `ferroui-progpu` on `main` (built from the `third_party/ProGPU` submodule; not yet published to crates.io). WebGPU/WGSL engine (`wgpu` 30 / Dawn) and integrated text stack on macOS Metal (`use_progpu()`), plus `BrowserRenderer::ProGpu` WebGPU bridge; Windows D3D12, Linux Vulkan, and full retained spans are in progress. See [ProGPU]({{BASE}}/rendering/progpu/). |
| Quartz | Opt-in, experimental | Core Graphics, Core Text, ImageIO, and Metal on macOS 13 and later; on iOS 16 and later with `quartz-metal`, validated in the iOS simulator. |
| Direct2D | Opt-in | Direct2D on Direct3D 11, DirectWrite, and WIC on Windows 10 1709 and later; requires a hardware Direct3D 11 device and has no CPU fallback. |

See [choose a renderer]({{BASE}}/rendering/overview/) for the features that select each one.

## Platforms and verification

| Platform | Verified |
| --- | --- |
| macOS | CI and development machines; storage pickers and a screen reader not exercised |
| Windows | CI (x64 and ARM64) and a Windows 11 ARM64 virtual machine; screen readers and the look of acrylic and Mica on a physical desktop not verified |
| WinUI 3 hosting (`ferroui-winui`) | The smoke run of its sample in a virtual machine; input, drag and drop, and a UI Automation client not verified |
| Linux, X11 | CI under Xvfb and an Ubuntu virtual machine; no screen reader |
| Linux, Wayland | CI under headless sway and a virtual machine; opt-in, as platform detection chooses X11 |
| Linux framebuffer | Virtual devices (`vkms`, `uinput`) in CI and a virtual machine; not on a board |
| iOS | The simulator; no signed device build, no VoiceOver |
| Android | The emulator (API 36); no device, no TalkBack |
| Browser | Headless Chrome in CI; other browsers not verified |
| Headless and VNC | Tests; the VNC server with a test client |

Each platform's own page lists what it supports.

## Parts built from the repository

These parts are in the FerroUI repository and are not published to crates.io. Use them from a checkout at the commit of this documentation.

| Part | Location |
| --- | --- |
| [The ProGPU backend]({{BASE}}/rendering/progpu/) (`ferroui-progpu`) | `src/ProGPU/FerroUI.ProGPU`, submodule `third_party/ProGPU` |
| [The docking library]({{BASE}}/catalog/dock/) (`ferrodock-*`) | `src/Dock`, sample in `samples/Dock` |
| [The ribbon library]({{BASE}}/catalog/ribbon/) (FerroRibbon) | `components/FerroRibbon`, a workspace of its own |
| [The on-screen keyboard]({{BASE}}/catalog/keyboard/) (FerroBoard) | `components/FerroBoard` |
| Browser Brotli decoder (`ferroui-browser-brotli`) | `src/Browser/FerroUI.Browser.Brotli` |

(`ferroui-capi` and `ferroui-osprey-native` are prepared for crates.io publication and GitHub Release prebuilt archives from 0.7.)

## Areas with a narrower scope

- **Portable media** (video, camera, QR) is an initial implementation: shared frame leases with Apple and browser providers, while other native providers and release checks are open. See the [media guide]({{BASE}}/catalog/media/).
- **3D** covers the steps the 3D plan records as done: `Viewport3D` and the Media3D model on the GPU in the Skia and Vello backends, hit testing, and interactive elements. Browser WebGPU is not part of it.
- **WinUI controls** are ported control by control; what remains for each, including the parts of `SwipeControl` not yet ported, is recorded in the [WinUI controls record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/winui-controls.md).
- **Hot reload** of XAML and Rust functions is a development engine; `rsx!` literal reload is a feature of `ferroui-view`.

## New since 0.6.0

The main branch adds, since 0.6.0:

- **Cross-platform UI automation, Appium/W3C WebDriver, native OS drivers & Golden visual testing.** `ferroui-automation` (with `ferroui-auto` CLI) provides a 100% W3C WebDriver 1/2 & Appium 2/3 HTTP server/client (all 28 error codes, 13 locators including pure-Rust XPath 1.0, W3C Cookies/Shadow DOM/Actions, 45 `mobile:*`/`ferroui:*` extensions), six real native OS automation drivers (macOS, Windows, Linux X11, Browser CDP, Android ADB, iOS Simulator), perceptual YIQ/AA/SSIM Golden visual regression testing with a 4-mode HTML Review Workbench, lossless APNG video recording, `.fauto` scripts, and 100%-coverage Lean 4 formal verification. See [UI automation & Appium]({{BASE}}/tools/automation/) and [Golden visual testing]({{BASE}}/tools/golden-testing/).
- **ProGPU rendering backend.** `ferroui-progpu` is on `main` (built from `third_party/ProGPU` with wgpu 30 / Dawn, WGSL shaders, integrated OpenType shaping and persistent glyph atlas, `use_progpu()`, ControlCatalog `--progpu` / `progpu-only`, and `BrowserRenderer::ProGpu` WebGPU support). See [ProGPU]({{BASE}}/rendering/progpu/).
- **Skia Graphite on Vulkan.** Opt-in `graphite-vulkan` feature of `ferroui-skia` draws with Graphite on Vulkan devices with Ganesh fallback (`FERROUI_SKIA_VULKAN=ganesh`) and deferred band recording.
- **Cooperative live resize.** Atomic synchronous commit-and-render and stale-size frame gating across macOS Metal (Skia, ProGPU, Quartz Metal, Vello Metal, IOSurface) and Windows Direct2D.
- **Vello device waits.** Non-blocking device polling so slow waits are not treated as lost GPU devices.
- **C ABI publishing, embedding, and eight language bindings.** `ferroui-capi` and `ferroui-osprey-native` are prepared for crates.io and per-target prebuilt archives (CMake & pkg-config), with host-driven loops (`ferro_app_init_hosted`, `ferro_app_pump`), embedded host views (`ferro_view_create`), a Flutter embedding sample (`samples/CApi/flutter`), opt-in runtime XAML loading (`ferro_markup_load`), and generated Python, Swift, and Zig bindings beside C++, Go, Dart, C#, and Osprey. See [the C ABI]({{BASE}}/interop/c-abi/) and [host-driven loop & embedding]({{BASE}}/interop/embedding/).
- **Brotli browser packaging and WebGL caveat control.** `scripts/build-browser.sh --brotli` (and `browser-brotli: true` in `.github/workflows/app.yml`) packages `.wasm.br` with streaming decode (`ferroui-browser-brotli`) and Cache Storage repeat-visit caching; `BrowserPlatformOptions::fail_if_major_performance_caveat` allows opting into software WebGL contexts.
- **Conditional XAML namespaces.** Built-in (`IsTypePresent`, `IsPropertyPresent`, `IsApiContractPresent` and their negations) and custom (`IXamlCondition`) conditional namespaces work in both the compiler and runtime loader.
- **`DataTemplateSelector` and `RichEditBox` lists.** `DataTemplateSelector` supports `ItemTemplateSelector`, `ContentTemplateSelector`, and `MenuItemTemplateSelector`; `RichEditBox` adds bulleted and numbered paragraph lists (`ListType`, `MarkerType`, list keyboard shortcuts).
- **Size rules and deduplication.** Hard rules for binary size and browser modules, checked in CI: no embedded file of 256 kB or more outside tests, and no crate in two versions in the browser catalog, the desktop facade, or a component, unless recorded with its reason; compact XML namespace tables and `ferroui-base` generic deduplication.
- **Inter font weights.** `ferroui-fonts-inter` has the feature `all-weights` (default), so an application that turns default features off leaves out Thin and Light; the feature `separate-assets` makes the faces files of a browser site instead of data in the module.
- **Typed Fluent themes of two libraries.** `ColorPickerFluentTheme` and `TreeDataGridFluentTheme` construct the Fluent styles of the color picker and the TreeDataGrid in code without registering a loader table.
- **FerroRibbon** makes `usvg` optional behind the feature `svg-icons`, and its browser build uses the browser's `Intl` instead of ICU.
- **FerroDock** works without the type tables of `ferroui-base`.

The changelog lists these under Unreleased.

## Continue

- [What's new in 0.6]({{BASE}}/releases/whats-new/)
- [Release history]({{BASE}}/releases/history/)
