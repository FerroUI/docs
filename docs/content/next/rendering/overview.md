---
title: "Choose a renderer"
description: "The rendering backends of FerroUI, what each is for, how to select one with Cargo features, and the graphics API each platform uses."
---

A rendering backend draws the frames the compositor commits. Every backend implements the same drawing contracts, so controls, themes, effects, and 3D work with all of them, and an application changes renderer with Cargo features, not code. Skia is the default and the reference that the other backends are measured against.

| Renderer | Crate | Draws with | Text | Platforms |
| --- | --- | --- | --- | --- |
| [Skia]({{BASE}}/rendering/skia/) | `ferroui-skia` | Graphite on Metal and Vulkan (opt-in); Ganesh on OpenGL, ANGLE, WebGL, and Vulkan; software | HarfBuzz | Every platform |
| [Vello]({{BASE}}/rendering/vello/) | `ferroui-vello` | Vello's CPU renderer, its hybrid renderer on wgpu or WebGL2, and its GPU compute renderer on wgpu | HarfBuzz | Desktop and browser |
| [ProGPU]({{BASE}}/rendering/progpu/) | `ferroui-progpu` &amp; `ferroui-progpu-rust` | ProGPU WebGPU/WGSL engine (wgpu 30 / Dawn on native; `PGPU` binary JS-WebGPU bridge in browser) | ProGPU text stack (or HarfBuzz) | macOS (Metal), Windows (Direct3D 12), Linux (Vulkan), Browser (WebGPU, plain &amp; threaded worker) |
| [Quartz]({{BASE}}/rendering/quartz/) | `ferroui-quartz` | Core Graphics and Metal | Core Text | macOS 13 and later, iOS 16 and later |
| [Direct2D]({{BASE}}/rendering/direct2d/) | `ferroui-direct2d` | Direct2D on Direct3D 11 | DirectWrite | Windows 10 1709 and later |

## Choose

- **Skia** for every application by default. It has the broadest platform coverage and its output is the reference for the others.
- **Vello** for an application that should not link Skia, on the desktop or in a smaller browser module. Compare the pictures and frame times of your heaviest screens with Skia before you ship with it.
- **ProGPU** (in active development on `main`) to experiment with FerroUI's WebGPU/WGSL retained-scene renderer and integrated text stack without linking Skia or HarfBuzz.
- **Quartz** for a macOS or iOS application that should use the system's drawing and text stack, Core Text shaping and fonts included.
- **Direct2D** for a Windows application that should use the system's graphics stack: the renderer, the shaper, and the image codecs come from Windows, which makes the executable smaller.

The [status page]({{BASE}}/overview/status/#renderers) records the state of each renderer for this version.

## Select a renderer with features

On the desktop, the features of `ferroui-desktop` choose the renderer that `use_platform_detect` installs:

| Feature of `ferroui-desktop` | Renderer |
| --- | --- |
| `skia` (default) | Skia with HarfBuzz |
| `vello`, `vello-hybrid`, `vello-gpu` | Vello in its CPU, hybrid, or GPU mode, with HarfBuzz; turn off the default features so Skia is not linked |
| `quartz`, `quartz-metal` | Quartz on macOS (Core Graphics on software surfaces, or Metal) |
| `direct2d` | Direct2D on Windows; it does not build beside `skia` on Windows, so turn off the default features |

```toml
[dependencies]
# Vello's GPU mode instead of Skia.
ferroui-desktop = { version = "=0.6.0", default-features = false, features = ["vello-gpu"] }
```

A declarative application selects the same through `ferroui-view`: `desktop` is the desktop with Skia, and `vello`, `vello-hybrid`, and `vello-gpu` select Vello. The facade crate `ferroui` has `vello`, `vello-hybrid`, `vello-gpu`, `browser`, and `browser-vello`. On iOS, `ferroui-ios` takes `skia` (default) or `quartz-metal`; in the browser, `ferroui-browser` takes `skia` (default) or `vello`.

An application that builds its `AppBuilder` by hand names the renderer itself: `use_skia()`, `use_vello()`, `use_quartz()`, or `use_direct2d()`, with a text shaper (`use_harfbuzz()` beside Skia and Vello).

## Graphics APIs per platform

The platform backend creates the surface a renderer draws into. Each platform tries its rendering modes in order and uses the first that works:

| Platform | Modes |
| --- | --- |
| macOS | Metal (default), OpenGL (with Skia built for Ganesh on Apple platforms), software |
| Windows | ANGLE (default), then software; WGL and Vulkan (feature `vulkan`) on request; Direct3D 11 with Direct2D. Composition through Windows.UI.Composition (with blur, acrylic, and Mica), DirectComposition, or a redirection surface |
| Linux X11 | GLX, EGL, Vulkan, software |
| Linux Wayland | EGL, a dmabuf swap chain, shared memory |
| Linux framebuffer | OpenGL through EGL on GBM (KMS), software (`/dev/fb0`) |
| iOS | Metal, OpenGL ES |
| Android | EGL, Vulkan (feature `vulkan`), software |
| Browser | WebGL 2, WebGPU (with ProGPU), a 2D canvas |

The platform options of each backend (`Win32PlatformOptions::rendering_mode`, `X11PlatformOptions`, `BrowserPlatformOptions`, and the others) set the order. Keep the defaults unless you need a specific API.

## ProGPU

`ferroui-progpu` is now on the `main` branch (built from the repository with the `third_party/ProGPU` submodule; not yet published to crates.io). See the [ProGPU guide]({{BASE}}/rendering/progpu/) for setup, `use_progpu()`, ControlCatalog flags, and current platform coverage.

## SVG export

For deterministic vector `.svg` and `.svgz` export of drawings, laid-out visual trees, or full compositor frames — including technical inspection views and opt-in UI semantic metadata — use [`ferroui-skia-svg`]({{BASE}}/rendering/svg-export/), layered on `ferroui-skia`.

## Public APIs

- [Platforms and rendering architecture]({{BASE}}/overview/platform-and-backend-architecture/) — how standalone crates, platform backends, and all six rendering backends fit together.
- [Multithreading across platforms]({{BASE}}/concepts/multithreading-platforms/) — render-thread confinement, parallel band rasterization, and async bitmap decoding across renderers.
- [`AppBuilderDesktopExtensions`]({{BASE}}/api/ferroui-desktop/trait-appbuilderdesktopextensions/) — `use_platform_detect`.
- [`ferroui-skia`]({{BASE}}/api/ferroui-skia/), [`ferroui-skia-svg`]({{BASE}}/api/ferroui-skia-svg/), and [`ferroui-vello`]({{BASE}}/api/ferroui-vello/).
- [Rendering and the compositor]({{BASE}}/concepts/compositor/).
