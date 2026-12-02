---
title: "Inking"
description: "Collect pen, touch, and mouse ink with InkCanvas, give users pens and an eraser with InkToolbar, and work with strokes through the InkPresenter."
---

`ferroui-controls-inking` brings WinUI's inking controls to every platform: `InkCanvas` collects ink from pen, touch, and mouse, `InkToolbar` gives users the pens, highlighter, pencil, eraser, ruler, and stencils, and the `InkPresenter` services hold the strokes and their drawing attributes. Ink is drawn by the FerroUI renderer of the platform, so it looks and behaves the same everywhere.

## Add a canvas and a toolbar

Add the crate at your FerroUI version and call `ferroui_controls_inking::register_types()` at start-up. Then place the toolbar and the canvas:

```xml
<StackPanel xmlns="https://github.com/ferroui"
            xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Spacing="8">
  <InkToolbar x:Name="Toolbar" InitialControls="None">
    <InkToolbarBallpointPenButton />
    <InkToolbarPencilButton />
    <InkToolbarHighlighterButton />
    <InkToolbarEraserButton />
  </InkToolbar>
  <Border Height="280" Background="White" BorderBrush="Gray" BorderThickness="1">
    <InkCanvas x:Name="Canvas" />
  </Border>
</StackPanel>
```

Connect the toolbar to the canvas it controls:

```rust
toolbar.set_target_ink_canvas(Some(canvas.clone()));
```

`InitialControls` chooses the built-in buttons (`All`, `PensOnly`, `AllExceptPens`, or `None` for only the buttons you list). `Orientation` and `ButtonFlyoutPlacement` arrange the toolbar, and custom pen, tool, and toggle buttons (`InkToolbarCustomPenButton`, `InkToolbarCustomToolButton`, `InkToolbarCustomToggleButton`) extend it.

## Work with strokes

`InkCanvas::ink_presenter()` returns the presenter of the canvas. It holds the strokes, the default drawing attributes (color, size, pen tip, highlighter), and the input settings, and raises events as strokes are collected and erased. Use it to save and restore ink, to clear it, or to process strokes yourself, for example with custom drying that draws the finished strokes into your own content.

## Themes and localization

The toolbar has its own control themes, with default, light, and high contrast resources, and its strings are localized in the 86 cultures of WinUI. The toolbar and its buttons have automation peers for screen readers.

## Platform services

The controls, input, and rendering are FerroUI's on every platform. On Windows an adapter connects to the operating system's ink services for the clipboard formats and optional handwriting recognition; other platforms use the portable implementation. The [inking record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/winui-inking.md) lists every service and its counterpart.

Try it in the ControlCatalog's InkCanvas and InkToolbar pages, or the inking pages of the WinUI Gallery (`cargo run -p winui-gallery`).

## Public APIs

- [`InkCanvas`]({{BASE}}/api/ferroui-controls-inking/struct-inkcanvas/) and [`InkToolbar`]({{BASE}}/api/ferroui-controls-inking/struct-inktoolbar/).
- [`ferroui-controls-inking`]({{BASE}}/api/ferroui-controls-inking/) — the presenter, strokes, drawing attributes, and toolbar buttons.
- [InkCanvas]({{BASE}}/controls/reference/inkcanvas/) and [InkToolbar]({{BASE}}/controls/reference/inktoolbar/) — registered properties.
