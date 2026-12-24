---
title: "Crate index"
description: "Every crate FerroUI publishes, grouped by purpose, with what it is for and a link to its API reference, and the parts built from the repository."
---

FerroUI is a set of crates released together at one version: name the same version for every FerroUI crate. Most applications start from a few of them:

| You are writing | Start with |
| --- | --- |
| A declarative Rust application | `ferroui-view` with its `desktop` feature (or a Vello feature) |
| An application with compiled XAML | `ferroui-base` (feature `markup-functions`), `ferroui-controls`, `ferroui-markup`, `ferroui-markup-xaml`, `ferroui-desktop`, a theme crate, and `ferroui-build` as a build dependency |
| An application from one dependency | `ferroui`, the facade, with features for platforms, themes, and libraries |
| A reactive MVVM application | `ferroui-reactiveui-controls`, with `ferroui-dynamic-data` for reactive collections |

A crate linked here has an API reference in this documentation, extracted for the platforms the documentation builds. The other crates are platform or build crates documented in the FerroUI repository.

## Core

| Crate | Purpose |
| --- | --- |
| [`ferroui-ident-macros`]({{BASE}}/api/ferroui-ident-macros/) | The macro that joins identifiers inside the declarative macros of FerroUI |
| [`ferroui-protranslate-core`]({{BASE}}/api/ferroui-protranslate-core/) | Framework-independent translation, culture and globalization services for FerroUI |
| [`ferroui-protranslate-formats`]({{BASE}}/api/ferroui-protranslate-formats/) | Loss-aware localization catalog import and export for ProTranslate |
| [`ferroui-system`]({{BASE}}/api/ferroui-system/) | The parts of the .NET base class library that FerroUI and its reusable libraries share: thread-local variables for every target, events, property and collection change notification, cancellation |
| [`ferroui-base`]({{BASE}}/api/ferroui-base/) | The base library of FerroUI: the property system, layout, input, styling, media, text, animation, data binding and the compositor |
| [`ferroui-media`]({{BASE}}/api/ferroui-media/) | Shared frame, event and renderer-host contracts for portable media |
| [`ferroui-media-camera`]({{BASE}}/api/ferroui-media-camera/) | Portable camera discovery, capture sessions and owned photos |
| [`ferroui-media-qr`]({{BASE}}/api/ferroui-media-qr/) | Optional offline QR analysis of shared camera frames |
| [`ferroui-media-video`]({{BASE}}/api/ferroui-media-video/) | Portable video playback sources, players and playback sessions |
| [`ferroui-reactive`]({{BASE}}/api/ferroui-reactive/) | A port of Rx.NET (System.Reactive) for FerroUI: observable sequences, their operators, schedulers, disposables and subjects, independent of the user interface |
| [`ferroui-dynamic-data`]({{BASE}}/api/ferroui-dynamic-data/) | A port of DynamicData for FerroUI: reactive collections, change sets, observable caches and lists with their operators, independent of the user interface |
| [`ferroui-reactive-testing`]({{BASE}}/api/ferroui-reactive-testing/) | A port of Microsoft.Reactive.Testing for ferroui-reactive: the virtual-time test scheduler, recorded notifications, hot and cold test observables and their assertions |
| [`ferroui-splat`]({{BASE}}/api/ferroui-splat/) | A port of Splat for FerroUI: the service locator with its dependency resolvers, logging, mode detection, feature usage tracking and the application builder, independent of the user interface |
| [`ferroui-dependency-injection`]({{BASE}}/api/ferroui-dependency-injection/) | Microsoft.Extensions.DependencyInjection for Rust: thread-local services, scopes, keyed resolution and constructor factories, independent of the user interface |
| [`ferroui-reactiveui`]({{BASE}}/api/ferroui-reactiveui/) | A port of ReactiveUI for FerroUI, in its System.Reactive flavour with the run time of ReactiveUI.Binding: reactive objects, commands, property observation, bindings, view location, activation and routing for MVVM, independent of the user interface |
| [`ferroui-reactiveui-testing`]({{BASE}}/api/ferroui-reactiveui-testing/) | A port of ReactiveUI.Testing for ferroui-reactiveui: running code with test schedulers, the builders of test data and the helpers of tests of view models |
| [`ferroui-media3d`]({{BASE}}/api/ferroui-media3d/) | WPF-style 3D for FerroUI: the Media3D values, and the scene model of Viewport3D |
| [`ferroui-physics`]({{BASE}}/api/ferroui-physics/) | Standalone hardware-accelerated 2D physics and UI motion engine: rigid bodies, CCD, joints, XPBD cloth and soft bodies, SIMD and wgpu GPU compute particles, analytical UI springs, visual-tree bindings, and compositor simulations |
| [`ferroui-nodegraph`]({{BASE}}/api/ferroui-nodegraph/) | Grasshopper-style parametric node graph and DataTree evaluation engine, headless GraphRuntime host API, optional physics nodes, and native-control FerroUI visual editor |
| [`ferroui`]({{BASE}}/api/ferroui/) | FerroUI in one dependency: the facade crate that re-exports the common crates under short names, with a prelude and features that choose the platform, the theme and the backends |

## Controls and themes

| Crate | Purpose |
| --- | --- |
| [`ferroui-fonts-web-core`]({{BASE}}/api/ferroui-fonts-web-core/) | The standards of web fonts for FerroUI: @font-face, font matching, WOFF, WOFF2 and sanitizing |
| [`ferroui-static-view-locator-macros`]({{BASE}}/api/ferroui-static-view-locator-macros/) | The attributes #[static_view_locator] and #[static_view_mapping] of ferroui-static-view-locator |
| [`ferroui-edit-core`]({{BASE}}/api/ferroui-edit-core/) | FerroEdit's UTF-16 document, persistent snapshots, undo, editing, search, folding, completion and snippets |
| [`ferroui-livecharts`]({{BASE}}/api/ferroui-livecharts/) | LiveCharts2 chart calculation, geometry, interaction and animation for FerroUI |
| [`ferroui-controls`]({{BASE}}/api/ferroui-controls/) | The controls of FerroUI: the application model, top levels, the control set and automation peers |
| [`ferroui-controls-icons`]({{BASE}}/api/ferroui-controls-icons/) | The bitmap icons of FerroUI: BitmapIcon and ImageIcon of WinUI, in a crate an application links only when it uses them |
| [`ferroui-controls-virtual-image`]({{BASE}}/api/ferroui-controls-virtual-image/) | Memory-bounded, virtualization-aware asynchronous image loading pipeline, LRU memory and SHA-256 disk caches, prefetcher, `VirtualImage`, and attached loaders |
| [`ferroui-controls-password-box`]({{BASE}}/api/ferroui-controls-password-box/) | The PasswordBox of FerroUI, a port of the control of WinUI on TextBox |
| [`ferroui-controls-pdf`]({{BASE}}/api/ferroui-controls-pdf/) | GPU-rendered PDF viewer control (`PdfView`, `PdfDocument`, `PdfPage`): PDFium content-stream parsing, virtualized pages, GPU page texture caching, text selection, search, outlines, metadata, and accessibility; see [PDF viewer]({{BASE}}/catalog/pdf/) |
| [`ferroui-controls-split-menu`]({{BASE}}/api/ferroui-controls-split-menu/) | The SplitMenuFlyoutItem of FerroUI, a menu item with a primary action and a submenu, after the control of WinUI |
| [`ferroui-fonts-inter`]({{BASE}}/api/ferroui-fonts-inter/) | The Inter font family as an embedded font collection of FerroUI |
| [`ferroui-media-controls`]({{BASE}}/api/ferroui-media-controls/) | Composited shared-texture presenters for FerroUI |
| [`ferroui-media-camera-controls`]({{BASE}}/api/ferroui-media-camera-controls/) | Portable composited camera preview, independently of video controls |
| [`ferroui-media-video-controls`]({{BASE}}/api/ferroui-media-video-controls/) | Composited video presentation and accessible playback controls |
| [`ferroui-reactiveui-controls`]({{BASE}}/api/ferroui-reactiveui-controls/) | The integration of ReactiveUI with FerroUI: the scheduler of the dispatcher, property observation and command binding for FerroUI objects, activation, the reactive views and view hosts, the data-template hook, suspension and use_reactive_ui on the application builder |
| [`ferroui-static-view-locator`]({{BASE}}/api/ferroui-static-view-locator/) | View locators generated at build time for FerroUI: view models mapped to views by naming convention, contracts and explicit mappings, without reflection |
| [`ferroui-textmate-grammars`]({{BASE}}/api/ferroui-textmate-grammars/) | Optional language packages, TextMate grammars and themes for FerroUI |
| [`ferroui-textmate`]({{BASE}}/api/ferroui-textmate/) | TextMate grammar execution, incremental tokenization and themes for FerroUI |
| [`ferroui-treedatagrid-core`]({{BASE}}/api/ferroui-treedatagrid-core/) | The framework-neutral part of FerroUI's TreeDataGrid: flat and hierarchical sources, columns, rows, sorting, expansion, and row and cell selection |
| [`ferroui-view-macros`]({{BASE}}/api/ferroui-view-macros/) | The rsx! and #[component] macros of ferroui-view, the declarative Rust API of FerroUI |
| [`ferroui-xaml-behaviors-animations`]({{BASE}}/api/ferroui-xaml-behaviors-animations/) | Reusable animations of the FerroUI behaviors: key-frame animation factories and runners, composition animation catalogs (entrance, exit, attention and motion presets), fade, scale, rotate, slide, tilt, orbit and parallax effects, the selection indicator animation and transition helpers |
| [`ferroui-controls-charts`]({{BASE}}/api/ferroui-controls-charts/) | Native FerroUI charts: line, area and bar series, category and calendar axes, legends, markers and labels |
| [`ferroui-controls-livecharts`]({{BASE}}/api/ferroui-controls-livecharts/) | Native FerroUI chart controls using the LiveCharts2 Rust chart engines |
| [`ferroui-controls-repeater`]({{BASE}}/api/ferroui-controls-repeater/) | The ItemsRepeater of FerroUI, a port of the Repeater of WinUI: virtualizing stack, uniform grid, flow and lined-flow layouts, element factories, recycling, phasing, transitions and selection |
| [`ferroui-dialogs`]({{BASE}}/api/ferroui-dialogs/) | The managed dialogs of FerroUI: the managed file chooser, the managed storage provider and the about dialog |
| [`ferroui-edit`]({{BASE}}/api/ferroui-edit/) | FerroUI code editor control with virtualized text layout, document services and TextMate highlighting |
| [`ferroui-fonts-web`]({{BASE}}/api/ferroui-fonts-web/) | Web fonts for FerroUI: @font-face, the CSS Font Loading API, WOFF and WOFF2 |
| [`ferroui-resources-web`]({{BASE}}/api/ferroui-resources-web/) | Cross-platform asynchronous web resource transports (HTTP/HTTPS, browser `fetch()`, SHA-256 disk cache) and `AppBuilder` integration for FerroUI |
| [`ferroui-protranslate`]({{BASE}}/api/ferroui-protranslate/) | Native FerroUI bindings, attached properties and XAML extensions for ProTranslate localization |
| [`ferroui-themes-fluent`]({{BASE}}/api/ferroui-themes-fluent/) | The FerroUI Fluent theme: control themes, colour palettes and resources for the control set, in light and dark variants |
| [`ferroui-controls-treedatagrid`]({{BASE}}/api/ferroui-controls-treedatagrid/) | The TreeDataGrid control of FerroUI: hierarchical and tabular data in one virtualizing view, with sorting, selection, editing, drag and drop and its control themes |
| [`ferroui-themes-macos`]({{BASE}}/api/ferroui-themes-macos/) | The FerroUI macOS 26 theme: compiled control templates, semantic materials and accessible motion |
| [`ferroui-themes-material`]({{BASE}}/api/ferroui-themes-material/) | Android Material 3 Expressive theme for FerroUI with compiled XAML, light and dark color schemes, expressive motion and touch-first control templates |
| [`ferroui-themes-simple`]({{BASE}}/api/ferroui-themes-simple/) | The FerroUI Simple theme: control themes and resources for the control set, in light and dark variants |
| [`ferroui-controls-color-picker`]({{BASE}}/api/ferroui-controls-color-picker/) | The colour picker library of FerroUI: ColorPicker, ColorView, ColorSpectrum, ColorSlider, ColorPreviewer, the colour palettes and their control themes |
| [`ferroui-devtools`]({{BASE}}/api/ferroui-devtools/) | Opt-in Chrome DevTools Protocol target for FerroUI applications |
| [`ferroui-themes-winui`]({{BASE}}/api/ferroui-themes-winui/) | The FerroUI WinUI theme: the control styles, templates and theme resources of WinUI 3, in light, dark and high contrast variants |
| [`ferroui-controls-flip-view`]({{BASE}}/api/ferroui-controls-flip-view/) | The FlipView of FerroUI, a port of the control of WinUI on Carousel, with its navigation buttons and its own control theme |
| [`ferroui-controls-items-view`]({{BASE}}/api/ferroui-controls-items-view/) | The ItemsView of FerroUI, a port of WinUI's ItemsView and ItemContainer, with its own control themes |
| [`ferroui-controls-teaching-tip`]({{BASE}}/api/ferroui-controls-teaching-tip/) | The TeachingTip of FerroUI, a port of the control of WinUI on a popup, with its own control theme |
| [`ferroui-diagnostics`]({{BASE}}/api/ferroui-diagnostics/) | The developer tools of FerroUI: the logical and visual trees, the properties and their value sources, routed events, the layout explorer and screenshots of a running application |
| [`ferroui-controls-inking`]({{BASE}}/api/ferroui-controls-inking/) | The inking controls of FerroUI, a port of WinUI's: InkCanvas, the InkPresenter services, stencils, custom drying, InkToolbar with its WinUI theme, the portable ink format and the clipboard, and the ink services of Windows |
| [`ferroui-view`]({{BASE}}/api/ferroui-view/) | A declarative Rust API for FerroUI user interfaces without XAML: element builders generated for every control, an rsx! macro, signals that properties follow, components that run again with hooks and a reconciler |
| [`ferroui-xaml-interactivity`]({{BASE}}/api/ferroui-xaml-interactivity/) | The behaviors object model of FerroUI: attached behavior collections, behaviors, triggers and actions on objects and styled elements, their lifecycle, and the templates that let styles set them |
| [`ferroui-xaml-interactions`]({{BASE}}/api/ferroui-xaml-interactions/) | The classic triggers and actions of the FerroUI behaviors: event, data and timer triggers, property, method and command actions, clipboard actions and storage pickers |
| [`ferroui-xaml-interactions-custom`]({{BASE}}/api/ferroui-xaml-interactions-custom/) | The custom behaviors, triggers and actions of FerroUI: about 330 behaviors for specific controls, input, focus, validation, commands, windows, dialogs and services |
| [`ferroui-xaml-interactions-draganddrop`]({{BASE}}/api/ferroui-xaml-interactions-draganddrop/) | Drag and drop behaviors of FerroUI: dragging context data, typed data, panels and files between controls and with the system, drop targets with handlers and commands, file and text drops, tree view drop handling, and an in-process managed drag with a preview window |
| [`ferroui-xaml-interactions-draggable`]({{BASE}}/api/ferroui-xaml-interactions-draggable/) | Draggable behaviors of FerroUI: moving elements in a canvas, in a grid or by a translation, reordering the items of an items control with an optional placeholder, scrolling a scroll viewer while dragging, and the styles that make tab controls, list boxes, canvases and grids draggable |
| [`ferroui-xaml-interactions-events`]({{BASE}}/api/ferroui-xaml-interactions-events/) | Behaviors and triggers of the input events of FerroUI: a trigger and an abstract behavior per pointer, key, focus, gesture, text input and drag-and-drop routed event |
| [`ferroui-xaml-interactions-reactiveui`]({{BASE}}/api/ferroui-xaml-interactions-reactiveui/) | The ReactiveUI behaviors of FerroUI: actions that navigate a ReactiveUI router (navigate, navigate back, navigate and reset, clear the stack, navigate to a view model the service locator resolves) and the trigger that runs its actions when a ReactiveUI interaction is handled |
| [`ferroui-xaml-interactions-responsive`]({{BASE}}/api/ferroui-xaml-interactions-responsive/) | Responsive behaviors of FerroUI: style classes switched by the width, the height and the aspect ratio of a control |
| [`ferroui-xaml-behaviors`]({{BASE}}/api/ferroui-xaml-behaviors/) | The behaviors, triggers and actions of FerroUI in one crate: the object model, the classic interactions, the custom behaviors, events, drag and drop, responsive classes and animations, each behind a feature |

## Markup and build

| Crate | Purpose |
| --- | --- |
| `ferroui-build-scan` | The build-time type model of FerroUI and the source scanner that fills it: what a build script exports of a crate, linking nothing of the framework |
| [`ferroui-static-view-locator-build`]({{BASE}}/api/ferroui-static-view-locator-build/) | The generator of ferroui-static-view-locator: the build-script part that maps the view models of a crate to its views and writes the locators |
| [`ferroui-protranslate-build`]({{BASE}}/api/ferroui-protranslate-build/) | Deterministic typed translation catalog generation and localization diagnostics for FerroUI |
| [`ferroui-markup`]({{BASE}}/api/ferroui-markup/) | The markup support of FerroUI: binding path parsing and reflection-style bindings |
| [`ferroui-markup-xaml`]({{BASE}}/api/ferroui-markup-xaml/) | The FerroUI XAML runtime library: markup extensions, templates, includes, converters and the runtime helpers of compiled XAML |
| `xamlx` | Rust port of the backend-independent part of XamlX (XAML compiler library) |
| [`ferroui-markup-xaml-loader`]({{BASE}}/api/ferroui-markup-xaml-loader/) | The FerroUI XAML language definition and compiler extensions built on xamlx |
| [`ferroui-build`]({{BASE}}/api/ferroui-build/) | Build-script support of FerroUI: compiles the markup documents of a crate to Rust source and embeds its assets |
| [`ferroui-markup-xaml-winui`]({{BASE}}/api/ferroui-markup-xaml-winui/) | WinUI XAML compatibility of FerroUI: an opt-in importer from WinUI XAML and its run-time loading entry points |

## Render backends and text

| Crate | Purpose |
| --- | --- |
| [`ferroui-pretext-contracts`]({{BASE}}/api/ferroui-pretext-contracts/) | Backend contracts for prepared text and glyph output |
| [`ferroui-pretext`]({{BASE}}/api/ferroui-pretext/) | Reusable text preparation, Unicode wrapping and rich inline layout |
| [`ferroui-pretext-layout`]({{BASE}}/api/ferroui-pretext-layout/) | Platform-neutral wrap metrics and obstacle-aware column flow for prepared text |
| [`ferroui-pretext-media`]({{BASE}}/api/ferroui-pretext-media/) | FerroUI font and shaping services for prepared text |
| `ferroui-harfbuzz` | The HarfBuzz text shaping backend of FerroUI |
| `ferroui-direct2d` | Windows system GPU rendering and text with Direct2D, Direct3D 11, DirectWrite and WIC |
| `ferroui-render3d` | The renderer of FerroUI's 3D scenes: the CPU reference rasterizer, the shader and the wgpu executor, the shared uniform layouts and the output cache of Viewport3D |
| `ferroui-metal` | The Metal platform contracts of FerroUI: the device, the surface of a top-level and the import of external objects |
| [`ferroui-opengl`]({{BASE}}/api/ferroui-opengl/) | The OpenGL platform contracts of FerroUI: contexts, surfaces and the entry points the framework itself uses |
| `ferroui-quartz` | Apple native renderer using Metal, Core Graphics, Core Text and ImageIO on macOS and iOS |
| `ferroui-vulkan` | The Vulkan platform contracts of FerroUI: the instance, the device, the graphics context, the swap chain render target of a surface and the import of external objects |
| [`ferroui-skia`]({{BASE}}/api/ferroui-skia/) | The Skia render backend of FerroUI: Graphite on Metal and opt-in Vulkan, Ganesh on OpenGL, ANGLE, WebGL and Vulkan, and raster |
| [`ferroui-skia-svg`]({{BASE}}/api/ferroui-skia-svg/) | Layered, deterministic SVG and SVGZ export through FerroUI's Skia backend, with fidelity policies, inspection views, full-frame compositor capture, and opt-in UI semantic metadata (distinct from `ferroui-svg` SVG image decoding); see [SVG export]({{BASE}}/rendering/svg-export/) |
| [`ferroui-vello`]({{BASE}}/api/ferroui-vello/) | The Vello render backend: the render contracts of the base library on kurbo, peniko and the renderers of the Vello project |
| `ferroui-progpu` | The ProGPU render backend (built from repository): WebGPU, WGSL shaders, and ProGPU text stack; see [ProGPU]({{BASE}}/rendering/progpu/) |

## Platforms

| Crate | Purpose |
| --- | --- |
| `ferroui-microcom` | The COM-style interop runtime of FerroUI, which its native platform backend is built on |
| `ferroui-freedesktop` | The FreeDesktop services of FerroUI for Linux desktops: D-Bus input methods, portals, menus, tray icons and accessibility over AT-SPI |
| [`ferroui-media-opengl`]({{BASE}}/api/ferroui-media-opengl/) | Render-thread immutable native GL frame production and presentation |
| [`ferroui-media-apple`]({{BASE}}/api/ferroui-media-apple/) | CoreVideo ownership and IOSurface imports shared by media producers |
| [`ferroui-media-camera-apple`]({{BASE}}/api/ferroui-media-camera-apple/) | AVFoundation camera capture with shared CoreVideo frames |
| `ferroui-media-linux` | GStreamer DMA-BUF sessions and native EGL frame ownership |
| `ferroui-media-camera-linux` | Portal PipeWire and explicit V4L2 camera profiles |
| [`ferroui-media-metal`]({{BASE}}/api/ferroui-media-metal/) | Independent Metal texture production and renderer-host encoding on the active device |
| [`ferroui-media-qr-apple`]({{BASE}}/api/ferroui-media-qr-apple/) | Optional offline Vision QR recognition of retained CoreVideo frames |
| [`ferroui-media-video-apple`]({{BASE}}/api/ferroui-media-video-apple/) | AVFoundation video playback with shared CoreVideo frames |
| `ferroui-media-video-linux` | GStreamer native audio and video playback |
| [`ferroui-android`]({{BASE}}/api/ferroui-android/) | The Android platform of FerroUI: a view in an activity, rendered through EGL or to the native window |
| `ferroui-media-android` | Shared Android SurfaceTexture frame production without preview readback |
| `ferroui-media-camera-android` | CameraX photo and silent video capture with shared Android GPU preview |
| `ferroui-media-qr-android` | Optional bundled offline Android QR analysis of CameraX images |
| `ferroui-media-video-android` | Android native playback and audio with shared GPU frame output |
| [`ferroui-native`]({{BASE}}/api/ferroui-native/) | The macOS platform of FerroUI: windows, input, clipboard, drag and drop, menus and Metal and OpenGL graphics over a native library |
| [`ferroui-headless`]({{BASE}}/api/ferroui-headless/) | The headless platform of FerroUI: windows without a screen, driven by simulated input, for tests |
| [`ferroui-headless-vnc`]({{BASE}}/api/ferroui-headless-vnc/) | The VNC server of the headless platform of FerroUI: an application runs without a screen and is seen and driven through a VNC viewer |
| [`ferroui-ios`]({{BASE}}/api/ferroui-ios/) | The iOS platform of FerroUI: a UIKit view, touch input and Metal and OpenGL ES graphics |
| [`ferroui-linuxframebuffer`]({{BASE}}/api/ferroui-linuxframebuffer/) | The Linux framebuffer platform of FerroUI: one full-screen top-level on a framebuffer device or a KMS output, with input from the kernel's input devices |
| [`ferroui-browser`]({{BASE}}/api/ferroui-browser/) | The browser platform of FerroUI: a top-level in an element of a web page, rendered with WebGL or to a 2D canvas |
| [`ferroui-media-browser`]({{BASE}}/api/ferroui-media-browser/) | Page-owned WebGL frame storage and direct texture presentation |
| [`ferroui-media-camera-browser`]({{BASE}}/api/ferroui-media-camera-browser/) | Explicit browser camera acquisition and shared WebGL preview |
| [`ferroui-media-video-browser`]({{BASE}}/api/ferroui-media-video-browser/) | Native browser playback with shared WebGL frame output |
| [`ferroui-win32`]({{BASE}}/api/ferroui-win32/) | The Windows platform backend: windows, the message loop, input, screens and the software surface over the Win32 API |
| `ferroui-media-windows` | Media Foundation DXGI storage and compatible ANGLE device interop |
| `ferroui-media-camera-windows` | Explicit Media Foundation camera acquisition and JPEG snapshots |
| `ferroui-media-video-windows` | Media Foundation playback with native WASAPI audio timing |
| [`ferroui-winui`]({{BASE}}/api/ferroui-winui/) | FerroUI content inside a WinUI 3 (Windows App SDK) application: a swap chain panel with pointer, keyboard and text input, cursors, drag and drop and automation |
| [`ferroui-x11`]({{BASE}}/api/ferroui-x11/) | The X11 windowing platform of FerroUI for Linux |
| [`ferroui-desktop`]({{BASE}}/api/ferroui-desktop/) | The desktop entry point of FerroUI: platform detection with the default render and text shaping backends |
| [`ferroui-wayland`]({{BASE}}/api/ferroui-wayland/) | The Wayland platform of FerroUI for Linux: toplevels and popups over xdg-shell, pointer, keyboard, touch and text input, clipboard and drag and drop, rendered through shared memory, EGL or a dmabuf swap chain |

## Tools and designer support

| Crate | Purpose |
| --- | --- |
| [`ferroui-designer-core`]({{BASE}}/api/ferroui-designer-core/) | Source-preserving XAML document, syntax, transactions and history for FerroUI visual designers |
| [`ferroui-designer-animation`]({{BASE}}/api/ferroui-designer-animation/) | Portable timeline authoring, deterministic animation sampling and XAML animation interchange for FerroUI designers |
| [`ferroui-designer-collaboration`]({{BASE}}/api/ferroui-designer-collaboration/) | Transport-independent replicated XAML designer model, synchronization and presence |
| [`ferroui-designer-project`]({{BASE}}/api/ferroui-designer-project/) | Portable FerroUI solution discovery, document buffers, resource URIs and cancellable build tasks |
| [`ferroui-designer-language`]({{BASE}}/api/ferroui-designer-language/) | XAML language services and stdio language server for FerroUI visual designers |
| [`ferroui-designer-tools`]({{BASE}}/api/ferroui-designer-tools/) | Portable panel layout adapters, property metadata, selection geometry and manipulation plans for FerroUI designers |
| [`ferroui-hot-patch`]({{BASE}}/api/ferroui-hot-patch/) | Development-only FerroUI hot-patch support |
| [`ferroui-protranslate-studio`]({{BASE}}/api/ferroui-protranslate-studio/) | Portable localization catalog editing, persistence and AI translation workflow |
| `ferroui-remote-protocol` | The remote protocol of FerroUI: the messages of the previewer and of remote rendering, their BSON serialization and the transports that carry them |
| `microcom-codegen` | Code generator of the FerroUI interop runtime: a C++ header and Rust bindings from an interface definition file |
| [`ferroui-hot-reload`]({{BASE}}/api/ferroui-hot-reload/) | Development-only FerroUI hot-reload support |
| [`ferroui-inspect`]({{BASE}}/api/ferroui-inspect/) | Opt-in application inspection core for FerroUI, shared by its MCP server, Chrome DevTools Protocol endpoint, and UI automation framework |
| [`ferroui-automation`]({{BASE}}/api/ferroui-automation/) | Opt-in cross-platform UI automation, 100% W3C WebDriver 1/2 & Appium 2/3 server/client, six native OS automation drivers, Golden visual regression testing & 4-mode HTML Review Workbench, APNG video recording, `.fauto` scripting, and `ferroui-auto` CLI; see [UI automation]({{BASE}}/tools/automation/) and [Golden visual testing]({{BASE}}/tools/golden-testing/) |
| [`ferroui-mcp`]({{BASE}}/api/ferroui-mcp/) | Opt-in application inspection MCP server for FerroUI |
| [`ferroui-designer-collaboration-host`]({{BASE}}/api/ferroui-designer-collaboration-host/) | Durable authenticated designer rooms, reconnecting clients and an MCP collaboration service |
| `ferroui-designer-support` | Designer support of FerroUI: the loader of the previewed window and the previewer that talks to an IDE over the remote protocol |
| [`ferroui-designer`]({{BASE}}/api/ferroui-designer/) | Embeddable FerroUI visual XAML designer with native workspace, transactional preview and timeline |
| [`ferroui-capi`]({{BASE}}/api/ferroui-capi/) | The universal C ABI of FerroUI (published from 0.7): integer handles, scalar setters/getters, frames, signals, custom controls, host-driven loop, and host views; see [the C ABI]({{BASE}}/interop/c-abi/) |
| [`ferroui-osprey-native`]({{BASE}}/api/ferroui-osprey-native/) | Osprey Native host on FerroUI (published from 0.7): runs Osprey Native applications compiled as C libraries on FerroUI controls and GPU drawing; see [custom controls & shipping]({{BASE}}/interop/custom-controls/) |

## Built from the repository

These parts are in the FerroUI repository and not published to crates.io yet: the ProGPU backend (`ferroui-progpu`, see [ProGPU]({{BASE}}/rendering/progpu/)), the browser Brotli decoder (`ferroui-browser-brotli`, see [browser hosting]({{BASE}}/platforms/browser/#size-startup-and-brotli-packaging)), the docking library (`ferrodock-*`, see [docking]({{BASE}}/catalog/dock/)), the ribbon library (FerroRibbon, see [ribbon]({{BASE}}/catalog/ribbon/)), and the on-screen keyboard component (FerroBoard, see [on-screen keyboard]({{BASE}}/catalog/keyboard/)). See [status and support]({{BASE}}/overview/status/).
