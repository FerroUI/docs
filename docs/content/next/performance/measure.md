---
title: "Measure and improve application performance"
description: "Separate build time from UI latency, reproduce slow interactions, and choose a targeted improvement."
---

Start with an observable problem: a slow edit/build cycle, a long startup, or an interaction that stalls. Measure that operation with the same workload before and after a change.

## Choose what to measure

| Problem | Measure | First checks |
| --- | --- | --- |
| Rebuilding takes too long | First build and unchanged rebuild separately | Selected package, features, generated input watches |
| Startup is slow | Time until the first usable window | Synchronous service work, fonts, asset loading |
| Typing stalls | Time between input and visible update | Blocking callbacks, excessive filtering or notifications |
| Scrolling stalls | Frame behavior with realistic records | Bounded viewport, item templates, collection churn |
| Browser startup is slow | Compressed transfer and initialization separately | Lazy runtime loading, fonts, optional assets |

## Measure a build without cleaning the cache

From the source checkout, run the same command twice:

```sh
cargo build -p hello-world --timings
cargo build -p hello-world --timings
```

Read the Cargo timing report path printed by the command. The second run should mostly reuse work if inputs are unchanged. Do not compare a cold first run with a warm second run and call the difference an application optimization.

For ordinary development, build the sample or application you are editing rather than the entire workspace. Keep the target, features, profile, and compiler consistent when comparing changes.

## Fix a slow search screen

Suppose each keystroke rebuilds a list of thousands of records:

1. Measure typing and scrolling with a representative data set.
2. Move blocking I/O away from the UI thread.
3. Debounce queries and discard obsolete completions.
4. Update a notifying collection while preserving record identity.
5. Give the list a bounded viewport and keep item templates small.
6. Repeat the measurement and verify selection and keyboard behavior still work.

Use [async work]({{BASE}}/guides/async/) for scheduling and [collections]({{BASE}}/guides/collections/) for incremental updates. Avoid making getters perform disk access or create new commands on each read.

## Choose the update model for values that change often

In a declarative view, how a change reaches the controls decides its cost. The framework's declarative benchmarks (medians of a release build on an M3 Pro, with a list of 1,000 rows and 2,600 components) measured:

| Operation | Time |
| --- | --- |
| Mount the list from elements, as a component that runs again | 1.42 ms (1.07 ms for the same controls made directly) |
| A run of that component with nothing changed | 0.28 ms |
| One row changed through its signal, in the run-once model | 0.29 µs |
| A parent that runs again over 2,600 memoized components | 0.23 ms (14.44 ms without memoizing) |

A run costs the component's function and a comparison of its elements; a property that follows a signal costs only that property. Write the structure as components that run again, and pass signals or closures to the properties that change most, such as a progress value or a counter. Keep component parameters comparable (`PartialEq` and `Clone`) so that memoizing applies. The benchmarks run with `FERROUI_BENCH_FILTER=declarative cargo test --release -p ferroui-benchmarks run_benchmarks -- --ignored --nocapture` from the source checkout.

## Measure the artifact you will ship

Use the application's intended optimized profile when evaluating startup, scrolling, and binary size. [Build profiles]({{BASE}}/performance/build-profiles/) explains which one to use and how to add it to your application. For this repository's sample, a distribution build is:

```sh
cargo build -p hello-world --profile dist
cargo build -p hello-world-hooks --profile dist
```

Shipped profiles abort instead of unwinding, and an application that compiles its markup links only the theme units its markup and code reach, so compare sizes from the `dist` profile, not from a debug build. The FerroUI repository's [binary size guide](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/binary-size.md) explains what an executable is made of and the settings that make it smaller.

### Size and frame diagnostics tools

The FerroUI repository includes focused attribution tools for executables, WebAssembly modules, and frames:

- **Generic instantiation breakdown:** `scripts/generic_instances.py` attributes code size by generic function family from a link map or unstripped binary, and `scripts/symsize.py` attributes symbols by crate and section.
- **Whole-program LLVM IR root analysis:** `scripts/irpaths.py` traces why a symbol is kept alive from `main` in a fat-LTO `.ll` module, and `scripts/ircut.py` predicts exact byte savings from cutting a root or edge before changing code.
- **LLVM LTO generic merging & OOP root trimmer:** `scripts/ferroui-llvm-trim.py` runs `tools/ferroui-llvm-pass` (`ferroui-oop-trim` + `ferroui-merge-similar`, plus PGO-aware `ferroui-pgo-cold-opt` and `ferroui-emit-order` with `--pgo-profile`) inside a stable-Rust fat-LTO build; see [Binary size]({{BASE}}/performance/size/#compiler-and-toolchain-oop-trimming).
- **PGO cold-function & per-crate census:** `scripts/perf/pgo_build.py --crate-census <full.profdata>` attributes executed vs zero-count functions by Rust crate to identify cold `opt-level = "z"` candidates.
- **Startup `__text` span & page consolidation:** `scripts/perf/gen_order_file.py --measure-span <binary> <order-file> --page-size 16384` reports matched startup symbol count, hot code address span, and distinct OS pages touched before vs after linker symbol ordering.
- **C ABI & C# call-overhead benchmark:** `make -C samples/CApi bench` (C) and `make -C samples/CApi bench-csharp` (C#, integrated into `scripts/perf/gate.py --only capi`) measure scalar setters, direct shared-memory signals, frame commits, and memoized subtree reuse.
- **Browser module attribution:** `scripts/browser/wasm-size-report.py` breaks a WebAssembly module down by crate, generic family, and largest functions (also available in CI via `size-report: true` on `.github/workflows/app.yml`).
- **Unchanged drawings counter:** running with `perf-counters` and `FERROUI_UNCHANGED_DRAWINGS=1` reports how many drawings replayed per frame have remained unchanged and their share of operations and replay time.

## Startup optimization across platforms and rendering backends

FerroUI minimizes cold and warm time-to-first-frame across all rendering backends (`Skia`, `ProGPU C++`, `ProGPU Rust`, `Quartz Metal`, `Vello GPU`, `Vulkan`, and `OpenGL/EGL`) and hosts (`macOS`, `iOS`, `Win32`, `X11`, `Wayland`, `Android`, and `LinuxFB`):

| Area | Built-in optimization |
| --- | --- |
| **Apple Metal PSO cache (`FerroUI.Metal`)** | Per-app, per-renderer persistent `MTLBinaryArchive` (`~/Library/Caches/<exe>/metal-pso/pso-<renderer>-<registryID>-<osHash>.metallib`) plus AOT `.fmz` shader library interception for both sync and async Metal library compilation. |
| **ProGPU C++ & Rust parity** | Fine-grained lazy shader/pipeline compilation (unused fast, text, and vector pipelines are deferred past Frame 1), bypass of `wgpu-hal`'s Metal ICB startup probe, multi-candidate default font lookup without full-disk font catalog scans, lazy per-character ASCII `cmap` shaper tables, Frame-1 `LoadOp::Clear`, and default per-app persistent `PGPR` pipeline records (`~/Library/Caches/<exe>/progpu/`) with async Frame-2/Frame-16 persistence. |
| **Skia & Graphite** | Lazy `FontManagerImpl` with cached OS default family, Graphite effect pipeline prewarming moved off the live Frame-2 canvas into a background recorder, `skip_gl_error_checks` in release, and `GL_DEPTH24_STENCIL8` first-choice desktop FBO probing. |
| **Quartz Metal & Vello GPU** | Lazy compilation of 8/11 Quartz Metal pipelines and deferred 4096-slot command queue creation; Vello fast-path default font lookup bypassing `fontique` system disk scans, Metal ICB probe bypass, PSO archive hooks, and automatic GPU overflow-chunk splitting for mega-scenes. |
| **Core framework & platform hosts** | Lazy `SystemFontCollection` and `GlyphTypeface` table parsing, cross-platform `Compositor::prepare_render_interface()`, batched `Host::Panel` child insertion (`add_range`/`insert_range`), Metal/CGL/Vulkan device reuse, lazy X11 `XCreateFontSet`, single-config `eglChooseConfig` fast path, and Win32/iOS first-frame guard skips. |

### Startup & shader cache environment controls

- `FERROUI_RENDERER`: select the runtime backend when multiple backends are compiled in (`skia`, `progpu`, `progpu-rust`, `quartz-metal`, `vello-gpu`).
- `FERROUI_SHADER_CACHE=0` (or `off`): disable persistent disk PSO and ProGPU `PGPR` caching for cold-start profiling.
- `FERROUI_SHADER_CACHE_DIR=<dir>`: redirect Metal PSO archives and ProGPU pipeline caches to a custom directory.
- `FERROUI_PROGPU_PIPELINE_CACHE=<path|off>`: override or disable the ProGPU `PGPR` pipeline record path.

### Validating startup with the Cranpose comparison harness

From a FerroUI checkout on macOS, build and compare all five backends across cold (`first`) and warm (`second`) launches:

```sh
python3 benchmarks/comparison/compare.py build local --progpu --progpu-rust --quartz-metal --vello-gpu
python3 benchmarks/comparison/compare.py run --sides local \
  --compare-backends skia,progpu,progpu-rust,quartz-metal,vello-gpu \
  --scenario gauntlet:12 --scenario wall:9 --scenario patchwork:17 --run 3 --rounds 1
```

See the FerroUI repository's [desktop performance record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/desktop-performance.md) (§9.108) for measured before/after startup latency, frame rate, and visual parity numbers across every backend.

## Interactive UI scaling and `gui-bench`

For interactive latency, scrolling, resize, filtering, sorting, and memory scaling on realistic dashboards (up to 33,228 real retained elements in `app:3000` and 1,000,000 virtualized rows in `list:1000000`), FerroUI ships a cross-platform, all-backend implementation of the [`huacnlee/gui-bench`](https://huacnlee.github.io/gui-bench/) benchmark suite in `benchmarks/gui-bench/`:

```sh
cargo build --release --manifest-path benchmarks/gui-bench/Cargo.toml --features all-macos
python3 benchmarks/gui-bench/run.py \
  --backends skia,progpu,progpu-rust,quartz-metal,vello-gpu \
  --surface metal \
  --app-rows 30,300,1000,3000 \
  --list-rows 10000,1000000 \
  --iterations 3 --verify-pixels --output out/
```

### Recommended application patterns for large retained trees and virtual lists

- **Reorder children in place with `Panel::reorder_children(&order)`**: when sorting or permuting existing rows inside a `StackPanel` or `Panel`, call `Panel::reorder_children` (backed by `FerroList::reorder_by_indices`) instead of `clear()` + `add_range()`. In-place reordering moves visuals without detaching/re-attaching logical or visual trees, avoiding style/inheritance churn and `TextLayout` eviction (58× faster sorting on 3,000 retained rows).
- **Recycle virtualized rows in place with `IRecyclingDataTemplate`**: in `ListBox` / `VirtualizingStackPanel`, implement `IRecyclingDataTemplate::build_with_existing` to update existing row controls in place instead of allocating fresh subtrees for every scrolled item.
- **Avoid unnecessary geometry allocations on borders**: sharp-corner `Border` elements (`CornerRadius::default()`) use FerroUI's zero-geometry `fill_rectangle` fast path regardless of non-uniform `BorderThickness` or `BackgroundSizing`.
- **Leverage built-in compositor elision and viewport-deferred recording**: FerroUI elides hidden visuals via per-item `DRAW_ITEM_VISIBLE` flags (toggling `IsVisible` updates draw items without rebuilding container draw lists) and defers offscreen recording outside `ClipToBounds` viewports until rows scroll within one viewport of visibility.
- **Built-in backend scaling optimizations**: ProGPU C++ and Rust frame-pacing thresholds avoid GPU fence false-triggers and cache isolated ASCII shaping runs; Quartz Metal resolves macOS default faces directly without synthetic-bold outline fallback, clips dirty regions per draw, and caches translation-invariant box shadows and shaped runs; Vello GPU uses closed-form Gaussian shadows, direct platform command queue reuse, and full-target copy bypass.

See `docs/porting/desktop-performance.md` (§9.109) and `benchmarks/gui-bench/README.md` for full all-backend benchmark numbers across Metal GPU and CPU/raster surfaces.

Record the framework revision, target, profile, features, hardware, and workload. A change that helps one renderer or platform needs verification on the others you support. Keep benchmark results beside the reproduction rather than treating a framework-wide headline as your application's result.

## Public APIs and controls

- [`Dispatcher`]({{BASE}}/api/ferroui-base/threading/struct-dispatcher/) — scheduling UI work.
- [`view_stats`]({{BASE}}/api/ferroui-view/function-view_stats/) — the work of mounting and reconciliation in a declarative view.
- [`JoinHandle`]({{BASE}}/api/ferroui-system/task/struct-joinhandle/) — asynchronous work and completion.
- [ListBox]({{BASE}}/controls/reference/listbox/) and [TreeDataGrid]({{BASE}}/controls/reference/treedatagrid/) — collection presentation.
- [Developer tools]({{BASE}}/tools/devtools/) and [browser hosting]({{BASE}}/platforms/browser/).
- [Memory and resource lifetimes]({{BASE}}/memory/overview/) — who owns memory, the bounded caches, and [how to find a leak]({{BASE}}/memory/diagnostics/).
