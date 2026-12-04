---
title: "On-screen keyboard (FerroBoard)"
description: "Embed a Rust-native on-screen keyboard with OnScreenKeyboard and ScreenKeyboardHost, gesture and glide typing, layouts, emoji, and private mode."
---

FerroBoard is a Rust-native on-screen keyboard component for FerroUI. It provides `OnScreenKeyboard` (an embeddable keyboard control) and `ScreenKeyboardHost` (a host container that reveals the keyboard for focused inputs), along with typing, layout, gesture, glide, language, emoji, and clipboard engines.

:::note[Built from the repository · Apache-2.0]
FerroBoard lives in the FerroUI repository under `components/FerroBoard` as an independent Cargo workspace and is not published to crates.io in 0.6.0. Unlike the MIT-licensed framework crates, FerroBoard carries its own **Apache-2.0** license (`components/FerroBoard/LICENSE`). Depend on it by path from a checkout of the `v0.6.0` tag.
:::

## Architecture

FerroBoard stays isolated from the main framework workspace so applications that do not need a software keyboard link none of it:

| Crate | Path | Role |
| --- | --- | --- |
| Core engine | `components/FerroBoard/src/FerroBoard.Core` | Layout definitions, typing state machine, gesture and glide typing, language dictionaries, emoji, clipboard history — no dependency on FerroUI controls |
| Ferro integration | `components/FerroBoard/src/FerroBoard.Core.Ferro` | Bridges the core engine to FerroUI input, text, and password adapters |
| Controls | `components/FerroBoard/src/FerroBoard.Controls` | `OnScreenKeyboard`, `ScreenKeyboardHost`, themes, icons, and markup metadata |

## Try the samples

From a checkout of FerroUI, try the embedded catalog page (in private in-memory mode, with message, email, number, and password fields):

```sh
cargo run --locked -p control-catalog-desktop
```

Open **Text → FerroBoard** in the catalog.

To run the standalone configuration sample with full keyboard settings, themes, and layouts:

```sh
cargo run --locked --manifest-path components/FerroBoard/Cargo.toml -p ferroboard-sample
```

For the standalone sample without file persistence (in-memory private mode):

```sh
cargo run --locked --manifest-path components/FerroBoard/Cargo.toml -p ferroboard-sample --example memory_sample
```

## Add FerroBoard to an application

Add a path dependency on `components/FerroBoard/src/FerroBoard.Controls` and register its markup types at your application's composition root before loading XAML that references its controls:

```rust
ferroboard_controls::register_types();
```

Use `ScreenKeyboardHost` to wrap a form so the keyboard opens automatically when a text or password field receives focus, or place `OnScreenKeyboard` directly in a kiosk or touch layout. For password fields or shared kiosks, run the keyboard in private in-memory mode so learning, clipboard history, and emoji history stay disabled and nothing is persisted to disk.

The [compiled/runtime consumer test](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/components/FerroBoard/tests/FerroBoard.Native.Consumer) demonstrates custom themes, custom layouts, input targets, providers, and actions.

## Verification and limits

FerroBoard is covered by headless and compiled-consumer tests in the repository. Touch hardware, every desktop/mobile/browser platform, screen readers, and platform IME coexistence should be verified on your target hardware before shipping. See the [FerroBoard README](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/components/FerroBoard/README.md) and its validation record for full details and third-party notices.

## Related guides

- [Text controls and rich text]({{BASE}}/catalog/text/) — `TextBox`, `MaskedTextBox`, and `PasswordBox`.
- [Input and routed events]({{BASE}}/concepts/input/) — focus, keyboard input, and platform input methods.
- [Linux framebuffer and KMS]({{BASE}}/platforms/linux/#framebuffer-and-kms) — kiosk and embedded deployments without a desktop session.
