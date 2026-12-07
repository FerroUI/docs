---
title: "Vello"
description: "Render with Vello instead of Skia: the CPU, hybrid, and GPU modes, desktop and browser builds without Skia, and what to check before shipping."
---

`ferroui-vello` renders with the renderers of the Vello project: a CPU renderer, a hybrid renderer that prepares on the CPU and rasterizes on the GPU, and a GPU compute renderer. An application built with Vello links no Skia, on the desktop and in the browser. Vello is an alternative to the default Skia renderer; its state for this version is on the [status page]({{BASE}}/overview/status/#renderers).

## The three modes

| Mode | Renderer | Needs | Feature |
| --- | --- | --- | --- |
| CPU | `vello_cpu` | Nothing | `vello` |
| Hybrid | `vello_gpu` | wgpu without compute shaders, or WebGL2 in the browser | `vello-hybrid` |
| GPU | `vello` | wgpu with compute shaders: Metal, Vulkan, or Direct3D 12 | `vello-gpu` |

`VelloOptions::rendering_modes` sets the order in which the modes are tried; the default is hybrid, then GPU, then CPU, among the modes the build includes. A window is drawn in the first mode its device supports. Bitmaps, render targets in memory, and the headless platform draw in the CPU mode, which is deterministic and needs no device.

:::note[New since 0.6.0]
On GPU targets, Vello polls device waits without blocking the thread, treats slow waits safely without mistaking them for lost devices, and participates in cooperative Metal live resize on macOS.
:::

## Desktop applications without Skia

Select a Vello feature instead of Skia. With the declarative API:

```toml
[dependencies]
ferroui-view = { version = "=0.6.0", features = ["vello-gpu"] }
```

With the desktop crate:

```toml
[dependencies]
ferroui-desktop = { version = "=0.6.0", default-features = false, features = ["vello-gpu"] }
```

`use_platform_detect` (and `launch` in `ferroui-view`) then installs Vello with HarfBuzz. `ferroui-view` also exposes `desktop-platform` (desktop entry points without a default renderer) alongside `vello`, `vello-hybrid`, and `vello-gpu`, so declarative applications can switch renderers cleanly. The FerroUI samples build either way, for example `cargo run -p hello-world-hooks --no-default-features --features vello-gpu`.

## Browser applications without Skia

In the browser, Vello draws in the hybrid mode on WebGL2 with `vello_gpu`'s own WebGL renderer, or in the CPU mode into a 2D canvas. Build a module without Skia with the `browser-vello` feature of the facade, or with `ferroui-browser` and its `vello` feature:

```toml
[dependencies]
ferroui-browser = { version = "=0.6.0", default-features = false, features = ["vello"] }
```

A module built with both renderers chooses at start with `BrowserPlatformOptions::renderer` (`BrowserRenderer::Skia` or `BrowserRenderer::Vello`). The media browser crates have the same `skia` and `vello` features. The GPU mode needs WebGPU, which the Emscripten target does not offer, so a browser build uses the hybrid and CPU modes.

On WebGL2, Vello draws on the GPU what a user interface needs beyond paths: color matrix layers, lighting (including scenes with more than 8 lights on the device), blend modes and other two-source pixel operations, matrix convolution, luminance masks, shader effects, box shadows, 3D scenes, video and camera frames, and page transitions (`DissolveTransitionEffect`, `MaskTransitionEffect`). For example, a lit scene with 12 lights takes 3.2 ms a frame in WebGL2 in headless Chrome against 135.6 ms in the CPU mode (and 13.1 ms on Vello GPU on Apple M1 against 237.9 ms on the CPU), and the `shadow_scene` box-shadow benchmark draws in a median 5.4 ms on WebGL2 against 17.2 ms on the CPU.

## Text, fonts, effects, and zero-copy media

Text is shaped by HarfBuzz, as with Skia, and glyph metrics come from the base library's font tables, so layout is the same under either renderer. On the desktop, fonts come from the system through `fontique`; in the browser there are no system fonts, and the application registers its fonts, as it does with Skia.

Custom shader effects provide WGSL for Vello beside SkSL for Skia. For WebGL2, generate GLSL ES 3.0 stages in your build script with `ferroui_build::write_shader_effect_stages` and attach them via `ShaderEffectDescription::with_glsl`, so the browser module carries no runtime shader translator. See [effects and materials]({{BASE}}/theming/effects/#write-your-own-effect).

On desktop platforms, optional opt-in zero-copy media import routes feed hardware video and camera frames directly into Vello's GPU device without CPU readback:

- **Linux (Vulkan DMA-BUF):** enable with `FERROUI_MEDIA_DMA_BUF=1` and `FERROUI_VELLO_DMA_BUF_IMPORT=1` (supports NV12 two-plane frames converted with BT.709 on the GPU).
- **Windows (Direct3D 12 NT handles):** enable with `FERROUI_MEDIA_NT_HANDLE=1` and `FERROUI_VELLO_NT_HANDLE_IMPORT=1`.

## Before you ship with Vello

Compare the pictures and frame times of your heaviest screens with Skia on your target platforms. The [Vello backend record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/vello-backend.md) lists what each mode draws, the measured differences from Skia, and the open work, and the [Vello performance record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/vello-performance.md) has the frame time comparisons.

## Public APIs

- [`ferroui-vello`]({{BASE}}/api/ferroui-vello/) — `VelloApplicationExtensions::use_vello`, `VelloOptions`, `VelloRenderingMode`.
- [`BrowserPlatformOptions`]({{BASE}}/api/ferroui-browser/struct-browserplatformoptions/) — the browser renderer.
- [Choose a renderer]({{BASE}}/rendering/overview/).

## Startup & large-scene resilience

- **Fast-path font resolution & Metal PSO caching:** `ferroui-vello` resolves common OS default font families directly before falling back to a full `fontique` system disk scan, bypasses `wgpu-hal`'s Metal ICB startup probe, skips unused OpenGL window creation when GPU initialization succeeds, and installs `ferroui-metal` persistent PSO archive hooks.
- **Automatic GPU overflow chunking:** scenes whose path/draw/segment counts exceed `vello_encoding`'s fixed GPU bump-allocator limits (such as high-tier `patchwork` benchmarks) are automatically split into `overflow_chunks` and composited sequentially on the GPU via a scratch texture, preventing blank-frame bailouts while keeping zero overhead on normal frames. See [Measure performance & size]({{BASE}}/performance/measure/#startup-optimization-across-platforms-and-rendering-backends).
