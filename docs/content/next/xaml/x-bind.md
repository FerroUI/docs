---
title: "Compiled bindings and x:Bind"
description: "Bind with {x:Bind} to the members of a document and its named elements: sources, modes, paths, functions, events, templates, x:Phase, x:Load, and the lifecycle."
---

`{x:Bind}` is a compiled binding to the document itself: the members of its class, its named elements, or, in a data template, the item. Every path is resolved when the markup is compiled and becomes typed accessors, so a path that does not exist is a build error and nothing is looked up by name while the binding runs. FerroUI XAML and WinUI XAML share one x:Bind implementation, in the run-time loader and in the compiler that writes Rust.

## A first binding

```xml
<StackPanel xmlns="https://github.com/ferroui"
            xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Spacing="8">
  <Slider x:Name="Volume" Minimum="0" Maximum="100" />
  <TextBlock Text="{x:Bind Volume.Value, Mode=OneWay}" />
</StackPanel>
```

The first step of the path, `Volume`, is a named element of the document. Without `Mode=OneWay` the text would be read once, because the default mode of x:Bind is `OneTime`.

## Where the path starts

| Where the binding is | The path starts at |
| --- | --- |
| A document with `x:Class` | The class: its members and the fields of its named elements |
| A document without a class | The root element |
| Inside a `DataTemplate` | The item, of the template's `x:DataType`; a template without it is an error |
| Inside a `ControlTemplate` | The templated control, of the template's `TargetType` |
| Inside a `Style` | Not allowed: use `{Binding}` or a template binding |

A first step that is an `x:Name` of the document is that element. In a template, a member of the item wins over an element of the same name.

## Modes and updates

- `OneTime` (the default) reads when the bindings are initialized and on `Update`.
- `OneWay` follows the source: notifying properties of a class, and the properties of controls.
- `TwoWay` also writes back to the source. The path must end in a writable member. `TextBox.Text` writes back when the box loses focus by default; set `UpdateSourceTrigger=PropertyChanged` to write on every change. `Explicit` is not supported.
- `x:DefaultBindMode` on an element changes the default for it and its subtree.

## Paths, functions, and converters

Paths take WinUI's grammar:

- members `a.b`, and static members `ns:Type.Member`;
- indexers `Items[0]` and `Map['key']`;
- attached properties `Border.(Grid.Column)`;
- casts `(ns:Type)path` and `((ns:Type)path).Member`;
- functions `Format(Title)`, `path.Method(a, b)`, `ns:Type.Method(...)`, whose arguments are paths, numbers, strings, booleans, or `x:Null`; a function runs again when one of its argument paths changes, and its return type must match the target;
- `BindBack=Method` for `TwoWay` through a method of one argument.

`Converter`, `ConverterParameter`, `ConverterLanguage`, `FallbackValue`, and `TargetNullValue` work as in WinUI. A function replaces `StringFormat`: `{x:Bind Format(Title)}`.

## Bind events to methods

An event can be bound to a method of the class:

```xml
<Button Content="Save" Click="{x:Bind Save}" />
```

The method takes the event's arguments, no arguments, or the arguments of a base event. Use it where a handler belongs to the view; use a command for application actions.

## Templates, phases, and deferred elements

- In a `DataTemplate` with `x:DataType`, each item container updates its bindings when its item changes, including recycled containers.
- `x:Phase` on elements of an item template delays them to later phases, so a list shows the first elements of each item quickly while it scrolls.
- `x:Load="{x:Bind IsDetailsVisible, Mode=OneWay}"` creates an element when the value becomes `true` and unloads it when it becomes `false`; `x:Load="False"` waits until the element is found by name.

## The lifecycle

A document's bindings are initialized when its root is attached to the visual tree, after the constructor and the code-behind have set what the bindings read; a window initializes when it is activated. `XBindings::get_for_root(&root)` returns the bindings of a root, and a class document exposes them as `bindings()`:

- `initialize()` reads every binding, if it has not been initialized;
- `update()` reads every binding again, `OneTime` included;
- `stop_tracking()` releases the listeners until the next initialization.

## Compared with {Binding}

| `{Binding}` | `{x:Bind}` |
| --- | --- |
| The source is the `DataContext`, or `ElementName`, `RelativeSource`, `Source` | The source is the document, its named elements, or the template item |
| The default mode is the target property's | `OneTime` |
| Compiled by default in application XAML, with `x:DataType` | Always compiled |
| `$parent`, `#name`, `!`, `^` | WinUI's grammar instead: casts, indexers, functions |
| `StringFormat`, `Delay`, `Priority` | A function |
| A command for a click | Also an event bound to a method |
| Allowed in a style | Not allowed in a style |

A document can mix both: `{Binding}` for its data context and `{x:Bind}` for its own members and named elements. Moving a binding of a named element is mechanical: `{Binding #Slider.Value, Mode=OneWay}` becomes `{x:Bind Slider.Value, Mode=OneWay}`.

## WinUI XAML

The WinUI XAML importer (`ferroui-markup-xaml-winui`, the facade's `winui-xaml` feature) loads markup written for WinUI. Its `{x:Bind}` is compiled by the same core, with WinUI's error messages, so WinUI pages keep their bindings, functions, events, `x:Phase`, and `x:Load`. The pages of the WinUI Gallery sample use x:Bind on this core.

## Public APIs

- [`XBindings`]({{BASE}}/api/ferroui-markup-xaml/markup_extensions/struct-xbindings/) — `get_for_root`, `initialize`, `update`, `stop_tracking`.
- [Compile or load XAML]({{BASE}}/xaml/compilation/), [classes and code-behind]({{BASE}}/xaml/code-behind/), and [data binding]({{BASE}}/concepts/binding/).
- The [x:Bind design record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/x-bind.md) lists every form and its differences from WinUI.
