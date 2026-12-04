---
title: "Direct2D"
description: "Render on Windows with Direct2D on Direct3D 11, DirectWrite, Windows Imaging Component, and DirectComposition through ferroui-direct2d."
---

`ferroui-direct2d` draws with Direct2D on a hardware Direct3D 11 device, uses DirectWrite for fonts and text shaping and the Windows Imaging Component (WIC) for image decoding, and presents through a DXGI swap chain composed with DirectComposition. An application built with Direct2D links neither Skia nor HarfBuzz and imports only Windows system libraries.

Direct2D is opt-in; its state for this version is on the [status page]({{BASE}}/overview/status/#renderers).

## Requirements and build prerequisites

- **Runtime:** Windows 10 1709 or later with a **hardware Direct3D 11 device (feature level 11.0 or later)**. There is no WARP or CPU fallback path.
- **Build tools:** the Windows MSVC toolchain and the Windows SDK's `fxc.exe` shader compiler on `PATH` (or pointed to by the `FXC` environment variable).

## Enable Direct2D on Windows

`direct2d` and `skia` do not build together on Windows. Disable default features on `ferroui-desktop` so Skia is excluded:

```toml
[dependencies]
ferroui-desktop = { version = "=0.6.0", default-features = false, features = ["direct2d"] }
```

With `direct2d` enabled, `use_platform_detect()` automatically selects the Win32 backend in Direct3D 11 mode and registers the Direct2D renderer and DirectWrite text shaper—no application code changes are required.

| Feature | Crate | Purpose |
| --- | --- | --- |
| `direct2d` | `ferroui-desktop` | Selects `ferroui-direct2d`, Win32 Direct3D 11 mode, and DirectWrite shaping |
| `direct2d-runtime-shaders` | `ferroui-desktop` | Enables WGSL-to-HLSL translation (`naga`) for custom shader effects |
| `media-controls` | `ferroui-direct2d` | Enables `D3D11TextureImporter` for zero-copy video and camera frames |
| `direct2d` | `ferroui-media-windows` | Keeps Windows video and camera frames on the same Direct3D 11 device |
| `runtime-shaders` | `ferroui-direct2d` | Direct crate feature for WGSL-to-HLSL runtime custom shaders |

If you assemble `AppBuilder` by hand, call `Direct2DApplicationExtensions::use_direct2d()`.

:::note[New since 0.6.0]
On `main`, Direct2D gates stale-size frames during cooperative live window resize on Windows so resizing stays smooth and artifact-free.
:::

## When to choose Direct2D vs. Skia

Choose Direct2D when:

- **Executable size matters:** HelloWorld in the `dist` profile is **31.98% smaller** than with Skia (28,883,968 bytes vs. 42,464,768 bytes) and ships without bundling Skia or HarfBuzz.
- **Native Windows text:** text should be shaped and rasterized by DirectWrite with the system's font fallback.
- **Zero-copy media:** video and camera frames should stay on the same Direct3D 11 device that draws the window (via `D3D11Texture` and `D3D11TextureImporter`).

Keep [Skia]({{BASE}}/rendering/skia/) when your application:

- must start on machines without a hardware Direct3D 11 GPU (software / WARP fallback);
- needs subpixel ClearType text;
- relies on blur, acrylic, or Mica window backdrops;
- renders 3D scenes; or
- requires pixel-for-pixel identical output across Windows, macOS, Linux, and the browser.

## Capabilities, diagnostics, and differences from Skia

Direct2D implements FerroUI's 2D GPU drawing contracts: brushes, pens, geometry, clips, opacity masks, layers, blend modes, bitmaps, glyph runs, effects, and imported D3D11 textures. Because text is shaped and rasterized by DirectWrite, glyph positions and coverage can differ from Skia + HarfBuzz by fractions of a pixel.

For diagnostics and interop, `ferroui-direct2d` exposes `statistics()` (surface allocations, path/image draws, presents, uploads, texture imports, compute dispatches), `device_generation()`, `device_luid()`, and `native_device()`.

The upstream porting record lists every measured difference: [the Windows native renderer](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/windows-native-renderer.md#feature-coverage-and-differences-from-skia).

## Public APIs

- [Choose a renderer]({{BASE}}/rendering/overview/) — compare Skia, Vello, ProGPU, Quartz, and Direct2D.
- `Direct2DApplicationExtensions::use_direct2d`, `Direct2DFontManager`, `DirectWriteTextShaper`, `D3D11Texture`, `D3D11TextureImporter`, `statistics`, `device_generation`, `device_luid`, and `native_device` in `ferroui-direct2d`.
- [Windows platform guide]({{BASE}}/platforms/windows/) and [Binary size]({{BASE}}/performance/size/).
