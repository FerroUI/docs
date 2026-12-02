---
title: "Themes"
description: "Choose one of the five themes, switch between light and dark, follow high contrast, use typed theme resources, and theme the control libraries."
---

A theme supplies the control theme, template, and resources of every control, so a control looks and behaves like a native control of a design language. FerroUI has five themes, each covering the whole control set with light and dark variants:

| Theme | Crate | Class | Design language |
| --- | --- | --- | --- |
| WinUI 3 | `ferroui-themes-winui` | `WinUITheme` | The styles, templates, and theme resources of WinUI 3, with light, dark, and high contrast variants and the WinUI controls' templates |
| Fluent | `ferroui-themes-fluent` | `FluentTheme` | Fluent design in light and dark |
| Material 3 Expressive | `ferroui-themes-material` | `MaterialTheme` | Android's Material 3 Expressive: color schemes, dynamic palettes, spring motion, ripples, and touch-first templates |
| macOS 26 | `ferroui-themes-macos` | `MacOSTheme` | The macOS 26 design: semantic materials, control sizes, and accessible motion |
| Simple | `ferroui-themes-simple` | `SimpleTheme` | A plain theme with light and dark variants |

A templated control has no visible appearance until a theme is installed, so install one before the first window opens.

## Install a theme

In declarative Rust, `launch` installs the Fluent theme; `launch_themed` takes another:

```rust
use ferroui_view::prelude::*;

fn main() {
    launch_themed(
        || ferroui_themes_winui::WinUITheme::new().as_style(),
        || rsx! { Window { title: "Hello", width: 400.0, height: 240.0, TextBlock { text: "Hello, World!" } } },
        |_| {},
    );
}
```

An application class adds the theme to its styles during initialization:

```rust
impl ApplicationImpl for App {
    fn initialize(this: &Self) {
        Self::parent_initialize(this);
        this.styles().add(FluentTheme::new().as_style());
    }
}
```

In XAML, the theme is an element of the application's styles:

```xml
<Application xmlns="https://github.com/ferroui"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             x:Class="MyApp.App">
  <Application.Styles>
    <WinUITheme />
  </Application.Styles>
</Application>
```

A compiled `App.xaml` that constructs a theme links only the parts of the theme the application uses. An application written only in Rust gets the same with one line in its build script; see [theme trimming]({{BASE}}/theming/trimming/).

The Material theme ships its Roboto fonts separately: call `.with_material_fonts()` on the application builder (`MaterialAppBuilderExtension`). `ferroui-fonts-inter` embeds the Inter family (`.with_inter_font()`) for applications that should not depend on the fonts of the system, such as browser applications; see [fonts]({{BASE}}/text/fonts/).

## Light, dark, and the system setting

Each theme has a light and a dark variant. By default the application follows the operating system. Set `RequestedThemeVariant` on the application to force one (`Light`, `Dark`, or `Default` to follow the system), or on any element to switch the variant of a part of the tree; `ThemeVariantScope` does the same for a scope of content. A component reads the variant with `use_theme_variant()`.

Use theme resources for colors instead of literal values, so text and focus indicators stay legible in both variants. Test every screen in both, and after switching while the application runs.

## High contrast

When the user turns on a high contrast theme on Windows or "Increase contrast" on macOS, the platform reports it with the system colors of the active scheme (`PlatformColorValues::system_colors`). The WinUI theme follows it while its `UseSystemHighContrast` property is on, the default: it switches to its high contrast variant and takes its `SystemColor*Color` resources from the system, and a change of the contrast theme applies while the application runs. A theme of your own names the variant to use with `ThemeVariant::set_high_contrast_variant`. In tests, `DefaultPlatformSettings::set_color_values` simulates the setting. See [check high contrast]({{BASE}}/accessibility/overview/#check-high-contrast).

## Theme resources

A theme is a set of resource dictionaries: brushes, colors, sizes, fonts, and control themes, keyed by name. Refer to them from your own styles with `{DynamicResource Key}`, which follows a change of theme variant, or `{StaticResource Key}`, which reads the value once.

In Rust, each theme crate has a generated `keys` module with a constant per key and the type of its value:

```rust
use ferroui_controls::Border;
use ferroui_themes_fluent::keys;
use ferroui_view::prelude::*;

let card = border()
    .dynamic_resource(Border::background_property(), keys::SystemControlBackgroundAltHighBrush);
```

A misspelled key or a value of the wrong type does not compile, and theme trimming reads typed keys exactly. `use_theme_resource(keys::Name)` reads a resource in a component.

## Themes of the control libraries

Control libraries beside the control set, such as the color picker and the TreeDataGrid, bring their own styles. A library's `register_types()` registers its styles for loading by URI, and its page in the [control catalog]({{BASE}}/catalog/overview/) names what to include.

:::note[New since 0.6.0]
`ColorPickerFluentTheme` (`ferroui-controls-color-picker`) and `TreeDataGridFluentTheme` (`ferroui-controls-treedatagrid`) construct the Fluent styles of the two libraries in code: `styles.add(ColorPickerFluentTheme::new().as_style())`. They build the Fluent document alone and register no loader table, so an application that uses them does not link the libraries' Simple styles.
:::

## Choose a theme

- **WinUI 3** for Windows-first applications, for markup or designs that come from WinUI, and for the WinUI controls, whose templates are in this theme.
- **Fluent** as a cross-platform default with a familiar look on every system.
- **Material 3 Expressive** for Android-first and touch-first applications.
- **macOS 26** for applications that should look native on the Mac.
- **Simple** for tools and embedded screens where a compact, neutral look matters more than a design language.

The WinUI Gallery and the theme galleries (`cargo run -p winui-theme-gallery --bin winui-theme-gallery`, `cargo run -p material-theme-gallery --bin material-theme-gallery`) show every control in each theme.

## Public APIs

- [`WinUITheme`]({{BASE}}/api/ferroui-themes-winui/struct-winuitheme/), [`FluentTheme`]({{BASE}}/api/ferroui-themes-fluent/struct-fluenttheme/), [`MaterialTheme`]({{BASE}}/api/ferroui-themes-material/struct-materialtheme/), [`MacOSTheme`]({{BASE}}/api/ferroui-themes-macos/struct-macostheme/), and [`SimpleTheme`]({{BASE}}/api/ferroui-themes-simple/struct-simpletheme/).
- [`ThemeVariant`]({{BASE}}/api/ferroui-base/styling/struct-themevariant/) — light, dark, and high contrast variants.
- [Styles and templates]({{BASE}}/concepts/styling/), [resources]({{BASE}}/concepts/resources/), and [theme trimming]({{BASE}}/theming/trimming/).
