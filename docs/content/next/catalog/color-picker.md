---
title: "Color picker"
description: "Let users pick a color with ColorPicker or ColorView: spectrum, sliders, palettes, hex input, and alpha, and include the library's styles."
---

The color picker library, `ferroui-controls-color-picker`, has a complete color selection experience and its building blocks:

| Control | Use it for |
| --- | --- |
| [ColorPicker]({{BASE}}/controls/reference/colorpicker/) | A button that shows the current color and opens a color view in a flyout |
| [ColorView]({{BASE}}/controls/reference/colorview/) | The full editor inline: spectrum, sliders, palettes, component inputs, and hex input |
| [ColorSpectrum]({{BASE}}/controls/reference/colorspectrum/) | A two-dimensional spectrum (box or ring) of hue, saturation, and value |
| [ColorSlider]({{BASE}}/controls/reference/colorslider/) | A slider for one color component |
| [ColorPreviewer]({{BASE}}/controls/reference/colorpreviewer/) | A preview of the color with its accent shades |

## Add a color picker

Add the crate at your FerroUI version, call `ferroui_controls_color_picker::register_types()` at start-up, and include its styles:

```xml
<StackPanel xmlns="https://github.com/ferroui" Spacing="12">
  <ColorPicker Color="#2459E0" IsAlphaEnabled="True" />
  <ColorView Color="#0F9D8E" IsColorPaletteVisible="True" IsHexInputVisible="True" />
</StackPanel>
```

Bind `Color` two-way to keep a model's value in sync, or handle `color_changed` in code. `HsvColor` gives the same value in the HSV model. The visible parts are switched with the `Is...Visible` properties (`IsColorSpectrumVisible`, `IsColorPaletteVisible`, `IsColorComponentsVisible`, `IsHexInputVisible`, `IsAlphaVisible`, and others), and the ranges of the spectrum with `MinHue`, `MaxHue`, `MinSaturation`, `MaxSaturation`, `MinValue`, and `MaxValue`.

With the `color-picker` feature of `ferroui-view`, the controls have builders like every other control.

## Palettes

`Palette` takes a color palette, and `PaletteColumnCount` lays it out. The library has the Fluent, Material, flat, and sixteen-color palettes (`FluentColorPalette`, `MaterialColorPalette`, `MaterialHalfColorPalette`, `FlatColorPalette`, `FlatHalfColorPalette`, `SixteenColorPalette`), and `IColorPalette` defines your own.

## Styles

The library has Fluent and Simple styles. Include one in the application's styles: in XAML, `<StyleInclude Source="ferres://FerroUI.Controls.ColorPicker/Themes/Fluent/Fluent.xaml" />` (compiled markup links that document alone), or `Themes/Simple/Simple.xaml` for the Simple theme. Use the Fluent styles with the WinUI theme too.

:::note[New since 0.6.0]
In code, construct the Fluent styles with `ColorPickerFluentTheme`: `application.styles().add(ColorPickerFluentTheme::new().as_style())`. The class builds the Fluent document directly and registers no loader table, so the Simple styles are not linked.
:::

## Public APIs

- [`ColorPicker`]({{BASE}}/api/ferroui-controls-color-picker/struct-colorpicker/) and [`ColorView`]({{BASE}}/api/ferroui-controls-color-picker/struct-colorview/).
- [`ferroui-controls-color-picker`]({{BASE}}/api/ferroui-controls-color-picker/) — palettes, primitives, and converters.
