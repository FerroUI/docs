---
title: "SVG export"
description: "Layered, deterministic SVG and SVGZ export through Skia: fidelity policies, inspection views, full-frame compositor capture, and opt-in UI semantic metadata with ferroui-skia-svg."
---

`ferroui-skia-svg` is a headless vector export backend layered on `ferroui-skia`. It records FerroUI's standard drawing contracts, reuses Skia's geometry, brushes, glyph shaping, and compositing, and produces deterministic, editable SVG and SVGZ documents with optional technical inspection views and opt-in UI semantic metadata.

:::note[Two distinct SVG crates]
FerroUI ships two separate, complementary SVG crates:
- **`ferroui-svg`** decodes and renders `.svg` image assets inside controls (`SvgDocument::parse`, `AsyncSvgImage`, `{SvgImage}`, and `ferroui-controls-virtual-image`'s `svg` decoder).
- **`ferroui-skia-svg`** (documented on this page) exports FerroUI drawings, visual trees, and compositor frames to `.svg` and `.svgz` through Skia.
:::

## Enable `ferroui-skia-svg`

Add `ferroui-skia-svg` to your `Cargo.toml`. It is pay-for-use: applications that do not depend on it link none of its code, and it does not enable Skia's optional SVG DOM parser (it uses the SVG writer already compiled into `ferroui-skia`).

```toml
[dependencies]
# Core Skia-based SVG/SVGZ export, inspection views, and UI semantics.
ferroui-skia-svg = "=0.7.0-preview.1"

# Enable `media3d` to forward Viewport3D CPU scene rendering into embedded images.
ferroui-skia-svg = { version = "=0.7.0-preview.1", features = ["media3d"] }
```

| Feature | Default | What it enables |
| --- | --- | --- |
| `media3d` | No | Enables `ferroui-skia/media3d` so 3D scenes drawn through the drawing context render via FerroUI's CPU 3D executor into embedded PNG layers; without it, encountering a 3D scene reports an explicit error |

## Pipeline and integration levels

`ferroui-skia-svg` is an export target, not a window-system backend. Geometry, fonts, brushes, and bitmaps still come from the application's Skia services. Recording runs through an audited `SvgDrawingContext` backed by `PictureRenderTarget`, and exports replay vector-safe layers into Skia's SVG canvas followed by a namespace-aware XML pass.

Choose the entry point that matches what you are exporting:

1. **Explicit layers and laid-out visuals (`SvgDocument`):** record named, isolated layers with `record_layer` / `try_record_layer` or capture an already laid-out `Visual` tree on the UI thread with `record_visual` (which uses `ImmediateRenderer`). Recording is transactional — a callback error or invalid state adds no partial layer — and exporting multiple views from the same `SvgDocument` never repeats layout or text shaping.
2. **Host-driven compositor frames (`SvgRenderTarget`):** implements `IRenderTarget` and advertises `prefers_full_frame_rendering() == true`, allowing the compositor to send complete frame commands directly without flattening through a retained intermediate bitmap. Call `export_last(&options)` or `take_document()` after the frame finishes.
3. **Render-thread surface integration (`SvgSurface` and `SvgPlatform`):** `SvgSurface` implements `IPlatformRenderSurface` and is `Send + Sync`. Register `SvgApplicationExtensions::use_svg()` on `AppBuilder` (instead of `use_skia()`, or call `SvgPlatform::initialize_with_options`) so `SvgPlatformRenderInterface` delegates normal windows and resources to Skia while routing `SvgSurface` instances to SVG capture. Completed frames serialize on the render thread and publish into a bounded latest-result slot read via `take_frame()`, carrying sequence and options revision numbers so failed frames overwrite stale artwork.

### Recording named layers and exporting views

```rust
use ferroui_base::{Size, Vector};
use ferroui_skia_svg::{
    SvgDocument, SvgExplodedView, SvgExportOptions, SvgFidelity,
    SvgLayerOptions, SvgView,
};

let mut document = SvgDocument::new(Size::new(1200.0, 800.0))?;
document.record_layer(
    SvgLayerOptions::new("panel", "Control panel")
        .with_depth(1.0)
        .with_tags(["ui"]),
    |context| {
        // Draw through IDrawingContextImpl or PlatformDrawingContext.
    },
)?;

let options = SvgExportOptions {
    fidelity: SvgFidelity::VectorOnly,
    view: SvgView {
        exploded: Some(SvgExplodedView {
            step: Vector::new(24.0, -20.0),
            show_connectors: true,
            show_labels: true,
        }),
        ..Default::default()
    },
    ..Default::default()
};

let output = document.export(&options)?;
output.save("panel.svg")?;
output.save_svgz("panel.svgz")?;
```

### Capturing compositor frames through `SvgSurface`

```rust
use ferroui_base::platform::surfaces::IPlatformRenderSurface;
use ferroui_skia_svg::{SvgExportOptions, SvgSurface};
use std::sync::Arc;

let capture = SvgSurface::new(SvgExportOptions::default())?;
let surface: Arc<dyn IPlatformRenderSurface> = Arc::new(capture.clone());

// Return `surface` from your host's render-surface provider after registering SvgPlatform.
// Policy updates validate upfront and return a monotonically increasing revision:
let _rev = capture.set_options(SvgExportOptions::compact())?;

// After the compositor completes a frame:
if let Some(frame) = capture.take_frame() {
    frame.result?.save("frame.svg")?;
}
```

## Fidelity policies and drawing coverage

SVG cannot faithfully serialize every Skia shader, effect, or destination-dependent blend mode. `SvgDrawingContext` audits every recorded call and applies one of three explicit `SvgFidelity` policies:

| Policy | Behavior |
| --- | --- |
| `SvgFidelity::Automatic` (default) | Keeps supported layers as editable SVG vectors; replays each affected isolated layer in full to an embedded PNG and records the exact fallback reasons in `SvgExportReport` and `data-rendering` |
| `SvgFidelity::VectorOnly` | Fails closed with `SvgError::VectorFidelity` naming the layer and reasons rather than rasterizing a vector layer (intentional CPU-readable bitmaps remain allowed) |
| `SvgFidelity::Raster` | Embeds every layer as a PNG at `raster_scale` (bounded by `max_raster_dimension` and `max_raster_pixels`); useful for visual references or constrained viewers |

Key contract rules:

- **Isolated compositing islands:** each named layer starts transparent and composes source-over into the final document. When fallback occurs, the **entire layer** is rasterized together so destination-dependent blends, opacity masks, and effects remain accurate. Content that shares a backdrop must be recorded in the same layer.
- **Vector-native operations:** lines, rectangles, rounded rectangles (with uniform corners), ellipses, non-inverse paths/regions, solid fills and strokes, linear and centered radial gradients with affine transforms, outlined glyph runs (`GlyphRunImpl::has_vector_outlines`), rectangular and path clips, and CPU-readable bitmap draws with default/low-quality sampling.
- **Explicit composed fallback:** repeat/reflect/conic/focal gradients, inverse fills or clips, unequal-corner rounded clips, opacity masks and bitmap masks, non-trivial opacity/compositing blend modes, blur/drop-shadow/box-shadow/custom shader effects, acrylic materials, explicit `EdgeMode::Aliased` primitives, nearest/high-quality/mipmapped bitmap sampling, perspective transforms, `ISkiaApiLeaseFeature` native canvas leases, offscreen layer blits (`try_blit_layer`), color/bitmap emoji glyphs, and 3D scenes (`media3d`).
- **No silent GPU readback:** direct bitmap draws, image brushes, and native layer blits reject GPU-only textures and leased GPU frames (`ferroui_skia::is_bitmap_cpu_readable`), returning an actionable error asking the caller for an explicit CPU-readable snapshot.

## Designer output and inspection views

Every export operates on the retained recordings without mutating `SvgDocument`. Output is deterministic across runs (hash-map iteration order never drives element or ID ordering) and emits standard SVG elements without scripts, animations, foreign objects, or external stylesheets.

### Output options (`SvgExportOptions`)

- **Text mode (`SvgTextMode`):** `Outlines` (default) converts shaped glyph runs into font-independent SVG paths; `Editable` requests Skia text elements (opt-in and always emits an `SvgDiagnostic` because low-level shaped glyph IDs cannot guarantee lossless Unicode reconstruction across scripts or fonts).
- **Geometry, units, and packaging:** `units` (`Pixels`, `Millimeters`, `Centimeters`, `Inches`, `Points` at 96 DPI), `responsive` (omits fixed width/height while keeping `viewBox`), `view_box` (crop, bleed, or nonzero origin), `background`, `precision` (`None` preserves native numbers; `Some(0..=12)` rounds scalar attributes while keeping paths and matrices exact), `pretty`, `relative_paths`, `deduplicate`, `designer_layers`, `title`, and `description`. Use `SvgExportOptions::compact()` for minified output with preserved geometry precision.
- **Streaming and SVGZ:** `SvgOutput::as_str`, `as_bytes`, `write_to`, `save`, `write_svgz`, and `save_svgz` (deterministic gzip headers).

### Inspection views (`SvgView`)

| Option | Effect |
| --- | --- |
| `SvgInspection::Normal` | Original recorded appearance under the chosen `SvgFidelity` policy |
| `SvgInspection::x_ray()` | Lowers vector fill opacity and highlights contours while preserving clips and paint resources |
| `SvgInspection::wireframe()` | Removes vector fills, highlights contours, and replaces image `<use>` instances with bounds geometry |
| `cutaway` (`SvgCutaway`) | Applies a 2D rectangular section (`KeepInside` or `RemoveInside`) to selected layers in final document coordinates |
| `exploded` (`SvgExplodedView`) | Offsets layers by `step * depth` with optional guide connectors and labels |
| `show_bounds` | Overlays declared recording bounds above the scene |
| `include`, `exclude`, `include_hidden`, `inspection_layers` | Select exported layers by ID and/or tag (OR within each set, AND across both), and restrict x-ray/wireframe styling to matching layers so annotation layers keep normal styling |

### Export caching

Each layer retains up to one native SVG recording (`cache_native_svg`), one prepared inspection fragment within that native entry, and one encoded fallback PNG (`cache_raster_images`). Switching inspection styles replaces the prepared slot without unbounded growth, `SvgDocument::clear_export_cache()` frees all cached representations while keeping the underlying Skia pictures, and `SvgExportReport` reports `vector_cache_hits`, `prepared_vector_cache_hits`, and `raster_cache_hits` separately.

## UI semantic extension

`ferroui-skia-svg` can attach an immutable, validated snapshot of the UI control tree (`SvgSemanticTree`) to any recorded layer. Capture and export are independent and opt-in: when `SvgExportOptions::semantics` uses `SvgSemanticExportMode::None` (the default), semantic serialization is skipped and exported SVG bytes remain identical to a plain export.

```rust
use ferroui_base::Visual;
use ferroui_skia_svg::{
    SvgDocument, SvgExportOptions, SvgLayerOptions, SvgSemanticCaptureOptions,
    SvgSemanticExportOptions, SvgSemanticNode, SvgSemanticSource, SvgSemanticValue,
};

let mut customize = |visual: &Visual, node: &mut SvgSemanticNode| {
    if visual.name().as_deref() == Some("SaveButton") {
        node.id = "workspace.save".into();
        node.properties.insert(
            "command".into(),
            SvgSemanticValue::String("SaveWorkspace".into()),
        );
        node.source = Some(SvgSemanticSource {
            uri: "source:///Views/WorkspaceView.axaml".into(),
            line: Some(42),
            column: Some(9),
        });
    }
};

let mut document = SvgDocument::new(size)?;
document.record_visual_with_semantics(
    SvgLayerOptions::new("settings", "Workspace settings"),
    &visual,
    &SvgSemanticCaptureOptions::default(),
    Some(&mut customize),
)?;

let output = document.export(&SvgExportOptions {
    semantics: SvgSemanticExportOptions::metadata(),
    ..SvgExportOptions::compact()
})?;
output.save("settings.svg")?;
```

### Capture and projection controls

- **UI-thread capture:** call `record_visual_with_semantics` or standalone `capture_visual_semantics(&visual, &options, customizer)` followed by `document.set_layer_semantics(layer_id, tree)`. For device-pixel compositor frames, transform a logical-coordinate tree with `tree.transformed(Matrix::create_scale(scale, scale))`. Snapshots own plain values and retain no UI references or callbacks; replacing a layer's snapshot does not invalidate vector or raster export caches.
- **Captured fields (`SvgSemanticCaptureOptions`):** runtime type name, deterministic or custom key, optional authored name, style classes and pseudoclasses, separate visual/logical/templated parent references, arranged bounds and all 9 coefficients of `local-to-layer`, layout and immediate `Grid` placement (`SvgSemanticLayout`, `SvgSemanticGridPlacement`), visual and input state (`SvgSemanticState`), opt-in display text (reads `TextBlock`/`AccessText`, excludes `TextBox` inputs and passwords), and three explicit `SvgSemanticAccessibilityMode` levels (`None`, `AttachedProperties`, `AutomationPeer`).
- **Export projection (`SvgSemanticExportOptions`):** choose `None`, `Metadata` (`SvgSemanticExportOptions::metadata()`), or `MetadataAndAttributes` (`SvgSemanticExportOptions::all()`, adding `data-ui-schema`, `data-ui-root`, and `data-ui-type` on the painted `<g>`). Individual switches filter names, classes, layout, input state, nonvisual relations, text, accessibility, source provenance, and custom properties without mutating the retained snapshot.
- **Schema and safety bounds:** metadata is placed inside standard SVG `<metadata>` under `SVG_SEMANTIC_NAMESPACE` (`https://wieslawsoltes.github.io/FerroUI/svg/semantics/1`, `schema-version="1"`, `association="layer"`). Document-global node IDs use a reserved length-prefixed format so keys cannot collide across layers or with SVG resource IDs. Validation enforces unique keys, acyclic ancestry, XML 1.0 characters, finite numbers, and bounded size (`MAX_NODES = 100_000`, `MAX_KEY_BYTES = 4096`, `MAX_TEXT_BYTES = 16 MiB`, `MAX_VALUES = 500_000`).

## Reproducible examples and validation tools

The `ferroui-skia-svg` crate includes runnable examples and standard-library Python inspection scripts in the FerroUI repository:

```sh
# Multi-layer technical plate exported in normal, x-ray, wireframe, cutaway, and exploded views
cargo run --locked -p ferroui-skia-svg --example layered_export -- target/svg-export

# Validate SVG IDs, local references, and optional raster reference comparison
python3 src/Skia/FerroUI.Skia.Svg/examples/validate_exports.py target/svg-export

# Real laid-out control tree exported with UI semantic metadata and extracted to JSON
cargo run --locked -p ferroui-skia-svg --example semantic_export -- target/svg-semantics
python3 src/Skia/FerroUI.Skia.Svg/examples/read_ui_semantics.py \
  target/svg-semantics/workspace-settings.svg \
  --output target/svg-semantics/workspace-settings.ui.json

# Release benchmark across geometry, definitions, outlined text, bitmap, and raster workloads
cargo run --release --locked -p ferroui-skia-svg --example export_bench
```

## Public APIs

- [`ferroui-skia-svg`]({{BASE}}/api/ferroui-skia-svg/) — complete crate reference.
- [`SvgDocument`]({{BASE}}/api/ferroui-skia-svg/struct-svgdocument/), [`SvgExportOptions`]({{BASE}}/api/ferroui-skia-svg/struct-svgexportoptions/), [`SvgFidelity`]({{BASE}}/api/ferroui-skia-svg/enum-svgfidelity/), and [`SvgOutput`]({{BASE}}/api/ferroui-skia-svg/struct-svgoutput/) — recording and export pipeline.
- [`SvgRenderTarget`]({{BASE}}/api/ferroui-skia-svg/struct-svgrendertarget/), [`SvgSurface`]({{BASE}}/api/ferroui-skia-svg/struct-svgsurface/), and [`SvgApplicationExtensions`]({{BASE}}/api/ferroui-skia-svg/trait-svgapplicationextensions/) — compositor and host integration.
- [`SvgSemanticTree`]({{BASE}}/api/ferroui-skia-svg/struct-svgsemantictree/), [`capture_visual_semantics`]({{BASE}}/api/ferroui-skia-svg/function-capture_visual_semantics/), and [`SVG_SEMANTIC_NAMESPACE`]({{BASE}}/api/ferroui-skia-svg/constant-svg_semantic_namespace/) — UI semantic extension.
- [Skia backend]({{BASE}}/rendering/skia/) and [Rendering and the compositor]({{BASE}}/concepts/compositor/).
- Repository design records: [SVG backend design and feature matrix](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/svg-backend.md) and [UI semantics schema](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/svg-semantics.md).
