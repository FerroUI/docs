---
title: "Using FerroUI from other languages"
description: "Generated bindings for C++, Go, Dart (and Flutter), C#, Osprey, Python, Swift, and Zig, the fastest path for each kind of work, calling the C ABI, and controls written in your language."
---

Every language with a C foreign function interface can use FerroUI through the [C ABI]({{BASE}}/interop/c-abi/). Bindings are generated from one language-neutral API model, so each language is a backend of the same facts, and an application can generate a binding of only the classes it uses.

## Generated bindings

The repository has generated bindings under `bindings/`:

| Language | Binding | Sample |
| --- | --- | --- |
| C++ | A header-only library with RAII handles and typed accessors (`bindings/cpp`) | `samples/CApi/cpp` |
| Go | A cgo package with the UI thread locked (`bindings/go`) | `samples/CApi/go` |
| Dart & Flutter | Extension types over `dart:ffi`, plus `FerroHost` and `HostView` for Flutter (`bindings/dart`) | `samples/CApi/dart` and `samples/CApi/flutter` |
| C# | Value-type wrappers with typed extension methods (`bindings/csharp`) | `samples/CApi/csharp` |
| Osprey | Pipe-chained objects and declarative view frames (`bindings/osprey`) | `samples/CApi/osprey-bindings` and `samples/CApi/osprey` |
| Python | `ctypes` bindings with `load_markup` and `find` (`bindings/python`, new since 0.6.0) | `samples/CApi/python` |
| Swift | Structs and protocols over `dlopen` with `loadMarkup` and `find` (`bindings/swift`, new since 0.6.0) | `samples/CApi/swift` |
| Zig | Compile-time checked class hierarchy, properties, events, and `loadMarkup` (`bindings/zig`, new since 0.6.0) | `samples/CApi/zig` |

The API model (`bindings/model/ferroui-api.json`) is built from the framework's metadata by `scripts/generate_api_model.py`, and each backend writes the full binding and the selection of each application from its manifest (`ferroui.json`: the classes it uses). CI checks that the bindings are generated again whenever a control, property, event, or the ABI changes. Start from a generated binding when your language has one; it passes constant IDs and takes the fastest path for each operation.

## The fastest path

Frames for structure, shared memory for values that change, direct calls for the rest:

| You want to | Use |
| --- | --- |
| Build a view or change its structure | A frame committed once per update (`ferro_frame_commit_bytes`, or the scalar frame writers) |
| Skip a subtree that did not change | A memo element with a version |
| Change a value of a view often | A signal slot bound to the property: a store and a dirty bit |
| Produce values on a worker thread | A store of a numeric signal slot from that thread |
| Read what the user changed | A watched signal slot, read when its version moved |
| Handle events | One dispatcher with tags (`ferro_subscribe_dispatch`), or one function with tokens |
| Set up, or write a value once | Direct calls and setters |

A signal read is always cheaper than a getter: a load against a call.

## Calling the ABI

Declare the functions with plain scalar signatures: `int64_t`, `uint64_t` handles, `double`, `bool`, and a pointer and length for text. Nothing crosses as a struct by value or as varargs.

| Language | How to call |
| --- | --- |
| C, C++, Zig | Include `ferroui.h` and link the library |
| C#, F# | `[LibraryImport]` with blittable signatures; text as UTF-16 through `ferro_set_str16` |
| Java, Kotlin | The foreign function API: downcall handles kept in `static final` fields |
| Swift | Import the header through a module map or a bridging header |
| Dart | `@Native` declarations, `isLeaf: true` on leaf calls |
| Go | cgo, with `runtime.LockOSThread()` in the package that runs the UI |
| Python | `cffi` in API mode for frequent calls; `ctypes` for setup |
| JavaScript in the browser | The WebAssembly exports of the library, text as UTF-16 |

Rules for every caller:

- Check `ferro_abi_version()` and `ferro_api_fingerprint()` once at start.
- Look each name up once and keep the integer, or use the model's constant IDs.
- Register the classes you use before `ferro_app_run`; a library built without the tables of types knows only those, and a static link keeps only them and the theme parts they need.
- Make UI calls on the thread that called `ferro_init` or `ferro_app_run` (the main thread on macOS); from other threads, post work with `ferro_post` or store numeric signal slots.
- Release what you created once the tree holds it; retain a handle you keep beyond a callback.
- Every call returns a status; read `ferro_last_error_code()` and `ferro_last_error()` after a failure.

## Controls written in your language

A control can be a class registered from your language on one of four bases: a control that draws and lays out itself, a panel, a decorator, or a content control. `ferro_class_register` returns its type ID; you set callbacks only for the members you override (create, measure, arrange, render, property changed, attached, detached, apply template, pointer, key), give each instance its data, and register its properties with `ferro_property_register`, with flags that make a change measure, arrange, or render again. The render callback draws with brushes, pens, rectangles, paths, and text into the retained GPU scene, and runs again only when the instance is invalidated. `samples/CApi/gauge.h` is a complete control in C.

## Ship a library for your application

A program can link the static library and keep only the classes it registers, ship a dynamic library built for one application that exports only what its manifest selects, or embed FerroUI views into an existing host window or Flutter app. See [C ABI custom controls, Osprey, and shipping]({{BASE}}/interop/custom-controls/) and [host-driven loop, embedding, and markup]({{BASE}}/interop/embedding/). The [languages guide](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/c-abi-languages.md) of the FerroUI repository has the details for each language, callbacks, the signal table, static linking, and a checklist, and the [bindings design](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/bindings-design.md) the rules generated bindings follow.
