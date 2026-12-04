---
title: "Status and support"
description: "What this version covers: the release, the renderers, the platforms and how each was verified, the parts built from the repository, and what is new on the development branch."
---

This page records the state of FerroUI for this documentation version in one place: what is released, which parts are opt-in or in development, and how each platform was verified. The other pages describe features as they work and link here for their status.

## Releases

- **0.6.0**, which this documentation describes, was published on 2026-12-01 as 138 crates on crates.io, from framework commit [`{{COMMIT}}`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}). Within 0.6 the public API is kept; 0.7.0 may change it.
- **next** documents the main branch, the development toward 0.7.0. Choose it in the version picker.

Every FerroUI crate of an application names the same version. See [versions & migration]({{BASE}}/releases/versions/) and the [release policy]({{BASE}}/releases/policy/).

## Renderers

| Renderer | State | Notes |
| --- | --- | --- |
| Skia | Default and reference | Graphite on Metal; Ganesh on OpenGL, ANGLE, WebGL, and Vulkan; software. Every other renderer is measured against it. |
| Vello | Opt-in, experimental | CPU, hybrid, and GPU modes on the desktop; hybrid (WebGL2) and CPU in the browser. An application built with it links no Skia. Some WebGL2 routes (page transitions, application shader effects, frames on 3D meshes, the 3D GL executor) are compiled and tested in CI but have not yet run in a browser. |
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

These parts are in the FerroUI repository and are not published to crates.io in 0.6.0. Use them from a checkout of the `v0.6.0` tag.

| Part | Location |
| --- | --- |
| [The C ABI]({{BASE}}/interop/c-abi/) (`ferroui-capi`) and its generated bindings | `src/FerroUI.CApi`, samples in `samples/CApi` |
| [The docking library]({{BASE}}/catalog/dock/) (`ferrodock-*`) | `src/Dock`, sample in `samples/Dock` |
| [The ribbon library]({{BASE}}/catalog/ribbon/) (FerroRibbon) | `components/FerroRibbon`, a workspace of its own |
| [The on-screen keyboard]({{BASE}}/catalog/keyboard/) (FerroBoard) | `components/FerroBoard` |

## Areas with a narrower scope

- **Portable media** (video, camera, QR) is an initial implementation: shared frame leases with Apple and browser providers, while other native providers and release checks are open. See the [media guide]({{BASE}}/catalog/media/).
- **3D** covers the steps the 3D plan records as done: `Viewport3D` and the Media3D model on the GPU in the Skia and Vello backends, hit testing, and interactive elements. Browser WebGPU is not part of it.
- **WinUI controls** are ported control by control; what remains for each, including the parts of `SwipeControl` not yet ported, is recorded in the [WinUI controls record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/winui-controls.md).
- **Hot reload** of XAML and Rust functions is a development engine; `rsx!` literal reload is a feature of `ferroui-view`.

## Continue

- [What's new in 0.6]({{BASE}}/releases/whats-new/)
- [Release history]({{BASE}}/releases/history/)
