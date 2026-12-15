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

## Threads

The default build does not require cross-origin isolation. The optional threaded renderer uses browser workers and requires the appropriate browser capabilities and isolation. GitHub Pages cannot set arbitrary response headers; the catalog has a service-worker-assisted isolation path. Documentation examples use the non-threaded mode to avoid reloading the documentation shell.

## Size, startup, and Brotli packaging

See [binary size]({{BASE}}/performance/size/#browser-modules) for the browser profile and the settings that make a module smaller. Load the runtime only when a visitor needs it. Share modules between examples, keep optional assets out of the initial module, and measure compressed transfer size and startup separately. Browser graphics modules are substantial; a tiny HTML host does not imply a tiny download.

:::note[New since 0.6.0 · Brotli packaging for gzip-only static hosts]
Static hosts such as GitHub Pages serve `.wasm` files with gzip only. Packaging with `scripts/build-browser.sh <pkg> --brotli` (or setting `browser-brotli: true` in FerroUI's reusable `.github/workflows/app.yml`) compresses each module as `<module>.wasm.br` (brotli quality 11 by default; configurable with `--brotli-quality 1..11` and `--keep-raw-wasm`):

- **Smaller wire transfer:** On ControlCatalog, brotli cuts transfer size from 15.79 MB (gzip -9) to 10.16 MB, bringing first frame 0.55–4 s earlier on 10–200 Mbit/s links.
- **Streaming decode:** `ferroui-loader.js` streams `.wasm.br` directly into `WebAssembly.instantiateStreaming`, using the browser's built-in brotli `DecompressionStream` where available and falling back to the compact `ferroui-browser-brotli` WASM decoder (90 kB gzipped). Pages that import the module script directly wrap the factory with `withSiteModule`.
- **Fast repeat visits:** Decoded modules are cached in Cache Storage (`ferroui-modules`) keyed by the content hash in `<meta name="ferroui-wasm-encoding">`, so repeat visits compile locally without re-downloading or re-decoding.
- **When to leave it off:** On CDNs that negotiate `Content-Encoding: br` natively (such as Cloudflare Pages or Netlify), serve the plain `.wasm` without `--brotli`.
:::

## Real multi-window browser support

Real multi-window browser support is **enabled by default** (`BrowserPlatformOptions::enable_browser_windows = true`), while keeping full backward compatibility with `BrowserSingleViewLifetime` and `start_browser_app`:

- **Classic desktop lifetime in the browser:** Start multi-window applications (including FerroDock workspaces) with `AppBuilder::start_browser_app_with_classic_desktop_lifetime("out", &args, Some(options))`. The first regular `Window` mounts into `#out`, while secondary windows, floating tool panes, and dialogs open in **real separate browser windows** via `window.open("about:blank", "_blank", "popup=yes,...")`.
- **Single-view compatibility:** Existing `start_browser_app` / `BrowserSingleViewLifetime` apps continue unchanged and can also open secondary `Window` instances on user gesture. Set `BrowserPlatformOptions::enable_browser_windows = false` to opt out.
- **All browser renderers supported:**
  - **ProGPU WebGPU (`progpu` feature):** Multiplexes a shared `GPUDevice` across the main page and child windows—using zero-copy direct cross-window `GPUCanvasContext` when supported by the browser engine (Chrome/Edge, Firefox WebGPU) and automatically falling back to an opener-realm WebGPU `OffscreenCanvas` with 2D copy presentation when cross-realm WebGPU configuration is restricted (e.g. Safari/WebKit).
  - **Skia (`WebGL2`, `WebGL1`, `Software2D`), Vello (`WebGL2`, `Software2D`), and threaded `RenderWorker` (`OffscreenCanvas`):** Each window canvas receives its own render target, per-window `devicePixelRatio` scaling, and cross-realm-safe input, IME/EditContext, accessibility, and native control host bindings.
- **Popup-blocker fallback & frameless transients:** If a browser blocks `window.open()`, `BrowserWindowFallbackPolicy::InPageOverlay` (the default) hosts the window in a floating in-page overlay with a one-click `↗` button (`BrowserWindowImpl::promote_to_browser_window()`) to promote it to a real browser window without losing control state. Non-activatable frameless transient overlays (such as docking drag previews and adorner overlays) stay in-page automatically.
- **Cross-browser behavior (Chrome/Edge, Firefox, Safari):** Handles Firefox `mozInnerScreenX/Y` vs Chromium/Safari chrome-compensated coordinates, migrates `requestAnimationFrame` to a visible child window when the main tab is hidden/minimized, synchronizes dark/light `color-scheme` and favicons across popups, propagates CSP style `nonce` attributes, and automatically closes all child windows when the opener page reloads or unloads.

## Application state and lifecycle

- **`BrowserActivatableLifetime`:** Aggregates `document.visibilityState` across the main page and all open child browser windows, keeping the application foregrounded as long as at least one window remains visible.
- **`BrowserPlatformLifetimeEvents`:** Wires `beforeunload` to `shutdown_requested` (supporting cancellation prompts for unsaved work) and closes child windows cleanly on `pagehide`.
- **`BrowserAppState`:** Provides private-browsing-safe `sessionStorage` and `localStorage` helpers (`save_session`, `load_session`, `save_persistent`, `load_persistent`), lifecycle events (`on_window_opened`, `on_window_closed`, `on_window_host_changed`, `on_window_blocked`), and automatic open-window snapshot persistence (`save_open_windows_snapshot`) with gesture-safe post-reload restoration (`pending_window_snapshots`, `restore_pending_windows_with`).

## Limitations

Operating-system window materials (Mica/Acrylic), unrestricted local filesystem access, and arbitrary programmatic window placement without user activation remain constrained by browser security policies. Browser popups must be opened inside a user gesture (pointer or keyboard activation) to avoid popup blockers; when blocked, the default in-page overlay fallback keeps the UI usable and lets the user pop the window out with one click. Test Firefox and WebKit explicitly instead of extrapolating from Chromium results.

## Verify a deployed page

After the catalog opens, type in a text field, select an item, resize the viewport, and refresh the page. Check that fonts and the WASM module load from the deployed base path, not just the development server's root. A missing asset request is a hosting/path problem; a working canvas with missing semantic controls is an accessibility configuration problem.

Use the [browser catalog host](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/ControlCatalog.Browser) for the entry point and assets. If your application uses bookmarks, deep links, or multi-window URL navigation, wire `BrowserNavigationHistory`; see [navigation]({{BASE}}/guides/navigation/#browser-considerations).

## Public APIs and controls

- [`BrowserAppBuilder`]({{BASE}}/api/ferroui-browser/trait-browserappbuilder/) — browser startup (`start_browser_app` and `start_browser_app_with_classic_desktop_lifetime`).
- [`BrowserPlatformOptions`]({{BASE}}/api/ferroui-browser/struct-browserplatformoptions/) and [`BrowserAccessibility`]({{BASE}}/api/ferroui-browser/struct-browseraccessibility/) — application-facing browser configuration (including `enable_browser_windows` and `browser_window_fallback`).
- `BrowserWindowImpl`, `BrowserAppState`, `BrowserNavigationHistory`, and `BrowserPlatformLifetimeEvents` — multi-window hosting, state persistence, and SPA navigation.
- [UserControl]({{BASE}}/controls/reference/usercontrol/) — shared content root; [TextBox]({{BASE}}/controls/reference/textbox/) for input verification.
- [Live XAML]({{BASE}}/start/playground/) for a small real WASM example.

## Browser media

The [media guide]({{BASE}}/catalog/media/) explains which controls need browser providers and what to verify on a deployed page. Test camera consent and start/stop from your own host in a secure context, such as HTTPS or localhost. The documentation playground does not start media devices.
