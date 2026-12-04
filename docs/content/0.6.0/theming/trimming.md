---
title: "Theme trimming"
description: "Link only the parts of a theme your application uses, from compiled XAML or from Rust code, and keep controls that are created only from data."
---

A theme covers every control, but an application uses some of them. Theme trimming links only the parts of a theme that an application's markup and code can reach. Trimming is the default; this page explains how it decides what to keep and what to do when your application creates controls the build cannot see.

## How a theme is divided

Each theme is compiled XAML split into units: one unit per control document (such as `Controls/Button.xaml`) and per resource document, plus an ambient unit with what is always needed, such as the window and the theme variant scope. The compiled theme records a graph for every unit: the keys and types it defines, and the keys and types it uses.

When an application is built, the build computes its roots, follows the graph from them, and writes a table of the units to keep. The theme is constructed with that table, and the linker removes everything else.

The roots are:

1. the types that the application's documents construct, select in styles, or name in `{x:Type}`, with their base classes;
2. the resource keys those documents use;
3. the types and keys named by the compiled documents of the libraries the application uses;
4. for an application written in Rust, the classes, builders, and typed resource keys its sources name.

## Trim with compiled XAML

An application whose compiled `App.xaml` constructs a theme (`<WinUITheme />`) is trimmed without any setting: the generated code constructs the theme with the table of the units the application needs.

## Trim a Rust-only application

An application written only in Rust constructs its theme in code, and `WinUITheme::new()` is every part of the theme. Let the build compute the parts instead. It reads the classes, keys, and builder calls your sources name (`text_block()` is `TextBlock`) and writes the table the code constructs the theme with:

```rust
// build.rs; Cargo.toml has ferroui-build under [build-dependencies]
// and ferroui-markup-xaml under [dependencies], because the table names the type of a part.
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

The table is named after the theme's full class name in upper case. The declarative hello world samples are 19.4 MB this way instead of 31.8 MB (stripped, macOS), the same size as their XAML version.

## Keep controls the build cannot see

A control that your application creates only from data, such as a type name read from a file, has no name in the sources, so the build cannot root it. List such controls, and resource keys that only data names, under `[package.metadata.ferroui]`:

```toml
[package.metadata.ferroui]
theme-roots = ["Calendar", "ColorPicker"]
```

`$OUT_DIR/xaml/theme_roots.txt` lists what the build found across the library and every binary target (`[[bin]]`) of the package, and `$OUT_DIR/xaml/theme_parts_why.txt` explains why each kept unit was included (naming its first root and whether the match was exact or conservative). For a comparison build, `theme-roots = "all"` keeps every unit, and `theme-trimming = false` turns trimming off.

When an application depends on a library crate that constructs a theme in markup, the application automatically widens that theme's parts table (`rt::wider_theme_parts`) to cover controls added by the application.

### Close the document and asset export plan

By default (`ExportPlan::all()`), a crate's build script registers every XAML document for runtime URI loading and embeds all matching assets. When your application loads only specific documents by URI (or none at all), use `Build::export_plan(ExportPlan::closed()...)` so unused factories and raw asset payloads are dropped at link time:

```rust
use ferroui_build::{Build, ExportPlan, TypeSystem};

fn main() {
    Build::from_env()
        .type_system(TypeSystem::Model)
        .export_plan(ExportPlan::closed().asset("Assets/logo.png"))
        .run();
}
```

Every build writes `$OUT_DIR/xaml/exports.txt` listing all documents and assets with their sizes and whether each is registered. Naming a missing document or asset in `ExportPlan::closed()` fails the build immediately.

Typed resource keys (`keys::Name` of a theme crate) are read exactly, from the path, an import, or a macro. Importing `keys::*` or renaming the module hides which keys you use, and every capitalized name of the crate may then keep a key. Use text keys for keys that come from data, and list them as roots.

## Keep every unit when markup is loaded at run time

Code that can show any control, the run-time XAML loader, hot reload, the designer, and the developer tools, needs the whole theme. The `full-themes` feature of `ferroui-base` keeps every unit, and the crates that need it enable it. If your application loads arbitrary markup at run time, enable it too.

## Test a trimmed application

Test every view that is created dynamically in the build profile you ship. A control that loads but has no template, or shows no content, is missing its theme unit: check that its type is named somewhere the build reads or listed in `theme-roots`. A control that fails to load from markup at all is missing its type registration, not its theme.

## Public APIs

- [`Build`]({{BASE}}/api/ferroui-build/struct-build/) — `theme`, `type_system`, and the other build settings.
- [`WinUITheme`]({{BASE}}/api/ferroui-themes-winui/struct-winuitheme/) — `new` and `with_parts`, and the same constructors on the other theme classes.
- The [compiled XAML themes guide](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/xaml-themes.md) in the FerroUI repository: units, roots, and the rules for writing theme markup.
- [Binary size]({{BASE}}/performance/size/) — the other settings that make an application smaller.
