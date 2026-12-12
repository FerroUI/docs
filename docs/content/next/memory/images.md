---
title: "Images and bitmaps"
description: "How an image is loaded, decoded, uploaded to the GPU, displayed, and released, in every scenario, with guidance for a catalog of downloaded images."
---

An image in FerroUI is a value with owners, like any other. The decoded pixels and the platform bitmap are released when the last owner drops its reference, and the GPU texture made from them is released by the renderer once no frame draws it. This page follows an image through its life and then applies the rules to each way an application obtains one.

## In short

- An `Image` control owns its `Source`, an `Rc<dyn IImage>`. When the page that contains the control is dropped, or the source is replaced or cleared, the control's reference goes away.
- A `Bitmap` releases its decoded pixels and its platform bitmap when its last reference is dropped. No `Dispose` call is needed; `Bitmap::dispose` exists only to let go of a reference early.
- The renderer keeps a reference while a recorded frame still draws the bitmap, and the GPU texture made from it is freed by the backend's own cache policy once nothing draws it.
- Decode to the size you display with `Bitmap::decode_to_width` or `decode_to_height`: a full-resolution photo shown as a thumbnail otherwise costs its full size in memory and on the GPU.
- FerroUI has no built-in HTTP image loader and no shared cache of decoded images. Download the bytes in your own code, decode them on the UI thread, and keep a cache only when you want one, with a limit you choose.
- A page that is navigated away from is dropped unless its `NavigationCacheMode` asks the `Frame` to keep it, so the image goes with it.

The sections below cover each step and each scenario in detail.

## The types

| Type | Module | What it is |
| --- | --- | --- |
| `IImage` | `ferroui_base::media` | The trait of anything an `Image` control or an image brush can draw. Images compare by reference. |
| `Bitmap` | `ferroui_base::media::imaging` | Decoded pixels in a platform bitmap of the active rendering backend. Created from a file, a stream, or pixel data. |
| `WriteableBitmap` | `ferroui_base::media::imaging` | A bitmap whose pixels the application writes through `lock()`. |
| `RenderTargetBitmap` | `ferroui_base::media::imaging` | A bitmap that holds the rendering of a visual or the result of a drawing context. |
| `CroppedBitmap` | `ferroui_base::media::imaging` | A part of another image; it holds its `Source` image. |
| `DrawingImage` | `ferroui_base::media` | A vector drawing used as an image. |
| `Image` | `ferroui_controls` | The control that displays an `IImage`; its `Source` is an `Option<Rc<dyn IImage>>`. |

`WriteableBitmap` and `RenderTargetBitmap` dereference to `Bitmap`. A `Bitmap` is not `Clone`: it is shared by wrapping it in an `Rc`, and an `Rc<Bitmap>` converts to the `Rc<dyn IImage>` that image properties hold.

## The life of an image

1. **Load and decode.** `Bitmap::from_file`, `Bitmap::from_stream`, `Bitmap::decode_to_width`, `Bitmap::decode_to_height`, and `Bitmap::from_pixels` ask the rendering backend registered for the UI thread to decode or copy the pixels into a platform bitmap. They run on the UI thread, because that is where the backend is registered.
2. **Own.** The `Bitmap` holds one counted reference to the platform bitmap. Wrap it in an `Rc` to share it: every `Rc` clone is another owner of the same bitmap, not a copy of the pixels.
3. **Display.** Setting `Image::set_source` makes the control an owner. When the control draws, the recorded drawing keeps its own counted reference to the platform bitmap, and that recording is sent to the render thread.
4. **Upload.** The first time the render thread draws the bitmap, the backend creates a GPU texture from it, or uses the GPU bitmap it already is; see [per backend](#on-the-gpu) below.
5. **Release.** When the source is replaced or cleared, or the control itself is dropped, the control's reference goes away. The next frame replaces the recorded drawing, which drops the render thread's reference. When the last reference is gone, the platform bitmap is released, on whichever thread dropped it last. The GPU texture follows by the backend's cache policy.

Nothing in these steps waits for a collector. If memory is not released, something still owns the image, and the owner can be found; see [Diagnose leaks and growth]({{BASE}}/memory/diagnostics/).

```rust
use ferroui_base::media::IImage;
use ferroui_base::media::imaging::Bitmap;
use ferroui_controls::Image;
use std::rc::Rc;

fn show_photo(path: &str) -> std::io::Result<()> {
    let photo: Rc<dyn IImage> = Rc::new(Bitmap::from_file(path)?);
    let image = Image::new();
    image.set_source(Some(photo.clone())); // the control is a second owner
    drop(photo);                           // the control is now the only owner
    image.set_source(None);                // no owner left: the bitmap is released
    Ok(())
}
```

`Bitmap::dispose` and `RenderTargetBitmap::dispose` release the value's own reference before the value is dropped. Use them only when a value must stay in scope but should no longer hold the pixels; calling a pixel method after `dispose` panics. Dropping the value does the same.

## Decode to the size you display

A decoded bitmap costs width × height × 4 bytes in memory, and the same again on the GPU with the backends that upload a copy. A 4000 × 3000 photo is 48 MB decoded, however small the `Image` that shows it. Decode to the display size instead:

```rust
use ferroui_base::media::imaging::{Bitmap, BitmapInterpolationMode};

// 320 device-independent pixels wide at a scaling of 2: decode 640 pixels wide.
let thumbnail = Bitmap::decode_to_width(&mut bytes.as_slice(), 640, BitmapInterpolationMode::HighQuality)?;
```

`decode_to_width` and `decode_to_height` keep the aspect ratio. `Bitmap::create_scaled_bitmap` makes a resized copy of a bitmap that is already decoded; drop the original afterwards. `WriteableBitmap` has the same `decode_to_width` and `decode_to_height`. The width to request is the displayed width multiplied by the window's render scaling.

## Images from XAML

When XAML sets an image property from text, such as `<Image Source="/Assets/hero.jpg"/>`, the `BitmapTypeConverter` resolves the text to a file (a `file:` URI) or to an asset of the application, which may be relative to the document, and decodes it with `Bitmap::from_file` or `Bitmap::from_stream` when the element is created. An image that does not decode is logged and left empty; the document still loads.

- The element owns its bitmap, so the bitmap lives exactly as long as the element.
- Each conversion decodes its own bitmap. FerroUI keeps no shared cache of decoded images, so two elements with the same path hold two bitmaps. To share one image across elements, create it once in code and bind both elements to it.
- Text in XAML cannot be an `http` or `https` URL; images from the network are loaded in code, as described below.
- XAML has no decode-size attribute. For a large asset shown small, decode it in code with `decode_to_width`.

## Images from the network

FerroUI does not include an HTTP image loader, and `Image` has no URL property. Download the bytes with the HTTP client of your choice, then decode and display them on the UI thread. The pattern below downloads on a worker thread, holds the control weakly while the download runs, and returns a handle that cancels the operation:

```rust
use ferroui_base::media::IImage;
use ferroui_base::media::imaging::{Bitmap, BitmapInterpolationMode};
use ferroui_base::threading::Dispatcher;
use ferroui_base::Ref;
use ferroui_controls::Image;
use ferroui_system::task::AbortHandle;
use ferroui_system::threading::tasks;
use std::rc::Rc;

fn load_remote_image(image: &Ref<Image>, url: String, decode_width: i32) -> AbortHandle {
    let target = image.downgrade();
    let task = Dispatcher::ui_thread().spawn_local(async move {
        // Only the URL and the bytes cross threads; `download` is the application's HTTP call.
        let Ok(bytes) = tasks::run(move || download(&url)).await else { return };
        // The control may be gone by now: its page closed, or its container was recycled.
        let Some(image) = target.upgrade() else { return };
        if let Ok(bitmap) =
            Bitmap::decode_to_width(&mut bytes.as_slice(), decode_width, BitmapInterpolationMode::HighQuality)
        {
            image.set_source(Some(Rc::new(bitmap) as Rc<dyn IImage>));
        }
    });
    task.abort_handle()
}
```

`download` stands for the application's own function, returning `Result<Vec<u8>, Box<dyn std::error::Error + Send + Sync>>`. What the pattern gets right:

- The future holds a `WeakRef` to the control, so a slow download never keeps a closed page alive.
- Aborting the handle drops the future: nothing is decoded or assigned afterwards. The worker thread started by `tasks::run` finishes its download, and its result is discarded.
- A new load for the same control should abort the previous one first, so that a late response cannot replace a newer image.
- The bitmap is created at its display width and owned only by the control.

`tasks::run` needs threads; in a browser build, download with the browser's asynchronous fetch in your own code and decode the bytes the same way. In a declarative component, `use_future` already drops a future whose component is removed or whose dependencies change; see [async work]({{BASE}}/guides/async/).

An application that wants `ImageOpened` and `ImageFailed` events from its own loading can implement `IImage` with `reports_load` and `subscribe_load`; the `Image` control raises the events on the UI thread when the load reports its result.

## Scenarios

### A static asset or a file

Load it where it is displayed, in XAML or with `Bitmap::from_file`. It is released with the element. If the same asset appears in many places at once, such as an icon in every row, create one `Rc<dyn IImage>` and share it, so the pixels exist once.

### A bitmap created in code

`Bitmap::from_pixels` copies pixel data into a platform bitmap; the source buffer can be dropped afterwards. The bitmap follows the ownership rules above.

### WriteableBitmap

`WriteableBitmap::lock` returns a framebuffer (`Rc<dyn ILockedFramebuffer>`); the changes are committed when the framebuffer is disposed. Call `dispose()` on it when the pixels are written, as the framebuffer is a disposable handle rather than a guard, and do not hold it across frames.

### RenderTargetBitmap

`RenderTargetBitmap::new` creates a bitmap of a pixel size, and `render` draws a visual into it; `create_drawing_context` draws into it directly, and dropping the context finishes the drawing. The bitmap lives in memory with Skia and ProGPU and on the GPU with Direct2D and Quartz. Create one for a capture and drop it when the capture is saved or shown; do not keep one per item of a list.

### Bound to a view model

```xml
<Image Source="{Binding Thumbnail}" />
```

The binding observes the view model weakly, but the view model owns `Thumbnail`. The image therefore lives as long as the view model's property holds it, whether or not any control is showing it. That is right for the item that is being edited; it is wrong for ten thousand catalog items. For lists, store the URL or the key in the item and let the view create the bitmap; see [Lists and navigation]({{BASE}}/memory/lists-and-navigation/).

### In a virtualized list

When a `VirtualizingStackPanel` recycles the container of an item of a `ListBox` or `ListView`, the items control clears the container's content and content template, so the container no longer holds the item or the controls made for it. An `ItemsRepeater` clears the data context it gave an element before the element goes back to its pool, so a `Source` bound to the item becomes empty. Either way, the recycled container lets go of the image, and when it is reused it shows the next item's image. The old image stays alive only if the item itself owns it.

### One image per page in a navigated catalog

See [the worked example](#worked-example-a-catalog-of-downloaded-images) below.

### Images in other controls

`ImageBrush` holds its image like `Image` does. `BitmapIcon` loads its `UriSource` when it is first needed and keeps the bitmap until the URI changes or the icon is dropped. `MarkdownTextBlock` shows an image only through the resolver the application sets (`set_image_resolver`) or from the application's assets, so a Markdown document never downloads images by itself.

## On the GPU

Each backend turns a bitmap into GPU memory in its own way, and releases it by its own policy. None of them requires a call from the application.

| Backend | GPU copy of a bitmap | Release |
| --- | --- | --- |
| Skia, Graphite (Metal) | Uploaded on first draw, cached by image identity | Removed from the cache once nothing else holds the image, checked at flushes; Graphite also frees resources unused for 15 seconds |
| Skia, Ganesh (OpenGL, ANGLE, WebGL, Vulkan) | Uploaded by Skia on first draw | Skia's resource cache, bounded by `SkiaOptions::max_gpu_resource_size_bytes` (128 MiB by default) |
| Vello | Uploaded on first draw, cached by pixel data | Kept 16 renders after its last draw, then while the cache fits 128 MiB, at most 3600 renders; the least recently drawn go first |
| Direct2D | The bitmap is a GPU bitmap | Released with the bitmap; a CPU copy is kept to rebuild it after a device loss |
| Quartz | The bitmap is a Metal-backed surface | Released with the bitmap; textures go to a pool of at most 64 MiB for reuse |
| ProGPU | Pixels in memory, copied into the scene | Managed by the engine |

The caches are what make scrolling back to an image cheap; they are bounded, and they never keep the `Bitmap` itself alive. With Skia on Ganesh, the budget is set when the application is built:

```rust
use std::rc::Rc;

builder.with(Rc::new(ferroui_skia::SkiaOptions {
    max_gpu_resource_size_bytes: Some(64 * 1024 * 1024),
    ..Default::default()
}))
```

Graphite does not use this setting. See [GPU memory and text caches]({{BASE}}/memory/gpu-and-text/) for the rest of the rendering memory.

## Images drawn smaller than their size

With the default interpolation (`BitmapInterpolationMode::Unspecified`, the same as `LowQuality`), a bitmap is sampled bilinearly without mipmaps, at any size. That is right for an image drawn at its size, enlarged, or reduced to about half: each device pixel then covers at most two pixels of the image along an axis, which bilinear filtering reads. Drawn well below half its size, the image is sampled, not averaged: fine detail aliases, and on a canvas that zooms it shimmers while the zoom changes. The size counts in device pixels, so an image drawn at its size inside a canvas zoomed out to 0.3 is reduced as much as a thumbnail.

Where images are drawn well below their size, ask for mipmaps on the element that holds them, a zoomable canvas or a list of downscaled previews. The option applies to the element and everything drawn inside it:

```xml
<Canvas RenderOptions.BitmapInterpolationMode="MediumQuality">
    <!-- the images of the canvas, at any zoom -->
</Canvas>
```

```rust
use ferroui_base::media::RenderOptions;
use ferroui_base::media::imaging::BitmapInterpolationMode;

RenderOptions::set_bitmap_interpolation_mode(&canvas, BitmapInterpolationMode::MediumQuality);
```

`MediumQuality` samples bilinearly between the two mip levels nearest to the drawn size. `HighQuality` does the same when an image is reduced and uses a bicubic filter when it is enlarged.

The default does not use mipmaps because they cost memory and work for every image that would get them, most of which bilinear filtering draws well:

- Skia on Graphite (Metal) keeps a mipmapped GPU copy of the image besides its texture: about 2.3 times the GPU memory of the image, made once, the first time the image is drawn with mipmaps.
- Skia on Ganesh (OpenGL, ANGLE, WebGL, Vulkan) builds the mip levels of a raster image on the processor when it uploads it.
- Vello builds the levels on the processor and keeps them in a bounded cache.

So set the option only on the parts of the window that draw images reduced, and for a preview of a fixed size prefer decoding to that size ([Decode to the size you display](#decode-to-the-size-you-display)): a smaller bitmap needs neither mipmaps nor the memory of the full one.

## Worked example: a catalog of downloaded images

The application shows a catalog. Each page shows one item with one image downloaded from the internet, and the user moves from page to page. The goal is that memory stays flat however many pages the user visits.

**Let the page own its image.** The page's `Image` control is the only long-lived owner of the bitmap. When the page is dropped, the control is dropped, and the bitmap with it; the renderer lets go after the next frame.

**Pass identifiers, not bitmaps.** Navigate with the item's id or URL as the parameter (`Frame::navigate(page_type, Some(parameter))`). The `Frame` keeps navigation parameters in its back stack by identity, so a bitmap passed as a parameter would live as long as the back stack entry.

**Load in the page, cancel with the page.** Start the download in `on_navigated_to` with the pattern above, keep the `AbortHandle` in a field of the page, and abort it in `on_navigated_from`. A page that is left before its image arrives then never decodes it.

**Decode to the display size.** Ask the server for a size close to the displayed size when it offers one, and decode with `decode_to_width` at the displayed width times the render scaling.

**Choose the page cache deliberately.**

- `NavigationCacheMode::Disabled`, the default: the `Frame` creates a new page for each navigation and keeps none. Each page and its image are released when the user moves on. Going back downloads the image again unless the application caches the bytes.
- `Enabled`: the `Frame` keeps pages up to its `cache_size` (10 by default), one per page type, least recently shown first out. A catalog that uses one page type for every item therefore keeps one page, which is reused for the next item: replace its image in `on_navigated_to`.
- `Required`: the page of that type is kept for the life of the `Frame`.

**Cache bytes or bitmaps only on purpose.** A static `HashMap<String, Rc<Bitmap>>` keeps every image ever shown. If going back must be instant, keep a cache with a limit: for example the encoded bytes of the last few pages (much smaller than decoded pixels), or the bitmaps of the previous and next page only. Drop entries when the limit is reached; dropping the cache entry releases the bitmap if no page shows it.

**Do not keep pages from closures.** A handler the page registers on a long-lived object (the application, a service, a timer) must capture the page with `WeakRef`, or that object keeps every page alive. See [Ownership of controls and objects]({{BASE}}/memory/ownership/).

**Verify.** Keep a `WeakRef` to a page, navigate away, let the dispatcher run, and check that `upgrade()` returns `None`. Do the same for the bitmap with `Rc::downgrade`. See [Diagnose leaks and growth]({{BASE}}/memory/diagnostics/).

## Not available

- No built-in loader for `http` and `https` images, and no `Image` property that takes a URL.
- No shared, bounded cache of decoded images; applications build one when they need it.
- No decode-size attribute in XAML; decoding to a size is done in code.
- No API to decode a bitmap on a worker thread: decoding runs on the UI thread, where the rendering backend is registered.

## Public APIs

- [`Bitmap`]({{BASE}}/api/ferroui-base/media/imaging/struct-bitmap/), [`WriteableBitmap`]({{BASE}}/api/ferroui-base/media/imaging/struct-writeablebitmap/), [`RenderTargetBitmap`]({{BASE}}/api/ferroui-base/media/imaging/struct-rendertargetbitmap/) — bitmaps.
- [`IImage`]({{BASE}}/api/ferroui-base/media/trait-iimage/) — the image contract, including `reports_load` and `subscribe_load`.
- [Image]({{BASE}}/controls/reference/image/) — the control.
- [`Dispatcher`]({{BASE}}/api/ferroui-base/threading/struct-dispatcher/) and [`JoinHandle`]({{BASE}}/api/ferroui-system/task/struct-joinhandle/) — loading on the UI thread with cancellation.
