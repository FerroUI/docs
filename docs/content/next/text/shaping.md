---
title: "Text shaping and rendering"
description: "How text becomes glyphs on the screen: shapers per renderer, line breaking and bidirectional text, TextLayout and FormattedText, and the platform's text rendering settings."
---

Text controls take care of shaping, layout, and rendering. This page describes what happens under them, for custom drawing, for diagnosing text that looks different across platforms, and for choosing a renderer.

## From characters to glyphs

1. **Runs.** The text is split into runs of one script, direction, and set of properties (font, size, weight, features).
2. **Fonts.** Each run is matched to a typeface, falling back per character to fonts that have the glyphs; see [fonts]({{BASE}}/text/fonts/).
3. **Shaping.** A text shaper turns each run into positioned glyphs, applying ligatures, kerning, mark positioning, and the OpenType features of the run.
4. **Lines.** The text formatter breaks the shaped runs into lines by the Unicode line breaking rules, orders bidirectional text, and applies wrapping, trimming, alignment, line height, and letter spacing.
5. **Drawing.** Each line becomes glyph runs that the drawing context draws with the renderer.

## The shaper of each renderer

| Renderer | Shaper and fonts |
| --- | --- |
| Skia | HarfBuzz (`ferroui-harfbuzz`), with Skia's font manager |
| Vello | HarfBuzz, with `fontique` for the system's fonts |
| ProGPU | ProGPU's OpenType shaper, font catalog, and persistent glyph atlas (`use_progpu()`; can be overridden by calling `use_harfbuzz()` after it) |
| Quartz | Core Text |
| Direct2D | DirectWrite |

Under Skia and Vello the glyph metrics come from the base library's font tables, so layout is the same under both. The native renderers shape with the system, so glyph positions can differ from HarfBuzz by fractions of a pixel.

## Text rendering settings

The Skia renderer follows the platform's text rendering: ClearType contrast and gamma on Windows, greyscale antialiasing on high-density displays, and color emoji. `TextOptions` on an element sets the rendering and hinting modes of the text below it, for example aliased text for pixel fonts.

## Draw text yourself

A custom control draws text with `FormattedText` in its `render` (`current_locale` is in `ferroui_base::utilities`):

```rust
let brush: Rc<dyn IBrush> = Brushes::black();
let text = FormattedText::new(
    "Ready",
    current_locale(),
    FlowDirection::LeftToRight,
    Typeface::default(),
    14.0,
    Some(brush),
);
context.draw_text(&text, Point::new(8.0, 8.0));
```

`TextLayout` gives the lines, hit testing, and the caret and selection geometry of a block of text, which is what editing controls build on. For repeated measurement and custom flow, such as text around obstacles or in columns, use [prepared text]({{BASE}}/text/prepared-text/).

## Public APIs

- [`TextLayout`]({{BASE}}/api/ferroui-base/media/text_formatting/struct-textlayout/) and [`FormattedText`]({{BASE}}/api/ferroui-base/media/struct-formattedtext/).
- [`DrawingContext`]({{BASE}}/api/ferroui-base/media/struct-drawingcontext/) — `draw_text` and `draw_glyph_run`.
- The [text rendering record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/text-rendering.md).
