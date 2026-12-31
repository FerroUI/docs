---
title: "Threads and the dispatcher"
description: "The UI thread, the dispatcher and its priorities, futures on the dispatcher, timers, work on other threads, and the render thread."
---

FerroUI has one UI thread per application. Controls, their properties, bindings, and view models that controls bind to belong to that thread. The dispatcher of the UI thread runs everything that touches them: input, layout, rendering, bindings, timers, and your own jobs and futures.

## The rule

Read and write controls only on the UI thread. Do work that blocks, such as file and network I/O or heavy computation, somewhere else, and bring its result back to the UI thread as plain data. A handler that blocks the UI thread freezes input, layout, and the next frame together.

`Dispatcher::ui_thread().check_access()` tells whether the current thread is the UI thread; `verify_access()` panics when it is not, which is useful in debug assertions.

## Post a job to the UI thread

From any thread, `post` queues a closure on the UI thread at a priority. The closure must be `Send`, so it carries data, not controls:

```rust
use ferroui_base::threading::{Dispatcher, DispatcherPriority};

let message = String::from("Download finished");
Dispatcher::ui_thread().post(
    move || show_status(&message),
    DispatcherPriority::NORMAL,
);
```

`show_status` stands for application code that runs on the UI thread and updates a view model or a control. `invoke_async` does the same and returns an operation that can be awaited, aborted, or re-prioritized.

## Priorities

The dispatcher runs the highest-priority job first. From highest to lowest: `SEND`, `NORMAL`, `DATA_BIND`, `RENDER`, `LOADED`, `INPUT`, `BACKGROUND`, and the idle priorities (`CONTEXT_IDLE`, `APPLICATION_IDLE`, `SYSTEM_IDLE`). Most application work uses `NORMAL`; use `BACKGROUND` for work that should wait until input and rendering are done.

## Futures on the dispatcher

Asynchronous Rust code runs on the UI thread as a future driven by the dispatcher. `spawn_local` queues the future; `start_local` polls it at once, until its first `await`. Both are called on the UI thread and return a `JoinHandle` that can be awaited for the result or aborted; dropping the handle lets the task continue. From another thread, `spawn` takes a `Send` closure that makes the future on the UI thread.

```rust
use ferroui_base::threading::Dispatcher;

let task = Dispatcher::ui_thread().spawn_local(async move {
    let results = service.search(query).await;
    apply_results(results);
});
let cancel = task.abort_handle();
// Keep `cancel` with the view and call `cancel.abort()` when the view closes.
```

A future spawned from a dispatcher job continues at that job's priority after each `await`. The future runs on the UI thread, so it may touch controls between awaits, but a blocking call inside it still blocks the UI thread. In a component, `use_future` runs a future that restarts when its dependencies change; see [lists, async data & routing]({{BASE}}/declarative/patterns/).

## Work on another thread

Run blocking work on a worker and await its result on the UI thread. `ferroui_system::threading::tasks::run` runs a `Send` closure on a new thread and resolves on the thread that started it:

```rust
use ferroui_system::{threading::tasks, ObservableError};

async fn total(values: Vec<u64>) -> Result<u64, ObservableError> {
    tasks::run(move || Ok(values.into_iter().sum::<u64>())).await
}
```

The closure and its data must be `Send`: do not move a `Ref` to a control, an `Rc` view model, or a service provider into it. See [async work]({{BASE}}/guides/async/) for cancellation, progress, and stale results.

## Timers

`DispatcherTimer` raises its `tick` on the UI thread at an interval. `DispatcherTimer::run(action, interval, priority)` repeats while the action returns `true`, and `run_once` runs once after the interval; both return a `Subscription` that stops the timer when dropped.

## Errors on the dispatcher

Shipped profiles (`release` and `dist`) compile with `panic = "abort"`, so application errors that occur inside callbacks, posted jobs, markup delegates, deferred XAML resources, animations, or ReactiveUI pipelines do not unwind across the framework. Instead, FerroUI delivers them as values to the dispatcher's unhandled-exception events (`Dispatcher::raise_unhandled_exception`, carrying the error on `DispatcherUnhandledExceptionEventArgs::error()`):

- Use `Dispatcher::post_fallible` and `post_local_fallible` for UI-thread jobs that return `Result`, and `Interactive::add_fallible_handler` / `add_fallible_handler_with` for routed event handlers that return `Result`.
- Subscribe to the dispatcher's `unhandled_exception` (or `unhandled_exception_filter`) event to log, report, or mark an error handled; if no handler marks it handled, the failure terminates the process.
- Development tools and tests can intercept unhandled dispatcher errors in a scope with `Dispatcher::capture_unhandled_exceptions`.

## Thread-local state

Property definitions, class registrations, styles, the reactive schedulers, and the service locator of ReactiveUI are per thread, because the object model is reference counted and single-threaded. An application has one UI thread; a test can create its own. Internally, framework thread-locals use `ferro_thread_local!` so Android shares a single per-thread slot table rather than exhausting Bionic's 128-key `pthread_key_t` limit.

## The render thread and background pools

Frames are drawn concurrently off the UI thread whenever the platform's render timer runs in the background:

- **UI thread → render thread boundary:** The UI thread lays out, records changed visuals into immutable `Send + Sync` render payloads, and commits a `CommittedBatch: Send`. The server compositor runs on the render thread (or a dedicated Web Worker in threaded browser builds), advancing composition animations and drawing dirty regions without blocking UI input.
- **Three compositor models:** macOS and iOS use the **Compositor Lock** model (background display-link rendering plus atomic synchronous live-resize commits under `CompositorLock`); Windows Win32, Linux X11/Wayland/Framebuffer, Android, and threaded Browser builds use **Strict Render-Thread Confinement** (all GPU context access stays exclusively on the render thread); Headless, plain Browser builds, and `FERROUI_RENDER_THREAD=0` run **Single-Threaded** on the UI thread.
- **Off-UI-thread decoding and parallel rasterization:** All six rendering backends (Skia, ProGPU C++, ProGPU.Rust, Vello, Quartz, Direct2D) register `set_backend_bitmap_decoder` for off-UI-thread `Bitmap::decode_async`, and Skia Graphite and ProGPU split heavy frames across parallel band workers (`PipelinedLayer` / `ProGpuPipelinedLayer`).

Read [multithreading across platforms]({{BASE}}/concepts/multithreading-platforms/) for the complete platform matrix, browser worker / Cross-Origin Isolation design, and backend contracts, and see [the compositor]({{BASE}}/concepts/compositor/).

## Public APIs

- [`Dispatcher`]({{BASE}}/api/ferroui-base/threading/struct-dispatcher/) — `ui_thread`, `post`, `invoke_async`, `spawn_local`, `start_local`, `check_access`.
- [`DispatcherPriority`]({{BASE}}/api/ferroui-base/threading/struct-dispatcherpriority/) — job priorities.
- [`JoinHandle`]({{BASE}}/api/ferroui-system/task/struct-joinhandle/) — the outcome of a future.
- [`DispatcherTimer`]({{BASE}}/api/ferroui-base/threading/struct-dispatchertimer/) — timers on the UI thread.
- [Multithreading across platforms]({{BASE}}/concepts/multithreading-platforms/) — per-platform and per-backend threading architecture.
- [Memory and resource lifetimes]({{BASE}}/memory/overview/) — where resources are created and released.
