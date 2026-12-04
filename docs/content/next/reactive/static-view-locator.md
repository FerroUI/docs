---
title: "Static View Locator"
description: "Resolve ViewModels to Views at compile time with zero runtime reflection using ferroui-static-view-locator."
---

In MVVM applications, a `ViewLocator` implements `IDataTemplate` to turn a ViewModel instance into its matching View control. Rather than relying on runtime reflection or maintaining a manual `match` table as an application grows, `ferroui-static-view-locator` scans your ViewModel and View modules at build time and generates a static dispatch table in Rust.

## Crates

| Crate | Role |
| --- | --- |
| `ferroui-static-view-locator` | Runtime support and the re-exported `#[static_view_locator]` attribute |
| `ferroui-static-view-locator-macros` | Procedural macro that wires generated dispatch into your locator struct |
| `ferroui-static-view-locator-build` | `build.rs` scanner that maps ViewModels to Views by naming convention |

## 1. Add dependencies

```toml
[dependencies]
ferroui-static-view-locator = "=0.6.0"

[build-dependencies]
ferroui-static-view-locator-build = "=0.6.0"
```

## 2. Scan modules in `build.rs`

Tell `StaticViewLocatorBuild` which module prefixes hold your ViewModels. By default, a ViewModel named `*ViewModel` in `crate::view_models::...` maps to `*View` in `crate::views::...`:

```rust
fn main() {
    ferroui_static_view_locator_build::StaticViewLocatorBuild::from_env()
        .view_model_namespace_prefixes(["crate::view_models"])
        .run();
}
```

## 3. Annotate your locator struct

Apply `#[static_view_locator]` to a unit struct and opt into `IDataTemplate` generation:

```rust
use crate::view_models::ViewModelBase;
use ferroui_static_view_locator::static_view_locator;

#[static_view_locator(
    generate_data_template = true,
    generate_runtime_type_fallback_methods = false,
    data_template_match_types = [ViewModelBase]
)]
#[derive(Clone, Copy, Debug, Default)]
pub struct ViewLocator;
```

Attach `ViewLocator` to `Application.DataTemplates` or a `Window` / `ContentControl` so binding `Content` to any ViewModel automatically instantiates and presents its matching View:

- **Zero reflection & trimming-friendly:** every ViewModel → View branch is generated as ordinary static Rust code, so release builds strip unused types cleanly.
- **Explicit unmatched handling:** when a ViewModel has no matching View, the locator renders a clear fallback `TextBlock` naming the missing view instead of silently displaying nothing.
- **Works with ReactiveUI too:** see `samples/StaticViewLocatorDemo/reactive_view_locator.rs` for pairing with `ferroui-reactiveui` routing.

## Reference sample

Run the complete workspace sample:

```sh
cargo run -p static-view-locator-demo
```

Explore [`samples/StaticViewLocatorDemo`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/StaticViewLocatorDemo) for nested ViewModel folders, metrics/reports views, and ReactiveUI locator integration.

## Related guides

- [MVVM & view models]({{BASE}}/guides/mvvm/)
- [ReactiveUI views & routing]({{BASE}}/reactive/reactiveui/)
- [Dependency injection & Splat]({{BASE}}/reactive/dependency-injection/)
