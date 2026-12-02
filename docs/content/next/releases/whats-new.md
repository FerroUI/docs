---
title: "What's new in 0.6"
description: "A code editor, typed declarative forms, Vello without Skia, interactive 3D, high contrast, more WinUI controls, and faster, smaller applications."
---

FerroUI 0.6.0 is the current release, published on 2026-12-01. The `next` documentation describes FerroUI **{{PACKAGE_VERSION}}** at [framework commit {{COMMIT}}](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}), the development toward the 0.7.0 previews; changes made after 0.6.0 are listed under *Unreleased* in the changelog. This page describes the 0.6.0 release.

0.6.0 is the sixth release and the largest so far: 413 merged pull requests since 0.5.0, and 13 new crates, so 138 are published on crates.io. There was no 0.5.x release; the work planned for 0.5.1 ships here. Because this is a new minor series, some public APIs changed. Each change is listed under [migrate from 0.5](#migrate-from-05), with what to use instead.

Select the 0.6.0 documentation in the version picker for pages that match the release exactly, and see the [release history]({{BASE}}/releases/history/) for earlier versions.

## Highlights

- **A code editor.** `TextEditor` with TextMate grammars for 51 languages, 21 themes, folding, completion, and snippets.
- **Typed declarative forms.** Selectors, grid lengths, paths, setter values, view model bindings, routes, resource keys, and control themes written as Rust values the compiler checks.
- **Vello without Skia.** Desktop and browser applications can leave Skia out, and more Vello effects run on the GPU of a web page.
- **Interactive 3D.** Hit testing of 3D scenes and pointer input on 3D elements.
- **High contrast** on Windows and macOS, followed by the WinUI theme.
- **More WinUI.** 30 more WinUI Gallery pages, `SwipeControl`, `Pivot`, `ContentDialog`, `SelectorBar`, `TabView`, `FlipView`, `TeachingTip`, `PasswordBox`, and more members.
- **Web fonts.** `@font-face`, the CSS Font Loading API, WOFF and WOFF2 on every platform and backend.
- **A ribbon library and a C ABI** in the repository (not on crates.io).
- **Theme trimming without markup**, so Rust-only applications are as small as XAML ones.
- **A security fix** for masked text boxes.
- **Faster and smaller.** First paint of a first start from 814 ms to 137 ms, hello world about 9 % smaller.

## A code editor

`ferroui-edit` adds `TextEditor`, a code editor control on a persistent document model (`ferroui-edit-core`), with syntax highlighting by TextMate grammars (`ferroui-textmate`). `ferroui-textmate-grammars` bundles 51 language packages and 21 themes, with their licenses. The editor has undo, search and replace, folding, completion, signature insight, snippets with linked fields, indentation strategies, and automation support for screen readers.

Register the crate's types once, then place the editor in XAML:

```xml
<Border xmlns="https://github.com/ferroui" BorderThickness="1" BorderBrush="#808080" CornerRadius="4">
  <TextEditor ShowLineNumbers="True" FontSize="15" Watermark="Enter code" />
</Border>
```

Give it a document and a grammar from the bundled catalog:

```rust
use ferroui_base::Ref;
use ferroui_edit::core::document::TextDocument;
use ferroui_edit::TextEditor;
use ferroui_textmate::{BundledCatalog, ThemeName};

fn show_rust(editor: &Ref<TextEditor>, source: &str) -> Result<(), String> {
    let catalog = BundledCatalog::new().map_err(|e| e.to_string())?;
    let registry = catalog.registry().map_err(|e| e.to_string())?;
    let language = catalog.language_by_id("rust").ok_or("no Rust package")?;
    let scope = language.scope_name.as_deref().ok_or("no grammar")?;
    let grammar = registry.load_grammar(scope).map_err(|e| e.to_string())?;
    let theme = catalog.theme(ThemeName::DarkPlus).map_err(|e| e.to_string())?;
    editor.set_document(TextDocument::from_text(source));
    editor.install_textmate(grammar, theme);
    editor.install_language_folding();
    Ok(())
}
```

Call `ferroui_edit::register_types()` at start-up, before the markup that names `TextEditor` loads. What the editor needs from the platform (text ranges for VoiceOver, input method commit tags on macOS, the browser's custom clipboard formats) is linked only into applications that use it.

Try it with `cargo run -p editor-demo` from the [EditorDemo sample](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/EditorDemo), which switches languages and themes and shows completion, snippets, and folding. The design records are [the editor source map](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/editor-source-map.md) and [the TextMate engine](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/textmate-engine.md).

## Typed forms of the declarative API

In 0.5, many values in builders and `rsx!` were text, parsed at run time: selectors, grid definitions, colors, key gestures, path data. In 0.6 each has a typed form. The compiler checks it, a misspelled class or key does not compile, and an application that uses only typed forms links no parser for them. Text keeps working wherever it worked before; use it for values that come from data.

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

The typed forms cover:

- **Selectors:** `of::<Button>().class("accent").pressed()`, with `is_type`, `nesting`, `any`, `any_of`, and a method per declared pseudo-class. See [styles, themes & motion]({{BASE}}/declarative/styling/).
- **Grid definitions:** `row_definitions([auto(), star(1.0), px(40.0)])`, which update existing definitions in place. See [layout]({{BASE}}/concepts/layout/).
- **Path geometry:** `path!("M...")` checks path data at compile time and keeps it as static data; `path_data()` builds a path from values.
- **Setter values:** `ctrl(KeyCode::S)`, `translate(x, y).rotate(deg)`, `shadow(..)`, `blur(..)`, `drop_shadow(..)`, `rgb(..)`, `argb(..)`, `linear_gradient(..)`. See [patterns]({{BASE}}/declarative/patterns/).
- **View model bindings:** `#[derive(ViewModel)]` declares accessors, change notification, and a typed property from one field, bound as `Person::NAME.two_way()`, with no reflection and no path text. See [data binding]({{BASE}}/concepts/binding/).
- **Routes:** `#[derive(Route)]` with `#[route("/people/:id")]` checks the pattern against the fields at compile time; use it with `typed_route`, `navigate_to`, and `current_route`. See [navigation]({{BASE}}/guides/navigation/).
- **Resource keys:** each theme crate has a generated `keys` module with the value type of each key, used as `.dynamic_resource(property, keys::Name)`. Theme trimming reads typed keys as exact roots. See [styles and themes]({{BASE}}/concepts/styling/).
- **Control themes in Rust:** `control_theme::<T>()`, `control_template`, `.template_bind(..)`, and `resource_dictionary()` produce the same objects as compiled XAML. See [custom controls]({{BASE}}/catalog/custom-controls/).

[Components with XAML]({{BASE}}/declarative/xaml-interop/) has a table that maps each XAML form to its builder. The examples in these guides are compiled in the FerroUI repository's tests, so they follow the API.

## Vello without Skia

Vello was already a backend in 0.5, but a desktop or browser application still linked Skia. In 0.6 an application can leave Skia out entirely.

On the desktop, the features `vello`, `vello-hybrid`, and `vello-gpu` of `ferroui-desktop` select Vello in `use_platform_detect`. With the declarative layer, `ferroui-view` has the same features; `desktop` remains "desktop with Skia":

```toml
[dependencies]
ferroui-view = { version = "=0.6.0", features = ["vello-gpu"] }
```

`vello` is Vello's CPU mode, and `vello-hybrid` and `vello-gpu` are its GPU modes. In the browser, the `browser-vello` feature of the `ferroui` facade, or `ferroui-browser` with `default-features = false` and the `vello` feature, builds a WebAssembly module with no Skia in it. The media browser crates have `skia` and `vello` features too. Published crates keep `skia` as their default, so nothing changes for an application that does not ask.

In a web page, more of Vello's work moved from the CPU to the GPU (WebGL2): colour matrix layers, lighting, blend modes and other two-source pixel operations, matrix convolution, luminance masks, library shader effects, box shadows, 3D scenes, video and camera frames, page transitions, and application shader effects. For example, a lit scene of 12 lights takes 3.2 ms a frame in WebGL2 in headless Chrome, against 135.6 ms in the CPU mode, and the box shadow scene draws its frames in a median 5.4 ms on the GPU against 17.2 ms on the CPU. Some of these routes are compiled and tested in CI but have not yet run in a browser; see [known limitations](#known-limitations).

See [desktop]({{BASE}}/platforms/desktop/) and [browser]({{BASE}}/platforms/browser/) for the setup, and the [Vello backend record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/vello-backend.md) for what each mode does.

## Interactive 3D

0.5 drew `Viewport3D` scenes. 0.6 lets users interact with them, and draws them on the GPU in every backend: Skia Graphite on Metal, Ganesh on OpenGL and Vulkan, and Vello.

- **Hit testing.** `VisualTreeHelper::hit_test`, `hit_test_point`, and `hit_test_ray` return `RayMeshGeometry3DHitTestResult`s nearest first: the model and mesh hit, the point, the distance, and the vertex indices and weights, with WPF's filter and result callbacks.
- **Pointer input on 3D elements.** `UIElement3D`, `ModelUIElement3D`, and `ContainerUIElement3D` receive pointer entered, exited, moved, pressed, released, and capture lost events, with pointer capture. Events bubble through the containers that hold an element, and 2D input hits a `Viewport3D` only where one of its models is.
- **Materials** can be video and visual brushes.

A scene is markup; wrap a model in a `ModelUIElement3D` to make it interactive:

```xml
<Viewport3D xmlns="https://github.com/ferroui" Width="560" Height="320">
  <Viewport3D.Camera>
    <PerspectiveCamera Position="0,1.5,6" LookDirection="0,-0.25,-1" UpDirection="0,1,0" FieldOfView="45" />
  </Viewport3D.Camera>
  <ModelVisual3D>
    <ModelVisual3D.Content>
      <Model3DGroup>
        <AmbientLight Color="#FF404040" />
        <DirectionalLight Color="White" Direction="-0.5,-1,-0.8" />
      </Model3DGroup>
    </ModelVisual3D.Content>
  </ModelVisual3D>
  <ModelUIElement3D>
    <GeometryModel3D>
      <GeometryModel3D.Geometry>
        <MeshGeometry3D Positions="-1,-1,0 1,-1,0 0,1,0" TriangleIndices="0 1 2" />
      </GeometryModel3D.Geometry>
      <GeometryModel3D.Material>
        <DiffuseMaterial Brush="#FFE74856" />
      </GeometryModel3D.Material>
    </GeometryModel3D>
  </ModelUIElement3D>
</Viewport3D>
```

Then handle its events from code. A handler returns a `Subscription`; keep it as long as you want the events:

```rust
use ferroui_base::reactive::Subscription;
use ferroui_base::{Point, Ref};
use ferroui_media3d::{ModelUIElement3D, Viewport3D, VisualTreeHelper};

fn follow(element: &Ref<ModelUIElement3D>) -> Subscription {
    element.pointer_pressed(|_, args| {
        if let Some(hit) = args.hit() {
            println!("pressed at {:?}, {:.2} from the camera", hit.point_hit(), hit.distance_to_ray_origin());
        }
    })
}

fn model_under(viewport: &Ref<Viewport3D>, point: Point) -> bool {
    VisualTreeHelper::hit_test(&**viewport, point).is_some()
}
```

The ControlCatalog's Viewport3D and Interaction3D pages show a full scene (`cargo run -p control-catalog-desktop`). The design record is [the 3D plan](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/media3d.md).

## High contrast on Windows and macOS

When the user turns on a high contrast theme on Windows, or "Increase contrast" on macOS, FerroUI now reports it, together with the system colours of the active contrast scheme, and the WinUI theme follows it. On Windows the setting is read as WinUI reads it, and a change of the contrast theme or one of its colours applies while the application runs.

- `PlatformColorValues::system_colors` returns the system colours (`SystemColors`) while the platform asks for high contrast.
- The WinUI theme's `UseSystemHighContrast` property (on by default) switches the theme to its high contrast variant, with the `SystemColor*Color` resources taken from the system.
- `ThemeVariant::set_high_contrast_variant` lets a theme of your own name the variant to use while high contrast is on.
- `DefaultPlatformSettings::set_color_values` simulates the setting, which is useful in tests.

Check your own templates and brushes in high contrast. A literal colour stays the same when the system changes its palette; a theme resource follows it. See [keyboard & accessibility]({{BASE}}/accessibility/overview/#check-high-contrast).

## More WinUI

The WinUI 3 theme and its controls grew again:

- **WinUI Gallery:** 30 more pages are ported, each with every catalog example of the original adapted with its events and bindings, and named interaction tests: Button, RepeatButton, HyperlinkButton, ToggleButton, DropDownButton, SplitButton, CheckBox, RadioButton, ToggleSwitch, Border, Canvas, Grid, StackPanel, RelativePanel, NumberBox, InfoBar, Expander, CommandBar, and more. Run it with `cargo run -p winui-gallery`.
- **New controls:** `SwipeControl`, `Pivot`, `ContentDialog`, `SelectorBar`, `SplitMenuFlyoutItem`, `TabView`, `ItemsView` with `ItemContainer`, `FlipView`, `TeachingTip`, `PasswordBox`, `BitmapIcon` and `ImageIcon`, and `SystemBackdropElement`.
- **New members:** the overflow of the top pane of `NavigationView`, the modes of `PipsPager`, `ShowPaused` and `ShowError` of `ProgressBar`, `ItemsStretch` of `WrapPanel`, `StepFrequency` and `SnapsTo` of `Slider`, `TextSubmitted` of `ComboBox`, the navigation transitions of `Frame`, `IsTextSelectionEnabled` of `SelectableTextBlock`, and `MediaPlayerElement.TransportControls`.
- **Visual states:** WinUI's storyboards and `VisualTransition`s, with buttons, check boxes, list box items, and text boxes driving the visual states their templates declare.

A `SwipeControl` reveals commands when its content is swiped with touch or a pen. It is styled by the WinUI, macOS, and Material themes:

```xml
<SwipeControl xmlns="https://github.com/ferroui" Width="360">
  <SwipeControl.LeftItems>
    <SwipeItems Mode="Reveal">
      <SwipeItem Text="Archive">
        <SwipeItem.IconSource>
          <SymbolIconSource Symbol="Save" />
        </SwipeItem.IconSource>
      </SwipeItem>
    </SwipeItems>
  </SwipeControl.LeftItems>
  <SwipeControl.RightItems>
    <SwipeItems Mode="Execute">
      <SwipeItem Text="Delete" Background="#FFC42B1C" Foreground="White" />
    </SwipeItems>
  </SwipeControl.RightItems>
  <TextBlock Margin="12" Text="Swipe me left or right" VerticalAlignment="Center" />
</SwipeControl>
```

`Pivot` shows one item at a time under a row of headers, with WinUI's panning, header animations, and keyboard support:

```xml
<Pivot xmlns="https://github.com/ferroui" Title="EMAIL" Height="260">
  <PivotItem Header="All"><TextBlock Text="Every message" /></PivotItem>
  <PivotItem Header="Unread"><TextBlock Text="Unread messages" /></PivotItem>
  <PivotItem Header="Flagged"><TextBlock Text="Flagged messages" /></PivotItem>
</Pivot>
```

The ControlCatalog has SwipeControl, Pivot, ContentDialog, SelectorBar, and TabView pages. What is not ported yet for each control is recorded in [the WinUI controls record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/winui-controls.md).

## Web fonts

`ferroui-fonts-web` brings the web font standard to every platform and backend: faces declared with `@font-face`, the CSS Font Loading API, and WOFF and WOFF2 files. Faces load when text first needs them and are decoded off the UI thread, and text that was waiting for a face lays itself out again when it arrives. Declare faces in markup:

```xml
<Border xmlns="https://github.com/ferroui">
  <WebFonts.StyleSheet>
    @font-face {
      font-family: Inter;
      src: url(https://example.com/fonts/Inter.woff2) format(woff2);
      font-weight: 100 900;
      font-display: swap;
    }
  </WebFonts.StyleSheet>
  <TextBlock FontFamily="Inter" FontWeight="SemiBold" Text="Hello" />
</Border>
```

From Rust, `AppBuilderExtension::with_web_fonts` declares faces when the application is set up, and nothing is fetched until text needs them. The crate is opt-in: nothing in the framework depends on it. Variable fonts are drawn at their instance and at the optical size of their text size on Skia, Vello, and Direct2D. The record is [the web fonts plan](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/web-fonts.md).

## The ribbon library and the C ABI

Two larger pieces live in the FerroUI repository and are **not published to crates.io** in 0.6.0. Use them from a checkout of the `v0.6.0` tag.

- **FerroRibbon** (`components/FerroRibbon`, a Cargo workspace of its own): a ribbon with adaptive layout, command controls, Quick Access, menus, backstage, search, customization, and persistence, usable from Rust and XAML, with a gallery sample (`ferroribbon-sample`). Nothing in the FerroUI workspace depends on it, and hello world links none of it. The framework gained what it needed: explicit coercion and clearing of local values, open enumerations and value constructors in markup, pointer captures by element, `draw_color` on every backend, WinUI's measure rounding as an option, `Grid.Padding`, and automatic optical sizing of fonts.
- **The C ABI** (`ferroui-capi`): a C library with a generated header, for using FerroUI from any language that can call C. Objects are integer handles checked by generation, every function returns a status, and nothing unwinds across the boundary. It has frames reconciled into the retained tree, signals shared through memory, and generated bindings; samples are in `samples/CApi`. A property write costs 34.8 ns through the ABI against 28.5 ns in Rust. See [the C ABI document](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/c-abi.md).

## Theme trimming without markup

Since 0.5, an application whose compiled XAML constructs a theme links only the parts of the theme it uses. An application written only in Rust constructed its theme with `WinUITheme::new()`, which is every part of the theme, and so linked every control. In 0.6 the build can compute the parts for Rust code too: it reads the classes, keys, and builder calls your sources name (`text_block()` is `TextBlock`).

```rust
// build.rs; Cargo.toml has ferroui-build under [build-dependencies]
// and ferroui-markup-xaml under [dependencies].
fn main() {
    ferroui_build::Build::from_env().type_system(ferroui_build::TypeSystem::Model).theme("WinUITheme").run();
}
```

```rust
// main.rs
use ferroui_view::prelude::*;

ferroui_markup_xaml::include_compiled_xaml!();
use compiled_markup::THEME_PARTS_FERROUI_THEMES_WINUI_WINUITHEME as THEME_PARTS;

fn main() {
    launch_themed(
        || ferroui_themes_winui::WinUITheme::with_parts(None, THEME_PARTS).as_style(),
        || rsx! { Window { title: "Hello", width: 400.0, height: 240.0, TextBlock { text: "Hello, World!" } } },
        |_| {},
    );
}
```

The declarative versions of hello world go from 31.8 MB to 19.4 MB (stripped, macOS), the size of the XAML version. An application that keeps `WinUITheme::new()` is unchanged. See [styles and themes]({{BASE}}/concepts/styling/#trim-the-theme-of-a-rust-only-application).

## A security fix for masked text boxes

A `TextBox` with a `PasswordChar` could reveal its real text to accessibility caches, input methods, the browser DOM, the primary selection, and platform context menu actions. In 0.6.0 the real text no longer reaches any of them: the input method sees a mask, copy and cut do nothing while the text is masked, and secure entry turns off the input method on Windows and composing input sources on macOS. FerroUI 0.5.0 and earlier are affected; upgrade to 0.6.0. See advisory [GHSA-grfr-rvxp-m75w](https://github.com/wieslawsoltes/FerroUI/security/advisories/GHSA-grfr-rvxp-m75w).

The text box also gained the text pattern of UI Automation (`ITextProvider`, `ITextProvider2`), so a screen reader can read the text at its caret; a masked text box exposes neither the value nor the text pattern.

## Faster and smaller

These numbers come from the release's changelog, measured on macOS on Apple silicon unless stated; sizes are stripped files.

**Start-up and frames**

- Pipelines compile on a thread pool and are requested from a record when the platform starts: the first paint of a sampled first start went from 814 ms to 259 ms, then to 137 ms. Metal shader libraries made ahead ship with the crate, so a first start on macOS does not wait for the shader compiler.
- Packed tables of deferred theme resources (median of 9 starts): `hello_window` 217 to 186 ms, `themed_window` with Simple 288 to 250 ms and with Fluent 346 to 304 ms, the control catalog 636 to 614 ms.
- A property read is small enough to be inlined again in the `dist` build: about 30 % fewer instructions per read (`unset_empty_store` -30 %, `local_value` -29 %), and panel measure and arrange 15 to 21 % faster.
- A panel removes a lost child at its index: removing children of a 4,000-child panel takes 4.95 ms where it took 21.9 ms.
- An inherited value is raised only where something can hear it: a theme variant change above 2,000 tiles takes 49.8 % fewer instructions.
- Skia skips the parts of a frame that did not change, records pipelined bands on worker threads, and adds bands when a frame needs them: a window of many small changing parts runs at 42 frames a second where it ran at 34.
- Vulkan keeps up to two frames in flight, with no per-frame wait on the GPU.

**Size**

- Hello world is 9.6 % smaller in `release` (20.53 to 18.56 MB) and 8.8 % smaller in `dist` (17.45 to 15.92 MB).
- A style written as text no longer keeps every control: a declarative application went from 30.5 MB to 23.1 MB.
- The declarative hello worlds with a trimmed theme went from 31.8 MB to 19.4 MB.

Some costs were kept on purpose for these gains, such as one extra call in a boxed value comparison; the changelog lists them under "Known trades". See [performance & size]({{BASE}}/performance/measure/) to measure your own application.

## Migrate from 0.5

Update every FerroUI crate to `=0.6.0` together, then work through the rows that apply to you. The changelog's Migration section has the complete list.

| When you upgrade | What to do |
| --- | --- |
| You depend on `ferroui-browser` (or `ferroui-media-browser`, `-video-browser`, `-camera-browser`) with default features off, for example through `workspace = true` | Enable the `skia` or `vello` feature; the crate needs a backend. |
| You build one of the six converters of `ferroui_controls::converters` as a unit struct | `BorderGapMaskConverter`, `EnumToBoolConverter`, `PlatformKeyGestureConverter`, and `StringFormatConverter` are made with `::new()` or `::default()`; `MenuScrollingVisibilityConverter` and `TreeViewItemIndentConverter` with `::instance()` or `::default()`. A pattern outside the crate is written `{ .. }`. Markup is unchanged. |
| You negated `PinchEventArgs::angle_delta` to correct its sign | Stop negating it. The value is now the shortest signed turn in degrees, in (-180, 180], positive for clockwise rotation, as documented. |
| You relied on copy or cut of a masked `TextBox` | They do nothing while the text is masked, and `TextInputMethodClient::surrounding_text` returns a mask. |
| Your type is the value of a styled or attached property | It implements `StyledValue`: declare `ferroui_base::styled_value!(Type);` or `styled_enum!(Type { .. })`. Framework types, `Option`, handles, and standard types already have it. |
| You implement `IAnimator` or call `Animator::apply` | It returns `Result<Option<Rc<dyn IDisposable>>, AnimationError>`; return `Ok(disposable)`. |
| You call `StyleInclude::loaded`, `ResourceInclude::loaded`, `RelativeSourceExtension::provide_value`, or another removed panicking member | Use its `try_` form, which returns the error: `include.loaded()` becomes `include.try_loaded()?`. |
| A control theme relied on its setters reaching elements of its own template | Set those elements with a nested style, `^ /template/ TypeName`. Templates no longer receive the setters of their templated parent's control theme. |
| You pass `style` a `&&str` or use it as a `fn(&str)` value | `style` takes `impl IntoSelector`; pass a `&str` or `String`, or a typed selector. |
| You read `GridDefinitionsText` back after `row_definitions(text)` | `row_definitions` now sets `GridDefinitionSizes`; read the sizes instead. |
| You `match` exhaustively on `PropValue`, `Scene3DChange`, or `WindowsFrameProducer` | Add arms for the new variants. |
| You use the `zbus` types of `ferroui-freedesktop` | Depend on `zbus = "6"` and use `zbus::block_on` in place of `zbus::blocking`. |
| Plug-ins resolve names from your macOS or iOS executable | Executables have no export trie by default; set `executable-exports = true` under `[package.metadata.ferroui]`. |
| You wrote a custom rendering backend | Implement `IDrawingContextImpl::draw_color`, a new required method. |
| You compare numbers formatted by FerroUI as text | `InvariantF64` writes numbers below 1e17 without an exponent (`1e15` is `1000000000000000`). Parsing is unchanged. |

## Try the new controls

- **Code editor:** `cargo run -p editor-demo`, or [the EditorDemo view](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/samples/EditorDemo/MainView.xaml).
- **SwipeControl:** [catalog page](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/samples/ControlCatalog/Pages/SwipeControlPage.xaml).
- **Pivot:** [catalog page](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/samples/ControlCatalog/Pages/PivotPage.xaml).
- **Interactive 3D:** [catalog page](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/samples/ControlCatalog/Pages/Interaction3DPage.xaml).
- **ContentDialog, SelectorBar, TabView:** the ControlCatalog pages of the same names, and their WinUI Gallery pages (`cargo run -p winui-gallery`).

## Check behavior after the upgrade

Rebuild and open views whose styles reach into templates, because control theme setters no longer flow into template elements. Test pinch rotation if you handle `PinchEventArgs`. Turn on high contrast on Windows or macOS and check custom brushes. If you switch to Vello, compare the pictures and the frame times of your heaviest screens with Skia before you ship. Measure start-up again with your theme on your target platform.

## Known limitations

- **Vello stays optional and experimental.** Skia is the default backend. The page transitions, application shader effects, and frames on 3D meshes of the WebGL2 route have not yet run in a browser, and the 3D GL executor is compiled for the browser in CI but has not yet run there.
- **The native renderers are experimental.** `ferroui-quartz` and `ferroui-direct2d` are opt-in.
- **Portable media is an initial implementation.** Platform verification and outstanding native work are recorded in [the media documents](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/media/README.md).
- **3D** covers the steps recorded as done in the 3D plan; ProGPU and browser WebGPU are not in this release.
- **The C ABI and FerroRibbon are not published** to crates.io; build them from the repository.
- **Partially ported controls.** `SwipeControl` lacks the execute expression and clip animation of its items, dismissal by a tap outside or a key, and touchpad panning. Several WinUI Gallery pages stay partial, with the reasons recorded.
- **The project templates** pinned 0.5.0 when 0.6.0 was released; they were moved to 0.6.0 the same day. See [project templates]({{BASE}}/start/templates/).

See the [full changelog](https://github.com/wieslawsoltes/FerroUI/blob/v0.6.0/CHANGELOG.md), [versions and migration]({{BASE}}/releases/versions/), and the [release history]({{BASE}}/releases/history/).
