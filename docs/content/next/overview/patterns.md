---
title: "Programming patterns"
description: "The application patterns FerroUI supports, each with a short example and a link to its guide: components, MVVM, code-behind, x:Bind, Rx and DynamicData, dependency injection, behaviors, custom controls, async work, and routing."
---

FerroUI supports the patterns of both of its traditions: component-based views with signals and hooks, and MVVM with bindings, commands, and reactive view models. They combine freely in one application. Each section below shows the shape of a pattern and links to the guide that develops it.

## Declarative components with signals and hooks

A component is a Rust function that returns an element tree. `#[component(rerender)]` runs it again when a signal it read changes, and the reconciler patches the existing controls; `#[component]` runs once and lets individual properties follow signals.

```rust
use ferroui_view::prelude::*;

#[component(rerender)]
fn Counter() -> Element {
    let count = use_signal(|| 0);
    rsx! {
        StackPanel { spacing: 8.0,
            TextBlock { text: format!("Clicked {} times", count.get()) }
            Button { on_click: move |_| count.update(|c| *c += 1), "Click" }
        }
    }
}
```

Guides: [builders, rsx! & signals]({{BASE}}/declarative/overview/), [components & hooks]({{BASE}}/declarative/components/).

## MVVM with bindings, commands, and ReactiveUI

A view model exposes notifying properties and commands; the view binds to them. `reactive_properties!` writes the getters, setters, and change notifications.

```rust
use std::rc::Rc;
use ferroui_reactiveui::{reactive_object, reactive_properties, ReactiveObject};

reactive_properties! {
    #[derive(Default)]
    pub struct SearchViewModel {
        reactive: ReactiveObject,
        #[reactive]
        search_text: String,
    }
}
reactive_object!(SearchViewModel);

let model = Rc::new(SearchViewModel::default());
model.set_search_text("FerroUI".to_owned());
```

```xml
<TextBox xmlns="https://github.com/ferroui"
         xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
         xmlns:vm="using:MyApp.ViewModels"
         x:DataType="vm:SearchViewModel"
         Text="{Binding SearchText, Mode=TwoWay}" />
```

Application XAML compiles `{Binding}` by default, so the view declares the type of its data context with `x:DataType`, and the view model registers `SearchText` in its markup metadata.

Guides: [data binding]({{BASE}}/concepts/binding/), [MVVM with ReactiveUI]({{BASE}}/guides/mvvm/), [commands]({{BASE}}/guides/commands/).

## Compiled XAML with code-behind

A document with `x:Class` populates a Rust class of the same name. The build compiles the document; the class calls the generated `populate` function in its constructor and handles the events the markup names.

```xml
<Window xmlns="https://github.com/ferroui"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        x:Class="MyApp.MainWindow" Title="My app">
  <StackPanel Spacing="16">
    <Button Name="GreetButton" Content="Click me" Click="OnGreetClick" />
    <TextBlock Name="Message" Text="Not clicked yet" />
  </StackPanel>
</Window>
```

```rust
impl MainWindow {
    pub fn new() -> Ref<Self> {
        let this = instantiate(Self::construct());
        if let Err(error) = crate::compiled_main_window::populate(None, &this) {
            panic!("MainWindow.xaml: {error}");
        }
        this
    }

    pub fn on_greet_click(&self, _sender: &Option<BoxedValue>, _e: &RoutedEventArgs) {
        self.get_control::<TextBlock>("Message").set_text(Some("Clicked"));
    }
}
```

The `app-codebehind` project template has the complete class declaration and build script. Guide: [classes and code-behind]({{BASE}}/xaml/code-behind/).

## Compiled bindings with x:Bind

`{x:Bind}` binds to the members of the document's class and its named elements, compiled to typed accessors. A path that does not resolve is a build error.

```xml
<StackPanel xmlns="https://github.com/ferroui"
            xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Slider x:Name="Volume" Minimum="0" Maximum="100" />
  <TextBlock Text="{x:Bind Volume.Value, Mode=OneWay}" />
</StackPanel>
```

The mode defaults to `OneTime`; `OneWay` and `TwoWay` follow changes. x:Bind also binds events to methods, calls functions in paths, and supports `x:Phase` and `x:Load`. Guide: [compiled bindings and x:Bind]({{BASE}}/xaml/x-bind/).

## Reactive streams with Rx and DynamicData

Rx composes events and values over time. A search that waits for typing to pause, ignores repeats, and runs on the UI scheduler:

```rust
let results = view_model
    .when_any_value(prop!(AppViewModel => search_term))
    .throttle_on(Duration::from_millis(800), RxSchedulers::main_thread_scheduler())
    .distinct_until_changed()
    .select_many_async_with_token(move |term, token| search(term, token))
    .observe_on(RxSchedulers::main_thread_scheduler())
    .to_property(&view_model, prop!(AppViewModel => search_results));
```

DynamicData turns a keyed source into a filtered, sorted collection that a list binds to, updating only what changed:

```rust
let subscription = source
    .connect()
    .filter_dynamic(predicates)
    .transform(|feature: &Rc<Feature>| FeatureRow::new(feature.clone()))
    .sort_and_bind(&items, comparer)
    .subscribe_next(|_| {});
```

Guides: [Rx, DynamicData & ReactiveUI]({{BASE}}/reactive/overview/), [lists & collections]({{BASE}}/guides/collections/).

## Dependency injection

`ferroui-dependency-injection` registers services with a lifetime and resolves them with validated dependencies. Splat, the service locator of ReactiveUI, can resolve from the same provider.

```rust
use ferroui_dependency_injection::*;

// `Clock` is an application trait and `SystemClock` its implementation.
let mut services = ServiceCollection::new();
services.add_singleton::<dyn Clock, _>(|_| Ok(Rc::new(SystemClock)));
let provider = services.build_service_provider(ServiceProviderOptions {
    validate_scopes: true,
    validate_on_build: true,
})?;
let clock = provider.get_required_service::<dyn Clock>()?;
```

Guide: [dependency injection and Splat]({{BASE}}/reactive/dependency-injection/).

## Behaviors and triggers

Behaviors attach reusable interactions to controls in XAML. A trigger runs actions when an event fires or data changes:

```xml
<UserControl xmlns="https://github.com/ferroui">
  <Interaction.Behaviors>
    <EventTriggerBehavior EventName="AttachedToVisualTree">
      <InvokeCommandAction Command="{ReflectionBinding LoadedCommand}" />
    </EventTriggerBehavior>
  </Interaction.Behaviors>
  <TextBlock Text="View with a load action" />
</UserControl>
```

Guide: [behaviors]({{BASE}}/behaviors/overview/).

## Custom and templated controls

Compose a reusable view as a component or a `UserControl`. When consumers must restyle the whole control, define a templated control with registered properties:

```rust
#[repr(C)]
pub struct Badge {
    base: TemplatedControl,
}

ferro_class!(Badge: TemplatedControl);
ferro_class_info!(Badge { new: Badge::new });
ferro_impl_classes!(
    Badge: FerroObjectImpl, StyledElementImpl, VisualImpl, LayoutableImpl,
    InteractiveImpl, InputElementImpl, ControlImpl, TemplatedControlImpl
);

ferro_properties! {
    impl Badge {
        pub fn count_property() -> StyledProperty<i32> {
            FerroProperty::register::<Badge, _>("Count", 0)
        }
    }
}

impl Badge {
    pub fn construct() -> Self { Self { base: TemplatedControl::construct() } }
    pub fn new() -> Ref<Self> { instantiate(Self::construct()) }
    pub fn count(&self) -> i32 { self.get_value(Self::count_property()) }
}
```

Its control theme, written in XAML or in Rust, supplies the template. Guide: [custom controls]({{BASE}}/catalog/custom-controls/).

## Async work on the dispatcher

A future runs on the UI thread's dispatcher and returns a handle that can be awaited or aborted; blocking work runs on a worker and returns plain data.

```rust
use ferroui_base::threading::Dispatcher;

let task = Dispatcher::ui_thread().spawn_local(async move {
    service.search(query).await
});
let cancel = task.abort_handle();
```

In a component, `use_future(deps, make)` restarts the future when its dependencies change and `suspense` shows its pending, ready, and failed states. Guides: [async work]({{BASE}}/guides/async/), [lists, async data & routing]({{BASE}}/declarative/patterns/).

## Navigation and routing

The declarative router maps paths to views and keeps a navigation stack:

```rust
router("/", vec![
    route("/", |_| rsx! { Home {} }),
    route("/people/:id", |m| rsx! { Person { id: m.param("id").unwrap_or_default().to_string() } }),
    route("*", |m| rsx! { NotFound { path: m.path().to_string() } }),
])
```

In MVVM, a screen owns a ReactiveUI `RoutingState` and a `RoutedViewHost` shows the view of the current view model. Guides: [navigation]({{BASE}}/guides/navigation/), [ReactiveUI views & routing]({{BASE}}/reactive/reactiveui/).

## Continue

- [Application model]({{BASE}}/concepts/application-model/): where each kind of code belongs.
- [Declarative Rust or XAML?]({{BASE}}/start/choose-ui/)
