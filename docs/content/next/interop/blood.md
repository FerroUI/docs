---
title: "Blood bindings"
description: "Full-surface, pay-for-use trimmable FerroUI C ABI bindings for Blood (blood-lang.org), with zero-cost handles, pure marker traits, binary frames, atomic signals, custom controls, and all 7GUIs."
---

FerroUI provides first-class, full-surface, pay-for-use trimmable bindings for the [Blood](https://blood-lang.org/) programming language (`v0.0.25`) over its universal [C ABI]({{BASE}}/interop/c-abi/). Generated directly from `bindings/model/ferroui-api.json` and model-format-2 headers by [`scripts/generate_blood_bindings.py`](https://github.com/wieslawsoltes/FerroUI/blob/main/scripts/generate_blood_bindings.py), the package covers all **424 `ferroui.h` functions across all 27 areas**, **328 `FERRO_*` constants**, **545 classes**, **1,182 properties**, **107 routed events**, **158 enumerations**, and **150 model-format-2 generated areas**, with Lean 4 formal verification (`FerroLean.Bindings.BloodBindings`).

## Architecture and pay-for-use trimming

- **Per-area zero-global-root C11 shims (`c/ferro_shim_<area>.c`):** Cross-platform dynamic loading (`dlopen` / `LoadLibraryA`, honoring `FERROUI_LIBRARY`) with per-function lazy `FERRO_RESOLVE` caches and `FERRO_NOT_SUPPORTED` diagnostics naming `ferroui.json` for absent optional or generated symbols.
- **Effect-tracked FFI (`extern service FerroAbi`):** Every native call declares `needs { ferroui.FerroAbi }`, and fallible calls return typed `fails { ferroui.FerroError }`.
- **Zero-cost handles and compile-time hierarchy safety:** Each control class is a `@repr(transparent)` wrapper around `u64` implementing pure compile-time marker traits (`IsObject`, `IsVisual`, `IsLayoutable`, ...) for its entire ancestor chain, plus zero-cost upcasts (`as_visual`, `as_layoutable`, `as_control`, `as_base`) and trait-bounded helpers (`ferroui.set_width<T: IsLayoutable>`).
- **Three fast paths:** Direct C ABI calls for setup, zero-copy 8-byte-aligned little-endian binary frames (`FrameEncoder` + move-chaining `VNode` builders) for UI structure, and mapped shared-memory C11 atomic signals (`SharedSlot`, `Signal<T>`, `BatchScope`) for fine-grained reactive updates.
- **Automatic dead-stripping and manifest selection:** Blood's linker eliminates uncalled `extern service` symbols and unused C functions even when linking against `bindings/blood/full`. For minimal per-application footprints, `--select ferroui.json` emits only the selected classes, properties, events, enums, ABI areas, and model-format-2 functions.

```blood
// Compiles cleanly: Button implements IsLayoutable and IsVisual
let btn = ferroui.Button.create()?
ferroui.set_width(btn, 120.0)?
ferroui.set_is_visible(btn, true)?

// Rejected at compile time: Button does not implement IsStackPanel
//   ferroui.set_spacing(btn, 8.0)?
```

## Measured binary sizes and call overhead

Measured on Apple Silicon (macOS ARM64, Blood `v0.0.25`, `--release`, `strip -x`):

| Binary | Stripped size | Delta vs bare Blood `main` (133.1 KB) | Unused area symbols |
| --- | ---: | ---: | ---: |
| `hello_world` (trimmed `ferroui.json`) | **216.2 KB** | **+83.1 KB** | **0** |
| `call_overhead` (`bindings/blood/full`) | **248.4 KB** | **+115.4 KB** | **0** |
| `binding_test` (all 27 areas, `full`) | **284.4 KB** | **+151.3 KB** | — |
| `seven_guis` (all 7 tasks + `verify_all`, `full`) | **362.0 KB** | **+228.9 KB** | **0** |

Median of 9 samples (`samples/CApi/blood/call_overhead`, `--release`):

| Operation | Path | Median (ns/op) |
| --- | --- | ---: |
| Read watched signal (`SharedSlot.get_f64`) | Mapped `FerroSignalTable` C11 atomic load | **1.1 ns** |
| Write bound signal (`SharedSlot.set_f64`) | Mapped `FerroSignalTable` C11 atomic store + dirty bit | **3.3 ns** |
| Read `FontSize` (`TextBlock.get_font_size`) | Direct C ABI getter | **12.1 ns** |
| Write `FontSize` (`TextBlock.set_font_size`) | Direct C ABI setter | **39.1 ns** |
| Update 1 bound property in 100-element frame | Shared-memory signal + `apply_signals` | **52.1 ns** |
| Raise `Click` into Blood `@c_fn` callback | Native C function pointer | **54.2 ns** |
| Re-encode and commit 100 `TextBlock`s | `FrameEncoder` + `ferro_frame_commit_bytes` | **3,379.0 ns** (3.38 µs) |

Updating a dynamic property through a bound shared-memory signal is **65× faster** than re-encoding and reconciling a 100-element binary frame.

## Samples and 7GUIs

All Blood samples live under [`samples/CApi/blood/`](https://github.com/wieslawsoltes/FerroUI/tree/main/samples/CApi/blood):

- **C ABI samples:** `hello_world` (trimmed `ferroui.json`), `binding_test` (9-section full-surface + `FERROUI_TRIMMED=1` + `FERROUI_MARKUP=1` suite), `call_overhead`, `gauge` (custom `BloodGauge` with `DrawContext` and pointer input), `pixels` (animated shared-buffer `WriteableBitmap` + custom `BloodPixelZoom`), `knob` (animated vector `BloodKnob` with linear gradient and easing), and `headless_test` (pixel-for-pixel golden `form.png` and `form.access.json`).
- **7GUIs benchmark (`samples/CApi/blood/seven_guis/`):** All seven tasks (Counter, Temperature Converter, Flight Booker, Timer, CRUD, Circle Drawer, Cells) with Blood `requires`/`ensures` contracts, standalone `blood test seven_guis` tests, live C ABI `verify_all` reconciliation, and an interactive desktop runner.

```sh
# Standalone contract and binary-frame unit tests (no display required)
blood test seven_guis

# Run tests, headless golden check, 7GUIs reconciliation, and samples
make -C samples/CApi test-blood
make -C samples/CApi test-trimmed-blood CARGO_FLAGS="--no-default-features --features type-tables"
make -C samples/CApi test-headless-blood
make -C samples/CApi test-seven-guis-blood
make -C samples/CApi run-blood
make -C samples/CApi bench-blood
```

## Collect a manifest and regenerate

```sh
python3 scripts/capi/collect_manifest.py my_app/ --out my_app/ferroui.json
python3 scripts/generate_blood_bindings.py --select my_app/ferroui.json --out my_app/ferroui
python3 scripts/generate_blood_bindings.py --check
```

## Related guides

- [The C ABI]({{BASE}}/interop/c-abi/) — handles, IDs, values, events, frames, and signals.
- [Using FerroUI from other languages]({{BASE}}/interop/languages/) — generated bindings and calling conventions.
- [C ABI custom controls, Osprey, and shipping]({{BASE}}/interop/custom-controls/) — custom controls and minimal single-app libraries.
- [FerroUI for Blood](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/blood.md) in the FerroUI repository.
