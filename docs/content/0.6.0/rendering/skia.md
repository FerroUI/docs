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

## Building with Skia

The first build of a target downloads a prebuilt Skia binary for it, or builds Skia from source where no prebuilt binary matches. HarfBuzz is built from source with the C++ compiler. Allow time for the first build; later builds reuse both.

## Text

Glyphs are drawn with the platform's text rendering settings: ClearType contrast and gamma on Windows, greyscale antialiasing on high-density displays, and color emoji. Variable fonts are drawn at their instance and at the optical size of their text size.

## Effects and 3D

Shader effects run as SkSL runtime effects on every Skia surface: the program is compiled once per device and checked against its parameters, and the content of the visual stays a GPU texture. 3D scenes draw with the shared 3D shader on Metal, OpenGL, and Vulkan. See [effects and materials]({{BASE}}/theming/effects/) and [3D]({{BASE}}/catalog/3d/).

## Fast first frames

A GPU pipeline must be compiled before it draws for the first time. FerroUI compiles pipelines on a thread pool as soon as the platform starts, requesting them from a record of the pipelines the framework draws with, and ships ahead-of-time compiled Metal shader libraries with the crate, so the first start on macOS does not wait for the shader compiler. In 0.6.0 this took the first paint of a sampled first start from 814 ms to 137 ms.

## Frames

The Skia backend skips the parts of a frame that did not change, records pipelined bands of a frame on worker threads, and adds bands when a frame needs them. On Vulkan it keeps up to two frames in flight without waiting for the GPU every frame.

## Public APIs

- [`ferroui-skia`]({{BASE}}/api/ferroui-skia/) — `SkiaApplicationExtensions::use_skia` and the backend's options.
- [Choose a renderer]({{BASE}}/rendering/overview/).
- The [text rendering record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/text-rendering.md) and the [GPU rendering record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/gpu-rendering.md).
