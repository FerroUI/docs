---
title: "Rendering and the compositor"
description: "How controls draw, what the compositor does with the drawing, composition visuals and animations, effects, and custom GPU content."
---

Controls do not draw to the screen directly. Each visual records what it draws, the compositor keeps the recorded drawing in a tree of composition visuals, and a render thread draws that tree with the selected rendering backend. This split lets the framework redraw only what changed, animate on the render thread, and use the same control code on every backend.

## How a control draws

Most controls draw nothing themselves: their templates are made of borders, text blocks, shapes, images, and presenters that draw. A control that draws its own content overrides `render` and uses the `DrawingContext`:

```rust
use ferroui_base::media::{Brushes, DrawingContext, IBrush};
use ferroui_base::{Rect, Size, VisualImpl};
use std::rc::Rc;

impl VisualImpl for Meter {
    fn render(this: &Self, context: &mut DrawingContext) {
        let bounds = this.bounds();
        let track: Rc<dyn IBrush> = Brushes::light_gray();
        let fill: Rc<dyn IBrush> = Brushes::steel_blue();
        context.fill_rectangle(&track, Rect::from_size(Size::new(bounds.width, bounds.height)), 4.0);
        context.fill_rectangle(&fill, Rect::from_size(Size::new(bounds.width * this.value(), bounds.height)), 4.0);
    }
}
```

`Meter` and its `value` stand for your control and its property. The drawing context offers rectangles, ellipses, lines, geometry, formatted text, glyph runs, and images, with brushes, pens, transforms, clips, opacity masks, and layers (`push_transform`, `push_clip`, `push_opacity`). The drawing is recorded, not executed: `render` runs again only when the control is invalidated, so register the properties that change the drawing with `affects_render`.

Custom visuals whose output does not depend on their own size can override `VisualImpl::resize_changes_drawing` to return `false` so resizing forwards the new size directly to the compositor without re-recording. Custom `Shape` subclasses can override `ShapeImpl::update_defining_geometry` and reuse `StreamGeometry::reopen` to update figures in place without reallocating the geometry object.

After a large burst of layout or rendering work, emptied internal buffers shrink back to resting size at idle priority (`ferroui_base::utilities::ReleaseAtRest`) and ask the platform allocator to return free pages to the OS (`FERROUI_RELEASE_FREE_PAGES=0` disables allocator release).

## What the compositor does

For every visual, the compositor keeps a composition visual with the visual's transform, opacity, clip, effect, and recorded drawing. When something changes, only the changed composition visuals are updated and committed in a batch. The render thread applies the batch, computes the region of the window that changed, and asks the backend to redraw only that region.

| You change | Work in the next frame |
| --- | --- |
| A property that affects rendering | The control records its drawing again |
| `RenderTransform` or `Opacity` | Only the composition visual's transform or opacity changes; nothing is recorded again |
| A property that affects measure | Layout runs for the affected branch, then recording for what moved or changed |
| Nothing | No frame is drawn |

Non-retained full-frame export targets (such as [`ferroui-skia-svg`]({{BASE}}/rendering/svg-export/)'s `SvgRenderTarget`) can opt into `IRenderTarget::prefers_full_frame_rendering()`. When active and no intermediate-layer overlay is required, the compositor bypasses its retained bitmap intermediary, invalidates the full frame so unchanged siblings are included, and delivers original vector drawing commands directly. Destination contexts can also implement `IDrawingContextImpl::try_blit_layer` to audit resource affinity and CPU readability before blitting an offscreen layer.

## Composition animations

Animations of the composition layer run on the render thread. They keep running smoothly while the UI thread is busy, because no UI-thread work is needed per frame. `ElementComposition::get_element_visual` returns the composition visual of an element. Its properties, such as offset, scale, rotation, and opacity, take key-frame and expression animations (`create_expression_animation` on the compositor), and implicit animations (`create_implicit_animation_collection`) start an animation whenever a property changes. Transitions and key-frame animations of styles run on the UI thread through the property system and suit values that layout or bindings depend on.

## Composition simulations and property leases

`ferroui_base::rendering::composition` defines a domain-agnostic simulation contract so physics engines, spring choreographies, harmonic waves, audio-reactive shaders, or particle systems can drive composition visuals and GPU effects directly on the compositor's frame clock without triggering layout passes:

- **`ICompositionSimulation` and `SimulationMode`:** implement `ICompositionSimulation` and tag it with `SimulationMode` (`Physics`, `SpringDynamics`, `Harmonic`, `AudioReactive`, `Particles`, or `Custom(&'static str)`). Return `SimulationStepResult::Active` while in motion and `SimulationStepResult::Idle` once settled so the compositor automatically sleeps the frame clock until woken via `CompositionSimulationHandle::wake` or `Compositor::wake_simulations`.
- **RAII registration:** `Compositor::register_simulation` returns a `CompositionSimulationHandle` with `pause`, `resume`, `wake`, and automatic unregistration on drop. `HarmonicWaveSimulation` ships in `ferroui-base` as a built-in zero-physics reference mode, while [`ferroui-physics`]({{BASE}}/guides/physics/#compositor-simulation-and-gpu-shader-effects) provides `CompositorPhysicsSimulation`.
- **Reversible per-property leases (`SimulationVisualLease`):** keep one lease per `SimulationTarget` (`Composition(Rc<CompositionVisual>)` or `Visual(Ref<Visual>)`) and apply sparse `SimulationVisualPatch` updates through `ctx.apply_leased(&mut lease, &target, &patch)` (or `lease.apply`). Each lease claims only the properties it writes (`translation`, `offset`, `rotation_angle`, `scale`, `center_point`, `opacity`, and `effect`). Multiple leases can drive disjoint fields on the same visual; when two leases write the same field, the last writer owns it and releasing an older lease cannot undo the newer owner's write. Releasing the final owner restores the original handoff value or live UI source while preserving any differing direct application write.

```rust
use ferroui_base::rendering::composition::{
    SimulationTarget, SimulationVisualLease, SimulationVisualPatch,
};

let target = SimulationTarget::visual(card.clone());
let mut motion = SimulationVisualLease::new();
let mut fade = SimulationVisualLease::new();

motion.apply(&target, &SimulationVisualPatch::new().with_translation_2d(24.0, 0.0));
fade.apply(&target, &SimulationVisualPatch::new().with_opacity(0.6));

motion.release(); // Restores translation; `fade` still owns opacity.
fade.release();   // Restores the current UI opacity source.
```

## Effects

`Visual.Effect` applies an effect to a visual and its children: blur, drop shadow, and the shader effects of the effects library. Effects are compiled once per device and drawn on the GPU in every backend. See [effects and materials]({{BASE}}/theming/effects/).

## Custom GPU content

Three ways bring your own GPU work into a window:

- **A custom composition visual** (`Compositor::create_custom_visual` with a `CompositionCustomVisualHandler`) draws with the drawing context on the render thread, each frame it is invalidated, without UI-thread work.
- **`OpenGlControlBase`** gives a control an OpenGL context on platforms with OpenGL; the graphics contract crates `ferroui-opengl`, `ferroui-metal`, and `ferroui-vulkan` expose the platform devices to code that draws with them.
- **Imported GPU frames.** The media controls hand video and camera frames to the compositor as shared GPU textures, which the backends draw without copying them through memory.

## The render thread

On the desktop, the render thread is the default: the UI thread records and commits, and the render thread draws. During live window resize on macOS (Metal) and Windows (Direct2D), the compositor performs atomic synchronous commit-and-render passes and gates stale-size frames cooperatively across Skia, ProGPU, Quartz Metal, Vello Metal, IOSurface, and Direct2D to prevent rubber-banding or blank flashes. Set `FERROUI_RENDER_THREAD=0` to keep rendering on the UI thread while diagnosing a problem. In the browser, a page renders on its main thread unless the application is built with threads. See [threads and the dispatcher]({{BASE}}/concepts/threading/) and [inside the framework]({{BASE}}/overview/internals/#the-visual-tree-the-compositor-and-the-render-thread).

## Public APIs

- [`DrawingContext`]({{BASE}}/api/ferroui-base/media/struct-drawingcontext/) — drawing from `render`.
- [`Visual`]({{BASE}}/api/ferroui-base/struct-visual/) — `render`, `invalidate_visual`, `effect`, `render_transform`, `opacity`.
- [`Compositor`]({{BASE}}/api/ferroui-base/rendering/composition/struct-compositor/) and [`CompositionVisual`]({{BASE}}/api/ferroui-base/rendering/composition/struct-compositionvisual/) — the composition layer.
- [`ICompositionSimulation`]({{BASE}}/api/ferroui-base/rendering/composition/trait-icompositionsimulation/), [`SimulationVisualLease`]({{BASE}}/api/ferroui-base/rendering/composition/struct-simulationvisuallease/), and [`SimulationVisualPatch`]({{BASE}}/api/ferroui-base/rendering/composition/struct-simulationvisualpatch/) — composition simulations and reversible multi-owner property leases.
- [Physics engine and UI motion]({{BASE}}/guides/physics/) — `CompositorPhysicsSimulation` and GPU shader effects built on this contract.
- [Rendering backends]({{BASE}}/rendering/overview/) — the renderer that draws the composed tree.
