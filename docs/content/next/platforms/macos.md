---
title: "macOS"
description: "Build, configure, and ship FerroUI applications on macOS with AppKit, Metal, Skia Graphite, Quartz Metal, NativeMenu, and VoiceOver."
---

`ferroui-native` hosts FerroUI on macOS through AppKit and Metal (with OpenGL/CGL and software fallbacks). It provides native windows, sheets, clipboard, drag and drop, `NativeMenu` integration with the macOS menu bar, VoiceOver accessibility, and `NSOpenPanel`/`NSSavePanel` storage providers.

## Prerequisites

- macOS 13 or later (Apple Silicon or Intel) with Xcode Command Line Tools (`xcode-select --install`).
- `ninja` (`brew install ninja`) if building Skia Graphite Metal from source on macOS.

## Rendering modes and backends

`use_platform_detect()` automatically selects `ferroui-native` on macOS:

| Backend | Feature (`ferroui-desktop`) | Graphics API | Notes |
| --- | --- | --- | --- |
| [Skia]({{BASE}}/rendering/skia/) (default) | `skia` | Metal (Graphite) | Default reference renderer; passes `RUSTFLAGS="--cfg ferro_skia_apple_ganesh"` to opt into Ganesh Metal/OpenGL |
| [Quartz]({{BASE}}/rendering/quartz/) | `quartz-metal` or `quartz` | Metal or Core Graphics | Apple native drawing, Core Text shaping, and ImageIO decoding with smaller binaries |
| [Vello]({{BASE}}/rendering/vello/) | `vello-gpu`, `vello-hybrid`, `vello` | Metal (via wgpu) or CPU | Links no Skia |
| [ProGPU]({{BASE}}/rendering/progpu/) | repository feature (see guide) | Metal (via ProGPU) | WebGPU/WGSL engine in active development on `main` |

:::note[New since 0.6.0]
On `main`, macOS Metal presentation participates in cooperative live window resize across Skia, ProGPU, Quartz Metal, Vello Metal, and IOSurface surfaces so interactive resizing stays smooth and artifact-free.
:::

## Platform options and features

Configure macOS-specific behavior through `MacOSPlatformOptions` on `AppBuilder`:

- **Menu bar & chrome:** attach a `NativeMenu` to the `Application` or `Window` to populate the standard macOS top menu bar with keyboard shortcuts (`⌘Q`, `⌘C`, `⌘V`, custom actions).
- **Optional `ferroui-native` features** (off by default to keep minimal apps small; turned on automatically by `ferroui-edit` / `FerroRibbon`):
  - `text-editor` — exposes Objective-C text range accessibility methods for VoiceOver in rich text and code editors.
  - `chromium-clipboard-map` — supports Chromium custom pasteboard formats and pasteboard change detection.
  - `platform-wheel-delta` — attaches AppKit wheel axes (`PlatformWheelDelta::MacOS`) to pointer wheel events.

## Accessibility and input

`ferroui-native` bridges FerroUI's `AutomationPeer` tree to NSAccessibility so VoiceOver, Full Keyboard Access, and macOS dictation work natively. Trackpad pinch/scroll inertia, IME composition (CJK/dead keys), and high-DPI Retina scaling (`BackingScaleFactor`) are handled automatically.

## Packaging a `.app` bundle

Build with the release or `dist` profile, wrap the executable in a standard `MyApp.app/Contents/{MacOS,Resources,Info.plist}` bundle, sign with `codesign --deep --options runtime`, and notarize with `xcrun notarytool` for distribution outside the Mac App Store.

## Related guides

- [Desktop overview]({{BASE}}/platforms/desktop/), [Quartz]({{BASE}}/rendering/quartz/), and [Skia]({{BASE}}/rendering/skia/)
- [Clipboard, drag-and-drop & system services]({{BASE}}/guides/clipboard-and-dnd/)
- [Binary size]({{BASE}}/performance/size/) and [Build profiles]({{BASE}}/performance/build-profiles/)
