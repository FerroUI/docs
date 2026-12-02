---
title: "Classes and code-behind"
description: "Pair a XAML document with a Rust class: x:Class, the compiled populate function, named elements, event handlers, and type registration."
---

A XAML document with `x:Class` describes the content of a Rust class: a window, a user control, or the application. The build compiles the document into a function that populates an instance of the class, and the class's constructor calls it, as `InitializeComponent()` does in WPF and WinUI. The class holds the behavior: event handlers, fields, and calls into services.

The `app-codebehind` [project template]({{BASE}}/start/templates/) creates this structure. This page explains each piece.

## The document

```xml
<Window xmlns="https://github.com/ferroui"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        x:Class="MyApp.MainWindow"
        Title="My app" Width="480" Height="320">
  <StackPanel HorizontalAlignment="Center" VerticalAlignment="Center" Spacing="16">
    <Button Name="GreetButton" Content="Click me" Click="OnGreetClick" />
    <TextBlock Name="Message" Text="Not clicked yet" />
  </StackPanel>
</Window>
```

`x:Class` names the class by its XAML namespace and type name. The root element names the base class: this document populates a class derived from `Window`.

## The class

```rust
#[repr(C)]
pub struct MainWindow {
    base: Window,
    clicks: Cell<u32>,
}

ferro_class!(MainWindow: Window);
ferro_impl_classes!(
    MainWindow: FerroObjectImpl, StyledElementImpl, VisualImpl, LayoutableImpl, InteractiveImpl,
    InputElementImpl, ControlImpl, TemplatedControlImpl, ContentControlImpl, TopLevelImpl,
    WindowBaseImpl, WindowImpl
);
ferro_class_info!(MainWindow {
    new: MainWindow::new,
    markup: {
        // The event handlers MainWindow.xaml names.
        methods: [
            fn OnGreetClick(Option<BoxedValue>, Rc<dyn IRoutedEventArgs>) =>
                |this: &Ref<MainWindow>, sender: Option<BoxedValue>, e: Rc<dyn IRoutedEventArgs>| {
                    this.on_greet_click(&sender, e.as_routed_event_args())
                },
        ],
    },
});

impl MainWindow {
    pub fn construct() -> Self {
        Self { base: Window::construct(PlatformManager::create_window()), clicks: Cell::new(0) }
    }

    pub fn new() -> Ref<Self> {
        let this = instantiate(Self::construct());
        this.initialize_component();
        this
    }

    fn initialize_component(&self) {
        if let Err(error) = crate::compiled_main_window::populate(None, &self.to_ref()) {
            panic!("MainWindow.xaml: {error}");
        }
    }

    pub fn on_greet_click(&self, _sender: &Option<BoxedValue>, _e: &RoutedEventArgs) {
        self.clicks.set(self.clicks.get() + 1);
        let message = self.get_control::<TextBlock>("Message");
        message.set_text(Some(&format!("Clicked {} times", self.clicks.get())));
    }
}
```

- `ferro_class!` declares the class and its base; `ferro_impl_classes!` takes the default implementation of every virtual it does not override.
- `ferro_class_info!` gives the class a default constructor and its markup metadata. The `methods` list is how markup finds the handler that `Click="OnGreetClick"` names; a handler that the list does not declare is a build error.
- `initialize_component` calls the generated `populate` of the document. A populate error is a programming error, such as a resource that does not resolve.
- `get_control::<T>(name)` finds a named element of the document in the class's name scope.

## The build

The build script compiles every document below `src/` with `ferroui-build`. A document with `x:Class` becomes the module `compiled_<file name in snake case>` (`MainWindow.xaml` is `crate::compiled_main_window`); a document without a class, such as a resource dictionary, is compiled into a module of its own and reached by its URI. The crate includes the generated modules with one macro:

```rust
// main.rs or lib.rs
extern crate self as my_app; // the compiled markup names the crate's types by the crate's name

mod main_window;
ferroui_markup_xaml::include_compiled_xaml!();
```

The template's `build.rs` collects the documents and passes each one, with the documents it includes, to `Build::compile_group`. The compilation runs against type models: the scan of your crate's sources and the models the FerroUI crates export, so the build script links none of the types it compiles against. See [compile or load XAML]({{BASE}}/xaml/compilation/).

## Register the types

Markup finds your classes by their XAML names through a type table. Register it once, before the first document is populated, usually in the application's `initialize`:

```rust
const NAMESPACES: &[(&str, &str)] = &[("my_app", "MyApp")];
const TYPES: &[&TypeInfo] = &[App::TYPE, MainWindow::TYPE];

pub fn register_types() {
    static ONCE: std::sync::Once = std::sync::Once::new();
    ONCE.call_once(|| {
        ferroui_markup_xaml::register_types();
        ferroui_themes_fluent::register_types();
        TypeInfo::register_namespaces(NAMESPACES);
        TypeInfo::register_all(TYPES);
        MarkupAssembly::register(&ASSEMBLY);
        crate::compiled_markup::register();
    });
}
```

`ASSEMBLY` is the crate's `MarkupAssembly`: its name is the host of the URIs of its documents (`ferres://MyApp/MainWindow.xaml`). Add each new class to `TYPES`.

## Test a class

A class with code-behind is tested without a window on the screen. The template's test starts the unit-test application of the controls, creates the window, raises a click, and checks the message:

```rust
#[test]
fn a_click_of_the_button_updates_the_message() {
    let _app = UnitTestApplication::start(TestServices::styled_window());
    crate::register_types();
    let window = MainWindow::new();
    let button = window.get_control::<Button>("GreetButton");
    button.raise_event(&RoutedEventArgs::with_event(Button::click_event()));
    assert_eq!(window.get_control::<TextBlock>("Message").text().as_deref(), Some("Clicked 1 times"));
}
```

## Choose code-behind, bindings, or x:Bind

- **Code-behind handlers** suit view logic that belongs to the view: focus, animation, dialogs.
- **Bindings to a view model** keep application state and commands testable without the view; see [MVVM]({{BASE}}/guides/mvvm/).
- **[x:Bind]({{BASE}}/xaml/x-bind/)** binds to the class's own members and named elements, compiled to typed accessors, and can bind events to methods of the class.

## Public APIs

- [`Build`]({{BASE}}/api/ferroui-build/struct-build/) — the build script integration.
- [`FerroRuntimeXamlLoader`]({{BASE}}/api/ferroui-markup-xaml-loader/struct-ferroruntimexamlloader/) — loading the same documents at run time.
- [Window]({{BASE}}/controls/reference/window/) and [UserControl]({{BASE}}/controls/reference/usercontrol/) — common roots of class documents.
