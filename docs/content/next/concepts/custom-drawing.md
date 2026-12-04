---
title: "Custom drawing, shapes & GPU interop"
description: "Draw custom 2D graphics with DrawingContext, vector shapes, brushes, offscreen bitmaps, ICustomDrawOperation, and native GPU surfaces."
---

FerroUI gives you three levels of custom graphics, from declarative vector shapes to immediate-mode `DrawingContext` commands and raw GPU surface interop. All 2D primitives run through the active rendering backend ([Skia]({{BASE}}/rendering/skia/), [Vello]({{BASE}}/rendering/vello/), [Quartz]({{BASE}}/rendering/quartz/), [Direct2D]({{BASE}}/rendering/direct2d/), or [ProGPU]({{BASE}}/rendering/progpu/)).

## Declarative vector shapes

For icons, dividers, badges, and simple illustrations that participate in layout and styling, use the built-in shape controls directly in XAML or declarative Rust:

- `Rectangle`, `Ellipse`, `Line`, `Polygon`, `Polyline`, and `Path` (SVG-style path mini-language in `Data`).
- Fill and stroke them with `SolidColorBrush`, `LinearGradientBrush`, `RadialGradientBrush`, or `ImageBrush`.

```xml
<Canvas xmlns="https://github.com/ferroui" Width="220" Height="100">
  <Rectangle Canvas.Left="8" Canvas.Top="12" Width="96" Height="72"
             RadiusX="12" RadiusY="12" Fill="#2459E0" />
  <Ellipse Canvas.Left="124" Canvas.Top="14" Width="72" Height="72"
           Stroke="#2459E0" StrokeThickness="3" Fill="#EDF2FF" />
</Canvas>
```

## Immediate-mode drawing (`Control::render`)

When you are building a custom control—such as a waveform, timeline, diagram canvas, or custom gauge—override `render(&self, context: &mut DrawingContext)` on your control implementation and call `invalidate_visual()` whenever visual state changes:

```rust
use ferroui_base::media::{Colors, Pen, SolidColorBrush};
use ferroui_base::{Point, Rect};
use ferroui_controls::DrawingContext;

fn render_gauge(context: &mut DrawingContext, bounds: Rect, fraction: f64) {
    let track = SolidColorBrush::from_color(Colors::LIGHT_GRAY);
    let fill = SolidColorBrush::from_color(Colors::CORNFLOWER_BLUE);
    let border = Pen::new(SolidColorBrush::from_color(Colors::STEEL_BLUE), 1.5);

    context.draw_rectangle(Some(&track), Some(&border), bounds, 6.0, 6.0);
    let active = Rect::new(
        bounds.x,
        bounds.y,
        (bounds.width * fraction.clamp(0.0, 1.0)).max(0.0),
        bounds.height,
    );
    context.draw_rectangle(Some(&fill), None, active, 6.0, 6.0);
    context.draw_line(&border, Point::new(active.right(), bounds.y), Point::new(active.right(), bounds.bottom()));
}
```

`DrawingContext` supports:

- **Primitives & geometry:** `draw_line`, `draw_rectangle`, `draw_ellipse`, `draw_geometry` (`StreamGeometry`, `PathGeometry`), `draw_image`, and `draw_glyph_run` / `draw_text`.
- **State scopes:** `push_clip`, `push_geometry_clip`, `push_opacity`, `push_opacity_mask`, and `push_transform` (matrix transforms return RAII scope guards that pop automatically on drop).
- **Retained work:** cache immutable `StreamGeometry`, `SolidColorBrush`, `Pen`, and `GlyphRun` objects on the control instead of rebuilding them every frame.

## Offscreen bitmaps (`RenderTargetBitmap` & `WriteableBitmap`)

- **`RenderTargetBitmap`:** renders any visual subtree into an offscreen bitmap (for thumbnails, snapshots, or cached static layers).
- **`WriteableBitmap`:** locks a CPU pixel buffer (`BGRA8888` / `RGBA8888`) so procedural generators, decoders, or image filters can write pixels directly and upload them to the active renderer.

## Custom render-thread & GPU operations (`ICustomDrawOperation`)

`Control::render` records a display list on the UI thread that the compositor replays on the render thread. When you need backend-specific drawing on the render thread—for example leasing the Skia canvas (`ISkiaSharpApiLeaseFeature` / `ISkiaApiLeaseFeature`), drawing a custom OpenGL scene (`OpenGlControlBase`), or importing external Metal/Vulkan/Direct3D textures—push an `ICustomDrawOperation` with `context.custom(...)`:

- Keep every value captured by the operation immutable and `Send` (snapshot state on the UI thread during `render`).
- Implement `bounds()`, `hit_test()`, `equals()` (for compositor dirty-region diffing), and `render(context: &ImmediateDrawingContext)`.
- See [`samples/GpuInterop`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/GpuInterop) and [`samples/RenderDemo`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/RenderDemo) for runnable Vulkan, Direct3D, OpenGL, and immediate-mode drawing examples.

## Related guides

- [Rendering & the compositor]({{BASE}}/concepts/compositor/)
- [Effects & materials]({{BASE}}/theming/effects/) (blur, drop shadow, custom SkSL/WGSL shader effects)
- [Custom controls]({{BASE}}/catalog/custom-controls/) and [3D]({{BASE}}/catalog/3d/)
