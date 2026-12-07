---
title: "Diagnose leaks and growth"
description: "Check that views and images are freed with weak-reference probes, read memory with platform tools and FerroUI's switches, and work through a checklist when memory grows."
---

In FerroUI, memory that is not released is always owned by something. Finding a leak means finding the owner: a field, a closure, a cache, a subscription, a running timer or task. This page shows how to confirm that a value is freed, which tools show memory, and a checklist of the usual owners.

## Prove that a view is freed

A weak reference is the most direct test: it says whether any owner is left. Keep a `WeakRef` to a view, close or leave it, let the dispatcher run the jobs that finish the teardown, and upgrade:

```rust
use ferroui_base::threading::Dispatcher;

let page = frame.current_page().expect("the frame shows a page");
let probe = page.downgrade();
drop(page);

frame.navigate(PageType::of::<OtherPage>(), None)?;
Dispatcher::ui_thread().run_jobs(None);

assert!(probe.upgrade().is_none(), "the previous page is still owned");
```

`frame` and `OtherPage` stand for your frame and another page type. Run the check in a headless test (see [testing]({{BASE}}/tools/testing/)) or behind a debug-only command in the application. `run_jobs(None)` runs every queued dispatcher job, including the deferred ones that destroy native controls and detach views.

The same test works for any `Rc`: `Rc::downgrade(&value)` before, `upgrade().is_none()` after. `Rc::strong_count` tells how many owners are left while you look for them.

## Prove that an image is freed

For a bitmap, keep a `std::rc::Weak` to the `Rc<Bitmap>` you created, and check it after the image was replaced or its view closed. To see how many counted references to the platform bitmap exist, including those of recorded drawings on the render thread, read `bitmap.platform_impl().ref_count()`. After a frame has been drawn without the image, the count drops back to the references your own code holds.

## Inspect the trees

The [developer tools]({{BASE}}/tools/devtools/) (F12) show the logical and visual trees of every window. Use them to confirm that a closed page, a removed list container, or a popup's content has left the tree. Leaving the tree is necessary but not sufficient: a control that left the tree can still be owned by your code. The developer tools and the [Chrome DevTools Protocol endpoint]({{BASE}}/tools/cdp/) inspect structure and properties; they do not include a heap or memory view.

## Measure memory

Use the platform's own profilers to measure process memory and find allocation sites:

| Platform | Tools |
| --- | --- |
| macOS and iOS | Instruments (Allocations, Leaks, VM Tracker), the Xcode memory graph |
| Windows | Windows Performance Analyzer, Visual Studio's memory usage tool |
| Linux | heaptrack, Valgrind Massif |
| Android | The Android Studio memory profiler |
| Browser | The browser's developer tools (memory of the WebAssembly module and of the GPU process) |

FerroUI switches that help reading the numbers:

- `FERROUI_RELEASE_FREE_PAGES=0` keeps freed pages in the allocator instead of returning them to the system at rest, to separate "freed" from "returned"; see [process memory at rest]({{BASE}}/memory/gpu-and-text/#process-memory-at-rest).
- `FERROUI_FRAME_TIMES=1` prints a frame-time summary when a window's render target is disposed. With the `perf-counters` feature of `ferroui-base`, it also prints render-thread counters every 300 frames.
- The `perf-counters` feature counts per-thread framework work (property changes, style evaluations, bindings and text layouts created, containers recycled, ...). Read `perf_counters::snapshot()` before and after an operation and compare. The counters exist only with the feature.

When reading GPU memory, remember the bounded caches of [GPU memory and text caches]({{BASE}}/memory/gpu-and-text/): textures of images that were drawn recently, layer caches, glyph atlases, and texture pools are kept on purpose and settle at their limits. Growth that stops at those limits is expected; growth that continues with every page visited is a leak.

## A repeatable test for growth

1. Open the view, close it, and repeat the cycle several times, so that caches fill.
2. Measure process memory, then repeat the cycle many more times.
3. Memory that keeps rising with the number of cycles is owned by something that outlives each cycle. Memory that rises once and stays flat is a cache.
4. Add a weak-reference probe for the view and for one of its images to name what survives.

## Checklist

When a view or an image is not freed, look for these owners, in roughly this order:

- **A `Ref` or `Rc` in a field or a static** of a longer-lived object: the application, a service, a view model, a static cache or registry.
- **A closure stored elsewhere** that captures the view strongly: an event handler on the application or a shared object, a callback given to a service, a handler on one of the view's own controls that captures the view (a cycle).
- **A running `DispatcherTimer`** started with `start` and never stopped; its tick handlers own what they capture.
- **A future or job on the dispatcher** that has not finished: a download, a delay, a polling loop. Abort it with its `AbortHandle`, and capture `WeakRef`s in it.
- **An `Rc<dyn IDisposable>` that was dropped instead of disposed**: a reactive subscription, a property-changed handle, or a platform request stays active. Keep it and call `dispose()`, or use the guard variant that returns `Subscription`.
- **A `Subscription` that was detached** with `detach()` while the source outlives the view.
- **A view model that owns large data**, such as a decoded image per item, kept alive by a collection or by a view that is cached.
- **A `Frame` cache**: pages with `NavigationCacheMode::Enabled` or `Required` are kept by design, up to `cache_size` and per page type.
- **A navigation parameter** that owns data, kept by the back stack.
- **A popup or flyout's content**, kept by the popup between openings.
- **A `Window` kept in a field** after it closed.
- **A cache without a limit** in your own code.

## Related

- [Ownership of controls and objects]({{BASE}}/memory/ownership/) — what keeps a control alive.
- [Events, bindings, and subscriptions]({{BASE}}/memory/subscriptions/) — handles and guards.
- [Measure performance]({{BASE}}/performance/measure/) — the performance tools.
