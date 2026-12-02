---
title: "ReactiveUI views and routing"
description: "Set up ReactiveUI, write reactive views with activation and code bindings, bind commands, locate views for view models, and route between screens."
---

The [MVVM guide]({{BASE}}/guides/mvvm/) builds a ReactiveUI view model. This page covers the view side: setting up the integration, reactive views, activation, bindings in code, view location, and routing.

## Set up the integration

`use_reactive_ui` on the application builder installs ReactiveUI with FerroUI's services: the dispatcher as the main thread scheduler, the activation of views, property observation and command binding for controls, the data template hook, and the suspension host. The closure registers the application's own services and views:

```rust
use ferroui_controls::AppBuilder;
use ferroui_desktop::AppBuilderDesktopExtensions;
use ferroui_reactiveui::ReactiveUIBuilder;
use ferroui_reactiveui_controls::AppBuilderExtensions;

fn build_app() -> AppBuilder {
    AppBuilder::configure::<App>()
        .use_platform_detect()
        .use_reactive_ui(|builder: &ReactiveUIBuilder| {
            // builder.with_registration(|resolver| ...) registers services and views.
        })
}
```

Markup that uses the reactive views calls `ferroui_reactiveui_controls::register_types()` and names them through the XML namespace `http://reactiveui.net` or `using:ReactiveUI.FerroUI`.

## Reactive views

A reactive view is a document whose root is `ReactiveUserControlBase` or `ReactiveWindowBase`. FerroUI classes are not generic, so the code-behind types the view with its view model through `ReactiveUserControl::<VM>::from_control` or `ReactiveWindow::<VM>::from_control`:

```xml
<rxui:ReactiveUserControlBase xmlns="https://github.com/ferroui"
                              xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                              xmlns:rxui="using:ReactiveUI.FerroUI"
                              xmlns:vm="using:MyApp.ViewModels"
                              x:Class="MyApp.Views.SearchView"
                              x:DataType="vm:SearchViewModel">
  <TextBox Name="SearchTextBox" />
</rxui:ReactiveUserControlBase>
```

## Activation and bindings in code

Bindings and subscriptions that belong to a view are created when the view is activated and disposed when it is deactivated: `when_activated` and its forms take a block that registers disposables. `bind`, `one_way_bind`, and `bind_command` connect view model paths to the view's controls:

```rust
dispose_with(
    view.bind(view.view_model(), settable_prop!(AppViewModel => search_term), MainWindowView::search_text_box_text()),
    disposable_registration,
);
disposable_registration.add(view.bind_command(prop!(CrateDetailsViewModel => open_page), prop!(CrateDetailsViewFor => open_button), None));
```

Property paths replace .NET's expressions: `prop!` for a view model getter, `ferro_prop!` for a property of a control, and `settable_prop!` for a path that is written. Markup bindings (`{Binding}` with `x:DataType`) work alongside code bindings.

## Commands

`ReactiveCommand` has one constructor per shape of its work: `create`, `create_param`, `create_from_task`, `create_from_observable`, `create_combined`, and their `_with` forms that take a `can_execute` observable. `is_executing`, `can_execute`, and `thrown_exceptions` are observables. A command reaches a control through `bind_command`, or through `ReactiveCommandAdapter::command_of` exposed as a property for `Command="{Binding ...}"`. See [commands]({{BASE}}/guides/commands/).

## Find a view for a view model

Views are listed, not found by reflection. Register them with the view locator:

```rust
pub fn view_assembly() -> ViewAssembly {
    ViewAssembly::new("MyApp").view::<CrateDetailsViewModel, CrateDetailsViewFor>(None, || CrateDetailsView::new().view())
}
```

`ViewModelViewHost` shows the view located for its `ViewModel`, under its `ViewContract`. An items control without an item template shows each item with the view located for it, through the data template hook. For larger applications, `ferroui-static-view-locator` generates the mappings at build time from naming conventions and attributes (`#[static_view_locator]`, `#[static_view_mapping]`).

## Route between screens

A screen implements `IScreen` and owns a `RoutingState`; a page implements `IRoutableViewModel` with its `url_path_segment` and its host screen. `navigate()`, `navigate_and_reset()`, and `navigate_back()` are commands, and a `RoutedViewHost` shows the view of the current page:

```xml
<rxui:RoutedViewHost Router="{Binding Router}">
  <rxui:RoutedViewHost.DefaultContent>
    <TextBlock Text="Select a route to begin." />
  </rxui:RoutedViewHost.DefaultContent>
</rxui:RoutedViewHost>
```

The behaviors library has actions that navigate a ReactiveUI router from markup (`ferroui-xaml-interactions-reactiveui`). See [navigation]({{BASE}}/guides/navigation/).

## Run the samples

```sh
cargo run -p reactive-demo          # the getting-started sample: a crates.io browser
cargo run -p reactiveui-example     # routing, DynamicData, commands, metrics
```

With `--no-default-features`, `reactive-demo` searches an in-memory catalogue instead of crates.io.

## Public APIs

- [`ferroui-reactiveui`]({{BASE}}/api/ferroui-reactiveui/) and [`ferroui-reactiveui-controls`]({{BASE}}/api/ferroui-reactiveui-controls/).
- [`ferroui-static-view-locator`]({{BASE}}/api/ferroui-static-view-locator/).
- [ReactiveUserControlBase]({{BASE}}/controls/reference/reactiveusercontrolbase/), [ViewModelViewHost]({{BASE}}/controls/reference/viewmodelviewhost/), and [RoutedViewHost]({{BASE}}/controls/reference/routedviewhost/).
