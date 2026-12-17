---
title: "Fonts and web fonts"
description: "Use system fonts, embed font families, ship the Inter family, and load web fonts with @font-face, the CSS Font Loading API, WOFF, and WOFF2."
---

Text controls name a font family with `FontFamily`, and the font manager resolves it to a typeface: an installed font, a font the application embeds, or a web font. When a face lacks a character, the font manager falls back to another font that has it, by script and language, so mixed scripts and emoji render without configuration.

## System fonts

On the desktop and mobile platforms, the installed fonts are available by family name, and the default family is the platform's user interface font. `FontFamily="Segoe UI, Helvetica Neue, $Default"` lists fallbacks in order; `$Default` is the default family. In the browser there are no system fonts: an application registers the fonts it uses.

## Embedded fonts

An application can embed font files and register them with the font manager when it is set up, so it does not depend on the fonts of the system. This is how browser applications and the samples get their fonts.

### The Inter family

`ferroui-fonts-inter` embeds the Inter family as a font collection. Register it on the application builder:

```rust
use ferroui_fonts_inter::AppBuilderExtension;

let builder = AppBuilder::configure::<App>()
    .use_platform_detect()
    .with_inter_font();
```

:::note[New since 0.6.0]
The feature `all-weights` (default) includes Thin and Light beside the four standard weights (Regular, Medium, SemiBold, and Bold), which are always present. An application that names neither weight leaves out 0.62 MB (0.31 MB with gzip) with `default-features = false`. The feature `separate-assets` makes the font files of a browser build files of the site instead of data in the module: the module's loader fetches them while the module downloads and registers them before the application starts.
:::

The Material theme ships its Roboto fonts behind the `embedded-font-assets` feature (on by default, ~474 kB). Turn default features off on `ferroui-themes-material` to omit the embedded files and fall back to system Roboto (or the default font) unless you call `with_material_fonts`.

`FontFamily::new`, `FontFamily::from`, and `FontFamily::parse` intern parsed families per thread (up to 256 entries), so repeating a font family name across list items or templates avoids re-parsing.

## Web fonts

`ferroui-fonts-web` brings the web font standard to every platform and renderer: faces declared with `@font-face`, the CSS Font Loading API, and WOFF and WOFF2 files. Faces load when text first needs them and are decoded off the UI thread; text that waited for a face lays itself out again when it arrives.

Declare faces in markup:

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

Or when the application is set up, in Rust:

```rust
use ferroui_fonts_web::AppBuilderExtension;

let builder = builder.with_web_fonts(|fonts| {
    fonts.add_style_sheet(
        "@font-face { font-family: Brand; src: url(/fonts/Brand.woff2) format(woff2); }",
    );
});
```

Nothing is fetched until text needs a face. The `WebFontCollection` follows the Font Loading API: `check` tells whether the faces a text needs are loaded, and `load` starts loading them.

The crate is opt-in, and so are its larger parts:

| Feature | Adds |
| --- | --- |
| `woff2` | WOFF2 decoding, with a Brotli decoder |
| `http` | Fonts over `https:` on desktop and mobile, with a TLS stack |
| `browser` | Fonts over the network in the browser, through `fetch()` |

`@font-face` descriptors (`font-weight` and `font-stretch` ranges, `font-style`, `unicode-range`, `font-display`, and the others), `format()` and `tech()`, variable fonts, and color fonts follow the CSS specifications. Variable fonts are drawn at their instance and at the optical size of their text size on Skia, Vello, and Direct2D. Font files are sanitized before a backend sees them.

### Shared web resources and memory pressure

When your application registers a universal loader with [`ferroui-resources-web`]({{BASE}}/guides/web-resources/) (`AppBuilder::with_web_resources`), `DefaultFontFaceFetcher` automatically routes non-local font URLs through `WebResourceLoader::try_current()` (or you can install `WebResourceFontFetcher` explicitly). This lets web fonts share the same pooled HTTP client, custom headers, URL allowlist, browser `fetch()` bridge, and SHA-256 disk cache as images and other assets — without even needing to enable `ferroui-fonts-web`'s standalone `http` feature.

`WebFontCollection` also subscribes weakly to `Compositor::register_memory_trim_callback`: `MemoryTrimLevel::Background` trims unused decoded faces to 50% of budget, and `MemoryTrimLevel::Critical` releases all unreferenced decoded faces and invisible placeholder faces. Calling `delete`, `clear`, or `dispose` releases shaper references, pending fetches, and listeners deterministically.

## Font features

`FontFeatures` turns OpenType features on and off for a text element, such as `"+tnum"` for tabular numbers or `"-liga"` to turn ligatures off.

## Public APIs

- [`ferroui-fonts-web`]({{BASE}}/api/ferroui-fonts-web/) — `WebFonts`, `WebFontCollection`, `AppBuilderExtension::with_web_fonts`.
- [`ferroui-fonts-inter`]({{BASE}}/api/ferroui-fonts-inter/).
- [`FontManager`]({{BASE}}/api/ferroui-base/media/struct-fontmanager/) — the font manager.
- The [web fonts record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/web-fonts.md): the standards matrix, the platforms and backends, security, and performance.
