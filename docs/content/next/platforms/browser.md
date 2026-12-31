---
title: "Run FerroUI in the browser"
description: "Build a WebAssembly host, serve its assets, and check real input and accessibility."
sidebar:
  order: 4
---

The browser platform hosts a FerroUI view in a page and renders through WebGL 2 or a 2D canvas. It uses the `wasm32-unknown-emscripten` target; this is not interchangeable with a generic `wasm32-unknown-unknown` build.

## Build the catalog

```sh
scripts/browser/setup.sh
source .tools/env.sh
scripts/build-browser.sh control-catalog-browser
node scripts/browser/serve.mjs target/browser/control-catalog-browser
```

The setup script pins Emscripten, Rust, and wasm-bindgen together. The build script compiles the browser platform's JavaScript, links the module, and assembles the host page and assets. Serve the output over HTTP; opening an HTML file directly does not reproduce browser module loading.

## Choose the renderer

A browser module renders with Skia by default. To build a module that links no Skia, use Vello: the `browser-vello` feature of the `ferroui` facade, or `ferroui-browser` with its default features off and its `vello` feature:

```toml
[dependencies]
ferroui-browser = { version = "=0.6.0", default-features = false, features = ["vello"] }
```

`ferroui-browser` needs one of its `skia`, `vello`, or `progpu` features. When default features are off, for example through a workspace dependency declared with `default-features = false`, name one explicitly. The media browser crates (`ferroui-media-browser`, `ferroui-media-video-browser`, `ferroui-media-camera-browser`) have the same `skia` and `vello` features. In a page, Vello draws effects, lighting, shadows, 3D scenes, and video frames on the GPU through WebGL2. From the FerroUI repository, `scripts/build-browser.sh --no-default-features` builds a module with Vello alone. See [Vello]({{BASE}}/rendering/vello/#browser-applications-without-skia).

:::note[New since 0.6.0 · ProGPU WebGPU and WebGL caveat option]
- **ProGPU WebGPU (`progpu` feature):** `BrowserRenderer::ProGpu` and `BrowserRenderingMode::WebGPU` render via a binary JS-WebGPU bridge without linking `wgpu` or `emdawnwebgpu`; see [ProGPU]({{BASE}}/rendering/progpu/).
- **Software WebGL fallback:** `BrowserPlatformOptions::fail_if_major_performance_caveat` defaults to `true` (skipping software WebGL contexts in favor of `Software2D`). Set it to `false` when your application requires WebGL (for custom shaders or 3D content) even on devices where the browser flags a performance caveat.
:::

## Host a view

The host creates the generated module, attaches it to `FerroExports`, then invokes the application's exported entry point. The application starts a single-view browser lifetime in a named host element. Include fonts explicitly because the renderer cannot assume desktop system-font discovery.

The view of that lifetime is a control, written in XAML or in declarative Rust. A component becomes a control with `ComponentHost::with_view(|| rsx! { App {} })`, which the lifetime can show like any other content; `launch` itself is the desktop entry point. The controls a component creates are the same in the browser as on the desktop.

## Fonts

A browser has no system fonts that the renderer can read. Register the fonts the application uses: an embedded collection such as the Inter family (`with_inter_font`), files the host page provides, or [web fonts]({{BASE}}/text/fonts/#web-fonts) loaded with `@font-face`. Include fonts for every script the application shows.

## Web resources and async assets

To load remote images, SVGs, fonts, Markdown images, Lottie animations, PDFs, or arbitrary files asynchronously in the browser, enable the `browser` feature of [`ferroui-resources-web`]({{BASE}}/guides/web-resources/) and call `.with_web_resources(|w| { w.with_default_network(); })` on `AppBuilder`. `BrowserWebResourceProvider` uses `fetch()` with `AbortController` cancellation wired to `CancellationToken`, configurable CORS credentials (`ResourceCredentials`), request headers, and streaming `max_size` enforcement, while `StandardWebResourceLoader` automatically caps its browser raw-byte LRU cache at 24 MiB and trims when `document.visibilityState` becomes `"hidden"`.

## Threads

The default build runs on the page's main thread and does not require Cross-Origin Isolation. To render off the main thread so composition animations and GPU presentation stay responsive while UI-thread work runs, build with threads:

- **Single threaded site (`scripts/build-browser.sh <app> --threads`):** compiles with Emscripten pthreads and `SharedArrayBuffer`, running the server compositor and GPU backend (Skia WebGL2, ProGPU WebGPU via `PGPU` binary bridge, or Vello) inside a dedicated `RenderWorker` owning a transferred `OffscreenCanvas` while keeping DOM events, IME, and layout on the main thread.
- **Dual-module site (`scripts/build-browser.sh <app> --both`):** packages both plain and threaded modules and uses `ferroui-loader.js` to detect shared memory, `Atomics`, `OffscreenCanvas` transfer, and worker `requestAnimationFrame` before downloading only the chosen module (never both).
- **Cross-Origin Isolation on static hosts:** `SharedArrayBuffer` requires `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. On hosts that cannot set custom response headers (such as GitHub Pages), `ferroui-loader.js` registers `./ferroui-sw.js?coi=1`, waits until that exact `?coi=1` service worker reaches `activated`, and reloads once; platform startup preserves `?coi=1` so later visits are never downgraded out of isolation. Cached brotli `.wasm` responses include `Cross-Origin-Resource-Policy: cross-origin`.
- **Diagnostic query switches:** pass `?Threads=false` or `?Threads=true` on `--both` sites to force plain or threaded mode, or `?RenderThread=false` to keep a threaded module rendering on the main thread. Inspect `globalThis.ferrouiModule` in DevTools to see the selected mode and reason.

Documentation examples use the non-threaded mode to avoid reloading the documentation shell. See [multithreading across platforms]({{BASE}}/concepts/multithreading-platforms/#browser-multithreading-deep-dive) for the full worker and isolation architecture.

## Size, startup, and Brotli packaging

See [binary size]({{BASE}}/performance/size/#browser-modules) for the browser profile and the settings that make a module smaller. Load the runtime only when a visitor needs it. Share modules between examples, keep optional assets out of the initial module, and measure compressed transfer size and startup separately. Browser graphics modules are substantial; a tiny HTML host does not imply a tiny download.

:::note[New since 0.6.0 · Brotli packaging for gzip-only static hosts]
Static hosts such as GitHub Pages serve `.wasm` files with gzip only. Packaging with `scripts/build-browser.sh <pkg> --brotli` (or setting `browser-brotli: true` in FerroUI's reusable `.github/workflows/app.yml`) compresses each module as `<module>.wasm.br` (brotli quality 11 by default; configurable with `--brotli-quality 1..11` and `--keep-raw-wasm`):

- **Smaller wire transfer:** On ControlCatalog, brotli cuts transfer size from 15.79 MB (gzip -9) to 10.16 MB, bringing first frame 0.55–4 s earlier on 10–200 Mbit/s links.
- **Streaming decode:** `ferroui-loader.js` streams `.wasm.br` directly into `WebAssembly.instantiateStreaming`, using the browser's built-in brotli `DecompressionStream` where available and falling back to the compact `ferroui-browser-brotli` WASM decoder (90 kB gzipped). Pages that import the module script directly wrap the factory with `withSiteModule`.
- **Fast repeat visits:** Decoded modules are cached in Cache Storage (`ferroui-modules`) keyed by the content hash in `<meta name="ferroui-wasm-encoding">`, so repeat visits compile locally without re-downloading or re-decoding.
- **When to leave it off:** On CDNs that negotiate `Content-Encoding: br` natively (such as Cloudflare Pages or Netlify), serve the plain `.wasm` without `--brotli`.
:::

## Limitations

Native windows, operating-system materials, unrestricted file access, and some platform integrations cannot be demonstrated faithfully in a browser. Use the native sample for those features. Test Firefox and WebKit explicitly instead of extrapolating from Chromium results.

## Verify a deployed page

After the catalog opens, type in a text field, select an item, resize the viewport, and refresh the page. Check that fonts and the WASM module load from the deployed base path, not just the development server's root. A missing asset request is a hosting/path problem; a working canvas with missing semantic controls is an accessibility configuration problem.

Use the [browser catalog host](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/ControlCatalog.Browser) for the entry point and assets. If your application uses bookmarks or URL navigation, wire that explicitly; see [navigation]({{BASE}}/guides/navigation/#browser-considerations). `BrowserNavigationHistory` connects the browser's Back and Forward buttons to the routes of your application.

## Public APIs and controls

- [`BrowserAppBuilder`]({{BASE}}/api/ferroui-browser/trait-browserappbuilder/) — browser startup and host selection.
- [`BrowserPlatformOptions`]({{BASE}}/api/ferroui-browser/struct-browserplatformoptions/) and [`BrowserAccessibility`]({{BASE}}/api/ferroui-browser/struct-browseraccessibility/) — application-facing browser configuration.
- [UserControl]({{BASE}}/controls/reference/usercontrol/) — shared content root; [TextBox]({{BASE}}/controls/reference/textbox/) for input verification.
- [Live XAML]({{BASE}}/start/playground/) for a small real WASM example.

## Browser media

The [media guide]({{BASE}}/catalog/media/) explains which controls need browser providers and what to verify on a deployed page. Test camera consent and start/stop from your own host in a secure context, such as HTTPS or localhost. The documentation playground does not start media devices.
