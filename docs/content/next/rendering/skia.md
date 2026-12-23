---
title: "Skia"
description: "The default renderer: Skia Graphite on Metal and Ganesh on OpenGL, ANGLE, WebGL, and Vulkan, with HarfBuzz text, platform text rendering, and fast first frames."
---

Skia is FerroUI's default renderer and its reference: the render tests, the 3D comparison scenes, and the measurements of the other backends are checked against its output. `ferroui-skia` draws with Skia's two GPU architectures and its software rasterizer, and HarfBuzz (`ferroui-harfbuzz`) shapes the text.

## Where it draws

| Surface | Skia backend |
| --- | --- |
| macOS and iOS windows | Graphite on Metal |
| Windows | Ganesh on ANGLE (Direct3D), on WGL, or on Vulkan |
| Linux | Ganesh on GLX or EGL, or on Vulkan |
| Android | Ganesh on EGL or Vulkan |
| Browser | Ganesh on WebGL 2 |
| Bitmaps, headless, software windows | The raster backend |

Vulkan is the `vulkan` feature of `ferroui-skia` (and of `ferroui-android`); on Windows it builds Skia from source. On macOS, an OpenGL build of Skia is available with `--cfg ferro_skia_apple_ganesh`.

:::note[New since 0.6.0 · Graphite on Vulkan]
Enabling the `graphite-vulkan` feature of `ferroui-skia` (off by default) draws on Vulkan devices with Skia Graphite while keeping Ganesh as a fallback (set `FERROUI_SKIA_VULKAN=ganesh` to force Ganesh in the same build for comparison). Pipelined frame bands record into deferred recordings inserted with per-band target clips (`BandInsert::with_shared_target`). No prebuilt Skia binary combines Graphite with Vulkan, so `graphite-vulkan` compiles Skia from source. External image imports and ahead-of-time Metal pipeline precompilation do not apply to Graphite Vulkan yet.
:::

## Building with Skia

The first build of a target downloads a prebuilt Skia binary for it, or builds Skia from source where no prebuilt binary matches. HarfBuzz is built from source with the C++ compiler. Allow time for the first build; later builds reuse both.

### Graphite Metal ownership fix on macOS

The published `skia-bindings` 0.153.3 binary leaks shader functions and descriptors for Metal pipelines made under Graphite. The FerroUI repository includes a patched copy (`external/rust-skia-bindings`) that fixes the leak on macOS. Applications using FerroUI as a submodule pick it up automatically via `sync-workspace.py`; applications built from crates.io can unpack the release's `skia-bindings-0.153.3-ferroui-<version>.tar.gz` archive and point `[patch.crates-io]` to it. Call `ferroui_skia::graphite_metal_ownership_fixed()` at run time (or in a test) to check whether the fix is active (`Some(true)` on a patched macOS build, `Some(false)` without it, `None` when not using Graphite on Metal).

## Text

Glyphs are drawn with the platform's text rendering settings: ClearType contrast and gamma on Windows, greyscale antialiasing on high-density displays, and color emoji. Variable fonts are drawn at their instance and at the optical size of their text size. Each Skia typeface caches glyph ink bounds per size so pipelined recording threads avoid contending on Skia's global strike-cache lock.

## Effects, 3D, and media frames

Shader effects run as SkSL runtime effects on every Skia surface: the program is compiled once per device and checked against its parameters, and the content of the visual stays a GPU texture. 3D scenes draw with the shared 3D shader on Metal, OpenGL, and Vulkan. On Linux with Vulkan, setting `FERROUI_VULKAN_DMA_BUF=1` enables zero-copy DMA-BUF import (including NV12 frames through Ganesh's YUVA pipeline) in 2D and on 3D meshes. See [effects and materials]({{BASE}}/theming/effects/) and [3D]({{BASE}}/catalog/3d/).

## Fast first frames

A GPU pipeline must be compiled before it draws for the first time. FerroUI compiles pipelines on a thread pool as soon as the platform starts, requesting them from a record of the pipelines the framework draws with, and ships ahead-of-time compiled Metal shader libraries with `ferroui-skia` (77 libraries for Apple silicon), so the first start on macOS does not wait for the shader compiler. In 0.6.0 this took the first paint of a sampled first start from 814 ms to 137 ms.

Applications can also precompile libraries for their own screens:

1. Run your application with `FERROUI_METAL_LIBRARY_RECORD=<folder>` to record the Metal shader texts it compiles.
2. Build a table from the recorded folder with `scripts/perf/metal-libraries.py`.
3. Register the table at startup with `ferroui_skia::register_metal_libraries`.

Set `FERROUI_METAL_LIBRARIES=off` to bypass precompiled libraries while diagnosing shader behavior.

## Frames

The Skia backend skips the parts of a frame that did not change, records pipelined bands of a frame on worker threads, and adapts the number of bands automatically when `SkiaOptions::frame_pipelining_bands` is left at its default (adding bands under heavy frames up to the machine's performance core count minus the UI and render threads, and returning them when frames become light again). On Vulkan it keeps up to two frames in flight without waiting for the GPU every frame.

## SVG export and Skia export helpers

`ferroui-skia-svg` layers deterministic SVG and SVGZ export, technical inspection views, and opt-in UI semantic metadata directly onto `ferroui-skia`'s drawing contracts. To support lossless picture capture and safe resource auditing without silent GPU readbacks, `ferroui-skia` exposes:

- `PictureRenderTarget::create_export_drawing_context` and `create_export_drawing_context_with_bounds` to record Skia pictures including `ISkiaApiLeaseFeature` native canvas commands, with weak-reference lease lifetime hardening so retained features cannot outlive their drawing context.
- `GlyphRunImpl::has_vector_outlines()` to distinguish outline-capable glyph runs (including empty-ink whitespace glyphs across CoreText, DirectWrite, and FreeType) from color or bitmap emoji runs.
- `is_bitmap_cpu_readable()` to verify CPU pixel readability before export or native layer blitting so GPU-only textures fail closed instead of triggering hidden readbacks.

See the [SVG export guide]({{BASE}}/rendering/svg-export/) for recording APIs, fidelity policies, compositor capture, and UI semantics.

## Public APIs

- [`ferroui-skia`]({{BASE}}/api/ferroui-skia/) — `SkiaApplicationExtensions::use_skia` and the backend's options.
- [`ferroui-skia-svg`]({{BASE}}/api/ferroui-skia-svg/) — Skia-based SVG/SVGZ export, inspection views, and UI semantics.
- [Choose a renderer]({{BASE}}/rendering/overview/).
- The [text rendering record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/text-rendering.md), the [GPU rendering record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/gpu-rendering.md), and the [SVG backend record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/svg-backend.md).
