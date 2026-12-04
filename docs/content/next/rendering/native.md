---
title: "Native renderers: Quartz and Direct2D"
description: "Render with the graphics and text stack of the operating system: Quartz with Core Text and Metal on macOS and iOS, Direct2D with DirectWrite on Windows."
---

The native renderers draw with the operating system's own graphics and text stack instead of Skia and HarfBuzz. An application built with one of them links neither Skia nor HarfBuzz, takes its text shaping and font fallback from the system, and is smaller. Both are opt-in; their state for this version is on the [status page]({{BASE}}/overview/status/#renderers).

## Quartz on macOS and iOS

`ferroui-quartz` draws with Core Graphics and Metal, shapes and lays out text with Core Text, and decodes images with ImageIO. One renderer serves macOS and iOS; the windowing, input, and accessibility of each platform stay in its platform crate.

| Feature | Platform | Renderer |
| --- | --- | --- |
| `quartz` of `ferroui-desktop` | macOS 13 and later | Core Graphics and Core Text on software surfaces |
| `quartz-metal` of `ferroui-desktop` | macOS 13 and later | Metal drawing, effects, retained layers, and presentation |
| `quartz-metal` of `ferroui-ios` | iOS 16 and later | The same Metal renderer; Metal surfaces only |
| `quartz-runtime-shaders` | macOS, iOS | Adds the WGSL to Metal Shading Language compiler for custom shader effects |

```sh
cargo run -p hello-world --no-default-features --features quartz-metal
```

With the feature, `use_platform_detect` on macOS (and `use_ios()` on iOS) installs Quartz; if Skia is also enabled, Quartz takes precedence, though Skia's dependencies stay in the build. The Metal renderer batches compatible draws into shared render passes, draws text from Core Text glyphs, and imports media frames from the GPU. It uses Core Text as its reference for text quality.

## Direct2D on Windows

`ferroui-direct2d` draws with Direct2D on a hardware Direct3D 11 device, uses DirectWrite for fonts and shaping and the Windows Imaging Component for image files, and presents through a DXGI swap chain shown with DirectComposition.

```toml
[dependencies]
ferroui-desktop = { version = "=0.6.0", default-features = false, features = ["direct2d"] }
```

`direct2d` and `skia` do not build together on Windows. With `direct2d`, `use_platform_detect` loads the Win32 windowing backend in its Direct3D 11 mode and registers the renderer and the DirectWrite shaper; no other code changes. Add the `direct2d` feature on `ferroui-media-windows` and `media-controls` on `ferroui-direct2d` to keep video and camera frames on the same Direct3D 11 device. `direct2d-runtime-shaders` adds the WGSL to HLSL translation for custom shader effects. Building needs the MSVC toolchain and the Windows SDK's `fxc.exe` shader compiler (or its path in `FXC`).

Choose it when:

- the size of the executable matters: HelloWorld in the `dist` profile is 31.98 % smaller than with Skia (28,883,968 bytes against 42,464,768);
- text should be shaped and rasterized by DirectWrite, with the system's font fallback;
- video and camera frames should stay on the Direct3D 11 device that draws the window.

Keep Skia when the application must start without a hardware GPU (Direct2D runs on a hardware Direct3D 11 device of feature level 11 only, without WARP or a CPU path), needs subpixel ClearType text, the blur, acrylic, or Mica window backdrops, 3D scenes, or output that matches the other platforms pixel for pixel.

## Differences from Skia

Both native renderers implement the drawing contracts on the GPU: brushes, pens, geometry, clips, opacity masks, layers, blend modes, bitmaps, glyph runs, effects, and imported GPU textures. On `main`, both Quartz Metal on macOS and Direct2D on Windows gate stale-size frames during cooperative live window resize so resizing remains artifact-free. Their text is the system's, so glyph positions and coverage can differ from Skia's by fractions of a pixel. The records list every difference: [the Windows native renderer](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/windows-native-renderer.md#feature-coverage-and-differences-from-skia) and [Quartz on iOS](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/ios-quartz.md), with [the Quartz performance work](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/quartz-metal-optimization.md).

## Public APIs

- [Choose a renderer]({{BASE}}/rendering/overview/).
- `Direct2DApplicationExtensions::use_direct2d` (`ferroui-direct2d`) and `QuartzApplicationExtensions::use_quartz` (`ferroui-quartz`) for an `AppBuilder` set up by hand.
