---
title: "Memory and resource lifetimes"
description: "How FerroUI owns and releases controls, images, GPU textures, subscriptions, and platform resources, and what an application does to keep memory bounded."
---

FerroUI releases memory and native resources when their last owner lets go of them. There is no garbage collector and no finalizer thread: a control, a bitmap, a subscription, or a window is freed at a known point, the moment the last strong reference to it is dropped. Most resources therefore need no `Dispose` call. What an application controls is who owns a value and for how long.

This section explains that model and applies it to each kind of resource.

## The model in one paragraph

Every object of the framework is reference counted. A control is held by a [`Ref<T>`]({{BASE}}/api/ferroui-base/struct-ref/), a bitmap by an `Rc<dyn IImage>`, a view model by an `Rc`; cloning such a handle adds an owner, and dropping it removes one. When the count reaches zero, Rust runs the value's `Drop`, which releases what it holds: child controls, decoded pixels, the platform bitmap, a native window, a timer. Trees hold their children strongly and their parents weakly, bindings hold their sources weakly, and the GPU copy of an image is released by the renderer once no frame draws it. A value stays alive only while something you can name still owns it.

## The short answer for images

A developer who shows one downloaded image per page of a catalog asks how image disposal works. In FerroUI:

- An `Image` control owns its `Source`, an `Rc<dyn IImage>`. When the page that contains the control is dropped, or the source is replaced or cleared, the control's reference goes away.
- A `Bitmap` releases its decoded pixels and its platform bitmap when its last reference is dropped. No `Dispose` call is needed; `Bitmap::dispose` exists only to let go of a reference early.
- The renderer keeps a reference while a recorded frame still draws the bitmap, and the GPU texture made from it is freed by the backend's own cache policy once nothing draws it.
- Decode to the size you display with `Bitmap::decode_to_width` or `decode_to_height`: a full-resolution photo shown as a thumbnail otherwise costs its full size in memory and on the GPU.
- FerroUI has no built-in HTTP image loader and no shared cache of decoded images. Download the bytes in your own code, decode them on the UI thread, and keep a cache only when you want one, with a limit you choose.
- A page that is navigated away from is dropped unless its `NavigationCacheMode` asks the `Frame` to keep it, so the image goes with it.

[Images and bitmaps]({{BASE}}/memory/images/) covers each step and each scenario in detail.

## Pages in this section

| Page | Covers |
| --- | --- |
| [Ownership of controls and objects]({{BASE}}/memory/ownership/) | `Ref` and `WeakRef`, the logical and visual trees, what keeps a control alive, cycles and how the framework avoids them, windows, popups, and shutdown |
| [Images and bitmaps]({{BASE}}/memory/images/) | Loading, decoding, uploading, displaying, and releasing images, per scenario, with the catalog of downloaded images worked through |
| [Events, bindings, and subscriptions]({{BASE}}/memory/subscriptions/) | Routed event handlers, bindings, weak events, `Subscription` guards, reactive and ReactiveUI subscriptions, timers, and async tasks |
| [Lists and navigation]({{BASE}}/memory/lists-and-navigation/) | Virtualization and container recycling, large data sets, data templates, TreeDataGrid, `Frame` page caching, and back stacks |
| [GPU memory and text caches]({{BASE}}/memory/gpu-and-text/) | Composition, textures and caches per backend, layer caches, render targets, resize and device loss, glyph caches, fonts, and web fonts |
| [Media, web views, and platform resources]({{BASE}}/memory/media-and-platform/) | Video and camera frames, web views, 3D scenes, native controls, files, the clipboard, and background work |
| [Diagnose leaks and growth]({{BASE}}/memory/diagnostics/) | Tools, environment variables, weak-reference probes, and a troubleshooting checklist |
| [Coming from .NET]({{BASE}}/memory/from-dotnet/) | `IDisposable`, finalizers, and the garbage collector compared with ownership and `Drop`; patterns that translate and patterns that do not |

## Checklist

- Give every long-lived value one clear owner: the view that shows it, the view model that computes it, or a cache with a limit.
- Store identifiers, URLs, or file paths in item view models and navigation parameters; create bitmaps in the view that displays them.
- Decode images to their display size.
- Keep `Subscription` guards in a field of their owner; do not discard them with `let _ =`.
- In closures that a control stores (event handlers, timers, callbacks), capture other controls with `WeakRef`, not `Ref`, when the captured control owns the closure directly or indirectly.
- Stop timers and abort tasks that a view started when the view goes away.
- Use `NavigationCacheMode::Disabled` (the default) for pages that hold large content, and `Enabled` with a small `Frame::cache_size` when going back must be instant.
- Verify with a weak-reference probe that a closed view is freed; see [Diagnose leaks and growth]({{BASE}}/memory/diagnostics/).

## Related

- [Threads and the dispatcher]({{BASE}}/concepts/threading/) — the UI thread and the render thread, where resources are created and released.
- [Rendering and the compositor]({{BASE}}/concepts/compositor/) — how drawings reach the GPU.
- [Subscription lifetimes]({{BASE}}/guides/subscriptions/) — the task guide for subscription guards.
