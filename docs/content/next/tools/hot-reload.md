---
title: "Hot reload"
description: "Change a running application without restarting it: rsx! literals, XAML documents through reload sessions, and Rust functions through hot patching."
---

FerroUI applies three kinds of edits to a running application, each with its own mechanism. All of them are development tools: they are opt-in features, are linked only into development builds (`cfg(debug_assertions)`), and run with an unwinding profile such as `dev`, `fast-dev`, or `fast-release` (with `debug-assertions` kept enabled).

| You edit | Mechanism | Crate or feature |
| --- | --- | --- |
| Literals in `rsx!` (text, numbers, colors) | The macro reads its source again and patches the mounted elements | `hot-reload` feature of `ferroui-view` |
| XAML documents | A reload session rebuilds the affected content in place, keeping the window, the data context, and application state | `ferroui-hot-reload` |
| The body of an explicitly registered Rust function | Hot patching recompiles the function and installs it in the running process | `ferroui-hot-patch` |

## rsx! literals

Enable the `hot-reload` feature of `ferroui-view` in a debug build. Edits to the literals of `rsx!` apply while the application runs, without recompiling; structural changes need a rebuild. See [hot reload & inspector]({{BASE}}/declarative/tools/).

## XAML documents

A reload session watches the documents of the application, reads an edit when it is saved, and applies it as one transaction:

- every affected target is prepared before any is committed, and a failure rolls all of them back, so invalid markup keeps the last working content on screen;
- the host, the window, and the data context survive, so the view model and its state are kept;
- an edit of a resource dictionary rebuilds the views that use it;
- an edit the session cannot apply in place reports that it needs a restart.

Try it with the sample, then edit `samples/HotReload/View.xaml` or `Colors.xaml` while it runs:

```sh
cargo run -p hot-reload-demo
```

The ControlCatalog reloads a set of its pages, among them Border, Slider, ProgressBar, CheckBox, TextBlock, Expander, and ListBox, with `cargo run -p control-catalog-desktop --features hot-reload`.

An application integrates a session with targets for its content hosts: `ContentReloadTarget` for classless content in a stable host, and `ComponentReloadTarget` for the content of a component class, with a refresh hook for references the class caches.

## Rust functions

Hot patching replaces the body of a Rust function that the application registers as a patch boundary, using a pinned toolchain with Subsecond. Wrap callback boundaries with `hot_reloadable` or `hot_reloadable_with` so calls resolve through the active jump table in debug builds (compiling to a zero-overhead direct call in release builds):

```rust
use ferroui_hot_patch::{hot_reloadable, hot_reloadable_with};

button.click(move |_| {
    hot_reloadable(|| handle_save_click());
});

// Or pass arguments whose types live in stable code:
let label = hot_reloadable_with(format_status, count);
```

A `PatchSupervisor` validates the complete source snapshot before admitting a patch and restarts the application cleanly when a structural edit cannot be patched in place.

## Hot reload and trimming

A reload can show any control, so the hot reload crates enable `full-themes` and the tables of types; these are development builds only. Ship the `dist` build, which includes none of it. For faster cold and incremental rebuilds alongside hot reload, see [Build speed & fast iteration]({{BASE}}/performance/build-speed/).

## Public APIs

- [`ferroui-hot-reload`]({{BASE}}/api/ferroui-hot-reload/) and [`ferroui-hot-patch`]({{BASE}}/api/ferroui-hot-patch/).
- The [hot reload development engine](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/development/hot-reload.md) record: the transaction model, the supported edits, the supervisor, and the verification.
