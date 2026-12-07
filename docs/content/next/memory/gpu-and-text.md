---
title: "GPU memory and text caches"
description: "How the compositor releases render resources, what each backend caches on the GPU and how it evicts, layer caches and render targets, resize and device loss, glyph and layout caches, fonts, and web fonts."
---

Rendering memory is owned by the render thread and the rendering backend, not by application code. The application decides what is drawn; the compositor and the backend decide how long the GPU copies of it are kept, within fixed budgets. This page describes those rules so that memory measurements can be read correctly. None of the caches below keeps a control, a `Bitmap`, or a font alive; they hold GPU copies and derived data only.

## From the UI thread to the render thread

Each visual records its drawing, and the compositor sends the recorded drawings to the render thread in batches; see [rendering and the compositor]({{BASE}}/concepts/compositor/). A recorded drawing holds counted references to what it draws: bitmaps, glyph runs, geometries, effects, and 3D scene snapshots. These references are shared between the UI thread's copy and the render thread's copy, and the resource is released when both have let go.

When a visual leaves the tree, its composition objects are not freed at once: the compositor queues them (`Compositor::dispose_on_next_batch`) and the render thread releases them when it applies the next batch, after the last frame that could use them. An object id is reused only after that batch is committed. A removed image therefore stays in memory for at most one more frame.

## Bitmaps and textures per backend

| Backend | How a bitmap reaches the GPU | When the GPU copy is released |
| --- | --- | --- |
| Skia, Graphite on Metal | A raster image, uploaded on its first draw into a cache keyed by image identity | When nothing else holds the image: the cache is swept at every flush for 60 flushes after an upload, then every 60 flushes. Every 120 flushes Graphite frees resources unused for 15 seconds. |
| Skia, Ganesh on OpenGL, ANGLE, WebGL, and Vulkan | A raster image that Skia uploads on its first draw | Skia's resource cache, bounded by `SkiaOptions::max_gpu_resource_size_bytes` (128 MiB by default) |
| Vello | Pixels uploaded on their first draw into a cache keyed by the pixel data | Kept for 16 renders after its last draw; then kept while the cache fits 128 MiB and it was drawn in the last 3600 renders, the least recently drawn released first |
| Direct2D | A GPU bitmap from the start | With the bitmap. The bitmap also keeps a CPU copy (the encoded file, or the written pixels) to rebuild itself after a device loss. |
| Quartz | A Metal-backed surface from the start | With the bitmap. Released textures go to a reuse pool keyed by size: at most 64 MiB and 32 textures per size, nothing over 64 MiB; the pool is emptied when it would exceed its limit. |
| ProGPU | Pixels in memory, copied into the scene | Inside the engine; `ProGpuDevice::trim_memory` releases retained scene snapshots |

So on Skia and Vello an image on screen costs its decoded pixels in memory plus a texture on the GPU, and a texture can outlive its image for a bounded time after it was last drawn. That retention is deliberate: an image that scrolls out of view and back is not uploaded again.

The Skia budget for Ganesh is set when the application is built:

```rust
use std::rc::Rc;

builder.with(Rc::new(ferroui_skia::SkiaOptions {
    max_gpu_resource_size_bytes: Some(64 * 1024 * 1024),
    ..Default::default()
}))
```

`None` uses Skia's own default. Graphite does not use this setting, and Vello's budget is fixed.

## Layer caches and offscreen targets

- **`BitmapCache`** (a visual's `CacheMode`) renders the visual into one offscreen layer and draws the layer. The layer is created at the visual's pixel size (limited to the backend's largest offscreen target), recreated when the size, the ClearType setting, or the graphics context changes, and released when the cache mode changes, the visual's root changes, or the visual is disposed. Use it for content that is expensive to draw and rarely changes; every cached visual costs a texture of its size.
- **Effects** render their input into intermediate textures. Vello keeps an effect's textures while the effect image is alive and releases them at the next frame after it is dropped. Direct2D keeps a pool of drawing frames (offscreen surfaces) for reuse: at most 16 frames and 64 MiB, the oldest released first, emptied on device loss.
- **`RenderTargetBitmap`** is a raster bitmap with Skia and ProGPU and a GPU bitmap with Direct2D and Quartz. It is a bitmap like any other and is released with its last owner.

## Windows, resize, and device loss

- **Resize.** A window's render layer is recreated when its pixel size changes; the swap chain reuses or recreates its images by size and releases pending images when it is disposed.
- **Close.** Closing a window disposes its render target and layer. When the compositor ends, its last render job releases every target's resources with the right graphics context current, then drops the targets and the context.
- **Device loss.** When a backend or its graphics context reports a lost device (`PlatformGraphicsContextLostError`), `PlatformRenderInterfaceContextManager` disposes and recreates them, and the next frame redraws everything. Direct2D rebuilds each bitmap from its CPU copy, Vello replaces a lost device, Skia Graphite reports a failed recording as a lost context, and media players suspend their GPU frames until the device is back. Applications do not have to recreate their bitmaps.

## Process memory at rest

Buffers that grow during a burst of work, such as showing or closing a large screen, are shrunk when the burst is over, and FerroUI then asks the system allocator to return its free pages to the system (`malloc_zone_pressure_relief` on Apple platforms, `malloc_trim` with the GNU C library). Resident memory therefore falls back after a large view closes. `FERROUI_RELEASE_FREE_PAGES=0` turns the last step off, which is useful to compare measurements.

## Text

| Cache | Owner | Bound |
| --- | --- | --- |
| Text layouts (`TextLayoutCache`) | The font manager | Layouts in use are shared and never dropped; of the idle ones, the 4096 used last are kept, within a limit on their total text |
| Glyph typefaces | Each font collection | One per typeface used; replaced when a collection is replaced or removed |
| Glyph ink bounds (Skia) | Each typeface | 8 sizes × 16 pages × 256 glyphs, least recently used out |
| Glyph strikes and atlases (Skia) | Skia | Skia's own budgets; each pipelined band has its own atlas |
| Glyph outlines (Vello) | Per glyph run | 256 entries, 128 KiB of paths |
| Glyph atlas (Direct2D) | The device | 64 pages of 256 × 256, least recently used out; cleared on device loss |
| Glyph atlas (Quartz) | The device | 16 MiB; cleared entirely when exceeded |

A `TextBlock` that is dropped lets go of its layout; the layout goes into the idle set and is dropped when newer idle layouts push it out.

### Fonts

- Font collections are registered with `FontManager::add_font_collection`. Adding a collection with an existing key replaces and disposes the old one; `remove_font_collection` disposes it. Both make the font manager resolve typefaces again.
- Fonts embedded in the application binary live for the life of the program; system fonts are owned by the platform.
- **Web fonts.** `WebFontCollection` keeps up to 128 MiB of decoded fonts by default (`set_memory_budget` changes it). Over the budget, the least recently used face that nothing else holds is released and fetched again when it is next needed. Downloaded bytes are kept only while the font is decoded. Before decoding, `WebFontLimits` rejects files over 32 MiB encoded or 64 MiB decoded, or with more than 128 tables. See [fonts and web fonts]({{BASE}}/text/fonts/).

## Public APIs

- [`SkiaOptions`]({{BASE}}/api/ferroui-skia/struct-skiaoptions/) — the Ganesh resource budget.
- [`FontManager`]({{BASE}}/api/ferroui-base/media/struct-fontmanager/) — font collections.
- [Skia]({{BASE}}/rendering/skia/), [Vello]({{BASE}}/rendering/vello/), [Quartz]({{BASE}}/rendering/quartz/), [Direct2D]({{BASE}}/rendering/direct2d/), and [ProGPU]({{BASE}}/rendering/progpu/) — the backends.
