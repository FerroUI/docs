---
title: "Rx, DynamicData, and ReactiveUI"
description: "The reactive libraries of FerroUI: observable sequences with Rx, reactive collections with DynamicData, ReactiveUI view models, Splat, schedulers, and testing in virtual time."
---

FerroUI includes Rust ports of the libraries that reactive MVVM applications are built on in .NET: Rx.NET (System.Reactive), DynamicData, ReactiveUI, and Splat. Each keeps the design, the operator names, and the test suites of its library, with Rust types: property paths written with macros instead of expression trees, `Result` errors, and single-threaded `Rc` values.

## The crates

| Crate | Port of | Depends on the UI |
| --- | --- | --- |
| `ferroui-system` | The shared base: `IObservable<T>`, `INotifyPropertyChanged`, `ObservableCollection<T>`, `CancellationToken`, tasks, property paths (`prop!`) | No |
| `ferroui-reactive` | Rx.NET: observable sequences, operators, schedulers, subjects | No |
| `ferroui-reactive-testing` | Microsoft.Reactive.Testing: the virtual-time `TestScheduler` | No |
| `ferroui-dynamic-data` | DynamicData: reactive caches and lists with their operators | No |
| `ferroui-splat` | Splat: the service locator, logging, and mode detection | No |
| `ferroui-reactiveui` | ReactiveUI: reactive objects, commands, property observation, routing | No |
| `ferroui-reactiveui-testing` | ReactiveUI.Testing | No |
| `ferroui-reactiveui-controls` | The integration with the controls: the dispatcher scheduler, activation, command binding, reactive views and view hosts, `use_reactive_ui` | Yes |

Only the integration depends on the user interface, so view models and their pipelines are tested without a window. The facade's features `reactive`, `dynamic-data`, and `reactiveui` include them.

## Observable sequences with Rx

An observable is a sequence of values over time. Operators transform, combine, and time them, and a subscription receives the result. A search that waits for typing to pause, ignores empty and repeated terms, cancels the previous request, and updates a property on the UI scheduler:

```rust
let search_results = view_model
    .when_any_value(prop!(AppViewModel => search_term))
    .throttle_on(Duration::from_millis(800), RxSchedulers::main_thread_scheduler())
    .select(|term: Option<String>| term.map(|term| term.trim().to_owned()))
    .distinct_until_changed()
    .where_(|term: &Option<String>| term.as_deref().is_some_and(|term| !term.is_empty()))
    .select_many_async_with_token(move |term: Option<String>, token: CancellationToken| {
        search_crates(&search_service, &launcher, term.unwrap_or_default(), token)
    })
    .observe_on(RxSchedulers::main_thread_scheduler())
    .to_property(&view_model, prop!(AppViewModel => search_results));
```

Names follow Rx.NET in snake case (`select`, `where_`, `distinct_until_changed`, `observe_on`). An overload of .NET becomes a separate name: an operator that waits takes its scheduler in an `_on` form (`throttle_on`, `delay_on`).

## Reactive collections with DynamicData

DynamicData keeps a source collection and turns its changes into change sets, which operators filter, sort, transform, and bind to a collection a list shows. Only the items that changed are touched downstream.

```rust
let source = SourceCache::new(|feature: &Rc<ShowcaseFeature>| feature.id());
source.add_or_update_items(ShowcaseFeature::defaults());

let subscription = source
    .connect()
    .auto_refresh(prop!(ShowcaseFeature => is_favourite))
    .filter_dynamic(predicates)
    .transform(move |feature: &Rc<ShowcaseFeature>| FeatureItemViewModel::new(feature.clone(), remove.clone()))
    .sort_and_bind(&items, comparer)
    .subscribe_next(|_| {});
```

`SourceCache` is keyed; `SourceList` keeps positions. `auto_refresh` re-evaluates the filter and sort when a property of an item changes. An operator whose name is also an Rx operator takes the suffix of its kind: `count_cache`, `switch_cache`, `cast_list`.

## Threads and schedulers

Observables, subscriptions, and view models are single-threaded `Rc` values that live on the thread that created them, like the controls. State that .NET keeps static (the schedulers of `RxSchedulers`, the Splat locator, `MessageBus`) is per thread. `use_reactive_ui` makes `FerroScheduler`, which runs work as dispatcher jobs and waits on dispatcher timers, the main thread scheduler. Background work runs on a worker through tasks and returns plain data; see [threads and the dispatcher]({{BASE}}/concepts/threading/).

## Test in virtual time

```rust
use ferroui_reactive_testing::{assert_messages, ReactiveTest as RT, TestScheduler};

let scheduler = TestScheduler::new();
let xs = scheduler.create_hot_observable(vec![RT::on_next(150, 1), RT::on_next(210, 2), RT::on_completed(250)]);
let source = xs.as_observable();
let res = scheduler.start(move || source.clone());
assert_messages!(res.messages(), RT::on_next(210, 2), RT::on_completed::<i32>(250));
```

`ferroui-reactiveui-testing` runs a block with a test scheduler as both schedulers of ReactiveUI and moves virtual time in milliseconds, so a throttled search is tested without waiting.

## Continue

- [ReactiveUI views and routing]({{BASE}}/reactive/reactiveui/).
- [MVVM with ReactiveUI]({{BASE}}/guides/mvvm/): a view model, step by step.
- [Dependency injection and Splat]({{BASE}}/reactive/dependency-injection/).
- The [MVVM guide of the FerroUI repository](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/mvvm.md), with the differences from .NET.
