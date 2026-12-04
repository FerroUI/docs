---
title: "iOS"
description: "Build, test in the simulator, and ship FerroUI applications on iOS 16+ with ferroui-ios, SingleViewApplicationLifetime, Metal, and Quartz Metal."
---

`ferroui-ios` hosts FerroUI on **iOS 16 and later** using UIKit, Metal, touch/gesture input, UIKit text input (IME/software keyboard), VoiceOver accessibility, and `SingleViewApplicationLifetime`. Share your views, components, and view models with desktop and web, and provide a thin iOS entry point.

## Prerequisites

- macOS with Xcode and the iOS SDK installed.
- Rust target for your simulator or device:

```sh
# Apple Silicon simulator
rustup target add aarch64-apple-ios-sim
# Physical iOS devices
rustup target add aarch64-apple-ios
```

## Start from the reference host

Use [`samples/ControlCatalog.iOS`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/ControlCatalog.iOS) or [`samples/SafeAreaDemo.iOS`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/SafeAreaDemo.iOS) as a template for your entry point and bundling scripts.

Run the workspace simulator smoke script from the repository root:

```sh
# Replace the argument with an installed simulator name or UDID.
scripts/ios/sim-catalog.sh 'YOUR_SIMULATOR_UDID' --pages Home,TextBox,ListBox
```

## Single-view hosting and renderers

iOS does not use desktop `Window` lifetimes. Instead, install your root view into `ISingleViewApplicationLifetime` (for declarative components, wrap the root component in `ComponentHost::with_view(|| rsx! { AppRoot {} })`).

Select your renderer through `ferroui-ios` Cargo features:

| Feature (`ferroui-ios`) | Renderer | Notes |
| --- | --- | --- |
| `skia` (default) | [Skia]({{BASE}}/rendering/skia/) | Metal (Graphite) with HarfBuzz shaping |
| `quartz-metal` | [Quartz]({{BASE}}/rendering/quartz/) | Direct Metal drawing with Core Text shaping and ImageIO; links neither Skia nor HarfBuzz |

```toml
[dependencies]
# Smaller iOS binary using Apple's native Quartz Metal + Core Text stack:
ferroui-ios = { version = "=0.6.0", default-features = false, features = ["quartz-metal"] }
```

## Mobile lifecycle, safe areas, and keyboard occlusion

- **Safe areas (`IInsetsManager`):** subscribe to `top_level.insets_manager()` to pad top-level content around the Dynamic Island, status bar, and home indicator. See [`samples/SafeAreaDemo`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/SafeAreaDemo).
- **Software keyboard (`IInputPane`):** wrap forms in a [`ScrollViewer`]({{BASE}}/controls/reference/scrollviewer/) and adjust bottom padding when the on-screen keyboard appears so focused [`TextBox`]({{BASE}}/controls/reference/textbox/) fields stay visible.
- **State persistence:** an iOS app can suspend, lose focus, or rotate at any time. Store user state in services or view models so a recreated view restores cleanly.
- **Device verification:** simulator runs do not validate provisioning/signing, physical Metal GPU memory limits, hardware camera/media capture, or physical VoiceOver gestures—always test on a real iPhone or iPad before shipping.

## Related guides

- [Android]({{BASE}}/platforms/android/), [Quartz]({{BASE}}/rendering/quartz/), and [Application model]({{BASE}}/concepts/application-model/)
- [Clipboard, drag-and-drop & system services]({{BASE}}/guides/clipboard-and-dnd/)
- [Video, camera & QR]({{BASE}}/catalog/media/) and [Keyboard & accessibility]({{BASE}}/accessibility/overview/)
