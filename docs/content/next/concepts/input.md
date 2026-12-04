---
title: "Input and routed events"
description: "How pointer, keyboard, and touch input reaches controls: routed events, tunneling and bubbling, handled events, focus, gestures, and input methods."
---

Input reaches a FerroUI application as routed events. A routed event is raised on the element under the pointer or with the keyboard focus, then travels through the tree, so a parent can observe, handle, or stop input on behalf of its children.

## Handle an event in declarative Rust

Elements take handlers for their events as attributes. The handler receives the event arguments:

```rust
use ferroui_view::prelude::*;

let field = rsx! {
    TextBox {
        placeholder_text: "Search",
        on_key_down: move |e| {
            if e.key == KeyCode::Enter {
                run_search();
                e.set_handled(true);
            }
        },
    }
};
```

`run_search` stands for the application's own function. In the declarative prelude the keyboard key type is `KeyCode` (`Key` is the key of a list element). Marking the event handled stops the ordinary route, so the text box's parent does not also react to Enter.

## Handle an event from Rust code

On a control, `add_handler` subscribes to a routed event by its definition. The returned token removes the handler again:

```rust
use ferroui_base::input::{InputElement, Key, KeyEventArgs};

let token = text_box.add_handler(InputElement::key_down_event(), |_sender, e: &KeyEventArgs| {
    if e.key == Key::Enter {
        e.set_handled(true);
    }
});
// Later: text_box.remove_handler(InputElement::key_down_event(), token);
```

In XAML, name a handler of the document's class (`KeyDown="OnSearchKeyDown"`) or bind the event to a method with `{x:Bind}`. Commands are usually a better fit for actions such as a button click; see [commands]({{BASE}}/guides/commands/).

## Routes

Each routed event has one or more routing strategies:

| Strategy | Route | Examples |
| --- | --- | --- |
| Direct | Only the element that raised it | `PointerEntered`, `PointerExited`, `Loaded` |
| Tunnel | From the root down to the source | The first phase of `PointerPressed`, `KeyDown`, `TextInput` |
| Bubble | From the source up to the root | The second phase of the same input events; `Click` |

Input events tunnel first and then bubble. A handler on a window can therefore see a key press before the focused control does (tunnel) or handle only the keys no control handled (bubble). `add_handler` listens to the direct and bubble routes of unhandled events; `add_handler_with` takes the routes and a flag to receive events that are already handled.

## Pointer, touch, and pen

Mouse, touch, and pen input arrive as one pointer model: `PointerPressed`, `PointerMoved`, `PointerReleased`, `PointerWheelChanged`, `PointerEntered`, `PointerExited`, and `PointerCaptureLost`. The arguments give the pointer type, the position relative to any visual (`get_position`), the pressed buttons, and the key modifiers. A control captures the pointer to keep receiving its events while a drag leaves its bounds.

Gesture recognizers turn pointer sequences into higher-level events: `Tapped`, `DoubleTapped`, `Holding`, pinch, pull, and scroll gestures. Attach a recognizer to a control and handle the gesture events. From 0.6.0, `PinchEventArgs::angle_delta` reports the shortest signed rotation in degrees in `(-180, 180]`, positive clockwise. For drag thumbs, `Thumb.DragStartPolicy` (`ThumbDragStartPolicy::AnyPress` or `PrimaryPressWhenIdle`) controls when a drag gesture starts.

## Keyboard and focus

Keyboard events (`KeyDown`, `KeyUp`) go to the focused element and route from there. `TextInput` carries the text produced by a key press or an input method, separately from the key events, so a text control receives composed characters correctly.

The focus manager keeps one focused element per focus scope. `Tab` and `Shift+Tab` move focus in tab order (`TabIndex`, `IsTabStop`), and the arrow keys move within containers that enable directional navigation. Access keys (an underscore in a label, such as `_Save`) activate controls with `Alt`. Keep focus visible: the themes draw a focus indicator that a custom template must keep.

## Input methods and the on-screen keyboard

Text controls connect to the platform input method for composition (East Asian input, dictation, emoji panels) on every platform: IMM32 on Windows, the macOS text input system, XIM, IBus, and Fcitx on X11, the text input protocol on Wayland, the system keyboards on iOS and Android, and the browser's composition events in a web page. A control reports its caret rectangle so the candidate window appears next to the text. For touch kiosks or embedded screens without a system keyboard, FerroUI also provides [FerroBoard]({{BASE}}/catalog/keyboard/).

## Drag and drop

Drag and drop uses routed events too: `DragEnter`, `DragOver`, `DragLeave`, and `Drop` on elements with `DragDrop.AllowDrop` set. Data moves through the platform's drag and drop on the desktop, with formats for text, files, and application data. The [behaviors]({{BASE}}/behaviors/overview/) library adds ready-made drag and drop interactions.

## Public APIs

- [`InputElement`]({{BASE}}/api/ferroui-base/input/struct-inputelement/) — the input events and focus properties of every element.
- [`Interactive`]({{BASE}}/api/ferroui-base/interactivity/struct-interactive/) — `add_handler`, `add_handler_with`, `remove_handler`, `raise_event`.
- [`RoutingStrategies`]({{BASE}}/api/ferroui-base/interactivity/struct-routingstrategies/) and [`KeyEventArgs`]({{BASE}}/api/ferroui-base/input/struct-keyeventargs/).
- [`FocusManager`]({{BASE}}/api/ferroui-base/input/struct-focusmanager/) — the focused element.
- [Keyboard & accessibility]({{BASE}}/accessibility/overview/) — keyboard paths and focus visibility.
