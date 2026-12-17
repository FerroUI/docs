---
title: "Virtual image loading"
description: "Memory-bounded, virtualization-aware asynchronous image loading for FerroUI: VirtualImage, attached loaders, bounded LRU memory and disk caches, priority limiters, and prefetching."
---

`ferroui-controls-virtual-image` provides a memory-bounded, virtualization-aware asynchronous image loading pipeline and control set designed for long scrolling lists, grids, and catalogs. It is an opt-in crate so applications that only display static local bitmaps pay zero extra code size or TLS overhead.

## What it provides

- **`VirtualImage`**: a viewport-gated image control with preload margin, automatic offscreen handle release, scroll debouncing, DPI-aware quantized decode sizing, automatic higher-resolution upgrade on bounds growth, placeholder and fallback display, and rounded corner clipping.
- **`VirtualImageLoader` and `VirtualImageBrushLoader`**: attached properties that add debounced async loading, decode-size targeting, and deterministic visual-tree handle release to standard `Image` controls and `ImageBrush` values.
- **`VirtualImagePipeline` and `VirtualImagePipelineBuilder`**: an extensible loading pipeline combining priority-ordered source providers (`data:` URIs, FerroUI assets, local files, optional HTTP/HTTPS or Browser `fetch()`), streaming SHA-256 disk byte caching (`DiskByteCache`), priority-preempted fetch and decode concurrency limiters (`PriorityLimiter`), magic-byte format probing (`ImageFormatProbe`), extensible format decoders (`RasterImageDecoder`, optional vector `SvgImageDecoder`), and a byte-budgeted O(1) LRU memory store (`MemoryImageStore`) with deterministic RAII `ImageHandle` leases.
- **`ImagePrefetcher`**: low-priority background prefetching that warms caches ahead of the viewport without pinning active handles.

## Pay-for-use features

By default, `ferroui-controls-virtual-image` enables only inline `data:` URIs, FerroUI assets, local files, and raster decoding through FerroUI's active rendering backend. Optional capabilities are strictly opt-in:

| Feature | Capability | Notes |
| --- | --- | --- |
| `http` | `HttpSourceProvider` (`https:` by default, opt-in `http:`) on desktop and mobile | Uses `ureq` with configurable timeout, redirect cap, max payload size, and custom headers |
| `browser` | `BrowserFetchSourceProvider` on WebAssembly | Uses browser `fetch()` with `AbortController` cancellation and streaming byte-size enforcement |
| `svg` | `SvgImageDecoder` via `ferroui-svg` | Decodes SVG documents under `SvgLimits` into sharp, resolution-independent `DrawingImage` values |

## Configure the pipeline

Register types and configure the UI-thread default pipeline at startup with `AppBuilderVirtualImageExtensions::use_virtual_image_pipeline`:

```rust
use ferroui_controls::AppBuilder;
use ferroui_controls_virtual_image::{
    AppBuilderVirtualImageExtensions, DiskByteCacheOptions, MemoryCacheOptions,
};
use std::time::Duration;

AppBuilder::configure::<App>()
    .use_platform_detect()
    .use_virtual_image_pipeline(|builder| {
        builder
            .use_memory_cache(MemoryCacheOptions {
                max_memory_bytes: Some(64 * 1024 * 1024),
                max_entries: Some(256),
                sliding_expiration: Some(Duration::from_secs(300)),
                absolute_expiration: None,
            })
            .use_disk_cache(DiskByteCacheOptions::new(cache_dir))
            .with_concurrency(6, 4)
    })
    .start_with_classic_desktop_lifetime(args);
```

When using `http` or `svg`, chain `.use_http(HttpImageOptions::default())` or `.use_svg(SvgLimits::default())` on the builder. For scenarios where decoded images should drop immediately once no control displays them, call `.disable_memory_cache()` (which installs `NoOpMemoryStore`).

## `VirtualImage` in virtualized lists

Use `VirtualImage` inside a `ListBox`, `ListView`, `ItemsRepeater`, or `TreeDataGrid` item template. Each item view model stores only a lightweight URI or path string rather than a decoded `Bitmap`:

```xml
<UserControl xmlns="https://github.com/ferroui"
             xmlns:vi="clr-namespace:FerroUI.Controls.VirtualImage;assembly=FerroUI.Controls.VirtualImage">
  <vi:VirtualImage Source="{Binding ThumbnailUrl}"
                   Width="180"
                   Height="180"
                   Stretch="UniformToFill"
                   CornerRadius="8"
                   LoadOnlyWhenInViewport="True"
                   ViewportPreloadMargin="120"
                   ReleaseWhenOffscreen="True"
                   AutoDecodeSize="True"
                   DebounceDelayMs="35" />
</UserControl>
```

How `VirtualImage` keeps memory bounded during rapid scrolling:

1. **Viewport gating:** `VirtualImage` subscribes to `EffectiveViewportChanged`. Items outside the viewport inflated by `ViewportPreloadMargin` stay in `ImageLoadState::DeferredOffscreen` without starting network or decode work.
2. **Scroll debouncing:** rapid source swaps (container recycling) cancel earlier pending loads via a monotonic `RequestGenerationGate`; only the stabilized source enters the pipeline, and any stale async completion drops its `ImageHandle` immediately.
3. **Quantized DPI-aware downsampling:** with `AutoDecodeSize="True"` (the default), `DecodeSizeCalculator` multiplies layout size by `TopLevel::render_scaling()` and rounds up to a multiple of `DecodeSizeStep` (32 px by default) so minor layout jitter does not churn cache keys. `RasterImageDecoder` probes PNG, JPEG, WebP, GIF, and BMP header dimensions to choose the tighter axis (`decode_to_width` vs `decode_to_height`) and never upscales images smaller than the target box. If the control grows beyond its decoded dimensions, it automatically reloads at the larger size.
4. **Priority preemption:** strictly visible controls load at `ImageLoadPriority::High`, preload-margin controls at `Normal`, and `ImagePrefetcher` requests at `Low`.
5. **Deterministic release:** leaving the preload margin with `ReleaseWhenOffscreen="True"`, hiding the control (`IsVisible="False"`), detaching from the logical or visual tree, or calling `dispose()` cancels in-flight work and drops the leased `ImageHandle` deterministically.

## Attached loaders for `Image` and `ImageBrush`

When you want to keep an existing `Image` control or `ImageBrush`, use the attached properties on `VirtualImageLoader` and `VirtualImageBrushLoader`:

```xml
<Image Width="96" Height="96"
       vi:VirtualImageLoader.Source="{Binding AvatarUrl}"
       vi:VirtualImageLoader.AutoDecodeSize="True"
       vi:VirtualImageLoader.DebounceDelayMs="25" />
```

```rust
use ferroui_base::media::ImageBrush;
use ferroui_controls_virtual_image::VirtualImageBrushLoader;

let brush = ImageBrush::new();
VirtualImageBrushLoader::set_decode_width(&brush, Some(512));
VirtualImageBrushLoader::set_source(&brush, Some(url));
// Later, when the brush owner is released:
VirtualImageBrushLoader::release(&brush);
```

`VirtualImageLoader` automatically cancels in-flight loads, clears `Image.Source`, and releases its leased `ImageHandle` when the `Image` detaches from the visual tree.

## Cache semantics and memory pressure

- **Active-handle lease protection:** every loaded image is returned inside an RAII `ImageHandle`. Even if LRU eviction, `trim_memory`, `clear_memory`, or `dispose` removes an entry from `MemoryImageStore`'s strong cache, any live `ImageHandle` keeps the image valid until the control drops the handle; once the last handle drops, the decoded pixels and GPU texture release deterministically.
- **Oversized-item bypass:** an image whose estimated decoded size exceeds `MemoryCacheOptions::max_memory_bytes` bypasses the strong cache instead of evicting the working set, and is freed as soon as its active handles drop.
- **In-flight coalescing and shared cancellation:** concurrent requests for the same `(source, decode_width, decode_height)` share one fetch and decode. Canceling one waiter detaches only that waiter; the shared operation cancels only when the last waiter cancels.
- **Memory trim integration:** every `VirtualImagePipeline` automatically subscribes weakly to `Compositor::register_memory_trim_callback` (`Idle` purges expired entries and sweeps dead attached-loader states whose `Image` or `ImageBrush` owners were dropped, `Background` trims 50% LRU, `Critical` clears all unleased strong entries). You can also trigger trims manually with `VirtualImagePipeline::trim_default_for_level(level)`.
- **Universal web resources integration:** `WebResourceSourceProvider` (order `900`, enabled by default) automatically delegates to an explicitly registered `WebResourceLoader` from [`ferroui-resources-web`]({{BASE}}/guides/web-resources/), sharing HTTP connection pooling, authentication headers, URL allowlists, browser `fetch()`, and disk caching with the rest of your application. When `ferroui-controls-virtual-image`'s standalone `http` feature is used directly, `HttpSourceProvider` reuses a shared pooled `ureq::Agent`.

## Prefetching upcoming items

Use `ImagePrefetcher` to warm the cache ahead of the scroll position without pinning active leases:

```rust
use ferroui_controls_virtual_image::{ImagePrefetcher, VirtualImagePipeline};

let prefetcher = ImagePrefetcher::new(VirtualImagePipeline::default_pipeline());
prefetcher.prefetch_range(upcoming_urls, Some(256), Some(256));
```

## Custom source providers and format decoders

Register custom `IImageSourceProvider` (for example, authenticated APIs, encrypted archives, or database blobs) and `IImageFormatDecoder` implementations on `VirtualImagePipelineBuilder`. Providers execute in ascending `order()` (`data:` = 50, assets = 100, files = 200, universal `WebResourceSourceProvider` = 900, standalone HTTP/Browser = 1000); decoders resolve in descending `priority()` (SVG = 200, raster = 0) against an `ImageFormatProbe` containing leading header bytes, MIME content type, file extension, and optional `FormatHint`.

## Public APIs

- [`ferroui-controls-virtual-image`]({{BASE}}/api/ferroui-controls-virtual-image/) — full Rust API reference.
- [Images and bitmaps]({{BASE}}/memory/images/) — image ownership, GPU texture lifecycles, and decoding guidance.
- [Lists and navigation]({{BASE}}/memory/lists-and-navigation/) — container virtualization and recycle pool bounds.
- [GPU memory and text caches]({{BASE}}/memory/gpu-and-text/) — backend GPU budgets and `MemoryTrimLevel`.
