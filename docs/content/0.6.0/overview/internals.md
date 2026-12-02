---
title: "Inside the framework"
description: "How FerroUI works underneath: the object model and value store, routed events, layout passes, the styling and theme pipeline, the compositor and render thread, backend contracts, text, threading, and size design."
---

This page describes the mechanisms under the public API, for readers who write controls, diagnose behavior, or want to know what a line of application code costs. Each section links the design record in the FerroUI repository that has the full detail.

## The object model

A framework object is a Rust struct whose first field is its base class, declared with `ferro_class!`. The macro gives the class its type information, its place in the class hierarchy, and its virtual members, which are traits named after the class (`VisualImpl`, `LayoutableImpl`, `ControlImpl`). A subclass overrides a virtual by implementing the trait function and calls the base implementation with the generated `parent_` function.

```rust
impl LayoutableImpl for Badge {
    fn measure_override(this: &Self, available_size: Size) -> Size {
        let size = Self::parent_measure_override(this, available_size);
        Size::new(size.width.max(16.0), size.height.max(16.0))
    }
}
```

Objects are reference counted and owned by the thread that created them. `Ref<T>` is a strong handle; it upcasts for free (`.upcast()`) and downcasts with `.cast::<T>()` or tests with `.is::<T>()`. Parents and back pointers are `WeakRef<T>`, children are strong, so a tree is released when its root is. A class is initialized once per thread, base classes first, when it is first used: its properties are registered and its static constructor runs.

See [objects and properties]({{BASE}}/concepts/properties/). Design record: [the porting guide, "Classes"](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/PORTING-GUIDE.md#classes).

## The property system and the value store

A control's state lives in registered properties:

- **Styled properties** (`StyledProperty<T>`) take values from several sources at once and resolve one effective value. They support inheritance down the logical tree, coercion, validation, and a default binding mode.
- **Direct properties** keep their value in a field of the object and raise change notifications; they suit values a control computes itself, such as a selected item.
- **Attached properties** are defined by one class and set on another, such as `Grid.Row` on a child of a grid.

A class declares all its properties in one `ferro_properties!` block, so every property can be found by name for markup and bindings as soon as the class is initialized.

The value store of an object keeps, for each styled property, the values of its sources in frames ordered by priority. The effective value is the value of the highest-priority source:

| Priority | Source |
| --- | --- |
| `Animation` | A running animation |
| `LocalValue` | A value set in code or markup, or a binding set locally |
| `StyleTrigger` | A style whose selector has conditions, such as `:pointerover` |
| `Template` | A template binding or a value set by a template |
| `Style` | A style setter or a control theme |
| `Inherited` | A value inherited from an ancestor |
| Default | The property's registered default, or the metadata of the owning class |

A setter in a style therefore never overrides a local value, and an animation overrides both while it runs. `set_current_value` changes the effective value without replacing the source that owns it, which is how a control updates a value that a binding or style supplies. A change notification is raised only when the effective value changes. A class registers which properties affect measure, arrange, or rendering (`affects_measure`, `affects_arrange`, `affects_render`), so a change invalidates exactly what depends on it.

Values stay typed: each property value type implements `StyledValue`, which tells the store how to keep it, and the store reads and writes through one shared implementation under a thin typed accessor. A property read in the shipped build is small enough to inline.

Design records: [the porting guide, "Properties"](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/PORTING-GUIDE.md#properties) and [binary size, the property core](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/binary-size.md).

## Routed events and input

A routed event travels the tree with one of three strategies (`RoutingStrategies`): `DIRECT` raises it on its source only, `TUNNEL` travels from the root down to the source, and `BUBBLE` travels from the source up to the root. Input events such as `PointerPressed` and `KeyDown` tunnel first and then bubble, so a parent can observe or stop input before its child handles it. `add_handler` listens to the direct and bubble routes of unhandled events; `add_handler_with` selects the routes and, with `handled_events_too`, also receives events that a handler already marked handled.

Input arrives from the platform as raw events. The input manager routes them to the pointer, keyboard, and touch devices, which hit-test the visual tree, track capture and the pointer-over state, and raise the routed events (`PointerPressed`, `KeyDown`, `TextInput`, and the rest) on the element they target. The focus manager keeps the focused element per focus scope, and keyboard navigation moves focus with Tab and the arrow keys. Gesture recognizers turn pointer sequences into taps, holds, pinches, and scrolls. See [input and routed events]({{BASE}}/concepts/input/).

## The layout passes

Layout runs in two passes over the invalid parts of the tree:

1. **Measure.** A parent calls `measure` on each child with the space it can offer. The child's `measure_override` returns the size it wants, after margins, minimum and maximum sizes, and fixed sizes are applied around it.
2. **Arrange.** The parent calls `arrange` with the final rectangle of each child. The child's `arrange_override` positions its own children and returns the size it used.

The layout manager keeps queues of controls whose measure or arrange is invalid and processes them once per frame, parents before children, until the tree is valid. A control is measured again only when its available size changed or it was invalidated. Layout rounding snaps sizes and positions to device pixels so edges stay sharp at every scale.

See [layout]({{BASE}}/concepts/layout/).

## The styling and theme pipeline

A style has a selector and setters. Selectors match by type, class, name, pseudo-class (`:pointerover`, `:pressed`, `:focus`), property value, and position in the tree, including `/template/` to reach into a control's template. When a control is attached to the tree, the styles in scope are matched against it; a style whose selector depends on state subscribes to that state and applies or removes its setters as the state changes. A candidate index finds the styles that can match a control's type and classes, so a control is not compared with every style, and a batch of style changes reevaluates only the controls it can affect.

A **control theme** is a style keyed by a control type that supplies the control's template and default values. A **template** is a factory: each control instance gets its own copy of the template's visual tree, with template bindings to the control's properties.

The five themes are written in XAML and compiled to Rust when the theme crate is built:

- **Compiled, not loaded.** Values are converted at compile time, bindings are compiled to typed accessors, and nothing in a theme looks a type or member up by name at run time.
- **Deferred resources.** Brush and alias resources are rows in static tables that are built the first time a resource is looked up, so start-up does not construct resources no control asks for.
- **Units and trimming.** Each control's document is a unit with a recorded graph of the keys and types it defines and uses. The build of an application computes the units its markup and code reach and constructs the theme with only those parts; the linker removes the rest.

See [styles and templates]({{BASE}}/concepts/styling/) and [theme trimming]({{BASE}}/theming/trimming/). Design record: [compiled XAML themes](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/xaml-themes.md).

## The visual tree, the compositor, and the render thread

The **logical tree** is the application's content: a window, its panels, and their children. The **visual tree** adds what templates create: the borders, presenters, and parts that make a control visible. Rendering walks the visual tree.

The compositor has two halves:

- **The client half** lives on the UI thread. The compositing renderer keeps one composition visual per visual, with its transform, opacity, clip, effect, and the render data the visual recorded through `DrawingContext`. Changes to these objects are written into a batch.
- **The server half** owns the composed tree and draws it. A commit hands the batch to the server compositor, which applies it, tracks the dirty region, runs composition animations, and asks the rendering backend to draw the dirty part of each target.

On the desktop the server compositor runs on a render thread driven by the display's render timer, under a compositor lock; the UI thread commits and goes back to input. Render resources that cross the boundary (brushes, pens, geometries, bitmaps, glyph runs) are immutable and thread-safe. `FERROUI_RENDER_THREAD=0` keeps rendering on the UI thread, which is useful when diagnosing. The headless platform renders on its UI thread, and the browser renders on the page's main thread unless the application is built with threads, in which case rendering moves to a worker that owns the canvas.

See [rendering and the compositor]({{BASE}}/concepts/compositor/). Design records: [the render thread](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/render-thread.md) and [the browser render worker](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/browser-render-worker.md).

## Drawing contexts and the backend contracts

Controls draw through `DrawingContext`: rectangles, ellipses, geometry, glyph runs, images, with brushes, pens, transforms, clips, opacity, and layers. Under it, a rendering backend implements the contracts of `ferroui_base::platform`:

| Contract | Role |
| --- | --- |
| `IPlatformRenderInterface` | Creates geometry, bitmaps, glyph runs, and render target contexts |
| `IDrawingContextImpl` | Draws into a target; extended by optional capabilities such as layer effects |
| `IFontManagerImpl` | Lists installed fonts, matches families, and falls back by character |
| `ITextShaperImpl` | Shapes text into glyphs |

Every rendering feature is drawn on the GPU by the Skia and Vello backends. A drawing context that lacks a capability reports it, and only then does the compositor draw the CPU reference of that feature instead. Effects follow the model of WinUI's effect factory: a program is compiled once and receives its uniforms per draw. Backends also import external GPU objects, such as video and camera frames, as textures without a copy through the CPU.

See [choose a renderer]({{BASE}}/rendering/overview/). Design record: [GPU rendering in every backend](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/gpu-rendering.md).

## Text shaping and layout

Text goes through three stages:

1. **Font selection.** The font manager resolves a family, weight, style, and stretch to a typeface and falls back by character and language when a face lacks a glyph. Applications add fonts from embedded collections, files, or web fonts.
2. **Shaping.** The text shaper turns runs of text into positioned glyphs. HarfBuzz is the shaper beside Skia and Vello; the native renderers use Core Text on Apple platforms and DirectWrite on Windows.
3. **Layout.** `TextLayout` and the text formatter break shaped runs into lines by the Unicode line breaking rules, apply bidirectional ordering, trimming, wrapping, and alignment, and produce glyph runs for the drawing context.

The Skia backend renders glyphs with the platform's text rendering settings: ClearType contrast and gamma on Windows, greyscale antialiasing on high-density displays, and color emoji.

See [fonts]({{BASE}}/text/fonts/) and [shaping and rendering]({{BASE}}/text/shaping/). Design record: [text rendering](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/text-rendering.md).

## Threading and the dispatcher

Framework objects belong to the UI thread. The dispatcher of that thread runs jobs by priority (`DispatcherPriority`): `SEND` and `NORMAL` work, data binding, rendering (`RENDER`), `LOADED`, `INPUT`, and `BACKGROUND` and the idle priorities, from highest to lowest. Work from another thread reaches the UI thread through `Dispatcher::ui_thread().post(action, priority)`, whose closure must be `Send`.

Asynchronous work is a future driven by the dispatcher. `spawn_local` and `start_local` run a future on the UI thread and return a `JoinHandle`; the future continues at the priority of the job that awaited it. Blocking work runs on another thread, and its plain-data result comes back to the UI thread to update controls. See [threads and the dispatcher]({{BASE}}/concepts/threading/) and [async work]({{BASE}}/guides/async/).

## Memory and size design

The framework is designed so that what an application does not use is not linked:

- **Unused code is unreachable.** There is no start-up list that names every type, control, or converter. A type registers itself when it is first used. The tables of types, which look types up by name, are the `type-tables` feature of `ferroui-base`, enabled only by what needs them: the run-time XAML loader, the designer, the developer tools, hot reload, and the declarative API.
- **Themes are trimmed** to the units an application reaches, as described above.
- **Generic code is thin.** A typed accessor converts at the edge and calls one shared implementation, so a property type does not copy the property core.
- **Errors are `Result`, panics are bugs.** No production path uses a panic for an expected error, so shipped builds use `panic = "abort"` and carry no unwind tables. The `dist` profile adds full link-time optimization and strips symbols.

Design record: [binary size](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/binary-size.md). To apply the same settings to your application, see [binary size]({{BASE}}/performance/size/) and [build profiles]({{BASE}}/performance/build-profiles/).

## Continue

- [Architecture]({{BASE}}/overview/architecture/): the layers and the frame pipeline.
- [Programming patterns]({{BASE}}/overview/patterns/).
- [Write a custom control]({{BASE}}/catalog/custom-controls/).
