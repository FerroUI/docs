---
title: "Binary size"
description: "What a FerroUI executable is made of, the settings that make it smaller, browser module size, and the size rules for libraries."
---

Every FerroUI application links the framework, and the framework is designed so that what an application does not use is not linked. This page lists what decides the size of an executable and the settings that reduce it.

## What an executable is made of

- **The framework**: the object model and property system, layout, styling, binding, text, and the compositor. The base library is the largest part.
- **The themes** the application constructs, trimmed to the controls it uses.
- **The renderer**: Skia and HarfBuzz by default. Vello replaces them; the native renderers take them from the operating system.
- **Embedded assets**: fonts and pictures in the executable.
- **Unwind tables**, when the profile unwinds on panic.

In 0.6.0, hello world in the `dist` profile is 15.92 MB on macOS (stripped), and the declarative hello worlds with a trimmed theme are 19.4 MB.

## The settings that matter

| Setting | Effect |
| --- | --- |
| The `dist` profile: fat LTO, one code generation unit, stripped symbols | The executable to ship; see [build profiles]({{BASE}}/performance/build-profiles/) |
| `panic = "abort"` | No unwind tables or landing pads; no production path of the framework relies on catching a panic |
| [Theme trimming]({{BASE}}/theming/trimming/) | Only the units of a theme the application reaches; a Rust-only application turns it on with one build script line |
| Closed export plan (`Build::export_plan(ExportPlan::closed()...)`) | Registers only the XAML documents loaded by URI and embeds only listed assets (`exports.txt`) |
| Strip executable export trie on macOS/iOS (`ferroui_build::strip_executable_exports()`) | Applied automatically by `ferroui_build::Build` outside dev builds (`-Wl,-no_exported_symbols`); opt out with `executable-exports = true` under `[package.metadata.ferroui]` when plug-ins resolve host symbols |
| Leave out embedded theme fonts when using system fonts | `ferroui-themes-material` with `default-features = false` omits the 474 kB embedded Roboto assets (`embedded-font-assets`) |
| Keep `type-tables` off in declarative apps | `ferroui-view` does not enable `ferroui-base/type-tables` unless you enable its `xaml` feature, so string selectors do not pull in unused controls |
| Depend only on the themes and libraries you use | A theme or library that is not named is not linked |
| Leave developer tools and the run-time XAML loader out of the shipped build | They keep every unit of every theme and the tables of types |
| `opt-level = "z"` for theme crates in `dist` | Compiled theme markup runs once at start-up and takes less space |
| [Vello]({{BASE}}/rendering/vello/), [Quartz]({{BASE}}/rendering/quartz/), or [Direct2D]({{BASE}}/rendering/direct2d/) | No Skia: on Windows, HelloWorld with Direct2D is 31.98 % smaller than with Skia |
| `opt-level = "s"` for the whole program | About 15 % smaller, for about 19 % more processor time in layout and rendering; not set by default |
| `-C llvm-args=-enable-machine-outliner=always` (ARM64 `dist`) | Deduplicates repeated machine-code sequences on ARM64 targets (macOS Apple Silicon, iOS, Android ARM64, Linux ARM64): up to ~19.5 % smaller stripped executable with neutral startup and lower peak RSS |

Measure the build you ship, not a debug build:

```sh
cargo build --profile dist
ls -l target/dist/
```

## Browser modules

A browser module is downloaded and compiled by every visitor, so its size matters more than an executable's:

- The `browser` profile optimizes for size, with higher levels for the framework's hot crates.
- Load the module when a visitor needs it, and measure compressed transfer and start-up separately.
- A module built with Vello alone links no Skia.


## Public APIs and records

- [Build profiles]({{BASE}}/performance/build-profiles/) and [measure performance & size]({{BASE}}/performance/measure/).
- The [binary size record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/binary-size.md) of the FerroUI repository: what an executable is made of, every size change, and the commands to measure.
