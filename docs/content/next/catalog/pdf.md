---
title: "PDF viewer"
description: "GPU-rendered PDF viewing for FerroUI: PdfView, PDFium content-stream parsing, virtualized page layout, GPU page texture caching, text selection and search, outlines, metadata, and accessibility."
---

`ferroui-controls-pdf` displays PDF documents inside FerroUI applications. [PDFium](https://pdfium.googlesource.com/pdfium/) parses the PDF structure and interprets content streams; `ferroui-controls-pdf` converts the resulting page objects (paths, glyph outlines, images, masks, shadings, clips, form XObjects, blend modes, transparency groups, and annotation appearances) into FerroUI drawing commands rendered on the GPU by every active render backend (Skia, Vello, ProGPU, Quartz, and Direct2D).

Neither `ferroui-controls-pdf` nor `ferroui-pdfium-sys` is part of the core facade crate, so applications that do not view PDFs pay zero binary size or native library overhead.

## Add the dependency and theme

Add `ferroui-controls-pdf` to `Cargo.toml` and include one of its control themes (`PdfViewFluentTheme`, `PdfViewWinUITheme`, `PdfViewSimpleTheme`, `PdfViewMacOSTheme`, or `PdfViewMaterialTheme`) in your application or page styles:

```xml
<ContentPage xmlns="https://github.com/ferroui"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <ContentPage.Styles>
    <StyleInclude Source="ferres://FerroUI.Controls.Pdf/Themes/WinUI/WinUI.xaml" />
  </ContentPage.Styles>

  <PdfView x:Name="Viewer"
           Source="ferres://MyApp/Assets/manual.pdf"
           ZoomFactor="1.25" />
</ContentPage>
```

`PdfView` and `PdfPagesPresenter` are registered in the default XML namespace, so no extra `xmlns:` prefix is required. When loading from Rust, call `ferroui_controls_pdf::register_types()` during startup (or include a `PdfView*Theme` style) and open documents from memory, disk, assets, or the application's asynchronous [`WebResourceLoader`]({{BASE}}/guides/web-resources/).

## Load documents and handle links

```rust
use ferroui_controls_pdf::{PdfLinkTarget, PdfSearchOptions, PdfView};

let view = PdfView::new();
view.load_from_bytes(std::fs::read("manual.pdf")?, None)?;

// Fit the viewport or jump directly to a page (0-based).
view.fit_width();
view.scroll_to_page(0, None);

// External links are never opened automatically; handle them explicitly.
view.link_clicked(|args| {
    if let PdfLinkTarget::Uri(address) = &args.link.target {
        open_in_browser(address);
        args.set_handled(true);
    }
});
```

Internal page-destination links (`PdfLinkTarget::Page { index, top }`) are followed automatically unless a `link_clicked` handler sets `args.set_handled(true)`. Password-protected documents accept `Some(password)` in `PdfDocument::load_from_bytes`, `PdfDocument::load_from_file`, and `PdfView::load_from_bytes`.

## Text extraction, selection, and search

`PdfDocument`, `PdfPage`, and `PdfView` expose text querying, interactive selection, and full-document search with highlight overlays:

- **Text extraction and hit-testing:** `PdfPage::extract_text`, `PdfPage::extract_text_range`, `PdfPage::text_rects`, and `PdfPage::char_index_at` return Unicode text and bounding rectangles in PDF points from the page's top-left corner (with page rotation applied).
- **Pointer drag selection and clipboard copy:** dragging across text on a page updates `PdfView::text_selection` (`PdfTextSelection`) and `PdfView::selected_text`. Call `select_text`, `clear_selection`, or `copy_selected_text` programmatically, or press `Ctrl+C` / `Cmd+C`.
- **Full-document search:** `PdfDocument::search` and `PdfPage::search` accept `PdfSearchOptions { case_sensitive, whole_word }` and return `Vec<PdfSearchMatch>`. `PdfView::search` highlights every match across realized pages (with a distinct color for the active match) and exposes `next_search_match`, `previous_search_match`, `active_search_match_index`, and `clear_search`.
- **Zero-overhead overlays:** `PdfPageOverlay` visuals (`z_index = 2`, non-hit-testable) are created only on pages that currently have search matches or an active text selection, keeping idle scrolling and zooming free of extra visual tree nodes on both vector pages and GPU page textures.

```rust
let matches = view.search("GPU", PdfSearchOptions {
    case_sensitive: false,
    whole_word: false,
});
if !matches.is_empty() {
    view.next_search_match();
}
```

## Outlines, metadata, page labels, and accessibility

- **Bookmarks / outlines:** `PdfDocument::bookmarks` and `PdfView::bookmarks` return a nested `Vec<PdfBookmark>` tree (title, `PdfLinkTarget`, and children) guarded against malformed cyclic outlines (`MAX_BOOKMARK_DEPTH = 64`, `MAX_BOOKMARK_COUNT = 10_000`).
- **Document metadata:** `PdfDocument::metadata` and `PdfView::metadata` return `PdfMetadata` (`/Info` fields: `title`, `author`, `subject`, `keywords`, `creator`, `producer`, `creation_date`, and `modification_date`).
- **Page labels:** `PdfDocument::page_label` and `PdfPage::label` resolve `/PageLabels` display strings (such as Roman front-matter numerals `i`, `ii` or prefixed labels `A-1`).
- **Keyboard navigation and zoom:** `Ctrl/Cmd` + wheel zoom, `Ctrl/Cmd` + `+`/`-`/`0` zoom in/out/reset, `Home`/`End` jump to the first/last page, `Ctrl/Cmd+C` copies the active selection, and `Escape` clears selection or active search highlights.
- **Accessibility:** `PdfViewAutomationPeer` exposes `AutomationControlType::Document`, reports the document title (or page count fallback) as its accessible name, and reports `Page N of M` in help text.

## Virtualization, GPU page textures, and image caching

`PdfView`'s template wraps a `PdfPagesPresenter` inside a `ScrollViewer`:

1. **Page virtualization:** the presenter computes column layout from page dimensions alone without parsing page content streams, realizing `PdfPageVisual` nodes only for pages in the effective viewport plus one viewport buffer above and below, and pooling recycled visuals.
2. **GPU page textures (`IsPageCacheEnabled`, default `true`):** pages with at least 128 drawing commands are cached into GPU offscreen render targets (`BitmapCache`, tiled at 2048 device pixels when a page exceeds 4096 pixels on a side) under a configurable byte budget (`DEFAULT_PAGE_CACHE_BUDGET` = 128 MiB, `PdfView::set_page_cache_budget`). Scrolling moves cached textures without replaying drawing commands; during a zoom gesture, existing textures scale smoothly and re-render once 200 ms after zoom settles. Pages that exceed the budget fall back to direct vector drawing rather than CPU rasterization.
3. **Document-wide decoded image cache:** decoded image XObjects (including soft masks and stencil masks) are deduplicated across every placement and page under a 128 MiB `FrameBudget`, so repeated images upload once to the GPU. Stencil masks and small images (`<= 32 x 32`) use nearest-neighbor interpolation to preserve sharp pixel edges.

Measured on Apple M3 Pro (`frame-benchmarks --release --features pdf,progpu-rust`, 30 heavy vector/CAD/scanned pages):

| Backend | `pdf-scroll` (cached) | `pdf-scroll-vector` | `pdf-zoom` (cached) | `pdf-zoom-vector` |
| --- | --- | --- | --- | --- |
| ProGPU Rust Metal | 64.7 fps | 37.8 fps (1.71x faster) | 67.8 fps | 15.8 fps (4.29x faster) |
| Skia Metal (Ganesh) | 64.9 fps | 63.0 fps (display vsync) | 53–65 fps during zoom-in | 6–39 fps |

## Linking PDFium

`ferroui-pdfium-sys` links a static PDFium library built by FerroUI's CI (without V8 or XFA) for macOS (`aarch64`/`x86_64`), iOS and iOS Simulator (`aarch64`), Windows (`x86_64`/`aarch64`), Linux (`x86_64`/`aarch64`), and Android (`aarch64`/`x86_64`).

| Environment variable | Purpose |
| --- | --- |
| `FERROUI_PDFIUM_DIR` | Path to an unpacked PDFium archive (`lib/`, `include/`, `pdfium.link`). |
| `FERROUI_PDFIUM_ARCHIVE` | Path to a `.tar.gz` archive on disk, verified against `pdfium-archives.txt` and unpacked. |
| `FERROUI_PDFIUM_DOWNLOAD=0` | Disable automatic download; builds stub functions that return `PdfError::NotLinked`. |
| `FERROUI_PDFIUM_REQUIRED=1` | Fail the build if no PDFium archive can be resolved or linked. |

In online builds with a published archive for the target triple, `ferroui-pdfium-sys` downloads and verifies the SHA-256 digest automatically. In offline or unsupported targets without a local archive, both crates compile cleanly in stub mode and opening a document returns `PdfError::NotLinked`.

## Public APIs and architecture guide

- [`ferroui-controls-pdf`]({{BASE}}/api/ferroui-controls-pdf/) — full Rust API reference (`PdfView`, `PdfDocument`, `PdfPage`, `PdfBookmark`, `PdfMetadata`, `PdfSearchOptions`, `PdfSearchMatch`, `PdfTextSelection`, `PdfViewAutomationPeer`, and theme types).
- [PDF design and validation notes (`docs/pdf.md`)](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/pdf.md) — rendering pipeline details, cross-backend pixel comparison results across Skia and Vello, and PDFium patch documentation.
- [Memory and GPU caches]({{BASE}}/memory/gpu-and-text/) — how `FrameBudget` and GPU texture lifecycles keep memory bounded.
