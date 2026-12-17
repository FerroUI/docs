---
title: "Media, web views, and platform resources"
description: "How video and camera frames, media players, web views and other native controls, 3D scenes, files, the clipboard, and platform requests are owned and released."
---

Media and platform resources wrap native objects: decoders, cameras, native views, file handles. FerroUI ties each of them to a Rust owner, and the native object is released when that owner is dropped or when an explicit stop or close is called. This page lists the owner and the release point of each.

## Video and camera frames

Decoded video and camera frames travel to the compositor through the frame types of `ferroui_base::rendering::composition::frames`:

- A `FrameMailbox` holds the latest frame of a source, one slot; a newer frame replaces the older one, which is released.
- A `FrameLease` is a shared, counted reference to one frame's storage. A frame submitted to the GPU stays allocated until the GPU reports that it has finished with it (`GpuCompletion`), not merely until the CPU side lets go.
- A `FrameBudget` bounds what one source may hold: by default 3 frames, 128 MiB, frames up to 8192 pixels on a side, and 6 GPU reads in flight, counting live frames, frames of an old generation, and frames the GPU is still retiring together.

Where the platform allows it, frames are shared GPU textures that the backends draw without copying through memory; see [rendering and the compositor]({{BASE}}/concepts/compositor/).

## Media players

- `MediaPlayer` is a cloneable handle (`Rc`) to a player; `WeakMediaPlayer` refers to it without owning it. The player and its native pipeline are released when the last `MediaPlayer` clone is dropped; dropping it clears its frames and cancels a pending seek.
- `MediaPlayer::stop` stops playback, and `clear_source` releases the current media while keeping the player.
- `MediaPlayerElement` creates and owns a player when it is given a source, or displays a player set with `set_media_player`. When the element leaves the visual tree it stops its polling, cancels pending source requests, and clears the source of a player it owns. A player your code set is left as it is: stop it or drop it yourself.
- On a device loss, a player suspends its GPU frames (`suspend_for_device_loss`) and resumes when the device is back.
- `VideoBrush` lets go of its player when it is detached or dropped.

## Cameras

`CameraSession` is a cloneable handle to a running camera. `CameraSession::stop` stops the camera and clears its frames; dropping the last clone does the same and cancels a recording in progress. Dropping a `CameraCapture` cancels a start that is still pending. Keep the session in the view that shows the preview and drop it when the view goes away, so the camera stops with the view. See [video, camera & QR]({{BASE}}/catalog/media/).

## Web views and other native controls

A `NativeControlHost` creates its native control when it is attached to a window and destroys it after it leaves the tree. The destruction is posted at background priority and skipped if the host is attached again first, so moving a host between windows does not recreate the native control.

`WebView2` builds on this: destroying its native control closes its engine (`IWebViewEngine::close`), which destroys the platform web view, drops queued script commands, and resets its navigation state. A web view removed from the tree, or on a closed page, is therefore released with it. Keeping the `WebView2` control in a field and adding it to the tree again creates a new engine and loads the document again.

## PDF viewer

`PdfView` (in `ferroui-controls-pdf`) renders PDF pages with bounded page-tile and decoded-image caches derived from the media frame budget. When `Source` points to a remote or custom URI handled by an explicitly registered [`WebResourceLoader`]({{BASE}}/guides/web-resources/), `PdfView` fetches the bytes asynchronously, drops the raw `WebResourceLease` once opened, and cancels any in-flight load when `Source` changes, the view detaches from the visual tree, or the control is dropped.

## Web resources

Bytes loaded through [`WebResourceLoader`]({{BASE}}/guides/web-resources/) are returned inside an RAII `WebResourceLease` holding a shared `Arc<[u8]>`. Dropping the lease releases the caller's pin immediately; cached entries stay bounded by platform-tiered LRU budgets and respond automatically to `Compositor::register_memory_trim_callback`. Native X11 and Wayland platform cursors also implement `Drop` with idempotent double-free guards so un-disposed cursor handles never leak native display resources.

## 3D scenes

A 3D scene is sent to the render thread as an immutable snapshot (`Scene3DSnapshot`, shared by `Arc`), which is released when no recorded drawing refers to it. GPU outputs of 3D scenes are kept per graphics context (Skia Graphite keeps at most 8 per context) and released with the context. See [3D]({{BASE}}/catalog/3d/).

## Files and storage

- `IStorageFile::open_read_async` and `open_write_async` return a `Box<dyn Read>` or `Box<dyn Write>`. The file handle closes when the box is dropped; there is no separate close call. Flush a writer before dropping it when you need to observe write errors. `write_with_async` writes through a callback and returns when the provider has finished the write, which is the portable way to write, including to the browser's file system.
- Storage items picked by the user are reference-counted handles. `save_bookmark_async` keeps access to an item across launches, and `release_bookmark_async` releases a saved bookmark.

## Clipboard and drag-and-drop

`IClipboard::try_get_data_async` returns an `Rc<dyn IAsyncDataTransfer>`, a disposable handle that the caller must dispose when it has read the data. Dispose it on every path, including errors:

```rust
let data = clipboard.try_get_data_async().await?;
if let Some(data) = data {
    let result = data.try_get_value_async(&DataFormat::bitmap()).await;
    data.dispose();
    // use `result`
}
```

The example follows the clipboard page of the control catalog sample; `clipboard` is the `IClipboard` of the top level.

## Platform requests

APIs that change a platform behaviour for as long as the application needs it return a handle that ends the change. `TopLevel::request_platform_inhibition`, for example, inhibits a platform behaviour (a `PlatformInhibitionType`) and resolves to an `Rc<dyn IDisposable>`; the behaviour stays inhibited until that handle is disposed. Keep the handle while the behaviour is needed and dispose it afterwards: dropping an `Rc<dyn IDisposable>` alone does not end the request.

## Background work

- Threads started with `tasks::run` own the data moved into their closure until they finish. They cannot be stopped from outside; pass a `CancellationToken` to stop them early.
- Futures on the dispatcher, posted jobs, and running timers are owned by the dispatcher until they finish, are aborted, or are stopped; see [Events, bindings, and subscriptions]({{BASE}}/memory/subscriptions/#dispatcher-jobs-and-async-tasks).
- Data sent from a worker to the UI thread should be plain data (`Send`): bytes, strings, records. Controls and bitmaps are created on the UI thread.

## Public APIs and controls

- [MediaPlayerElement]({{BASE}}/controls/reference/mediaplayerelement/) and [video, camera & QR]({{BASE}}/catalog/media/).
- [Dialogs, file pickers & notifications]({{BASE}}/guides/dialogs-and-files/) and [clipboard, drag-and-drop & system]({{BASE}}/guides/clipboard-and-dnd/).
