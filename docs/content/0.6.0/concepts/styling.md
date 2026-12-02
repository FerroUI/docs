---
title: "Style controls and choose a theme"
description: "Apply styles and themes, inspect value precedence, and preserve control behavior."
sidebar:
  order: 2
---

A theme supplies the control templates and resources that make controls visible and usable. FerroUI has themes for five design languages, each covering every control with light and dark variants: WinUI 3 (`ferroui-themes-winui`), Fluent (`ferroui-themes-fluent`), Material 3 Expressive (`ferroui-themes-material`), macOS 26 (`ferroui-themes-macos`), and Simple (`ferroui-themes-simple`). Install a theme before expecting a templated control to have its final appearance: a declarative application chooses it in `launch_themed` (`launch` uses Fluent), and an application class adds it to its styles, for example `this.styles().add(FluentTheme::new().as_style())`.

The styling system is the same for declarative Rust and XAML: selectors, styles, control themes, resources, and transitions. The examples below are XAML; [styles, themes & motion]({{BASE}}/declarative/styling/) writes the same styles in Rust with `style("Button.primary").set(..)`.


## Style a class of controls

```xml
<StackPanel xmlns="https://github.com/ferroui" Spacing="12">
  <StackPanel.Styles>
    <Style Selector="Button.primary">
      <Setter Property="FontSize" Value="16" />
      <Setter Property="Padding" Value="16,8" />
    </Style>
  </StackPanel.Styles>
  <Button Classes="primary" Content="Continue" />
</StackPanel>
```

Selectors decide which controls receive setters. Use classes to represent application intent; avoid styling by a transient visual-tree position unless the template contract requires it. In `rsx!`, the same class is `class: "primary"` and the style is added with `styles: [style("Button.primary").set(..)]`.

## Check that the selector matches

Run the style example inside an application with a theme installed. The button's padding and font size should change. Remove `Classes="primary"`: it should return to its theme's defaults. Add a second unclassified button to verify that the style affects only the intended controls.

Keep styles at the narrowest useful scope. A view's `Styles` can define a local primary action; application-wide styles should describe shared product conventions. [Button]({{BASE}}/controls/reference/button/) lists the properties you can set, while [`Style`]({{BASE}}/api/ferroui-base/styling/struct-style/) defines the public style contract.

## Property value sources

A style setter is one value source among several. A local value or animation may take precedence. When a setter appears ineffective, inspect the property's resolved value and source. Repeatedly adding more specific selectors cannot override every value source.

## Themes and templates

A control theme packages the styling and template for a control. A template defines the visuals a control creates; replacing it can remove necessary named parts, focus indicators, or visual states. Begin with the current theme's implementation when creating a substantial replacement.

The setters of a control theme apply to the control, not to the elements of its template. To set an element inside the template, add a nested style that selects it, `^ /template/ TypeName`. (Before 0.6, an element of a template could also receive the setters of its templated parent's theme, so a theme whose target is a base class of an element in its own template may look different after an upgrade.)

## Light and dark

Use theme resources instead of literal foreground/background pairs for ordinary controls. Test changing the requested theme variant at runtime. A component reads the variant with `use_theme_variant()` and a theme resource with `use_resource_as`, and a `ThemeVariantScope` element switches the variant of a part of the tree. A custom brush that looks acceptable on a light background may erase text or focus feedback in dark mode.

When the user turns on high contrast, the WinUI theme switches to its high contrast variant with the system's colours; see [check high contrast]({{BASE}}/accessibility/overview/#check-high-contrast).

For platform materials such as Mica or native blur, consult the platform guide. A browser-rendered preview is not proof of native material behavior.

## Use typed resource keys in Rust

Each theme crate has a `keys` module with a constant per resource key and the type of its value. `.dynamic_resource(property, keys::Name)` follows the resource through a change of theme variant, `.static_resource(..)` takes its first value, and `use_theme_resource(keys::Name)` reads it in a component. A wrong key or value type does not compile. See [declarative styling]({{BASE}}/declarative/styling/).

Theme trimming reads a typed key exactly, as what follows `keys::` in a path, an import, or a macro. Importing `keys::*` or renaming the module hides which keys you use, so every capitalized name in the crate may then keep a key. Use text keys for a key that comes from data, and list it in `theme-roots` if no literal names it.

## Choose the smallest appearance change

| Desired change | Start with |
| --- | --- |
| More space around a button label | A `Padding` setter |
| A shared accent color | A resource used by the relevant setters |
| A complete control visual structure | A control theme/template with required parts preserved |
| A new interaction model | A custom control with explicit behavior |

## Public APIs and next steps

- [`Style`]({{BASE}}/api/ferroui-base/styling/struct-style/), [`Setter`]({{BASE}}/api/ferroui-base/styling/struct-setter/), and [`ThemeVariant`]({{BASE}}/api/ferroui-base/styling/struct-themevariant/) — styles and variants.
- [`FluentTheme`]({{BASE}}/api/ferroui-themes-fluent/struct-fluenttheme/) — Fluent theme setup.
- [`style`]({{BASE}}/api/ferroui-view/prelude/style/function-style/) and [`use_theme_variant`]({{BASE}}/api/ferroui-view/hooks/function-use_theme_variant/) — styles and variants from declarative Rust.
- [Resources]({{BASE}}/concepts/resources/), [custom controls]({{BASE}}/catalog/custom-controls/), and [accessibility]({{BASE}}/accessibility/overview/).

## Trim the theme of a Rust-only application

An application whose compiled XAML constructs a theme links only the parts of the theme it needs, without any setting. An application written only in Rust constructs its theme in code, and `WinUITheme::new()` is every part of the theme. Let the build compute the parts instead: it reads the classes, keys, and builder calls your sources name (`text_block()` is `TextBlock`), and writes a table the code constructs the theme with.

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

The declarative hello world samples go from 31.8 MB to 19.4 MB this way (stripped, macOS), the size of their XAML version. The table is named after the theme's full class name in upper case. A control that your code creates only from data, with no name in the sources, must be listed in `[package.metadata.ferroui] theme-roots`; `$OUT_DIR/xaml/theme_roots.txt` shows what the build found. See section 3 of the [theme authoring guide](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/xaml-themes.md).

## Check dynamically loaded controls in a trimmed app

Built-in themes can include only the control styles the application needs. Test every dynamically loaded view in the release configuration you intend to ship. If a type fails to load, confirm its XAML namespace and markup registration. If it loads but has no visual template, check that the application includes its theme and roots that control's theme resources.

For library-owned templates, declare the item type for bindings and use resource keys for reusable brushes and converters. See [compiled binding setup]({{BASE}}/xaml/compilation/#migrate-to-compiled-bindings-by-default) and the [theme authoring guide in the FerroUI repository](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/xaml-themes.md).
