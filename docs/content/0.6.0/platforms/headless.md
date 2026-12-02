---
title: "Headless and VNC"
description: "Run an application without a screen for tests with the headless platform, and see and drive it remotely through the VNC server."
---

The headless platform, `ferroui-headless`, runs an application without a screen: windows exist, lay out, and render into memory, and input is simulated. It is the platform of automated UI tests and of tools that capture or inspect an interface on a server. `ferroui-headless-vnc` adds a VNC server, so a person can see and operate a headless application from any VNC viewer.

## Tests on the headless platform

Configure the application builder with the headless platform and its options:

```rust
use ferroui_headless::{FerroHeadlessPlatformExtensions, FerroHeadlessPlatformOptions};

let builder = AppBuilder::configure::<App>()
    .use_headless(FerroHeadlessPlatformOptions::default());
```

The headless windows accept simulated pointer and keyboard input, run the dispatcher's jobs before they deliver each event, and give their last rendered frame for comparisons. By default the platform uses headless drawing (`use_headless_drawing`), which needs no rendering backend; turn it off and install a rendering backend such as Skia when a test compares pixels. Rendering runs on the UI thread by default (`should_render_on_ui_thread`), so a test controls exactly when frames happen. See [testing]({{BASE}}/tools/testing/) for test applications, input simulation, and screenshots, and the `testing` feature of `ferroui-controls` for the unit-test application.

The [MCP server]({{BASE}}/tools/mcp/) runs headless too, so an agent can inspect and drive an application without a desktop session.

## See and drive an application over VNC

`HeadlessVncPlatformExtensions::start_with_headless_vnc_platform` starts the application on the headless platform with drawing by the rendering backend, listens for VNC clients, and runs the classic desktop lifetime:

```rust
use ferroui_controls::ShutdownMode;
use ferroui_headless_vnc::HeadlessVncPlatformExtensions;

let args: Vec<String> = std::env::args().skip(1).collect();
let exit_code = AppBuilder::configure::<App>()
    .start_with_headless_vnc_platform(None, 5901, &args, ShutdownMode::OnMainWindowClose);
```

The first argument is the address to bind (`None` is the loopback address) and the second the port. `start_with_headless_vnc_platform_with_password` requires VNC password authentication. A viewer sees the main window, can resize it, and sends pointer and keyboard input; the server keeps the order of input events, so fast clicks are not lost. The ControlCatalog starts this way with `--vnc`:

```sh
cargo run -p control-catalog-desktop -- --vnc
```

Bind only to the loopback address unless the network is trusted, and use a password when it is not.

## Public APIs

- [`ferroui-headless`]({{BASE}}/api/ferroui-headless/) and [`ferroui-headless-vnc`]({{BASE}}/api/ferroui-headless-vnc/).
- The [VNC server record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/headless-vnc.md).
