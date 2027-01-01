---
title: "FerroUI CLI"
description: "Diagnose your toolchain with ferroui doctor, onboard with the guided ferroui setup wizard, scaffold projects with ferroui init, self-update securely, and connect AI agents via ferroui mcp."
---

The unified `ferroui` CLI (`ferroui-cli`) is a single, self-contained developer binary for environment diagnostics, guided multi-platform onboarding, project scaffolding, submodule workspace synchronization, signed self-updates, and MCP tooling.

## Architecture & bootstrap independence

`ferroui` is split across three workspace crates under `src/tools/` so it runs on a bare machine *before* Skia, HarfBuzz, Xcode Command Line Tools, or MSVC are installed:

| Crate | Purpose | Notes |
| --- | --- | --- |
| `ferroui-setup-core` | Diagnostic probe engine, remediation planner, atomic `config.toml` store, scaffolding, workspace sync, self-updater, shared wizard state machine, and MCP handlers | `#![forbid(unsafe_code)]`; zero GUI, Skia, or C++ dependencies |
| `ferroui-cli` (`ferroui`) | Main CLI binary bundling the terminal TUI and loopback HTTP/SSE browser wizard fallback | `#![forbid(unsafe_code)]`; stripped `dist` binary is under 1 MB (CI ceiling: 5 MB) |
| `ferroui-setup-ui` | Optional native FerroUI desktop setup wizard (`rsx!` + signals + OS-matched theme) | Dogfoods FerroUI controls over the same `ferroui-setup-core` state machine |

`cargo-ferro` (`src/tools/cargo-ferro`) remains available as the complementary thin Cargo build-accelerator wrapper (`sccache` worktree-safe basedirs, split incremental compilation, and Cargo feature-coherence verification).

## Install `ferroui`

Install with Cargo (zero C++ or Skia dependencies):

```sh
cargo install ferroui-cli --locked
```

Or install a prebuilt binary with SHA-256 verification:

```sh
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/wieslawsoltes/FerroUI/main/scripts/cli/install.sh | bash
```

```powershell
# Windows (PowerShell)
irm https://raw.githubusercontent.com/wieslawsoltes/FerroUI/main/scripts/cli/install.ps1 | iex
```

Prebuilt releases also carry `cargo-binstall` metadata (`cargo binstall ferroui-cli`).

## `ferroui doctor`

`ferroui doctor` runs independent probes concurrently with per-command timeouts across host OS, Rust toolchains, native build tools, desktop graphics/windowing libraries, mobile SDKs, Browser/WASM toolchains, renderers, cross-compilation tools, and code-signing profiles. It is **read-only by default**.

```sh
ferroui doctor                                   # Host desktop + workspace-detected features
ferroui doctor --target all                      # Check every supported platform
ferroui doctor --target browser --target android # Specific target checks
ferroui doctor --renderer progpu                 # Validate a specific renderer backend
ferroui doctor --interop --cross --signing       # Optional C ABI, Docker/Zig, and signing checks
ferroui doctor --strict                          # Treat warnings as exit code 1 (CI)
ferroui doctor --json                            # Machine-readable JSON report
ferroui doctor --markdown --copy                 # Redacted GitHub issue report copied to clipboard
ferroui doctor --fix                             # Preview and apply automated fixes
```

### What `doctor` checks

- **Dynamic pin discovery:** When run inside a FerroUI checkout or submodule app workspace, `doctor` reads the exact Rust MSRV (`1.101`), browser Rust (`1.101.0`), threaded WASM nightly (`nightly-2026-12-30`), Emscripten (`6.0.10`), `wasm-bindgen-cli` (`0.2.129`), and Android SDK/NDK (`28.2.13676358`, build-tools `36.0.0`, `android-36`, API `26`) pins dynamically. Outside a checkout, it falls back to compiled-in defaults matching FerroUI `main`.
- **Workspace feature auto-detection:** Parses local `Cargo.toml` and `ferroui.toml` to inspect only the platforms and renderers (`skia`, `vello`, `vello-hybrid`, `vello-gpu`, `progpu`, `progpu-rust`, `quartz`, `d2d`) your project actually enables.
- **Desktop platforms:**
  - **macOS:** macOS 11+, Xcode Command Line Tools (`xcode-select -p`), C++ compiler, Metal GPU.
  - **Windows:** `vswhere.exe` MSVC Build Tools, Windows SDK, `libclang` / `LIBCLANG_PATH` for default ANGLE, Vulkan SDK & WinUI 3 notes.
  - **Linux:** `pkg-config`, link-time `fontconfig` and `freetype2` dev headers, and safe `ldconfig`/multiarch runtime library checks for X11, Wayland, GTK/GLib, EGL/GL, Vulkan, and framebuffer (`libinput`/`libdrm`/`libgbm`).
- **Mobile guardrails:** Checks iOS Xcode/SDKs/Simulator runtimes/targets (`aarch64-apple-ios`, `aarch64-apple-ios-sim`) and Android NDK/build-tools/Gradle-free packaging tools, warns if `ANDROID_NDK` is exported (which inadvertently forces Skia source builds), and verifies no forbidden `vulkan.vrooom.so` is staged inside Android `jniLibs`.
- **Redacted Markdown export:** `--markdown` wraps diagnostics in a collapsible `<details>` block and automatically redacts home paths/usernames, secret environment tokens, and 40/64-character hex certificate fingerprints.

The JSON output schema is documented in [`docs/cli-doctor-schema.json`](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/cli-doctor-schema.json).

## `ferroui setup`

`ferroui setup` launches a unified 6-step onboarding wizard backed by a single shared state machine:

1. **Welcome & Targets** — Choose Desktop, Browser/WASM, Android, iOS, or Headless targets.
2. **Environment Scan** — Live parallel `doctor` scan for your chosen targets.
3. **Install Dependencies** — Automated remediation (Rust targets/toolchains, `wasm-bindgen-cli`, Emscripten, `apt`/`dnf`/`pacman`/`zypper`/`brew`/`winget` system packages) with privilege isolation, live streaming output, and automatic post-step verification.
4. **Global Defaults** — Author name/email, bundle ID prefix, default template, theme, renderer, dependency mode, and optional `sccache`.
5. **Cross-Compilation & Code Signing (optional)** — Docker/Podman/Zig preferences and OS keychain/env-var references (never plaintext secrets).
6. **Summary & Launch** — Atomically saves `config.toml` and displays your tailored `ferroui init` command.

### Automatic frontend resolution

```sh
ferroui setup                  # Auto-selects: Native GUI -> Browser UI -> Terminal TUI
ferroui setup --gui            # Prefer native ferroui-setup-ui desktop window
ferroui setup --browser        # Force authenticated loopback browser wizard (127.0.0.1)
ferroui setup --cli            # Force interactive terminal TUI
ferroui setup --non-interactive --target linux  # Headless CI remediation
ferroui setup --non-interactive --dry-run       # Preview commands with zero side effects
```

The loopback browser wizard binds strictly to `127.0.0.1` on an ephemeral port, requires a 256-bit random session token in the launch URL, validates `Host` and `Origin` headers on every request, and streams live progress over Server-Sent Events (SSE).

## `ferroui config`

Global defaults live in an OS-native `config.toml` (`schema_version = 1`), preserving unknown keys and comments across atomic updates:

- **Linux:** `$XDG_CONFIG_HOME/ferroui/config.toml` (default `~/.config/ferroui/config.toml`)
- **macOS:** `~/Library/Application Support/ferroui/config.toml`
- **Windows:** `%APPDATA%\ferroui\config.toml`
- Override in CI or isolated environments with `FERROUI_CONFIG_DIR`.

```sh
ferroui config path
ferroui config list
ferroui config get defaults.theme
ferroui config set defaults.theme winui3
ferroui config set defaults.bundle_id_prefix org.example
ferroui config set cross.preferred_backend zig
ferroui config set signing.macos_notary_profile my-notary-profile
ferroui config reset
```

`ferroui config` enforces a **secret-free policy**: private key PEM blocks and raw password/secret keys are rejected. Only OS keychain profile names or `*_env` environment variable names are persisted.

## `ferroui init`, `ferroui add`, and `ferroui sync-workspace`

Scaffold new applications without `cargo-generate` or Python, automatically hydrating your saved global defaults:

```sh
ferroui init my-app --template rsx --theme winui3 --renderer skia --yes
ferroui init my-app --template builders --theme macos26 --renderer vello --yes
ferroui init my-app --template xaml-mvvm --theme fluent --yes
ferroui init my-app --template cross-platform --mode submodule --yes
ferroui init my-lib --template control-lib --yes
ferroui init custom --template https://github.com/org/my-ferroui-template --yes
```

Add views, controls, XAML items, or platform hosts to an existing project:

```sh
ferroui add view SettingsPage
ferroui add control StatusBadge
ferroui add window AboutWindow
ferroui add target browser
```

For `--mode submodule` workspaces, synchronize `[workspace.dependencies]`, `[profile.*]`, and `[patch.*]` from `FerroUI/Cargo.toml` natively in Rust (exact parity with `scripts/apps/sync-workspace.py`):

```sh
ferroui sync-workspace
ferroui sync-workspace --check
```

## `ferroui update`

Update the `ferroui` binary in place across `stable` and `nightly` release channels:

```sh
ferroui update --check                 # Exit 0 if up to date, exit 10 if update available
ferroui update                         # Verify & atomically replace binary
ferroui update --channel nightly       # Switch to nightly builds
ferroui update --version 0.7.0         # Pin a specific release
```

Security guarantees:
- **HTTPS-only & redirect hardening:** Rejects HTTPS-to-HTTP downgrades and strips `Authorization`, `Proxy-Authorization`, and `Cookie` headers on any cross-origin redirect.
- **Cryptographic verification:** Verifies both SHA-256 checksums and Ed25519 / Minisign signatures before extracting or replacing the binary.
- **Downgrade & path-traversal protection:** Blocks silent downgrades unless `--allow-downgrade` or `--version` is explicitly passed, and rejects ZipSlip/TarSlip archive paths.
- **Managed-install awareness:** Detects Homebrew, Nix, Scoop, Winget, and Cargo installs and displays the corresponding package-manager upgrade command instead of mutating managed stores.
- **Atomic replacement:** Stages and `rename()`s on macOS/Linux; performs `.exe.old` swap with automatic startup cleanup on Windows.

## Shell completions

```sh
ferroui completions bash       # bash
ferroui completions zsh        # zsh
ferroui completions fish       # fish
ferroui completions powershell # PowerShell
```

## `ferroui mcp` (AI agent integration)

Run a zero-GUI stdio JSON-RPC 2.0 MCP server so AI coding assistants can run diagnostics and scaffold valid FerroUI projects deterministically:

```sh
ferroui mcp                  # Read-only by default (doctor, setup_plan, config_get)
ferroui mcp --allow-write    # Also enables ferroui_init project scaffolding
```

See [Inspect applications with MCP]({{BASE}}/tools/mcp/) for client configuration and `ferroui-mcp`'s `SetupToolsServiceProvider`.
