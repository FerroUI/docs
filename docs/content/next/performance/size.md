---
title: "Binary size"
description: "What a FerroUI executable is made of, the settings that make it smaller, browser module size, and the size rules for libraries."
---

Every FerroUI application links the framework, and the framework is designed so that what an application does not use is not linked. This page lists what decides the size of an executable and the settings that reduce it.

## What an executable is made of

- **The framework**: the object model and property system, layout, styling, binding, text, and the compositor. The base library is the largest part.
- **The themes** the application constructs, trimmed to the controls it uses.
- **The renderer**: Skia and HarfBuzz by default. Vello replaces them; the native renderers take them from the operating system.
- **Embedded assets**: fonts and pictures in the executable.
- **Unwind tables**, when the profile unwinds on panic.

In 0.6.0, hello world in the `dist` profile is 15.92 MB on macOS (stripped), and the declarative hello worlds with a trimmed theme are 19.4 MB.

## The settings that matter

| Setting | Effect |
| --- | --- |
| The `dist` profile: fat LTO, one code generation unit, stripped symbols | The executable to ship; see [build profiles]({{BASE}}/performance/build-profiles/) |
| The `dist-pgo` profile: hybrid thin LTO + LLVM IRPGO + cold crate `opt-level = "z"` | Matches fat-LTO `dist` `__text` density (-13.4 % vs thin-LTO `release`) in 3.0×–7.8× less build time |
| `panic = "abort"` | No unwind tables or landing pads; no production path of the framework relies on catching a panic |
| [Theme trimming]({{BASE}}/theming/trimming/) | Only the units of a theme the application reaches; a Rust-only application turns it on with one build script line |
| Closed export plan (`Build::export_plan(ExportPlan::closed()...)`) | Registers only the XAML documents loaded by URI and embeds only listed assets (`exports.txt`) |
| Strip executable export trie on macOS/iOS (`ferroui_build::strip_executable_exports()`) | Applied automatically by `ferroui_build::Build` outside dev builds (`-Wl,-no_exported_symbols`); opt out with `executable-exports = true` under `[package.metadata.ferroui]` when plug-ins resolve host symbols |
| Leave out embedded theme fonts when using system fonts | `ferroui-themes-material` with `default-features = false` omits the 474 kB embedded Roboto assets (`embedded-font-assets`) |
| Disable unused theme/Skia default features (0.7+) | `ferroui-themes-winui` (`dialogs`, `media-controls`), `ferroui-themes-fluent` (`dialogs`), and `ferroui-skia` (`opengl`, `metal`, `vulkan-interop`) can disable unused subsystems with `default-features = false` |
| Keep `type-tables` off in declarative apps | `ferroui-view` does not enable `ferroui-base/type-tables` unless you enable its `xaml` feature, so string selectors do not pull in unused controls |
| Depend only on the themes and libraries you use | A theme or library that is not named is not linked |
| Leave developer tools and the run-time XAML loader out of the shipped build | They keep every unit of every theme and the tables of types |
| `opt-level = "z"` for theme crates in `dist` | Compiled theme markup runs once at start-up and takes less space |
| [Vello]({{BASE}}/rendering/vello/), [Quartz]({{BASE}}/rendering/quartz/), or [Direct2D]({{BASE}}/rendering/direct2d/) | No Skia: on Windows, HelloWorld with Direct2D is 31.98 % smaller than with Skia |
| `opt-level = "s"` for the whole program | About 15 % smaller, for about 19 % more processor time in layout and rendering; not set by default |

Measure the build you ship, not a debug build:

```sh
cargo build --profile dist
ls -l target/dist/
```

## Browser modules

A browser module is downloaded and compiled by every visitor, so its size matters more than an executable's:

- The `browser` profile optimizes for size, with higher levels for the framework's hot crates.
- Load the module when a visitor needs it, and measure compressed transfer and start-up separately.
- A module built with Vello alone links no Skia.

:::note[New since 0.6.0]
- **External site assets:** A crate's build can leave large assets out of the module as files of the site, with an asset list that says `"loader": true`: the loader fetches them while the module downloads and registers them before the application starts. `ferroui-fonts-inter` does this for its faces with the feature `separate-assets`, and Thin and Light are the default feature `all-weights`, which an application that does not use them turns off.
- **Brotli packaging for static hosts:** `scripts/build-browser.sh --brotli` (or `browser-brotli: true` in `.github/workflows/app.yml`) packages `.wasm.br` with streaming decode (`ferroui-browser-brotli` fallback) and Cache Storage caching for repeat visits, cutting wire transfer by about a third on gzip-only hosts such as GitHub Pages. See [browser hosting]({{BASE}}/platforms/browser/#size-startup-and-brotli-packaging).
- **Profiles & deduplication:** The `browser-unwind` profile builds a module that links code which throws exceptions. Compact XML namespace tables and `ferroui-base` generic deduplication further reduce generated code size.
- **Compiler-driven OOP generics & roots trimming:** Default builds collapse `Ref<T>` / `ElementRef<T>` / `WeakRef<T>` property storage onto `#[repr(transparent)]` `StoredRef` / `StoredWeakRef` with zero-cost trusted reads, eliminate `DirectProperty<TOwner, T>` per-owner vtables, constant-fold `both_not_a_number<T>` via `TypeId`, outline cold first-use registration (`ferro_routed_event!`, `ValueTypes`), and defer `ferroui-dialogs` file-chooser metadata. Pure compiled-markup / declarative apps can add `--cfg ferroui_no_reflection`, ARM64 `dist` builds can add `-C llvm-args=-enable-machine-outliner=always`, LTO builds can run `tools/ferroui-llvm-pass` via `scripts/ferroui-llvm-trim.py` (up to **-30.0 %** stripped binary size and **-35.1 %** `__text`, with opt-in `--pgo-profile` hot/cold gating), and `--profile dist-pgo` combines thin LTO with LLVM IRPGO (`scripts/perf/pgo_build.py`) and hash-mapped startup symbol ordering (`scripts/perf/gen_order_file.py`).
:::

## Compiler and toolchain OOP trimming

:::note[New since 0.6.0]
After fat LTO (`MergeFunctions`, `GlobalDCE`) and bounded reflection, two OOP costs dominate the remaining machine code of an executable: structurally identical generic monomorphizations differing only in 1–8 constant operands (`TypeId` `i128`s, `&'static TypeInfo`, statics) and unreachable runtime reflection roots (`TypeInfo::markup`, `MarkupTyped::MARKUP`, `ValueTypes::register_object`).

FerroUI addresses both through compiler and toolchain features rather than manual boilerplate:

1. **Default framework optimizations (on automatically in `dist`):**
   - **Zero-cost trusted handle storage collapse (`StyledValue`):** `Ref<T>` shares storage via `StoredRef` and `ElementRef<T>` / `WeakRef<T>` share `StoredWeakRef` (`#[repr(transparent)]`), using `#[doc(hidden)] unsafe fn from_storage_trusted` / `with_storage_trusted` inside the property store for zero extra read instructions while keeping public `from_storage()` safe.
   - **`DirectProperty<TOwner, T>` vtable elimination:** replaces per-`(TOwner, T)` trait-object vtables and `OnceCell`s with typed `unsafe fn(&FerroObject)` getter/setter function pointers validated by one shared `check_owner` helper (`DirectPropertyBase as PropertyRoutes` IR functions cut by 56.5 %).
   - **Compile-time `TypeId` folding & cold first-use outlining:** `both_not_a_number<T>` folds to `false` at compile time for non-float types; `ferro_routed_event!` and `ValueTypes::with_registry` outline their cold initialization paths (`#[cold] #[inline(never)]`).
   - **Lazy optional dialog metadata:** `ferroui-dialogs` registers file-chooser metadata only under `ValueTypes::TYPE_TABLES` or when `ManagedFileChooser` is constructed.
2. **Opt-in compiled-only reflection stripping (`--cfg ferroui_no_reflection`):**
   - Mirrors `--cfg ferroui_bounded_reflection` in `ferroui-base`: omits `TypeInfo::markup`, `TypeInfo::handle_registration`, `MarkupType::register_used`, and `ValueTypes::register_used` at compile time for pure compiled-markup or `ferroui-view` applications that do not use runtime string reflection (-8.0 % stripped binary size on `hello-world`, pure stable Rust).
3. **LLVM Machine Outliner on ARM64 (`-C llvm-args=-enable-machine-outliner=always`):**
   - Built into stable `rustc` with zero plugins. Cuts stripped `hello-world` by **-19.5 %** (-24.6 % `__text`) on its own, or **-25.2 %** (-29.0 % `__text`) combined with `--cfg ferroui_no_reflection`, with neutral startup time and lower peak RSS.
4. **LLVM New Pass Manager LTO plugin (`tools/ferroui-llvm-pass` + `scripts/ferroui-llvm-trim.py`):**
   - `ferroui-merge-similar` factors 1–8 differing constant operands (and optionally identical-ABI callees in a second stage) across structurally identical functions into shared `internal fastcc` cores with tail-call thunks.
   - `ferroui-oop-trim` nulls unreachable `TypeInfo::markup` / `handle_registration` / dead `PropertyRoutes::route_unregister` slots before `GlobalDCE`.
   - `scripts/ferroui-llvm-trim.py` runs the plugin on **stable Rust** via a fat-LTO linker wrapper (no `-Z llvm-plugins` ABI lock). Combined with `--cfg ferroui_no_reflection` and the Machine Outliner, it reduces macOS ARM64 `hello-world` (`quartz`, stripped) from `9.67 MB` to **`6.77 MB` (-30.0 % file, -35.1 % `__text`)** with 2.22 MB lower peak RSS.

### Measured configurations (`hello-world`, macOS ARM64 `quartz`, stripped fat LTO)

| Configuration | File size | Delta vs baseline | `__text` | Max RSS |
| --- | ---: | ---: | ---: | ---: |
| Baseline (`main` `f5866a722`, `dist`) | 9.67 MB | — | 7.67 MB | — |
| Default `dist` (Rust OOP optimizations) | 9.59 MB | -0.9 % | 7.59 MB | 92.32 MB |
| + LLVM plugin (`auto`, 0 new indirect calls) | 9.16 MB | -5.3 % | 7.15 MB | 102.30 MB |
| + LLVM plugin (`2-stage auto`) | 9.06 MB | -6.3 % | 7.06 MB | 97.85 MB |
| + `--cfg ferroui_no_reflection` (stable Rust, no plugin) | 8.90 MB | -8.0 % | 7.10 MB | 97.55 MB |
| + Machine Outliner (stable Rust, no plugin) | 7.79 MB | -19.5 % | 5.79 MB | 91.16 MB |
| + `--cfg ferroui_no_reflection` + Machine Outliner (stable Rust) | 7.23 MB | -25.2 % | 5.44 MB | 90.72 MB |
| + LLVM plugin (`2-stage` + `force` OOP trim + Outliner, no cfg) | 6.87 MB | -29.0 % | 5.03 MB | 96.01 MB |
| + `--cfg ferroui_no_reflection` + LLVM plugin (`2-stage` + Outliner) | **6.77 MB** | **-30.0 %** | **4.98 MB** | **90.10 MB** |

### Shipping commands (pure stable Rust and LLVM plugin)

```sh
# Pure stable Rust, full compatibility (ARM64)
RUSTFLAGS="-C llvm-args=-enable-machine-outliner=always" cargo build --profile dist

# Pure stable Rust, compiled-only / ferroui-view apps (ARM64)
RUSTFLAGS="--cfg ferroui_no_reflection -C llvm-args=-enable-machine-outliner=always" \
  cargo build --profile dist

# With the LLVM LTO pass plugin (built once from FerroUI/tools/ferroui-llvm-pass)
# Add --pgo-profile target/pgo/full.profdata --order-file auto to keep hot paths unmerged,
# mark zero-count cold local functions minsize+cold, and emit exact post-pass order files.
cmake -S FerroUI/tools/ferroui-llvm-pass -B target/ferroui-llvm-pass \
  -DLLVM_DIR="$(brew --prefix llvm)/lib/cmake/llvm" -DCMAKE_BUILD_TYPE=Release
cmake --build target/ferroui-llvm-pass -j
python3 FerroUI/scripts/ferroui-llvm-trim.py \
  --plugin target/ferroui-llvm-pass/libferroui_size_pass.dylib \
  --two-stage --oop-trim=auto --machine-outliner \
  --extra-rustc=-C --extra-rustc=strip=symbols \
  -- --profile dist --bin my-app
```

### Profile-guided compilation (LLVM IRPGO) and hot/cold code layout

An `llvm-profdata` census of `ferroui-gui-bench` (`quartz` raster, macOS ARM64) found **86.1 %** of functions (`113,303 / 131,563`) unexecuted at startup and **69.1 %** (`141,569 / 204,933`) cold across a full interactive session. Using `--profile dist-pgo` with `scripts/perf/pgo_build.py` shifts cold functions toward size optimization automatically while keeping hot paths at `-O3`:

| Build profile (`ferroui-gui-bench`, `quartz` raster, macOS ARM64) | Stripped size | `__text` | `__text` vs baseline | Build time |
| --- | ---: | ---: | ---: | ---: |
| `baseline_thin_lto` (`release`, thin LTO) | 19.56 MB | 15.18 MB | — | ~154 s |
| `pgo_thin_lto` (`release` + `-C profile-use`) | 18.23 MB | 13.56 MB | **-10.7 %** | ~154 s (stage 3) |
| `hybrid_pgo_order` (`dist-pgo`: thin LTO + PGO + cold crates `opt-level="z"`) | 17.85 MB | **13.15 MB** | **-13.4 %** | **3.0×–7.8× faster** than `dist` |
| `fat_lto_dist` (`dist`, fat LTO, `codegen-units=1`) | 17.61 MB | 13.15 MB | -13.4 % | 1,204 s |

See [Build profiles]({{BASE}}/performance/build-profiles/#profile-guided-compilation-and-startup-code-layout-dist-pgo) for full `pgo_build.py`, `--crate-census`, and `gen_order_file.py` commands.
:::

## Size rules for libraries

:::note[New since 0.6.0]
The FerroUI repository holds its crates and components to hard rules for binary size and browser modules, from an audit of a production browser application, and checks the first and fifth in CI. The same rules apply to libraries built on FerroUI:

1. Do not embed a file of 256 kB or more unless it is behind a Cargo feature, and give it a way to be a file of the browser site.
2. Give each theme of a library a typed constructor that builds that theme alone, and do not load a library's theme by its URI after its `register_types()`.
3. Do not require a global framework feature (`type-tables`, `full-themes`) for a library's bindings or behavior; register the library's own metadata instead.
4. Put heavy optional capabilities behind a feature, and do not enable system or native features on `wasm32` (verified in CI by `scripts/ci/check_feature_coherence.py --check-wasm`).
5. Do not add a second version of a crate to the browser or desktop graph without recording why.
6. Give a generic function instantiated per call site a non-generic core, and outline cold first-use registration (`#[cold] #[inline(never)]`) so hot accessors do not duplicate setup code.
7. Do not build per-type descriptors or per-owner accessors with monomorphized vtables when typed function pointers or `#[repr(transparent)]` shared storage (such as `StoredRef`/`StoredWeakRef`) apply; keep no single function above about 50 kB in the size report.
8. State the reason next to each per-package `opt-level` of the `browser`, `dist`, and `dist-pgo` profiles.
9. Record the size before and after in every change that affects it, and verify start-up and runtime performance do not regress.
10. Keep rarely used members out of start-up platform vtables; expose them through extension traits and lazy tables.
11. **Document and propagate every optimization:** whenever a binary-size, startup, or compiler/toolchain optimization is added to FerroUI, update `docs/binary-size.md`, `CONTRIBUTING.md`, and `docs/apps.md` in `wieslawsoltes/FerroUI`, update the official guides in `FerroUI/docs` (`performance/size.md`, `performance/build-profiles.md`, `performance/measure.md`), and update `FerroUI/templates` so new applications inherit the technique and defaults.
:::

## Public APIs and records

- [Build profiles]({{BASE}}/performance/build-profiles/) and [measure performance & size]({{BASE}}/performance/measure/).
- The [binary size record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/binary-size.md) of the FerroUI repository: what an executable is made of, every size change, and the commands to measure.
