---
title: "Ownership of controls and objects"
description: "Ref and WeakRef, the logical and visual trees, what keeps a control alive, when a removed subtree is freed, reference cycles, windows, popups, and shutdown."
---

Controls, styles, brushes, view models, and the framework's other objects are reference counted. This page explains the Rust ownership rules for readers coming from a garbage-collected platform, then how FerroUI applies them to its object model.

## Ownership in Rust, briefly

- **One value, counted owners.** An `Rc<T>` points at a value on the heap together with a count of its strong references. `Rc::clone` does not copy the value; it adds an owner and increments the count.
- **Drop at the last owner.** When an `Rc` goes out of scope, is overwritten, or is removed from a collection, the count goes down. When it reaches zero, Rust runs the value's `Drop` at that point, which drops the value's own fields in turn. There is no pause, no finalizer thread, and no later collection.
- **Weak references.** `Rc::downgrade` gives a `Weak<T>`, which does not keep the value alive. `upgrade()` returns `Some` while a strong owner exists and `None` afterwards.
- **Cycles.** Two values that own each other through strong references never reach a count of zero. Rust does not detect such cycles; a design avoids them by making one side of every back-pointer weak.
- **One thread.** `Rc` is not thread-safe, so values held by `Rc` stay on the thread that created them. FerroUI's object model lives on the UI thread; see [threads and the dispatcher]({{BASE}}/concepts/threading/). The few values shared with the render thread, such as platform bitmaps and glyph runs, use atomic counts (`Arc`).

## Ref and WeakRef

A FerroUI object, anything derived from `FerroObject`, is held by a [`Ref<T>`]({{BASE}}/api/ferroui-base/struct-ref/). `Ref<T>` is a strong, counted handle: cloning it shares the object, and equality and hashing are by object identity. `Ref::downgrade` returns a [`WeakRef<T>`]({{BASE}}/api/ferroui-base/struct-weakref/), and `WeakRef::upgrade` returns `Some(Ref<T>)` while the object is alive. Inside a method that has `&self`, `self.to_ref()` gives a `Ref` to the same object.

```rust
use ferroui_controls::Button;

let button = Button::new();          // Ref<Button>: the first owner
let alias = button.clone();          // a second owner of the same button
let weak = button.downgrade();       // does not own it
drop(button);
drop(alias);                         // last owner gone: the button is dropped here
assert!(weak.upgrade().is_none());
```

## The trees and their direction

| Link | Strength |
| --- | --- |
| Panel to its `children`, content control to its `Content`, decorator to its `Child` | Strong |
| Templated control to the visual tree built from its template | Strong |
| Element to its logical parent (`StyledElement::parent`) | Weak |
| Visual to its visual parent | Weak |
| Template part to its templated parent | Weak |
| Property value inheritance to the inheritance parent | Weak |
| `FramePage` to its `Frame` | Weak |

Parents own their children and children only point back. A subtree that is removed from its parent is therefore freed as soon as nothing else holds it: removing a control from `children`, replacing a `Content`, or clearing a template drops the subtree, and with it everything only the subtree owned, such as the bitmaps of its images. Before it is dropped, the subtree is detached from the logical and visual trees, which raises `detached_from_logical_tree`, `detached_from_visual_tree`, and `Unloaded`, and lets controls stop what they started while attached (an `Image` stops observing its source; a running animation stops).

## What keeps a control alive

A control lives while at least one of these owns it:

- **Its parent**, through the strong links above.
- **Your code**: a `Ref` in a field, a local variable, a collection, a view model, or a static.
- **A closure that captures a `Ref`**, wherever that closure is stored: an event handler on another object, a timer's tick handler, a future on the dispatcher, a callback of a service.
- **A resource or a style**: a `ResourceDictionary` owns its values, and a `Style` owns the values of its setters, for as long as the dictionary or style exists.
- **A value in a property** of another object, for example a control placed in the `Content` of a `Popup`, `Flyout`, or `ToolTip`; these keep their content between openings.
- **A posted dispatcher job or a started `DispatcherTimer`**: the dispatcher owns queued jobs until they run and started timers until they stop.
- **The application lifetime**: `ClassicDesktopStyleApplicationLifetime` holds every open window until it closes.

The framework itself avoids owning your controls where it only needs to observe them:

- **Bindings** observe their source objects weakly (the property accessors hold a `WeakValue`), and the framework's notification events (`PropertyChanged`, `CollectionChanged`, `CanExecuteChanged`) are subscribed through the weak events of `WeakEvents`, so a view model does not keep the views bound to it alive.
- **Animations** hold their target control weakly and stop when it is detached from the visual tree.
- **Framework callbacks** that refer back to a control, such as the load notifications of `Image`, capture a `WeakRef` and do nothing if the control is gone.

The view's `DataContext` is the exception in the other direction: a control owns the view model set as its data context, so the view model lives at least as long as the view.

## Cycles and how to avoid them

A cycle appears when an object stores a closure, directly or through its descendants, and the closure captures the object strongly. The classic case is a page whose button handler calls back into the page:

```rust
// Leaks: page -> button -> handler -> page.
let page = this.to_ref();
save_button.click(move |_, _| page.save());

// Does not leak: the handler holds the page weakly.
let page = this.to_ref().downgrade();
save_button.click(move |_, _| {
    if let Some(page) = page.upgrade() {
        page.save();
    }
});
```

`this`, `save_button`, and `save` stand for your page, a button in its tree, and its method. The handler receives the sender as its first argument, which often makes a capture unnecessary.

Rules that keep an application free of cycles:

- A closure stored by a descendant of `X` captures `X` with `WeakRef`.
- A closure stored by a longer-lived object (the application, a service, a shared view model, a timer, a static) captures controls with `WeakRef`, or is removed when the control goes away. Otherwise the long-lived object keeps the control alive.
- A view model never holds the views that display it. Views reach the view model through bindings or the `DataContext`.
- A child view model that needs its parent holds it with `std::rc::Weak`.
- Use `Rc::downgrade`, `Ref::downgrade`, and `WeakRef` freely: upgrading costs a count check.

The framework follows the same rules internally: parents, templated parents, and frames are weak back-pointers, and when a window closes, it clears the callbacks of its platform window, one of which holds the window, so the pair does not keep each other alive.

## Windows

Closing a window (`Window::close`, the user closing it, or shutdown) releases its native resources at once:

- the presentation source and its layout manager are disposed and rendering stops, which releases the window's render target, its swap chain, and the GPU resources drawn for it;
- the platform window is detached from the control and its callbacks are cleared, so the native window is released;
- the window's subscriptions to application styles, themes, and settings are dropped;
- the tree is detached from the logical tree, which raises `Unloaded` on its controls.

The `Window` object itself is dropped when its last `Ref` goes. The application lifetime removes it from its list of open windows when it closes; a `Ref` that your code keeps in a field keeps the closed window's object, and the controls in it, alive until you drop it.

## Popups, flyouts, and dialogs

A `Popup` creates its host (an overlay layer in the window or a popup window) when it opens and releases the host when it closes. Its `Child` stays with the popup, so a flyout or context menu created once and opened many times keeps its content between openings. Create large flyout content when the flyout opens if it should not stay in memory, and clear it when the flyout closes.

## Declarative views

A declarative view's signals, memos, effects, and hooks belong to an owner that ends with the mounted tree, with the item of a dynamic list, or with the component. When a component is removed, its owner runs the cleanups registered with `on_cleanup`, drops its effects and futures, and the controls the component created are removed from their parent. See [subscription lifetimes]({{BASE}}/guides/subscriptions/) and [components]({{BASE}}/declarative/components/).

## Thread-local registries

Property definitions, class registrations, the dispatcher, the service locator, and the weak-event tables are per-thread statics of the UI thread. They hold metadata and services, not your controls, and they live as long as the thread. A service registered in the locator with `FerroLocator` lives until the locator is replaced; do not register per-view objects there.

## Shutdown

`ClassicDesktopStyleApplicationLifetime::shutdown` and `try_shutdown` close the windows (`try_shutdown` lets a window's `Closing` handler cancel), which releases each window's native and GPU resources as described above. When the compositor finishes its last render job, it releases the GPU resources drawn with each graphics context while that context is current, then drops its render targets and the context. Whatever is still owned when the process exits is reclaimed by the operating system; an application does not need to drop its objects before exit.

## Public APIs

- [`Ref`]({{BASE}}/api/ferroui-base/struct-ref/) and [`WeakRef`]({{BASE}}/api/ferroui-base/struct-weakref/) — object handles.
- [`FerroObject`]({{BASE}}/api/ferroui-base/struct-ferroobject/) — the base of every object.
- [Events, bindings, and subscriptions]({{BASE}}/memory/subscriptions/) — handlers, guards, and timers.
