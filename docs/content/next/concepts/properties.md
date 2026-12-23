---
title: "Objects and properties"
description: "Framework objects and Ref handles, styled, direct, and attached properties, value precedence, change notification, and defining your own properties."
---

Every control is a framework object, and its state is a set of registered properties. Properties are what styles set, bindings follow, animations change, and the developer tools inspect, so understanding them explains most of the framework's behavior.

## Framework objects and handles

A control is created with its constructor and held in a `Ref<T>`, a reference-counted handle:

```rust
use ferroui_controls::{Button, StackPanel, TextBlock};

let label = TextBlock::new();
label.set_text(Some("Ready"));

let panel = StackPanel::new();
panel.set_spacing(8.0);
panel.children().add(label);
panel.children().add(Button::new());
```

- `Ref<T>` clones cheaply and keeps the object alive. A parent holds its children strongly; a child refers to its parent weakly, so a tree is released when nothing holds its root.
- `.upcast()` converts a handle to a base class (`Ref<Button>` to `Ref<Control>`) at no cost; `.cast::<T>()` converts back when the object is of that class, and `.is::<T>()` tests it.
- Framework objects belong to the thread that created them, normally the UI thread. Ordinary application data, services, and view models are plain Rust types with normal ownership.

In declarative Rust, you describe controls as elements instead and the framework creates them; in XAML, the compiled markup creates them. Both end with the same objects.

## Kinds of properties

| Kind | Where the value lives | Typical use |
| --- | --- | --- |
| Styled property | In the object's value store, with a value per source and priority | Appearance and behavior that styles, bindings, and animations set: `Background`, `FontSize`, `IsEnabled` |
| Direct property | In a field of the object | Values the control computes or owns: `SelectedItem`, `Text` of some editors |
| Attached property | In the value store of the object it is set on, defined by another class | Layout and service settings on a child: `Grid.Row`, `AutomationProperties.Name`, `ToolTip.Tip` |

Each property has a typed accessor pair on its owner (`font_size()`, `set_font_size(..)`) and a property handle (`TextBlock::font_size_property()`) for the general API:

```rust
use ferroui_controls::TextBlock;

let text = TextBlock::new();
text.set_value(TextBlock::font_size_property(), 18.0);
assert_eq!(text.get_value(TextBlock::font_size_property()), 18.0);
text.clear_value(TextBlock::font_size_property());
```

An inherited property, such as `FontSize` or `FlowDirection`, flows down the logical tree: a value set on a panel applies to every descendant that does not set its own.

## Value precedence

A styled property can have values from several sources at once. The effective value is the value of the source with the highest priority:

1. An animation that is running.
2. A local value: set in code, in markup, or by a binding set on the property.
3. A style whose selector has conditions, such as `:pointerover` or a class that toggles.
4. A value set by the control's template, or a template binding.
5. A style setter or the control theme.
6. A value inherited from an ancestor.
7. The default value of the property.

This order explains common surprises. A style cannot override a value you set in code; clear the local value instead. An animation wins while it runs and gives the value back when it ends. A control or motion driver that temporarily overrides one of its own properties uses `set_current_value`, which changes the effective value without replacing the binding or style that owns it, and calls `restore_current_value` when detaching so local inputs, styles, animations, inheritance, and defaults reevaluate from their live sources while preserving any later direct write or pre-existing override.

`get_base_value` returns the value without animations, and the developer tools show every source of a property and which one wins.

## Change notification

A change is reported only when the effective value changes. Observe changes on one object with `property_changed`; the returned handle unsubscribes when it is disposed:

```rust
let subscription = text.property_changed(|change| {
    if change.property() == TextBlock::text_property().as_property() {
        // React to the new text.
    }
});
```

Inside a class, override `on_property_changed`. Bindings, styles, and the declarative layer use the same notifications, so a property written in any of these ways updates everything that depends on it.

## Define a property

A class declares its properties in one `ferro_properties!` block. Registration makes the property known to styles, bindings, markup, and the developer tools:

```rust
ferro_properties! {
    impl Badge {
        pub fn count_property() -> StyledProperty<i32> {
            FerroProperty::register::<Badge, _>("Count", 0)
        }
    }
}

impl Badge {
    pub fn count(&self) -> i32 { self.get_value(Self::count_property()) }
    pub fn set_count(&self, value: i32) { self.set_value(Self::count_property(), value) }
}
```

`FerroProperty::register_with` takes options for inheritance, explicit coercion, validation, and the default binding mode; `register_attached` defines an attached property and `register_direct` a direct one. A property that changes the size or look of the control is listed in the class's static constructor with `affects_measure`, `affects_arrange`, or `affects_render`, so a change invalidates layout or rendering automatically. For conditional class handlers, use `PropertyChangedObservable::add_class_handler_where`, and declare which inherited properties a class reacts to via `inherited_reactions: InheritedReactions::to(..)` in `ferro_overrides!` so unaffected subtrees skip redundant inherited notifications.

When writing values generically from reactive code, `FerroObject::try_set_value_typed` writes directly to the typed setter without boxing. From 0.6.0, core controls keep rarely used cold state in lazily allocated boxes so 43 common classes (`Border`, `TextBlock`, `TextBox`, `ListBox`, `ComboBox`, `MenuItem`, and more) fit inside a 1,024-byte allocator block. [Custom controls]({{BASE}}/catalog/custom-controls/) shows a complete class.

## Public APIs

- [`FerroObject`]({{BASE}}/api/ferroui-base/struct-ferroobject/) — `get_value`, `set_value`, `set_current_value`, `restore_current_value`, `clear_value`, `property_changed`.
- [`StyledProperty`]({{BASE}}/api/ferroui-base/struct-styledproperty/) and [`FerroProperty`]({{BASE}}/api/ferroui-base/struct-ferroproperty/) — property definitions.
- [`BindingPriority`]({{BASE}}/api/ferroui-base/data/enum-bindingpriority/) — the priorities of value sources.
- [Inside the framework]({{BASE}}/overview/internals/#the-property-system-and-the-value-store) — how the value store resolves values.
