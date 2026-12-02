---
title: "The C ABI"
description: "Use FerroUI from C and any language with a C foreign function interface: ferroui-capi, handles, IDs, values, events, frames, and signals."
---

`ferroui-capi` is one stable C ABI over FerroUI that every language with a foreign function interface can call. It exports `extern "C"` functions over integer handles, and the generated header `ferroui.h` is the contract every binding is written against.

:::note[Built from the repository]
`ferroui-capi` is in the FerroUI repository (`src/FerroUI.CApi`) and is not published to crates.io. Build it from a checkout at the commit of this documentation.
:::

## Build the library

```sh
cargo build -p ferroui-capi                                          # with the desktop platform (Skia, the Fluent theme)
cargo build -p ferroui-capi --no-default-features --features desktop # by use: only the classes a program registers
```

The crate builds a dynamic library (`libferroui_capi.dylib`, `.so`, `ferroui_capi.dll`), a static library, and a Rust library. The header is `src/FerroUI.CApi/include/ferroui.h`, generated from the crate's sources by cbindgen and checked in CI.

## Hello, World! in C

```c
static int64_t content;
static int64_t clicks;

static int64_t on_click(int64_t token, FerroHandle sender, int64_t arg) {
    char text[64];
    clicks += 1;
    snprintf(text, sizeof text, "Clicked %lld times", (long long)clicks);
    ferro_set_str(sender, content, text, -1);
    return 0;
}

static int64_t on_start(int64_t token) {
    content = ferro_property_id("Content", -1);
    FerroHandle window = ferro_create(ferro_type_id("Window", -1));
    ferro_set_str(window, ferro_property_id("Title", -1), "Hello, World!", -1);
    FerroHandle panel = ferro_create(ferro_type_id("StackPanel", -1));
    FerroHandle button = ferro_create(ferro_type_id("Button", -1));
    ferro_set_str(button, content, "Click me", -1);
    ferro_subscribe(button, ferro_event_id("Click", -1), on_click, 0);
    ferro_add_child(panel, button);
    ferro_add_child(window, panel);
    ferro_show(window);
    ferro_release(button);
    ferro_release(panel);
    ferro_release(window);
    return 0;
}

int main(void) {
    return ferro_app_run(NULL, on_start, 0) == FERRO_OK ? 0 : 1;
}
```

Run it with `make -C samples/CApi run`.

## The rules

**Handles.** An object is a `FerroHandle`, a `uint64_t` with a slot index and a generation. A released or unknown handle is a checked error (`FERRO_BAD_HANDLE`), never a dangling pointer. Handles count references: `ferro_create` returns one reference, `ferro_retain` adds one, and `ferro_release` gives one back. The framework owns its tree, so a binding releases its handles once the tree is built.

**IDs.** `ferro_type_id`, `ferro_property_id`, and `ferro_event_id` look a class, a property name, or an event name up once. A property ID serves every class with a property of that name. Strings are UTF-8 with a length in bytes; a negative length means a NUL-terminated string. Generated bindings use the stable IDs of the API model instead of looking names up.

**Values.** One setter and one getter per kind of scalar cover every property: `ferro_set_str`, `ferro_set_f64`, `ferro_set_i64`, `ferro_set_bool`, `ferro_set_handle`, their getters, and `ferro_clear`. A value of the property's own type goes straight to its typed setter; other types take the conversions of markup (`"4,2"` for a thickness). Every write is checked: the thread, the handle, the property, read-only, the type, and validation. `ferro_add_child` places a child where its parent holds children.

**Errors.** Every function returns a status, and nothing unwinds across the boundary.

**Threads.** Objects belong to the UI thread, as in Rust. Callbacks take an integer token or user data, so languages without closures in their foreign function interface can use them.

## Frames for declarative bindings

For bindings written in an Elm-like or React-like style, the ABI has frames: the interface is described again on every update and the library reconciles it into the retained tree. `ferro_frame_begin`, `ferro_frame_open` and `ferro_frame_close`, the value writers (`ferro_frame_str`, `_f64`, `_i64`, `_bool`), and `ferro_frame_on` (an event bound to a message tag) build a frame; `ferro_frame_commit` reconciles it. A commit writes only what changed. A language that writes memory fills a buffer in the model's byte layout and commits it with one call (`ferro_frame_commit_bytes`); memo elements skip subtrees that did not change.

## Signals shared through memory

Values that change often, such as a counter or a progress value, go through the signal table: a property is bound to a slot (`ferro_signal_bind`), and a write is a store and a dirty bit in shared memory, with no call per change.

## Cost

A property write costs 34.8 ns through the ABI against 28.5 ns in Rust (0.6.0, the benchmark of the crate: `cargo bench -p ferroui-capi --no-default-features --bench call_overhead`).

## Public APIs

- [Using FerroUI from your language]({{BASE}}/interop/languages/).
- The [C ABI reference](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/c-abi.md) of the FerroUI repository: every function, the statuses, callbacks, frames, signals, controls written in other languages, and performance.
