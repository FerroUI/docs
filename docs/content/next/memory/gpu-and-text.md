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
| Skia, Graphite on Metal and Vulkan | Uploaded on first draw into a VT-S3-FIFO cache keyed by image identity (single in-place mipmapped texture when mipmaps are requested); cold bitmaps drop materialized raster pixels once GPU-resident | Bounded by `SkiaOptions::max_gpu_resource_size_bytes` (default inactive VT-S3-FIFO cap: 32 MiB desktop, 16 MiB mobile, 12 MiB browser) via Graphite's resource cache limit, 180-frame idle expiry, weak-token drop retirement, and `MemoryTrimLevel` trimming |
| Skia, Ganesh on OpenGL, ANGLE, WebGL, and Vulkan | Uploaded on first draw (`Budgeted::Yes`) with VT-S3-FIFO upload tracking; standalone offscreen GPU targets flush on frame end and poll async GPU completion before purging unlocked textures | Bounded by `SkiaOptions::max_gpu_resource_size_bytes` (default inactive VT-S3-FIFO cap: 32 MiB desktop, 16 MiB mobile, 12 MiB browser), 180-frame idle expiry, explicit surface flush, and `MemoryTrimLevel` purging |
| Vello (Hybrid, GPU Compute, WebGL2, CPU) | Tiles `≤ 512 × 512` pack into adaptive `576 × 576` → `1088 × 1088` 2D ShelfAtlas pages with coalesced free-span reuse and 1 px extruded halos; larger bitmaps use dedicated textures; cold bitmaps pin GPU-resident entries without CPU decompression | Deterministic drop retirement ring, pin-safe VT-S3-FIFO inactive budgets (Hybrid: 32 MiB desktop / 16 MiB mobile / 12 MiB browser; GPU Compute: 16 / 8 / 6 MiB; WebGL2: 12 MiB), 180-render idle expiry, immediate empty atlas page destruction, and `MemoryTrimLevel` trimming |
| Direct2D | A GPU bitmap from the start | With the bitmap. The bitmap also keeps a CPU copy (the encoded file, or the written pixels) to rebuild itself after a device loss. `IDXGIDevice3::Trim()` and pool trimming run on `MemoryTrimLevel`. |
| Quartz | A Metal-backed surface from the start | With the bitmap. Released textures go to a reuse pool keyed by size (at most 64 MiB and 32 textures per size); native Metal pools and caches trim on `MemoryTrimLevel`. |
| ProGPU and ProGPU.Rust | Tiles `≤ 512 × 512` pack into adaptive `576 × 576` → `1088 × 1088` 2D ShelfAtlas pages with quantized shelf heights, coalesced free-span reuse, and 1 px extruded halos; cold bitmaps retain encoded bytes or background QOI | Deterministic drop retirement ring (`wgpuTextureDestroy`), VT-S3-FIFO inactive budgets (32 MiB desktop, 16 MiB mobile, 12 MiB browser), 180-frame idle expiry, immediate empty atlas page destruction, and `trim_memory(level)` |

On Skia, Vello, and ProGPU, a bitmap drawn from an encoded stream drops its uncompressed CPU pixels once GPU-resident (retaining compact encoded bytes, or lossless background-compacted QOI for raw pixel bitmaps `≥ 64 KiB`), so steady-state virtualized feeds avoid holding both full raw CPU and GPU copies simultaneously. Inactive GPU textures are retained within the VT-S3-FIFO budget so scrolling back to recently seen items hits VRAM without re-uploading, while fast forward flings are absorbed by the 25% Small queue without evicting hot thumbnails from the 75% Main queue.

The Skia budget (honored by both Ganesh and Graphite) can be overridden when the application is built:

```rust
use std::rc::Rc;

builder.with(Rc::new(ferroui_skia::SkiaOptions {
    max_gpu_resource_size_bytes: Some(64 * 1024 * 1024),
    ..Default::default()
}))
```

`None` uses the platform-tiered VT-S3-FIFO default (32 MiB desktop, 16 MiB mobile, 12 MiB browser). Vello and ProGPU automatically select desktop, mobile, or browser budgets as well.

## Memory pressure and trimming

FerroUI exposes a three-level `MemoryTrimLevel` policy (`Idle`, `Background`, `Critical`) through `Compositor::trim_memory(level)` and thread-safe `Compositor::request_memory_trim(level)`:

- **`Idle`**: retires dropped textures, frees expired scratch/offscreen buffers, and trims within steady-state budgets. The compositor automatically schedules one `Idle` trim when settling at rest after a disposal burst.
- **`Background`**: releases reusable texture/frame pools and trims half of cached GPU image textures (for example when an app hides or enters the background).
- **`Critical`**: aggressively purges all unlocked GPU caches, scratch targets, and native device pools (`IDXGIDevice3::Trim`, Skia `AllResources`, Vello/ProGPU full texture flush, Quartz Metal pool drain).

Platform backends wire OS memory-pressure and backgrounding signals automatically:

- **macOS**: `DISPATCH_SOURCE_TYPE_MEMORYPRESSURE` (`WARN` → `Background`, `CRITICAL` → `Critical`) and application hide (`Background`).
- **iOS**: `UIApplicationDidReceiveMemoryWarningNotification` (`Critical`) and entering background (`Background`).
- **Android**: `ComponentCallbacks2::onTrimMemory` levels mapped to `Idle`, `Background`, and `Critical`.
- **Windows**: minimize / suspend (`Background`) and low-memory `WM_COMPACTING` notifications (`Critical`).
- **Linux (X11 and Wayland)**: window minimize (`Background`).
- **Browser**: `document.visibilityState === "hidden"` (`Background`).

CPU-side resource caches subscribe automatically via `Compositor::register_memory_trim_callback`: `StandardWebResourceLoader` ([web resources]({{BASE}}/guides/web-resources/)), `WebFontCollection` ([web fonts]({{BASE}}/text/fonts/)), and `VirtualImagePipeline` ([virtual image loading]({{BASE}}/catalog/virtual-image/)) all hold weak callbacks and trim unused entries automatically alongside GPU caches without manual forwarding. Applications can also register their own trim callbacks with `Compositor::register_memory_trim_callback` (dropping the returned `Subscription` unregisters the callback).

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

- [`SkiaOptions`]({{BASE}}/api/ferroui-skia/struct-skiaoptions/) — the Skia Ganesh and Graphite GPU resource budget.
- [`MemoryTrimLevel`]({{BASE}}/api/ferroui-base/platform/enum-memorytrimlevel/) and [`Compositor`]({{BASE}}/api/ferroui-base/rendering/composition/struct-compositor/) — explicit and OS-triggered GPU memory trimming.
- [`FontManager`]({{BASE}}/api/ferroui-base/media/struct-fontmanager/) — font collections.
- [Skia]({{BASE}}/rendering/skia/), [Vello]({{BASE}}/rendering/vello/), [Quartz]({{BASE}}/rendering/quartz/), [Direct2D]({{BASE}}/rendering/direct2d/), and [ProGPU]({{BASE}}/rendering/progpu/) — the backends.
