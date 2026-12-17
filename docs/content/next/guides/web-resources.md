---
title: "Web resources and async assets"
description: "Load remote and local images, SVGs, fonts, icons, Markdown images, Lottie animations, PDFs, and arbitrary bytes asynchronously across desktop, mobile, and WebAssembly through FerroUI's shared web resource contract."
---

FerroUI provides a universal, fully asynchronous web resource contract in `ferroui-base` paired with an opt-in, pay-for-use transport crate `ferroui-resources-web`. One configuration on `AppBuilder` enables safe, cached, cancellable async loading across every asset consumer — `Image`, `ImageBrush`, `LoadedImageSurface`, `SvgDocument` / `{SvgImage}`, `BitmapIcon`, `MarkdownTextBlock`, `LottieVisualSource`, `PdfView`, `WebFontCollection`, and `VirtualImagePipeline` — without adding TLS or networking overhead to applications that do not opt in.

## Architecture and pay-for-use split

FerroUI splits web resource loading into two layers, following the same pay-for-use design as `ferroui-fonts-web`:

| Layer | Crate | What it contains | Heavy dependencies |
| --- | --- | --- | --- |
| Universal contract & local providers | `ferroui-base::platform::web_resources` | `IWebResourceLoader`, `IWebResourceProvider`, `WebResourceLoader`, `StandardWebResourceLoader`, `WebResourceRequest`, `WebResourcePayload`, `WebResourceLease`, `WebResourcePolicy`, `WebResourceCache`, `DataUriResourceProvider`, `EmbeddedAssetResourceProvider`, `LocalFileResourceProvider`, `AssetLoader::open_async` / `load_bytes_async`, `AsyncBitmapImage` | None |
| Cross-platform network transports & disk cache | `ferroui-resources-web` | `HttpWebResourceProvider` (`http`), `BrowserWebResourceProvider` (`browser`), `DiskWebResourceCache` / `DiskCachedResourceProvider` (`disk-cache`), `WebResourcesBuilder`, `AppBuilderExtension::with_web_resources` | Strictly opt-in via features |

Nothing in the core framework crates or `HelloWorld` samples links `ferroui-resources-web`. Applications that only load embedded `ferres:` assets, `data:` URIs, or local `file:` paths pay zero TLS, HTTP, or JS-bridge cost.

## Quick start

Add `ferroui-resources-web` with the transport features for your target platforms:

```toml
[dependencies]
ferroui-resources-web = { version = "=0.7.0-preview.1", features = ["http", "disk-cache"] }

# For WebAssembly browser targets, enable the `browser` feature instead of `http`:
[target.'cfg(target_family = "wasm")'.dependencies]
ferroui-resources-web = { version = "=0.7.0-preview.1", features = ["browser"] }
```

Configure the universal loader once on `AppBuilder` at startup:

```rust
use ferroui_controls::AppBuilder;
use ferroui_resources_web::{
    AppBuilderExtension, DiskCacheOptions, HttpResourceOptions,
};
use std::time::Duration;

AppBuilder::configure::<App>()
    .use_platform_detect()
    .with_web_resources(|web| {
        web.with_max_cache_bytes(64 * 1024 * 1024)
            .with_default_timeout(Duration::from_secs(20))
            .with_header("User-Agent", "MyFerroApp/1.0")
            .with_http(HttpResourceOptions::default())
            .with_disk_cache(DiskCacheOptions::new(cache_dir));
    })
    .start_with_classic_desktop_lifetime(args);
```

On WebAssembly builds, call `.with_browser(BrowserFetchOptions::default())` (or `.with_default_network()`, which installs `HttpWebResourceProvider` on desktop/mobile and `BrowserWebResourceProvider` on WebAssembly automatically).

## Platform transports

| Platform | Feature | Transport implementation | Cancellation & limits |
| --- | --- | --- | --- |
| macOS, Windows, Linux, iOS, Android | `http` | `HttpWebResourceProvider` using a bounded background worker pool and shared pooled `ureq::Agent` | Chunked cooperative `CancellationToken` checks, HTTPS-only by default, redirect cap (default `5`), timeout (default `30s`), streaming `max_size` cap (default `32 MiB`), optional `UrlValidator` allowlist, agent connection pool flush on `MemoryTrimLevel::Critical` |
| Browser / WebAssembly | `browser` | `BrowserWebResourceProvider` calling `fetch()` via `#[wasm_bindgen]` | `AbortController` wired to `CancellationToken` and timeout, configurable `ResourceCredentials` (`Omit`, `SameOrigin`, `Include`), custom request headers, `ETag` / `Last-Modified` / `Cache-Control` extraction, streaming reader enforcing `max_size` |
| Native persistent cache | `disk-cache` | `DiskWebResourceCache` + `DiskCachedResourceProvider` | Pure-Rust SHA-256 content keys (zero extra crates), lazy LRU index, atomic temp-file writes, `FWR1` metadata framing, `MemoryTrimLevel` quota trimming |

## Universal contracts and custom providers

The contracts in `ferroui_base::platform::web_resources` (re-exported from `ferroui_base::platform`) are user-accessible so applications can extend or replace loading cleanly:

- **`WebResourceLoader`**: static UI-thread facade backed by `FerroLocator` (mirroring `AssetLoader`). Supports `load`, `load_uri`, `load_bytes`, `try_get_cached`, `can_load`, `register_provider`, `invalidate`, `trim_memory`, `clear_cache`, and `stats`.
- **`AssetLoader::open_async` and `AssetLoader::load_bytes_async`**: non-breaking async companions to `AssetLoader::open` that route through `WebResourceLoader`, returning a zero-copy `AssetStream` over the leased `Arc<[u8]>` or the RAII `WebResourceLease` directly.
- **`IWebResourceProvider`**: implement this trait to add custom URI schemes, authenticated API endpoints, encrypted archives, or local SQLite/blob caches. Providers run in ascending `order()`:
  - `50` — `DataUriResourceProvider` (`data:`)
  - `100` — `EmbeddedAssetResourceProvider` (`ferres:`, `resm:`)
  - `200` — `LocalFileResourceProvider` (`file:`, read off the UI thread on native targets)
  - `500` — `HttpWebResourceProvider` / `BrowserWebResourceProvider` (`https:`, opt-in `http:`)
- **`IWebResourceLoader`**: implement and install with `WebResourceLoader::set_current` when you want complete control over caching, coalescing, or policy.

```rust
use ferroui_base::platform::{
    IWebResourceProvider, WebResourceError, WebResourceFuture, WebResourcePayload,
    WebResourceRequest,
};
use ferroui_system::threading::CancellationToken;
use std::sync::Arc;

struct SignedCdnProvider {
    token: Arc<str>,
}

impl IWebResourceProvider for SignedCdnProvider {
    fn order(&self) -> i32 {
        300
    }

    fn can_handle(&self, request: &WebResourceRequest) -> bool {
        request.raw_uri().starts_with("cdn://")
    }

    fn fetch(
        &self,
        request: &WebResourceRequest,
        cancellation_token: &CancellationToken,
    ) -> WebResourceFuture<Result<Option<WebResourcePayload>, WebResourceError>> {
        let uri = request.resolved_uri_string();
        let token = self.token.clone();
        let ct = cancellation_token.clone();
        Box::pin(async move {
            if ct.is_cancelled() {
                return Err(WebResourceError::Canceled);
            }
            let bytes = fetch_signed_asset(&uri, &token).await?;
            Ok(Some(WebResourcePayload::new(
                bytes,
                uri,
                Some("image/webp".into()),
                true,
            )))
        })
    }
}
```

Register your provider via `web.with_provider(Rc::new(SignedCdnProvider { ... }))` inside `.with_web_resources(...)` or at runtime with `WebResourceLoader::register_provider(...)`.

## Images and asset consumers

Once `.with_web_resources(...)` registers a loader, every image and asset consumer across FerroUI uses the same async pipeline automatically:

| Consumer | Crate | Sync / Local path | Async web resource path |
| --- | --- | --- | --- |
| `AsyncBitmapImage` | `ferroui-base` | Works for `data:`, `ferres:`, `file:` | Implements `IImage`, `IImageBrushSource`, `IAffectsRender`, `subscribe_load`, `wait`, `cancel`, `reload`, and `dispose`; drops its `WebResourceLease` immediately after decoding |
| `<Image Source="..."/>` & `<ImageBrush Source="..."/>` | `ferroui-controls`, `ferroui-markup-xaml` | Fast sync decode for local `file:` and embedded `ferres:`/`resm:` | `BitmapTypeConverter` returns `Rc<AsyncBitmapImage>` for `data:` or any URI handled by an explicitly registered `WebResourceLoader`; `Image` re-measures and invalidates automatically on completion and fires `ImageOpened` / `ImageFailed` |
| `LoadedImageSurface` | `ferroui-base` | `start_load_from_uri` for embedded assets | `LoadedImageSurface::start_load_from_uri_async` fetches via `WebResourceLoader` and notifies `load_completed` |
| `AsyncSvgImage`, `SvgDocument`, `{SvgImage}` | `ferroui-svg` | `SvgDocument::parse` / embedded assets | `SvgDocument::load_async` and `AsyncSvgImage::from_uri`; `{SvgImage https://...}` resolves asynchronously when an `IWebResourceLoader` is registered (`file:` remains blocked) |
| `BitmapIcon` | `ferroui-controls-icons` | Sync for embedded assets and local files | Async via `WebResourceLoader` for `data:` and web URIs; cancels on `UriSource` change, detach, or `Drop` |
| `MarkdownTextBlock` | `ferroui-controls-markdown` | Sync for `ferres:` assets | Default resolver loads `data:` and registered web URIs via `AsyncBitmapImage` when no custom resolver overrides it |
| `LottieVisualSource` | `ferroui-animated-visuals` | `set_uri_source` for embedded assets & `file:` | `set_uri_source_async`, `set_request_async`, and `create_from_uri_async` via `WebResourceLoader` |
| `PdfView` | `ferroui-controls-pdf` | Local files (`file://` and file paths) | Async via `WebResourceLoader` for remote/custom URIs; cancels pending loads on source change, detach, or `Drop` |
| `WebFontCollection` | `ferroui-fonts-web` | Local `file:` and `data:` | `DefaultFontFaceFetcher` delegates non-local schemes to `WebResourceLoader::try_current()` (or use `WebResourceFontFetcher` directly), sharing HTTP pooling, disk cache, and headers |
| `VirtualImagePipeline` | `ferroui-controls-virtual-image` | Built-in `data:`, `ferres:`, `file:` | `WebResourceSourceProvider` (order `900`, enabled by default) automatically delegates to `WebResourceLoader::try_current()`, adding viewport gating, DPI decode sizing, and decoded `Bitmap` LRU caching on top |

### Loading an image asynchronously in code

```rust
use ferroui_base::media::imaging::{AsyncBitmapImage, AsyncImageOptions};
use ferroui_base::media::IImage;
use ferroui_base::utilities::UriRef;
use ferroui_controls::Image;
use std::rc::Rc;

let uri = UriRef::parse("https://cdn.example.com/photos/hero.jpg")?;
let options = AsyncImageOptions {
    decode_width: Some(640),
    ..Default::default()
};
let async_image = AsyncBitmapImage::from_uri_with_options(uri, None, options);
image_control.set_source(Some(async_image as Rc<dyn IImage>));
```

For long scrolling lists or grids with hundreds or thousands of images, prefer [`VirtualImage`]({{BASE}}/catalog/virtual-image/) from `ferroui-controls-virtual-image`, which adds viewport gating (`LoadOnlyWhenInViewport`), scroll debouncing, offscreen handle release, and decoded bitmap LRU caching on top of the same `WebResourceLoader`.

## Security by default

Untrusted XAML, SVG, and Markdown documents cannot trigger arbitrary network or filesystem access:

- **Explicit opt-in for remote XAML/SVG/Markdown:** `BitmapTypeConverter`, `{SvgImage}`, and `MarkdownTextBlock`'s default resolver check `WebResourceLoader::try_current()` and only start remote fetches if the application explicitly registered a loader that accepts the URI.
- **HTTPS-only default:** `HttpResourceOptions` and `WebResourcePolicy` reject plaintext `http://` unless `allow_insecure_http` is explicitly set to `true`.
- **Host allowlists:** set `HttpResourceOptions::url_validator` or `BrowserFetchOptions::url_validator` to restrict outbound requests to approved origins or domains (`WebResourceError::Forbidden` on rejection).
- **Streaming byte caps:** every provider enforces `max_size` (`32 MiB` by default) while streaming so oversized responses fail fast with `WebResourceError::SizeLimitExceeded` without buffering unbounded memory.

## Deterministic disposal, cancellation, and memory pressure

Every layer of the web resource system is built so unused bytes, decoded bitmaps, and network handles are reclaimed deterministically:

- **RAII `WebResourceLease`:** `WebResourceLoader::load` returns a `WebResourceLease` holding an `Arc<[u8]>`. Active leases stay valid even if cache eviction or a `MemoryTrimLevel::Critical` trim detaches the cache entry; as soon as the caller drops the lease (for example right after `AsyncBitmapImage` decodes the pixels), the raw encoded bytes are freed if no cache entry retains them.
- **Drop cancellation:** dropping `AsyncBitmapImage`, `AsyncSvgImage`, `BitmapIcon`, `PdfView`, or detaching them from the visual tree cancels their `CancellationToken` immediately and advances their generation counter so stale async completions are dropped rather than committed.
- **Ref-counted in-flight coalescing:** concurrent requests for the same normalized cache key (without custom headers or `ResourceCacheMode::NoStore`) share a single upstream provider fetch. Canceling one caller detaches only that waiter; the shared upstream fetch cancels if and only if the last active waiter cancels.
- **Platform-tiered memory budgets:** `StandardWebResourceLoader` bounds its O(1) LRU raw-byte cache automatically by platform (`64 MiB` on desktop, `32 MiB` on mobile, `24 MiB` in browser WebAssembly) and bypasses the cache for single payloads exceeding the budget.
- **Automatic `Compositor` memory-pressure trimming:** `StandardWebResourceLoader`, `WebFontCollection`, and `VirtualImagePipeline` subscribe weakly to `Compositor::register_memory_trim_callback`. When the OS or application triggers `Compositor::request_memory_trim(level)`:
  - `MemoryTrimLevel::Idle` evicts expired entries and sweeps dead attached-loader states.
  - `MemoryTrimLevel::Background` trims memory caches to 50% of budget and trims half of disk cache quotas.
  - `MemoryTrimLevel::Critical` purges all unleased cache entries, flushes pooled HTTP connections, and clears unused decoded web fonts and image caches.

## Public APIs

- [`ferroui-base::platform::web_resources`]({{BASE}}/api/ferroui-base/platform/web_resources/) — `IWebResourceLoader`, `IWebResourceProvider`, `WebResourceLoader`, `StandardWebResourceLoader`, `WebResourceRequest`, `WebResourcePayload`, `WebResourceLease`, `WebResourcePolicy`.
- [`AsyncBitmapImage`]({{BASE}}/api/ferroui-base/media/imaging/struct-asyncbitmapimage/) — asynchronous `IImage` and `IImageBrushSource`.
- [`ferroui-resources-web`]({{BASE}}/api/ferroui-resources-web/) — `HttpWebResourceProvider`, `DiskWebResourceCache`, `WebResourcesBuilder`, `AppBuilderExtension::with_web_resources`.
- [Images and bitmaps]({{BASE}}/memory/images/) — ownership, GPU texture budgets, and decoding guidance.
- [Virtual image loading]({{BASE}}/catalog/virtual-image/) — viewport-gated async image loading for long lists.
- [Fonts and web fonts]({{BASE}}/text/fonts/) — `@font-face`, WOFF2, and unified web resource fetching.
- [GPU memory and text caches]({{BASE}}/memory/gpu-and-text/) — `MemoryTrimLevel` and `Compositor` trim hooks.
