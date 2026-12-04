---
title: "Quartz"
description: "Render on macOS and iOS with Apple's own graphics and text stack: Core Graphics, Metal, Core Text, and ImageIO through ferroui-quartz."
---

`ferroui-quartz` draws with Core Graphics and Metal, shapes and lays out text with Core Text, and decodes images with ImageIO. An application built with Quartz links neither Skia nor HarfBuzz, uses Apple's system text shaping and font fallback, and produces a smaller binary. One renderer serves both macOS and iOS while windowing, input, and accessibility stay in each platform crate.

Quartz is opt-in and experimental; its state for this version is on the [status page]({{BASE}}/overview/status/#renderers).

## Requirements and features

Quartz requires **macOS 13 or later** or **iOS 16 or later**. Enable it with Cargo features rather than code changes:

| Feature | Platform | Renderer |
| --- | --- | --- |
| `quartz` of `ferroui-desktop` | macOS 13 and later | Core Graphics and Core Text on software surfaces |
| `quartz-metal` of `ferroui-desktop` | macOS 13 and later | Direct Metal GPU drawing, effects, retained layers, and presentation |
| `quartz-metal` of `ferroui-ios` | iOS 16 and later | The same Metal renderer; Metal surfaces only |
| `quartz-runtime-shaders` | macOS, iOS | Adds the WGSL-to-Metal Shading Language compiler (`naga`) for custom shader effects |

On `ferroui-quartz` directly, the matching crate features are `metal` (enables the Metal GPU backend via `ferroui-metal`) and `runtime-shaders` (enables WGSL-to-MSL translation for custom shader effects; omit it in size-first builds).

## Enable Quartz on macOS and iOS

Turn off default features so Skia is not linked alongside Quartz:

```toml
[dependencies]
# macOS (Metal GPU renderer)
ferroui-desktop = { version = "=0.6.0", default-features = false, features = ["quartz-metal"] }
```

On iOS:

```toml
[dependencies]
ferroui-ios = { version = "=0.6.0", default-features = false, features = ["quartz-metal"] }
```

Samples in the workspace can be run directly with Cargo feature flags:

```sh
cargo run -p hello-world --no-default-features --features quartz-metal
```

With the feature enabled, `use_platform_detect()` on macOS and `use_ios()` on iOS install Quartz and register Core Text as the font manager and text shaper automatically. If Skia is also enabled in the same build, Quartz takes precedence, though Skia's dependencies remain linked.

If you assemble `AppBuilder` by hand, call `QuartzApplicationExtensions::use_quartz()` (and check `is_quartz_supported()` if you need to guard older OS versions).

## Metal rendering, text, and media

The Metal backend (`quartz-metal`) implements FerroUI's drawing contracts on the GPU—brushes, pens, geometry, clips, opacity masks, retained layers, blend modes, bitmaps, glyph runs, effects, and imported GPU textures:

- **Batched Metal passes:** compatible draw calls are batched into shared Metal render passes.
- **Core Text & ImageIO:** glyphs are shaped and rasterized with Core Text (using system font fallback and Core Text metrics as the text quality reference) and images are decoded with ImageIO.
- **GPU media import:** hardware video and camera frames are imported on the GPU through `SharedMetalImage` without CPU readback.
- **Diagnostics:** `ferroui-quartz` exposes `metal_statistics()` and `metal_submission_count()` when built with `metal` for profiling Metal render passes and submissions.

:::note[New since 0.6.0]
On `main`, Quartz Metal participates in cooperative live window resize on macOS, gating stale-size frames so interactive window resizing remains artifact-free.
:::

## When to choose Quartz vs. Skia

Choose Quartz when:

- you want a macOS or iOS binary without Skia or HarfBuzz;
- text should be shaped and rasterized natively by Core Text with Apple's system font fallback;
- you want direct Core Graphics / Metal / ImageIO integration on Apple platforms.

Keep [Skia]({{BASE}}/rendering/skia/) when you need identical pixel-for-pixel output across macOS, Windows, Linux, and the browser, or broad cross-platform shader and 3D parity. Because Quartz uses Core Text, glyph positions and coverage can differ from Skia + HarfBuzz by fractions of a pixel.

For detailed coverage and benchmark notes, see [Quartz on iOS](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/ios-quartz.md) and [the Quartz Metal optimization record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/quartz-metal-optimization.md).

## Public APIs

- [Choose a renderer]({{BASE}}/rendering/overview/) — compare Skia, Vello, ProGPU, Quartz, and Direct2D.
- `QuartzApplicationExtensions::use_quartz`, `is_quartz_supported`, `QuartzFontManager`, `QuartzTextShaper`, `SharedMetalImage`, `metal_statistics`, and `metal_submission_count` in `ferroui-quartz`.
- [Desktop platforms]({{BASE}}/platforms/desktop/) and [macOS]({{BASE}}/platforms/macos/) and [iOS]({{BASE}}/platforms/ios/).
