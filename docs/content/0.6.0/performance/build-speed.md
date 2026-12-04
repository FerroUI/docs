---
title: "Build speed & fast iteration"
description: "Keep Cargo rebuilds fast while developing FerroUI apps: compiler caches, fast linkers, dev debug settings, optimized build tools, and hot reload."
---

FerroUI builds with stock Cargo and `rustc`, so standard Rust compilation hygiene pays off immediately—especially in workspaces that include large graphics crates or XAML build scripts.

## 1. Keep debug info lean in development

Full DWARF/PDB debug symbols dominate link time and disk I/O during UI iteration. Setting `debug = 0` (or `debug = "line-tables-only"`) in your development profile dramatically speeds up linking while keeping panic backtraces readable:

```toml
[profile.dev]
debug = 0
```

Or pass it per command via environment variable:

```sh
CARGO_PROFILE_DEV_DEBUG=0 cargo run
```

For dependencies that rarely change, compiling them with optimization while keeping your app crate fast to rebuild also improves runtime FPS during debug sessions:

```toml
[profile.dev.package."*"]
opt-level = 1
```

## 2. Optimize XAML & theme scanners (`build-tools.toml`)

If your application compiles many XAML files or trims a large theme in `build.rs`, compiling the build-time scanner crates with `opt-level = 2` makes repeated source scans **4×+ faster** without changing your application's debug assertions:

```toml
# .cargo/config.toml (or pass --config .cargo/build-tools.toml in the FerroUI workspace)
[profile.dev.package.ferroui-build-scan]
opt-level = 2
[profile.dev.package.syn]
opt-level = 2
[profile.dev.package.proc-macro2]
opt-level = 2
[profile.dev.package.quote]
opt-level = 2
```

In the FerroUI workspace, pass the included config explicitly:

```sh
cargo --config .cargo/build-tools.toml build --locked -p control-catalog-desktop
```

## 3. Use a fast linker and compiler cache

- **Linux:** install `mold` or `lld` and configure `rustflags = ["-C", "link-arg=-fuse-ld=mold"]` in `.cargo/config.toml`.
- **Windows:** `lld-link` reduces link times significantly compared to default `link.exe`.
- **Compiler cache (`sccache`):** setting `RUSTC_WRAPPER=sccache` lets clean rebuilds and branch switches replay cached crate compilations over 10× faster in measured FerroUI workspace benchmarks (see [`docs/build-performance.md`](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/build-performance.md) and [`docs/compiler-cache.md`](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/compiler-cache.md)).

## 4. Keep `build.rs` inputs accurate so unchanged builds stay fresh

A stray `cargo:rerun-if-changed` pointing at a nonexistent file or a generated file inside `OUT_DIR` forces Cargo to re-run `build.rs` and recompile your crate on every single `cargo run`. Only emit `rerun-if-changed` for existing source files and directories (never generated intermediates).

## 5. Trim unused Cargo features during development

- Avoid enabling optional control packs (`charts`, `livecharts`, `treedatagrid`, `inking`, `3d`) or extra themes (`winui-theme`, `material-theme`, `macos-theme`) in crates that do not use them.
- For rapid layout and styling edits, pair your app with [Hot reload]({{BASE}}/tools/hot-reload/) (instant XAML updates and `ferroui-hot-patch` live Rust function patching) so you iterate without restarting the process.

## Related guides

- [Build profiles]({{BASE}}/performance/build-profiles/)
- [Binary size]({{BASE}}/performance/size/)
- [Hot reload]({{BASE}}/tools/hot-reload/) and [Theme trimming]({{BASE}}/theming/trimming/)
