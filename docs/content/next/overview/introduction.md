---
title: "Introduction to FerroUI"
description: "What FerroUI is, who it is for, and how its parts fit together: a cross-platform UI framework for Rust with a complete control library, themes, data binding, and GPU rendering."
---

FerroUI is a cross-platform UI framework for Rust. It gives a Rust application a complete set of controls, a styled property system with data binding, themes for five design languages, and a GPU composition renderer, and it runs the same application on macOS, Windows, Linux, iOS, Android, and in the browser.

An interface is written in one of two ways, over one control set:

- **Declarative Rust.** Builders for every control, an `rsx!` macro, fine-grained signals, and function components with hooks and a reconciler (`ferroui-view`).
- **XAML compiled to Rust.** Markup that the build of your crate compiles to Rust source, with compiled bindings, `{x:Bind}`, and themes trimmed to what the application uses. Markup can also be loaded at run time.

Both produce the same controls, use the same styles, resources, and bindings, and can be combined in one window.

## Who FerroUI is for

- **Rust developers building desktop, mobile, or web applications** who want a full control library and a proven UI architecture instead of assembling one from parts.
- **Teams that know WPF, WinUI, or another XAML framework.** The concepts carry over directly: dependency properties with value precedence, routed events, measure and arrange layout, control and data templates, resource dictionaries, data binding, commands, and MVVM. Public names stay close to those you know (`Button`, `TextBox`, `ICommand`, `INotifyPropertyChanged`), while the types underneath are idiomatic Rust.
- **Teams that work with components.** The declarative layer offers signals in the fine-grained style and components with `use_signal`, `use_effect`, context, and keyed lists in the React style, checked by the Rust compiler.
- **Applications that need data-heavy views.** The TreeDataGrid, charts, docking, rich text, a code editor, and 3D are part of the framework, together with Rx, DynamicData, and ReactiveUI for reactive view models.

## What you get

| Area | What FerroUI provides |
| --- | --- |
| Controls | Buttons, text input, items controls with virtualization, menus, pickers, calendar, navigation, pages, dialogs, the WinUI 3 controls, the TreeDataGrid, charts, rich text, inking, media, and 3D, each with automation peers for the platform accessibility APIs |
| Themes | WinUI 3, Fluent, Material 3 Expressive, macOS 26, and Simple, each with light and dark variants, covering every control |
| Object model | Styled and direct properties with value priorities, inheritance, coercion, and change notification; logical and visual trees; routed events; layout; input, focus, and gestures |
| Data | Compiled and reflection-style bindings, converters, multi-bindings, validation, data templates, and the Rx, DynamicData, ReactiveUI, and Splat libraries |
| Rendering | A compositor with a render thread, dirty-region tracking, composition animations, shader effects, and 3D; Skia as the reference renderer, with Vello and the native Quartz and Direct2D renderers as alternatives |
| Tools | Developer tools on F12, a Chrome DevTools Protocol endpoint, an MCP server, hot reload, and a visual XAML designer |

## A first look

A complete application with one component:

```rust
use ferroui_view::prelude::*;

#[component(rerender)]
fn Counter() -> Element {
    let count = use_signal(|| 0);
    rsx! {
        StackPanel { spacing: 8.0, margin: 16.0,
            TextBlock { text: format!("Clicked {} times", count.get()) }
            Button { on_click: move |_| count.update(|c| *c += 1), "Click" }
        }
    }
}

fn main() {
    ferroui_view::launch(|| rsx! { Window { title: "Counter", width: 320.0, height: 160.0, Counter {} } });
}
```

The same view in XAML:

```xml
<StackPanel xmlns="https://github.com/ferroui" Spacing="8" Margin="16">
  <TextBlock Text="{Binding Message}" />
  <Button Content="Click" Command="{Binding ClickCommand}" />
</StackPanel>
```

[Install FerroUI]({{BASE}}/start/installation/) and [build your first application]({{BASE}}/start/first-application/) to run it.

## How this documentation is organized

| Section | Read it to |
| --- | --- |
| [Get started]({{BASE}}/start/installation/) | Install the toolchain, run a sample, and create a project |
| How it works | Understand why FerroUI is built the way it is, its [architecture]({{BASE}}/overview/architecture/), its [internals]({{BASE}}/overview/internals/), and the [programming patterns]({{BASE}}/overview/patterns/) it supports |
| [Concepts]({{BASE}}/concepts/application-model/) | Learn the application model, [properties]({{BASE}}/concepts/properties/), layout, input, styling, resources, binding, threading, and the compositor |
| [Declarative Rust]({{BASE}}/declarative/overview/) and [XAML]({{BASE}}/xaml/overview/) | Write views in either form and combine them |
| [Data & actions]({{BASE}}/guides/mvvm/) and [reactive libraries]({{BASE}}/reactive/overview/) | Connect state, commands, forms, lists, and navigation |
| [Controls]({{BASE}}/controls/) | Find a control and the libraries built on the control set |
| [Theming]({{BASE}}/theming/themes/), [rendering]({{BASE}}/rendering/overview/), [platforms]({{BASE}}/platforms/desktop/), and [text]({{BASE}}/text/fonts/) | Choose a theme and a renderer, and ship on each platform |
| [Reference]({{BASE}}/api/) | Look up every public Rust API and every registered control property |

## Versions

FerroUI is released as a set of crates at one version; every FerroUI dependency names the same version. This documentation has one version per release and a `next` version that follows the main branch. Pages in `next` mark what is new since 0.6.0. See [status and support]({{BASE}}/overview/status/) for what each release covers and [versions & migration]({{BASE}}/releases/versions/) for upgrading.

## Continue

- [Why FerroUI]({{BASE}}/overview/why-ferroui/): the problems it solves and when to choose it.
- [Architecture]({{BASE}}/overview/architecture/): the layers, the frame pipeline, and the crates.
- [Your first application]({{BASE}}/start/first-application/).
