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

## 3. Use a fast linker and worktree-safe compiler cache (`sccache`)

- **Linux:** install `mold` or `lld` and configure `rustflags = ["-C", "link-arg=-fuse-ld=mold"]` in `.cargo/config.toml`.
- **Windows:** `lld-link` reduces link times significantly compared to default `link.exe`.
- **Compiler cache (`sccache`):** setting `RUSTC_WRAPPER=sccache` lets clean rebuilds and branch switches replay cached crate compilations over 10× faster in measured FerroUI workspace benchmarks (see [`docs/build-performance.md`](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/build-performance.md) and [`docs/compiler-cache.md`](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/compiler-cache.md)).

### Share the cache across git worktrees and keep app edits incremental

By default, `sccache` includes source paths in its cache key (preventing workspace crates from hitting across git worktrees) and skips incremental `rustc` invocations. Combine base-directory rewriting with **split incremental compilation** so FerroUI and third-party crates stay cached across worktrees while your editable application crate retains fast incremental rebuilds:

```sh
export RUSTC_WRAPPER=sccache
export SCCACHE_BASEDIRS="$PWD:$PWD/target"
export SCCACHE_BASEDIRS_VERBATIM_ENV_DEPS=CARGO_MANIFEST_DIR,CARGO_MANIFEST_PATH
export SCCACHE_IGNORE_SERVER_IO_ERROR=1

cargo \
  --config 'profile.dev.incremental=false' \
  --config 'profile.test.incremental=false' \
  --config 'profile.dev.package.my-app.incremental=true' \
  --config 'profile.test.package.my-app.incremental=true' \
  test -p my-app
```

On Windows, separate entries in `SCCACHE_BASEDIRS` with `;`.

:::note[New since 0.6.0]
`cargo-ferro` (`src/tools/cargo-ferro`, zero external dependencies) wraps stock Cargo to configure worktree-safe `sccache`, split incremental compilation, environment diagnostics, and feature-coherence checks automatically:

```sh
cargo install --offline --path FerroUI/src/tools/cargo-ferro
cargo ferro doctor                   # verify Rust, sccache, native SDKs, browser toolchain
cargo ferro setup --browser          # provision pinned Emscripten/wasm-bindgen toolchain
cargo ferro coherence --check-wasm   # check multi-target Cargo feature coherence
cargo ferro test --incremental-pkg my-app -- -p my-app
cargo ferro build --target web -- my-app-browser
```
:::

## 4. Keep Cargo features coherent across workspace targets

:::note[New since 0.6.0]
When two commands in the same workspace (for example headless library tests, a dock runtime, and a desktop binary) resolve different feature sets on a shared leaf crate (`bitflags`, `percent-encoding`, `syn`, `serde`, `winnow`), Cargo invalidates and recompiles `ferroui-base`, `ferroui-controls`, and themes every time you switch commands.

FerroUI keeps native leaf features unified across target graphs (while leaving `wasm32-unknown-emscripten` neutral), collapses native builds of `ferroui-themes-winui` to a single shared `ferroui-base` library unit (by gating `ferroui-base/full-themes` to `ferroui-markup-xaml-loader`'s `runtime` feature), and enforces coherence in CI with:

```sh
python3 FerroUI/scripts/ci/check_feature_coherence.py --check-wasm
```

Multi-crate application workspaces can run the same guard with custom `--group NAME=PKG[,PKG...]` definitions locally or via the `feature-coherence` input of `.github/workflows/app.yml`.
:::

## 5. Keep `build.rs` inputs accurate so unchanged builds stay fresh

A stray `cargo:rerun-if-changed` pointing at a nonexistent file or a generated file inside `OUT_DIR` forces Cargo to re-run `build.rs` and recompile your crate on every single `cargo run`. Only emit `rerun-if-changed` for existing source files and directories (never generated intermediates).

## 6. Trim unused Cargo features during development

- Avoid enabling optional control packs (`charts`, `livecharts`, `treedatagrid`, `inking`, `3d`) or extra themes (`winui-theme`, `material-theme`, `macos-theme`) in crates that do not use them.
- **Optional theme and Skia subsystem features (since 0.7):** disable unused default features on themes and Skia to shrink the compiled crate graph without breaking default callers:

  ```toml
  ferroui-themes-winui = { version = "...", default-features = false }              # opt into ["dialogs", "media-controls"] as needed (63 -> 53 crates)
  ferroui-themes-fluent = { version = "...", default-features = false }             # opt into ["dialogs"] as needed (drops sysinfo + windows 0.61 on Windows)
  ferroui-skia = { version = "...", default-features = false, features = ["metal"] } # choose from ["opengl", "metal", "vulkan-interop"]
  ```

- For rapid layout and styling edits, pair your app with [Hot reload]({{BASE}}/tools/hot-reload/) (instant XAML updates and `ferroui-hot-patch` live Rust function patching) so you iterate without restarting the process.

## 7. CI caching and setup (`setup-ferro` & `app.yml`)

:::note[New since 0.6.0]
- **Application reusable workflow (`.github/workflows/app.yml`):** supports opt-in `sccache: true` (worktree-safe sccache in the test job), `min-free-gb: 15` (single job-start disk-pressure pruning guarded by `FERROUI_DISK_PRUNED=1`), `feature-coherence` (multi-target coherence checks in the conventions job), and `wasm-cache: true` + `wasm-cache-exclude` (SHA-256 fingerprinted and integrity-verified browser site caching that skips Emscripten builds when only server, docs, or test files change).
- **Composite setup action (`wieslawsoltes/FerroUI/.github/actions/setup-ferro@main`):** configures `target: test | desktop | web`, optional worktree-safe `sccache`, per-runner isolated `CARGO_TARGET_DIR` (`isolate-target-dir: "true"` to eliminate Cargo lock contention on self-hosted runners), `min-free-gb`, and optional offline `cargo-ferro` installation.
:::

## Related guides

- [Build profiles]({{BASE}}/performance/build-profiles/)
- [Binary size]({{BASE}}/performance/size/)
- [Hot reload]({{BASE}}/tools/hot-reload/) and [Theme trimming]({{BASE}}/theming/trimming/)
