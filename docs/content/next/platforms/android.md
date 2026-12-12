---
title: "Android"
description: "Build, test in the emulator, and package FerroUI applications on Android with ferroui-android, NDK 28, EGL/Vulkan, and SingleViewApplicationLifetime."
---

`ferroui-android` hosts FerroUI on Android with `NativeActivity`, EGL or Vulkan GPU rendering, touch/stylus input, Android IME soft-keyboard integration, TalkBack accessibility, and `SingleViewApplicationLifetime`. Share your controls, components, and view models across platforms and supply an Android host crate.

## Prerequisites

- Android SDK and **NDK `28.2.13676358`** (`$ANDROID_HOME` / `$ANDROID_NDK_HOME`).
- Rust Android target(s):

```sh
rustup target add aarch64-linux-android
# Optional for x86_64 emulators:
rustup target add x86_64-linux-android
```

In the FerroUI repository, `scripts/android/env.sh` exports the `CC_`, `CXX_`, `AR_`, and `CARGO_TARGET_` variables pointing to the NDK toolchain.

## Start from the reference host

Use [`samples/ControlCatalog.Android`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/ControlCatalog.Android) or [`samples/SafeAreaDemo.Android`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/SafeAreaDemo.Android) as a starting point. The repository's packaging scripts can build and install APKs directly without requiring a separate Gradle application project:

```sh
scripts/android/emu-catalog.sh --build --pages 'Home;TextBox;ListBox'
```

## Rendering modes

`ferroui-android` tries rendering modes in order:

| Mode | Feature | Notes |
| --- | --- | --- |
| EGL (OpenGL ES) | Default | Broadest compatibility across physical Android devices and emulators |
| Vulkan | `vulkan` | Hardware Vulkan GPU rendering via Skia |
| Software | Always available | Fallback when no hardware GPU context is available |

## Android lifecycle, back navigation, and insets

- **Surface recreation:** Android destroys and recreates the native `ANativeWindow` surface across backgrounding, screen locks, and configuration changes. Keep durable state in view models or services rather than inside transient control instances.
- **Single-view hosting:** install your root view or `ComponentHost::with_view(...)` on `ISingleViewApplicationLifetime` rather than creating desktop `Window` instances.
- **Safe areas & IME:** read `top_level.insets_manager()` (`IInsetsManager`) and `top_level.input_pane()` (`IInputPane`) to avoid status bars, display cutouts, gesture navigation bars, and the soft keyboard.
- **Back button:** wire hardware/gesture Back events into your in-app navigation stack so pressing Back pops pages before exiting the activity.
- **Media & QR:** Android camera, video, and QR scanning are provided by `ferroui-media-android`, `ferroui-media-camera-android`, `ferroui-media-video-android`, and `ferroui-media-qr-android`.

## Startup code layout (LLD symbol ordering and BOLT)

Android native libraries (`lib*.so`) load via `dlopen` on devices using 4 KB or 16 KB page sizes (`-Wl,-z,max-page-size=16384`). Because ~86 % of framework functions are unexecuted during startup, packing startup-executed symbols contiguously at the front of `.text` reduces cold-start page faults and resident `.text` memory:

```sh
# 1. Generate a two-tier unprefixed ELF symbol order file from PGO profiles
python3 FerroUI/scripts/perf/gen_order_file.py \
  --binary target/aarch64-linux-android/release/libmy_app_android.so \
  --startup-profdata target/pgo/startup.profdata \
  --full-profdata target/pgo/full.profdata \
  --format elf \
  --out target/pgo/android-startup.order

# 2. Relink with ld.lld symbol ordering
RUSTFLAGS="-C link-arg=-Wl,--symbol-ordering-file=$(pwd)/target/pgo/android-startup.order"

# 3. Verify 16 KB page consolidation (or print the llvm-bolt command with --bolt-cmd)
python3 FerroUI/scripts/perf/gen_order_file.py \
  --measure-span target/aarch64-linux-android/release/libmy_app_android.so \
  target/pgo/android-startup.order --page-size 16384
```

For post-link basic-block and function layout optimization on Android arm64, link with `-C link-arg=-Wl,--emit-relocs`, collect an on-device `simpleperf` / `perf2bolt` `.fdata` profile, and run the command printed by `scripts/perf/gen_order_file.py --bolt-cmd`. See [Build profiles]({{BASE}}/performance/build-profiles/#profile-guided-compilation-and-startup-code-layout-dist-pgo).

## Related guides

- [iOS]({{BASE}}/platforms/ios/), [Application model]({{BASE}}/concepts/application-model/), and [Navigation]({{BASE}}/guides/navigation/)
- [Video, camera & QR]({{BASE}}/catalog/media/) and [On-screen keyboard (FerroBoard)]({{BASE}}/catalog/keyboard/)
- [Clipboard, drag-and-drop & system services]({{BASE}}/guides/clipboard-and-dnd/)
