---
title: "Why FerroUI"
description: "The problems FerroUI solves, the properties it is built for, when to choose it, and the trade-offs to weigh."
---

FerroUI exists so that a Rust application can have the user interface of a mature desktop framework, on every platform the application targets, without leaving Rust. This page describes the properties FerroUI is built for and the trade-offs to weigh before you choose it.

## One Rust code base for native and browser applications

A FerroUI application is one Rust crate graph. The same views, view models, styles, and resources run on macOS, Windows, Linux (X11, Wayland, and the framebuffer), iOS, Android, and in the browser through WebAssembly. Each platform has a backend crate that supplies windows or views, input, input methods, clipboard, drag and drop, accessibility, and the graphics surface; the application selects them on its builder and keeps its own code platform-neutral. A headless platform runs the same application without a screen for tests, and a VNC server shows it remotely.

## A complete control library and themes

FerroUI ships the controls an application needs instead of a minimal core: text input with input methods, items controls with virtualization, menus, pickers, calendar, navigation, pages, dialogs, the WinUI 3 controls, the TreeDataGrid, charts, rich text, inking, media, a code editor, and 3D. Every control has an automation peer and a template in each of the five themes: WinUI 3, Fluent, Material 3 Expressive, macOS 26, and Simple, with light and dark variants and high contrast support in the WinUI theme.

## A proven architecture

The core model is the one the XAML family of frameworks refined over two decades in WPF, WinUI, and the .NET UI ecosystem:

- styled and direct properties with value precedence, inheritance, coercion, and change notification;
- routed events that tunnel and bubble through the tree;
- two-pass measure and arrange layout;
- control templates, data templates, resource dictionaries, styles with selectors, and themes;
- data binding, commands, and MVVM;
- a compositor that records on the UI thread and draws on a render thread.

FerroUI carries this model to Rust with idiomatic types: `Result` errors, `Drop` guards for subscriptions, futures on the UI dispatcher, standard collections, and `std::time::Duration`. The names stay close to the ones developers know, so knowledge, markup, and designs carry over. The reactive libraries (Rx, DynamicData, ReactiveUI, and Splat), the behaviors library, the TreeDataGrid, and the LiveCharts engines are ports of their established designs, with their test suites. The repository tracks the port member by member: of the 36,188 members in the 39 projects in scope, 30,292 have a counterpart and 5,829 are waived with a recorded reason, and all 7,363 applicable tests of those projects exist in FerroUI ([tracking](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/TRACKING.md), [tests](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/TESTS.md)).

## Declarative Rust or compiled XAML over one control set

Write views in the form that suits the team and the screen:

- **Declarative Rust** with builders, `rsx!`, signals, and components with hooks. Property names and value types are checked by the compiler, and a property that follows a signal updates without running any other code.
- **XAML compiled to Rust** with compiled bindings and `{x:Bind}`. The build turns markup into Rust source, so a misspelled member is a build error and nothing is looked up by name at run time.

The two forms share the controls, styles, resources, and bindings. A component can host XAML, and a XAML view can host a component.

## GPU rendering

Rendering goes through a compositor with its own render thread on the desktop. Layout and recording happen on the UI thread; the render thread draws the committed frame, so drawing does not block input. Effects run as GPU shaders, composition animations run on the render thread, and 3D scenes draw on the GPU in every backend. Skia is the reference renderer (Graphite on Metal; Ganesh on OpenGL, ANGLE, WebGL, and Vulkan; or software), and every other backend is measured against it.

## Size and start-up, measured

Every FerroUI application links the framework, so the framework treats hello world as the floor of every application and holds it with measurements. Themes are compiled and trimmed to the parts an application uses, type tables are registered only where something looks types up by name, and shipped builds abort on panic instead of unwinding. In 0.6.0, hello world built with the `dist` profile is 15.92 MB on macOS (stripped), and the first paint of a sampled first start went from 814 ms to 137 ms over the release. A local performance gate holds frame cost, start-up, and size for every change to the framework. See [binary size and build profiles]({{BASE}}/performance/build-profiles/).

## Safe Rust APIs

The controls, markup, XAML, and theme crates contain no `unsafe` code. `unsafe` is confined to a small part of the object model core and to the rendering, text shaping, platform, and interop backends, where the framework talks to the operating system and the GPU.

## When to choose FerroUI

Choose FerroUI when:

- the application is written in Rust and needs a full desktop-class control set, not only drawing primitives;
- it must run natively on desktop and mobile and also in the browser from one code base;
- the team knows XAML, WPF, or WinUI and wants that model, or wants React-style components, or both;
- it needs data-heavy views such as grids, charts, docking, rich text, or a code editor;
- size, start-up, and frame time matter and should be measured, not assumed.

## Trade-offs to weigh

- **Binary size of a complete framework.** A FerroUI executable carries a control library, a property system, text shaping, and a GPU renderer. Theme trimming, `dist` builds, and opt-in libraries keep it as small as the features allow, but it is not the size of a minimal immediate-mode toolkit. A browser module is a substantial download; load it on demand.
- **A rich model.** The model is complete: properties with priorities, templates, resources, and bindings. It pays off in larger applications; a very small tool may not need it.
- **Renderer choice.** Skia is the default and the best-tested renderer. Vello and the native Quartz and Direct2D renderers are alternatives with a narrower record of use.
- **Verification scope.** Platforms are verified in continuous integration, in virtual machines, in the iOS simulator, and on the Android emulator, not on a range of physical devices.
- **Unpublished parts.** The C ABI, the docking library, the ribbon library, and the on-screen keyboard component are built from the repository and are not on crates.io.

The [status and support]({{BASE}}/overview/status/) page lists the state of every backend, platform, and unpublished part for this version.

## Continue

- [Architecture]({{BASE}}/overview/architecture/): the layers and how a frame reaches the screen.
- [Programming patterns]({{BASE}}/overview/patterns/): components, MVVM, x:Bind, Rx, and the other patterns FerroUI supports.
- [Install FerroUI]({{BASE}}/start/installation/).
