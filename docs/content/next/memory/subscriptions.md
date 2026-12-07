---
title: "Events, bindings, and subscriptions"
description: "Who owns an event handler, a binding, a subscription, a timer, or an async task, how each is released, and the guard types that make release automatic."
---

A subscription connects two objects, and whoever stores the subscription decides how long both live. FerroUI uses two kinds of handle for subscriptions, and the difference between them is the most important rule of this page:

| Handle | Dropping it | Releasing it |
| --- | --- | --- |
| `Subscription` (a guard) | Ends the subscription | Drop it, or call `dispose()` |
| `Rc<dyn IDisposable>` (a handle) | Keeps the subscription alive | Call `dispose()` on it, or add it to a group that does |

`Subscription` is `#[must_use]`: the compiler warns when a guard is discarded. `Subscription::detach` turns a guard into a handle that keeps the subscription for the life of its source, for the cases where that is intended. `Rc<dyn IDisposable>` remains where the reactive libraries need a shared, explicitly disposed handle (the Rx contract), and in a few framework APIs; check the return type of the API you call. The task guide [subscription lifetimes]({{BASE}}/guides/subscriptions/) shows the common patterns.

## Routed event handlers

`Interactive::add_handler` and the typed helpers of controls (`Button::click`, `Control::loaded`, `Control::unloaded`, `Image::image_opened`, ...) store the handler on the control and return a `RoutedEventHandlerToken`. The handler lives as long as the control, or until `remove_handler` is called with the token. That is right for handlers a view adds to its own controls: they are freed with the view.

When the handler must end before the control, use `add_disposable_handler`, which returns a `Subscription` guard; dropping the guard removes the handler.

A handler is a closure, and it owns what it captures. Capture controls of the same view with `WeakRef`; see [cycles]({{BASE}}/memory/ownership/#cycles-and-how-to-avoid-them).

## Element and property events

The tree events of `Visual` and `StyledElement` (`attached_to_visual_tree`, `detached_from_visual_tree`, `detached_from_logical_tree`, ...) return `Subscription` guards. `FerroObject::property_changed` returns an `Rc<dyn IDisposable>`: dispose it to unsubscribe. The subscribed handler holds the object weakly, so a forgotten handle does not keep the object alive, but the handler and what it captures stay until the object goes.

## Bindings

A binding belongs to the target property it is set on, and it is released with the target object or when it is removed from the property, for example with `clear_value`.

A binding does not own its source: the property accessors of a binding path hold the source object weakly, and `PropertyChanged`, `CollectionChanged`, and `CanExecuteChanged` are observed through the framework's weak events (`WeakEvents`). A view model therefore does not keep the views bound to it alive. The control's `DataContext`, by contrast, owns the view model set on it.

## Reactive subscriptions

In `ferroui-reactive` and `ferroui-dynamic-data`, `subscribe` returns an `Rc<dyn IDisposable>`, as the Rx contract requires. The subscription, and everything the pipeline holds (operators, caches, a bound collection), stays alive until the handle is disposed. For code that wants release on drop:

- `SubscribeGuard::subscribe_guard` subscribes an observer and returns a `Subscription`.
- `ObservableExt::subscribe_next_guard`, `subscribe_next_error_guard`, `subscribe_next_completed_guard`, and `subscribe_all_guard` (in `ferroui_reactive`) and `ObservableExt::subscribe_fn_guard` (in `ferroui_base::reactive`) do the same for closures.
- `CompositeDisposable` collects handles (`add`) and disposes them together; `dispose_with` (from `DisposableMixin`) adds a handle to a group in one expression. `SerialDisposable` holds one replaceable handle and disposes the previous one when a new one is set, which suits "follow the current item" subscriptions.

A long-lived observable (a service, an application-wide stream) owns its subscribers' closures until they are disposed. A view that subscribes to such an observable must dispose its subscription when it goes away, or the observable keeps the view's captured state alive.

## ReactiveUI activation

A ReactiveUI view creates the bindings and subscriptions that belong to it inside `when_activated` (or `when_activated_register`, `when_activated_disposables`), and registers each handle with the activation. A view is activated on its control's `Loaded` event and deactivated on `Unloaded` (`FerroActivationForViewFetcher`). On deactivation, the activation disposes everything registered; when it is activated again, the block runs again. Keep long-lived model state outside the block. See [ReactiveUI views & routing]({{BASE}}/reactive/reactiveui/) and [MVVM & view models]({{BASE}}/guides/mvvm/).

## Declarative views

Signals, effects, and hooks are owned by the component or mounted tree that created them and end with it. A property that follows a signal stops following it when its control's owner ends. Register the release of an outside subscription with `on_cleanup`. See [subscription lifetimes]({{BASE}}/guides/subscriptions/).

## Timers

- `DispatcherTimer::run(action, interval, priority)` and `run_once` return a `Subscription`: dropping it stops the timer.
- A timer created with `DispatcherTimer::new` (or `with_interval`, `with_callback`) and started with `start` is owned by the dispatcher while it runs, whatever happens to your `Rc<DispatcherTimer>`. Its tick handlers, and everything they capture, stay alive until `stop` is called. Stop the timers a view started when the view unloads.
- `DispatcherTimer::tick` returns an `Rc<dyn IDisposable>` for the handler; dispose it to remove the handler.

## Dispatcher jobs and async tasks

- A job posted with `Dispatcher::post` or `post_local` is owned by the dispatcher until it runs, together with what its closure captures.
- `Dispatcher::spawn_local` and `start_local` return a `JoinHandle`. Dropping the handle lets the task continue; the dispatcher owns the future until it completes. `JoinHandle::abort`, or an `AbortHandle` from `abort_handle()`, drops the future and everything it holds.
- A future that captures a control strongly keeps the control alive until it completes. Capture a `WeakRef` and upgrade it after each `await` when the operation may outlive its view.
- `ferroui_system::threading::tasks::run` runs a closure on a new thread. The thread cannot be stopped from outside; aborting the awaiting task discards its result. Pass a `CancellationToken` into the closure when the work should stop early.
- In a component, `use_future` drops the future when its dependencies change or the component is removed.

See [async work]({{BASE}}/guides/async/) for cancellation and stale results.

## Commands

Command sources (buttons, menu items, split buttons, native menu items) observe `CanExecuteChanged` through a weak event, so a long-lived command does not keep the buttons bound to it alive. A `ReactiveCommand` owns its execution pipeline; dispose its subscriptions like any other reactive subscription.

## Public APIs

- [`Subscription`]({{BASE}}/api/ferroui-system/struct-subscription/) — the guard.
- [`JoinHandle`]({{BASE}}/api/ferroui-system/task/struct-joinhandle/) and [`CancellationToken`]({{BASE}}/api/ferroui-system/threading/struct-cancellationtoken/) — tasks and cancellation.
- [`Dispatcher`]({{BASE}}/api/ferroui-base/threading/struct-dispatcher/) — jobs, futures, and timers.
- [Reactive APIs]({{BASE}}/api/ferroui-reactive/) — observables and disposables.
