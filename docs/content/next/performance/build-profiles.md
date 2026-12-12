---
title: "Choose build profiles and ship smaller applications"
description: "Use the right Cargo profile for development, testing, and shipping, and give your own application FerroUI's size settings."
---

Use `dist` for the executable you ship. Use `release` for everyday optimized builds, and `dev` or `fast-release` while you work. Cargo takes these settings from **your application's** root `Cargo.toml`, so check that it defines them.

## Choose a profile

| Profile | Command | Use it for | What it does |
| --- | --- | --- | --- |
| `dev` | `cargo run` | Editing and debugging | Fast builds, debug information, unwinding |
| `fast-release` | `cargo run --profile fast-release` | Running optimized code locally | Optimized, no link-time optimization across crates, unwinding |
| `release` | `cargo build --release` | Everyday optimized builds and benchmarks | Thin LTO, abort on panic, symbols kept |
| `dist` | `cargo build --profile dist` | The build you ship | Fat LTO, one code generation unit, stripped symbols, abort on panic, theme optimized for size |
| `dist-pgo` | `cargo build --profile dist-pgo` | Profile-guided shipping builds (LLVM IRPGO) | Thin LTO, parallel codegen (`codegen-units = 16`), stripped symbols, abort on panic, cold theme/dialog/tooling crates optimized for size |
| `release-unwind`, `dist-unwind` | `cargo build --profile dist-unwind` | An application that catches panics to carry on | The same profile with unwinding |

## Add the profiles to your application

Cargo reads `[profile.*]` sections only from the root manifest of the workspace it builds. An application that depends on FerroUI from crates.io, from git, or through a path does **not** inherit FerroUI's profiles, and without its own settings `cargo build --release` uses Cargo's defaults: no link-time optimization, with unwinding.

- **Single-crate [project templates]({{BASE}}/start/templates/)** (`app`, `app-codebehind`, `declarative`, `rsx`) include these profiles.
- **The `cross-platform` template** gets them when you run `scripts/setup.sh`. After you update the FerroUI submodule, run `python3 FerroUI/scripts/apps/sync-workspace.py` to bring them up to date.
- **Any other application** adds them to its root `Cargo.toml`:

```toml
[profile.release]
lto = "thin"
panic = "abort"

[profile.release-unwind]
inherits = "release"
panic = "unwind"

[profile.fast-release]
inherits = "release"
lto = false
panic = "unwind"

[profile.dist]
inherits = "release"
lto = "fat"
codegen-units = 1
strip = "symbols"
panic = "abort"

[profile.dist-unwind]
inherits = "dist"
panic = "unwind"

# Repeat for each FerroUI theme crate your application uses.
[profile.dist.package.ferroui-themes-fluent]
opt-level = "z"

# Hybrid thin-LTO + LLVM IRPGO shipping profile (3x-8x faster builds than fat-LTO `dist`).
[profile.dist-pgo]
inherits = "release"
lto = "thin"
codegen-units = 16
strip = "symbols"
panic = "abort"

[profile.dist-pgo.package.ferroui-themes-fluent]
opt-level = "z"
```

Abort on panic requires FerroUI 0.5.0 or later, the first release in which no production path uses a panic for an expected error.

## What each setting costs and saves

| Setting | Effect | Cost |
| --- | --- | --- |
| `lto = "fat"`, `codegen-units = 1` | With the theme setting below, `dist` executables of FerroUI's samples were 15 to 19 % smaller than stripped `release` builds on macOS | About twice the build time, and the link step of a large application can need about 6 GB of memory |
| `panic = "abort"` | Removes unwind tables and landing pads: hello world was about a fifth smaller | A panic ends the process |
| `strip = "symbols"` | Removes the symbol table, a sixth to a quarter of a macOS or Linux executable. Windows keeps symbols in the PDB, so this changes nothing there | Panic backtraces show addresses instead of names |
| `opt-level = "z"` on theme crates | Compiled theme markup runs once, at startup, and takes less space | Startup cost within measurement noise in FerroUI's samples |
| `-C llvm-args=-enable-machine-outliner=always` (ARM64) | Deduplicates repeated machine-code sequences in `dist`: -19.5 % smaller stripped macOS ARM64 `hello-world` (-24.6 % `__text`) with neutral startup and lower peak RSS | ARM64 targets only; slightly longer codegen time |
| `--cfg ferroui_no_reflection` (compiled-only / `ferroui-view` apps) | Strips `TypeInfo::markup`, `handle_registration`, and unused reflection hooks at compile time (-8.0 % alone; -25.2 % with Machine Outliner) | Disables runtime string reflection (`TypeInfo::markup()` returns `None`) |
| `scripts/ferroui-llvm-trim.py` (`tools/ferroui-llvm-pass`) | Whole-program LLVM LTO constant-parameterized generic merging and dead OOP root trimming on stable Rust (up to -30.0 % file / -35.1 % `__text` with Machine Outliner); pass `--pgo-profile <full.profdata>` to keep hot paths unmerged, mark zero-count cold local functions `minsize` + `cold`, and emit exact post-pass order files | Requires LLVM `opt` / `llc` (LLVM 18–22+) and a one-time CMake build of `libferroui_size_pass` |
| LLVM IRPGO + hybrid thin-LTO (`--profile dist-pgo`, `scripts/perf/pgo_build.py`) | Compiles hot layout, text, and rendering loops at `-O3` while shrinking the ~69–86 % zero-count cold functions automatically: -10.7 % to -13.4 % `__text` on `ferroui-gui-bench`, matching fat-LTO `dist` (`13.15 MB`) in 3.0×–7.8× less build time | Requires a training run (`-C profile-generate` -> `llvm-profdata merge` -> `-C profile-use`) |
| Hash-mapped startup symbol ordering (`scripts/perf/gen_order_file.py`) | Maps two-tier `startup.profdata` + `full.profdata` onto exact `nm -n` binary symbols across `RUSTFLAGS` hash shifts (`0.08 % -> 100.0 %` match rate) for macOS `ld64` (`-Wl,-order_file`), Linux/Android `lld` (`-Wl,--symbol-ordering-file`), and Windows COFF (`/ORDER:@`), consolidating hot startup code into contiguous OS pages | Requires an unstripped PGO build for `nm -n` mapping and a final relink pass |

Your application's numbers will differ. Measure it as described below. See [Binary size]({{BASE}}/performance/size/#compiler-and-toolchain-oop-trimming) for full commands and measurements.

## Profile-guided compilation and startup code layout (`dist-pgo`)

:::note[New since 0.6.0]
Memory-map (`vmmap`) and `llvm-profdata` profiling of real FerroUI desktop applications showed that **86.1 %** of functions never execute during startup and **69.1 %** remain cold even across a full interactive session, while only **39.0 %** of `__TEXT` ever pages into memory. Rather than paying fat-LTO link times (`1,204 s`) for every shipping build, combine `--profile dist-pgo` (thin LTO + parallel codegen + cold crate `opt-level = "z"`) with LLVM IRPGO and two-tier startup symbol ordering:

```sh
# 1. Three-stage LLVM IRPGO build (auto-discovers toolchain-matched llvm-profdata and cleans stage-1 artifacts)
python3 FerroUI/scripts/perf/pgo_build.py \
  --package my-app --bin my-app \
  --profile dist-pgo \
  --startup-cmd '{bin} --smoke' \
  --train-cmd '{bin} --bench' \
  --out-profdata-dir target/pgo

# Optional: inspect per-crate cold-function rankings to identify cold opt-level="z" candidates
python3 FerroUI/scripts/perf/pgo_build.py --crate-census target/pgo/full.profdata --top 20

# 2. Generate a hash-mapped two-tier startup symbol order file (macOS ld64, Linux/Android lld, or Windows COFF)
python3 FerroUI/scripts/perf/gen_order_file.py \
  --binary target/dist-pgo/my-app \
  --startup-profdata target/pgo/startup.profdata \
  --full-profdata target/pgo/full.profdata \
  --out target/pgo/startup.order

# Print the platform linker flag (-Wl,-order_file, -Wl,--symbol-ordering-file, or /ORDER:@ with --format coff)
LINK_FLAG=$(python3 FerroUI/scripts/perf/gen_order_file.py --out target/pgo/startup.order --print-link-flag)

# 3. Relink with profile-use + startup order file and measure hot __text page span
RUSTFLAGS="-C profile-use=$(pwd)/target/pgo/full.profdata $LINK_FLAG" \
  cargo build --profile dist-pgo -p my-app --bin my-app
python3 FerroUI/scripts/perf/gen_order_file.py \
  --measure-span target/dist-pgo/my-app target/pgo/startup.order --page-size 16384
```

Why hash-mapping is required in Rust: `rustc` hashes `RUSTFLAGS` (`-C profile-generate` vs `-C profile-use`) into trailing `17h<16hex>E` / v0 `Cs<id>_` symbol disambiguators, so feeding raw `llvm-profdata` names straight to a linker matches `<0.1 %` of symbols. `gen_order_file.py` strips hash and `.llvm.<hex>` suffixes to map counts onto exact `nm -n` symbols (`100 %` match rate on live PGO relinks), or pass `--pgo-profile target/pgo/full.profdata --order-file auto` to `scripts/ferroui-llvm-trim.py` to emit exact post-pass symbols directly from `opt`. On Linux and Android ELF targets linked with `-C link-arg=-Wl,--emit-relocs`, run `gen_order_file.py --bolt-cmd` for post-link `llvm-bolt` basic-block and function layout optimization.
:::

## Decide how panics should behave

With `panic = "abort"`, the panic hook runs and the process then ends. `std::panic::catch_unwind` no longer catches anything. Tests, build scripts, and procedural macros always unwind, whatever the profile says.

Use an unwinding profile when your application must survive a panic in code it hosts, such as a plug-in host. FerroUI's development tools that isolate the code they inspect (the Designer, the previewer, hot reload, and DevTools) also need unwinding, so run them with `dev`, `fast-release`, or an `-unwind` profile.

To read a backtrace with names from a problem in a `dist` build, reproduce it with `release`.

## Measure the build you ship

Compare executables built with the same profile, target, and features. A debug build says little about shipped size or speed.

```sh
cargo build --profile dist
ls -l target/dist/
```

The output of a custom profile is in a folder with the profile's name. For a browser build, see [Browser & WebAssembly]({{BASE}}/platforms/browser/), which uses a separate profile tuned for download size. To find what makes an executable large, see [Performance & size]({{BASE}}/performance/measure/) and the FerroUI repository's [binary size guide](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/binary-size.md).
