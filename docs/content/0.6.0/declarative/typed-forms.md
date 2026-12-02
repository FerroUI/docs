---
title: "Typed forms"
description: "Write selectors, grid lengths, paths, setter values, view model bindings, routes, resource keys, and control themes as Rust values the compiler checks."
---

Values that XAML writes as text, such as selectors, grid definitions, colors, key gestures, and path data, have typed forms in the declarative API. The compiler checks them: a misspelled class, key, or member does not compile, and an application that uses only typed forms links no parser for them. Text keeps working wherever it works in XAML; use it for values that come from data.

```rust
use ferroui_base::Visual;
use ferroui_controls::primitives::TemplatedControl;
use ferroui_view::prelude::*;

let view = rsx! {
    Grid { row_definitions: [auto(), star(1.0)],
        styles: [
            style(of::<Button>().class("accent"))
                .set(TemplatedControl::background_property(), rgb(0x0063B1))
                .nested(style(nesting().pointer_over()).set(Visual::opacity_property(), 0.85)),
        ],
        Border { box_shadow: shadow(0.0, 2.0, 4.0, argb(0x40000000)),
            Button { class: "accent", hot_key: ctrl(KeyCode::S), "Save" }
        }
    }
};
```

## The forms

| Value | Typed form | Text form | Guide |
| --- | --- | --- | --- |
| Selector | `of::<Button>().class("accent").pressed()`, `is_type`, `nesting`, `any`, `any_of`, and a method per declared pseudo-class | `style("Button.accent:pressed")` | [Styles, themes & motion]({{BASE}}/declarative/styling/) |
| Grid lengths | `row_definitions([auto(), star(1.0), px(40.0)])`; definitions update in place | `row_definitions("Auto,*,40")` | [Layout]({{BASE}}/concepts/layout/) |
| Path geometry | `path!("M...")`, checked at compile time and kept as static data; `path_data()` with `move_to`, `line_to`, `cubic_to`, `arc_to`, `close` | `Geometry::parse` | [Lists, async data & routing]({{BASE}}/declarative/patterns/#write-values-with-typed-forms) |
| Key gesture | `ctrl(KeyCode::S).shift()`, `alt`, `meta` | `KeyGesture::parse("Ctrl+Shift+S")` | [Lists, async data & routing]({{BASE}}/declarative/patterns/#write-values-with-typed-forms) |
| Transform | `translate(x, y).rotate(deg)`, `scale`, `skew`, `.matrix(..)` | `TransformOperations::parse(..)` | [Lists, async data & routing]({{BASE}}/declarative/patterns/#write-values-with-typed-forms) |
| Shadow, effect, brush | `shadow(..)`, `blur(..)`, `drop_shadow(..)`, `rgb(..)`, `argb(..)`, `linear_gradient(..)` | `BoxShadows::parse(..)`, `Effect::parse(..)`, `"#1E293B"` | [Lists, async data & routing]({{BASE}}/declarative/patterns/#write-values-with-typed-forms) |
| View model binding | `#[derive(ViewModel)]` declares accessors, notification, and a typed property from one field, bound as `Person::NAME.two_way()` | A `Binding` with a path | [Data binding]({{BASE}}/concepts/binding/) |
| Route | `#[derive(Route)]` with `#[route("/people/:id")]`, used with `typed_route`, `navigate_to`, and `current_route` | `route("/people/:id", ..)` | [Navigation]({{BASE}}/guides/navigation/#use-typed-routes) |
| Resource key | The generated `keys` module of each theme crate, with the value type of each key: `.dynamic_resource(property, keys::Name)` | The same call with `"Name"` | [Themes]({{BASE}}/theming/themes/#theme-resources) |
| Control theme | `control_theme::<T>()`, `control_template`, `.template_bind(..)`, `resource_dictionary()` | A control theme in XAML | [Custom controls]({{BASE}}/catalog/custom-controls/#write-the-theme-in-rust) |

The keyboard key is `KeyCode` in the prelude, because `Key` there is the key of an element among its siblings. Elements that name one color or one gradient share one brush, and elements that name one `path!` share one geometry.

## What the compiler checks

- A typed selector names a type that exists and pseudo-classes that the type declares.
- A grid length, a key gesture, a transform, and a path are values of their types; `path!` parses the path data when the crate compiles.
- A view model property is declared once, so its getter, its notification name, and its binding cannot disagree.
- A typed route's pattern is checked against the route's fields: a parameter with no field, a field with no parameter, or a field type without `FromStr` and `Display` does not compile.
- A typed resource key carries the type of its value, so `.dynamic_resource` of a brush property takes only brush keys. Theme trimming reads typed keys exactly.

## When to use text

Use text for values that are not known when the crate compiles: a color from a settings file, a path from a document, a route pattern from configuration, or a resource key from data. Text forms are parsed at run time and link the parser they need. A resource key that only data names must be listed as a [theme root]({{BASE}}/theming/trimming/#keep-controls-the-build-cannot-see).

[Components with XAML]({{BASE}}/declarative/xaml-interop/#map-xaml-to-builders) maps each XAML form to its builder.

## Public APIs

- [`style`]({{BASE}}/api/ferroui-view/prelude/style/function-style/) — styles with typed or text selectors.
- [`GridDefinitions`]({{BASE}}/api/ferroui-view/prelude/trait-griddefinitions/) — grid rows and columns.
- [`rsx`]({{BASE}}/api/ferroui-view-macros/proc_macro-rsx/) and [`component`]({{BASE}}/api/ferroui-view-macros/proc_macro-component/).
