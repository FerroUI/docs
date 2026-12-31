---
title: "ProGPU"
description: "The ProGPU WebGPU rendering backend on main: WGSL shaders, retained GPU scenes, integrated text shaping and glyph atlas, cooperative Metal live resize, and browser WebGPU."
---

`ferroui-progpu` is an opt-in GPU rendering backend built on the native C++ engine of [ProGPU](https://github.com/wieslawsoltes/ProGPU) (MIT). It renders FerroUI's drawing contracts with WebGPU and WGSL shaders, pairs them with ProGPU's own font catalog, Unicode shaping, and persistent glyph atlas, and is designed around a retained GPU scene model.

:::note[New since 0.6.0 · built from the repository]
`ferroui-progpu` is on the `main` branch (`0.7.0-preview.1`) and is not published to crates.io yet (`publish = false` until `progpu-native-sys` is published). Building it requires the `third_party/ProGPU` git submodule (`git submodule update --init third_party/ProGPU`), CMake, and a C++ compiler.
:::

## Architecture

- **WebGPU via `wgpu` 30 (static) or Dawn:** On native desktop targets, `progpu-native-sys` compiles the ProGPU engine (`progpu_native_dawn`) from `third_party/ProGPU` and links `FerroUI/wgpu-native` statically. The engine resolves all WebGPU procedures through a runtime dispatch table (`resolve_proc`), so the same archive can also adopt an existing Dawn device (such as WebScene).
- **Zero-copy Metal surfaces and cooperative live resize:** On macOS, `ferroui-progpu` adopts the platform's `MTLDevice` and command queue (`wgpuInstanceCreateDeviceFromMetal`), wraps each frame's `CAMetalLayer` drawable directly (`wgpuDeviceCreateTextureFromMetal`), and participates in cooperative Metal live resize without rubber-banding or stale-size frames.
- **Integrated text stack:** Calling `AppBuilder::use_progpu()` registers both the render interface (`ProGpuPlatformRenderInterface`) and ProGPU's own font manager (`ProGpuFontManager`) and OpenType text shaper (`ProGpuTextShaper`), rasterizing glyphs into a persistent GPU atlas across frames. Calling another text shaper after `use_progpu()` (such as `use_harfbuzz()`) overrides the shaper while keeping ProGPU rendering.
- **Browser WebGPU mode (plain and threaded worker):** `ferroui-browser` supports `BrowserRenderer::ProGpu` and `BrowserRenderingMode::WebGPU` behind its `progpu` feature, emitting flat 8-byte-aligned `PGPU` v1 binary command packets to `ProGpuWebGpuBridge` without linking `wgpu` or `emdawnwebgpu`. In `--threads` and `--both` browser builds, the ProGPU engine and `ProGpuWebGpuBridge` run directly inside the dedicated `RenderWorker` against the transferred `OffscreenCanvas` with zero main-thread proxying (`proxied = 0`), isolate `device_pipeline_store` per thread and bridge reset generation, drive incremental async pipeline prewarming from worker-safe `globalThis.setTimeout`, and propagate WebGPU device loss across threads.
- **Multithreading parity (`ProGpuPipelinedLayer` &amp; async bitmap decoding):** Both `ferroui-progpu` and `ferroui-progpu-rust` register `set_backend_bitmap_decoder` for off-UI-thread `Bitmap::decode_async`, and split heavy frames across parallel band workers via `ProGpuPipelinedLayer` while drawing light frames directly. See [multithreading across platforms]({{BASE}}/concepts/multithreading-platforms/).

## Enable ProGPU in an application

Depend on `ferroui-progpu` from a FerroUI checkout and call `use_progpu()` on your `AppBuilder`:

```rust
use ferroui_progpu::ProGpuApplicationExtensions;

AppBuilder::configure::<App>()
    .use_platform_detect()
    .use_progpu()
    .start_with_classic_desktop_lifetime(args);
```

## Try it in ControlCatalog and benchmarks

The desktop ControlCatalog can be built with ProGPU alongside Skia (Skia remains the default) or with ProGPU alone:

```sh
# Build with ProGPU alongside Skia and select ProGPU at launch
cargo run -p control-catalog-desktop --features progpu -- --progpu
# Equivalent environment variable or flag:
FERROUI_RENDERER=progpu cargo run -p control-catalog-desktop --features progpu

# Build ControlCatalog with ProGPU alone (no Skia or Vello)
cargo run -p control-catalog-desktop --no-default-features --features progpu-only
```

When multiple backends are compiled into ControlCatalog, the **Settings** page lets you switch between them.

To run the Gauntlet comparison benchmark on ProGPU:

```sh
cargo build --release -p gauntlet-benchmark --features progpu
FERROUI_RENDERER=progpu PERF_TIER=16 target/release/perf-compare-ferroui
```

## Diagnostics and performance counters

Set `FERROUI_PROGPU_PERF=<frames>` (for example `FERROUI_PROGPU_PERF=60`) to log per-window averages every `N` frames: scenes, commands, draw counts, family changes, submissions, stream and upload byte totals, and timings for `update_scene` and `render_scene` (broken down by preflight, resource upload, encode, and flush). When unset, the instrumentation costs a single flag load per frame.

To compare ProGPU text rendering pixel-for-pixel against Skia on macOS:

```sh
cargo run -p ferroui-progpu --features text-quality-example --example progpu_text_quality -- ./out
```

## Current coverage and open work

- **Implemented on macOS (Metal):** shapes, paths, fills and strokes with dashes, solid and gradient brushes, transforms, clips, opacity, compositing layers and blend modes, analytic drop shadows, `draw_color`, persistent glyph atlas and OpenType text shaping, PNG/JPEG/GIF/BMP bitmaps with deterministic drop retirement (`wgpuTextureDestroy`) and byte-budgeted LRU GPU texture caching (128 MiB desktop, 64 MiB mobile/browser) plus `MemoryTrimLevel` trimming, brush opacity masks, blur/drop-shadow group effects, color matrix/convolution/multiply/lighting (up to 8 lights)/luminance-mask/shader layer effects, cooperative live resize, and worker-thread prewarm.
- **In progress:** full retained GPU spans and incremental delta updates, Windows Direct3D 12 and Linux Vulkan window surfaces, tile-brush opacity masks, acrylic backdrop, ICO image decoding, and LCD subpixel text.

See the [ProGPU backend design record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/progpu-backend.md) in the FerroUI repository for detailed architecture, measurements, and step-by-step progress.

## Startup & pipeline caching

Both `ferroui-progpu` (C++) and `ferroui-progpu-rust` (pure Rust) share full startup optimization parity:

- **Lazy pipeline compilation:** unused solid-box, stroke, text-clip, general text (`Text.wgsl`), and analytic vector (`Vector.wgsl`) pipelines are compiled on demand rather than during Frame-1 initialization.
- **Persistent per-app pipeline records (`PGPR`) & Metal PSO archives:** observed pipeline keys are persisted asynchronously after Frames 2 and 16 to the per-app cache directory (`~/Library/Caches/<exe>/progpu/` on macOS, `%LOCALAPPDATA%/<exe>/progpu/` on Windows, `$XDG_CACHE_HOME/<exe>/progpu/` on Linux) alongside Apple `MTLBinaryArchive` PSO caches (`metal-pso/`), enabling worker-thread prewarming on warm launches. Unit tests remain hermetic unless `FERROUI_PROGPU_PIPELINE_CACHE` or `FERROUI_SHADER_CACHE_DIR` is set.
- **Fast default fonts & lazy ASCII shaping:** common OS default font families are resolved directly without an eager full-disk `FontCatalog` scan, and per-face ASCII glyph tables populate lazily via `cmap`.
- **Environment controls:** set `FERROUI_SHADER_CACHE=0` or `FERROUI_PROGPU_PIPELINE_CACHE=off` to measure cold pipeline builds, or `FERROUI_SHADER_CACHE_DIR=<dir>` to relocate caches. See [Measure performance & size]({{BASE}}/performance/measure/#startup-optimization-across-platforms-and-rendering-backends).

## Public APIs

- [Choose a renderer]({{BASE}}/rendering/overview/) — compare Skia, Vello, ProGPU, Quartz, and Direct2D.
- [`BrowserRenderer`]({{BASE}}/api/ferroui-browser/enum-browserrenderer/) and [`BrowserRenderingMode`]({{BASE}}/api/ferroui-browser/enum-browserrenderingmode/) — `BrowserRenderer::ProGpu` and `BrowserRenderingMode::WebGPU`.
- [Rendering and the compositor]({{BASE}}/concepts/compositor/).
