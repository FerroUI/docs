---
title: "Build speed & fast iteration"
description: "Keep Cargo rebuilds fast while developing FerroUI apps: compiler caches, fast linkers, dev debug settings, optimized build tools, and hot reload."
---

FerroUI builds with stock Cargo and `rustc`, so standard Rust compilation hygiene pays off immediately—especially in workspaces that include large graphics crates or XAML build scripts.

## 1. Use hybrid development (`fast-dev`) and keep dependency debug info lean

Full DWARF/PDB debug symbols and incremental caches on dependencies dominate link time and disk usage during UI iteration. FerroUI's `fast-dev` profile compiles external dependencies (FerroUI crates and crates.io libraries) with `dist`'s per-crate optimization levels (`3`, themes `"z"`), `debug = false`, `overflow-checks = false`, and `incremental = false`, while keeping your application crate unoptimized, incremental, and fully debuggable—with `debug-assertions` kept on so hot reload, the inspector, and trimmed-theme diagnostics keep working:

```toml
[profile.fast-dev]
inherits = "dev"

[profile.fast-dev.package."*"]
opt-level = 3
debug = false
overflow-checks = false
incremental = false

[profile.fast-dev.package.ferroui-themes-winui]
opt-level = "z"
```

```sh
cargo run --profile fast-dev
cargo test --profile fast-dev
```

In a measured external FerroUI consumer app, `fast-dev` cut incremental app edits from **10.25 s** (`dev`) to **3.06 s** (3.3× faster), reduced `target/` from **13.54 GB** to **1.41 GB**, and matched `dist` theme startup speed (**2.36 ms** vs **25.68 ms**). Because `incremental = false` applies only to dependencies, `sccache` can also cache submodule path dependencies while your app stays incremental.

- **For plain `cargo run` / IDE defaults:** replace `fast-dev` with `dev` in the `package` sections above (or include `../FerroUI/.cargo/fast-dev.toml` in a submodule app's `.cargo/config.toml`).
- **For fast cold builds (for example short-lived CI):** omit `opt-level` and strip only debug info and incremental caches on dependencies (`debug = false`, `incremental = false`), which cut cold builds by 21.7% and `target/` by 84.7%.
- **For one-off debug-symbol stripping everywhere:** pass `CARGO_PROFILE_DEV_DEBUG=0 cargo run`.

See [Build profiles]({{BASE}}/performance/build-profiles/#hybrid-development-fast-dev-optimized-dependencies-with-debug-app-code) for full benchmarks, Cargo limits, and per-crate debugger overrides.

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
