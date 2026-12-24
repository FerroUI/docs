---
title: "UI automation, Appium & W3C WebDriver"
description: "Drive and verify FerroUI applications across desktop, browser, mobile, and headless CI with ferroui-automation: 100% W3C WebDriver 1/2 & Appium 2/3 parity, six native OS automation drivers, a fluent Rust DSL, .fauto scripts, APNG video recording, and Lean 4 formal proofs."
---

`ferroui-automation` is FerroUI's modular, opt-in cross-platform UI automation and integration testing framework. It builds directly on FerroUI's visual, logical, and automation trees (`ferroui-inspect`), input router, compositor, and visual audit engine, and runs identically across **Desktop (macOS, Windows, Linux)**, **Headless CI**, **Browser WebAssembly (Chrome CDP)**, **Android (ADB)**, and **iOS Simulator (`xcrun simctl`)**.

It gives application and QA teams four tightly integrated layers:

1. **100% W3C WebDriver Level 1/2 & Appium 2/3 parity (`appium` feature):** zero-dependency HTTP/1.1 REST server (`AppiumServer`, `ferroui-auto serve`) and Rust client (`AppiumDriver`, `WebElement`, `By`, `Cookie`, `ActionChains`, `Keys`) interoperable with `appium-python-client`, WebdriverIO, Selenium, Java, C#, and Appium Inspector.
2. **Fluent Rust DSL & portable `.fauto`/JSON scripts (`client` / `protocol` features):** `Session`, `Locator`, `Expect`, Playwright-grade auto-waiting, multi-modal inputs (keyboard/IME, 5-button mouse & wheel, multi-touch, pen/stylus with tilt/pressure/twist, gamepad/remote), RGBA annotations, lossless APNG video recording, and HTML/JSON/JUnit reports.
3. **Six real native OS automation drivers (`os` feature):** zero-hack platform backends for macOS CoreGraphics/AX, Windows Win32 `SendInput`/`InjectTouchInput`, Linux runtime-`dlopen` X11/XTest/EWMH, Browser Chrome DevTools Protocol, Android `adb` + `uiautomator`, and iOS Simulator `xcrun simctl` + Quartz/AX.
4. **Golden visual regression testing (`golden` feature):** perceptual YIQ diffing, anti-aliasing exclusion, 8×8 SSIM, selector masking, SHA-256 baseline manifests, JUnit XML, and an interactive 4-mode HTML Review Workbench. See the dedicated [Golden visual testing guide]({{BASE}}/tools/golden-testing/).

## Modular Cargo features

Every subsystem lives behind an explicit Cargo feature so production binaries link zero automation code unless opted in:

| Feature | Depends on | Purpose |
| --- | --- | --- |
| `protocol` | *(pure Rust)* | Wire types, selectors, XPath 1.0 + mobile locator evaluators, `.fauto`/JSON scripts, RGBA annotations, lossless APNG video recorder, HTML/JSON/JUnit reports (compiles on `wasm32`) |
| `golden` | `protocol` | Standalone YIQ/AA/SSIM Golden visual regression engine, SHA-256 manifest, and 4-mode HTML Review Workbench |
| `host` | `protocol`, `ferroui-base`, `ferroui-controls`, `ferroui-inspect` | In-app UI-thread `AutomationHost` engine |
| `server` | `host`, `getrandom` | Zero-dependency loopback TCP NDJSON server with constant-time bearer-token auth (Desktop, Android, iOS) |
| `browser-bridge` | `host`, `wasm-bindgen`, `js-sys` | Browser WASM bridge installing `window.ferroui.automation` |
| `client` | `protocol`, `tungstenite` | Fluent Rust `Session`/`Locator`/`Expect` DSL, script runner, `TcpDriver`, `BrowserCdpDriver`, `AndroidAdbDriver`, `IosSimDriver` |
| `headless` | `host`, `client`, `ferroui-headless` | Fast in-process `HeadlessDriver` for deterministic CI |
| `os` | `client` | All six native OS interaction and capture backends (`OsInteraction`) |
| `appium` | `client` | Full W3C WebDriver Level 1/2 & Appium 2/3 HTTP REST server and Rust client |
| `cli` | `client`, `os`, `appium`, `golden` | Standalone `ferroui-auto` binary (`run`, `inspect`, `screenshot`, `audit`, `serve`, `golden`) |
| `full` | all native features | Convenience umbrella enabling every native feature |

Default features are `["client", "host", "server"]`.

## Enable opt-in automation in an application

Keep `ferroui-automation` optional behind a feature flag so release builds pay zero binary size cost:

```toml
[dependencies]
ferroui-automation = { version = "={{PACKAGE_VERSION}}", optional = true, default-features = false, features = ["server"] }

[features]
automation = ["dep:ferroui-automation"]
```

Start the loopback TCP server inside your `after_setup` hook when `FERROUI_AUTOMATION_PORT` is set:

```rust
#[cfg(feature = "automation")]
if let Some(server) = ferroui_automation::server::AutomationServer::start_from_env() {
    ferroui_automation::host::register_action("app.navigate", |args| {
        Ok(serde_json::json!({ "ok": true, "args": args }))
    });
    std::mem::forget(server);
}
```

For browser WebAssembly builds (`features = ["browser-bridge"]`), install the JavaScript bridge once on startup:

```rust
#[cfg(all(target_arch = "wasm32", feature = "automation"))]
ferroui_automation::browser_bridge::BrowserAutomationBridge::install();
```

## W3C WebDriver 1/2 & Appium 2/3 server and client

Launch a standards-compliant W3C WebDriver + Appium 2/3 HTTP/1.1 server from the CLI:

```sh
cargo run -p ferroui-automation --no-default-features --features cli --bin ferroui-auto -- serve --port 4723
```

Connect from Rust (`AppiumDriver`), Python (`appium-python-client`), Node.js (`webdriverio`), Java, C#, or Appium Inspector:

```rust
use ferroui_automation::appium::*;
use std::time::Duration;

let server = AppiumServer::start(0)?;
let caps = Capabilities::new()
    .platform_name("macOS")
    .automation_name("FerroUI")
    .app("target/debug/my-app");

let driver = AppiumDriver::connect(&server.base_url(), caps)?;
driver.implicitly_wait(Duration::from_secs(5))?;
driver.get("ferroui://page/Buttons")?;

// Enriched Appium Inspector XML Page Source (GET /session/:id/source)
let xml = driver.page_source()?;
assert!(xml.contains("<AppiumAUT>"));

// All 13 W3C & Appium locator strategies
let btn = driver.find_element(By::xpath("//Button[@id='DemoButton']"))?;
let _via_uia = driver.find_element(By::android_uiautomator(r#"new UiSelector().resourceId("DemoButton")"#))?;
let _via_ios = driver.find_element(By::ios_predicate("type == 'XCUIElementTypeButton' AND name == 'DemoButton'"))?;
let _via_chain = driver.find_element(By::ios_class_chain("**/XCUIElementTypeButton[`name == 'DemoButton'`][1]"))?;

btn.click()?;
let status = driver.find_element(By::accessibility_id("ClickStatus"))?;
assert!(status.text()?.contains("1"));

// W3C §15 Actions API: mouse, multi-touch, pen/stylus (pressure/tilt/twist), wheel, keyboard
let rect = btn.rect()?;
let chains = ActionChains::new()
    .move_to_location(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5)
    .click()
    .add_sequence(
        PointerInput::pen("stylus")
            .move_pen(120.0, 200.0, 0, Origin::Viewport, 0.75, 14.0, -8.0, 25.0)
            .down_pen(0, 0.75, 14.0, -8.0, 25.0)
            .move_pen(280.0, 260.0, 60, Origin::Viewport, 0.85, 16.0, -6.0, 30.0)
            .up(0)
            .build(),
    );
driver.perform_action_chains(chains)?;
driver.release_actions()?; // W3C §15.7 LIFO release of all held keys, buttons, touches & pen

// W3C §14 Cookies, screen recording (APNG), clipboard, and 45 mobile:*/ferroui:* extensions
driver.add_cookie(Cookie::new("session", "ok"))?;
assert_eq!(driver.cookie("session")?.value, "ok");
let _battery = driver.execute_script("mobile: batteryInfo", vec![])?;
let _audit = driver.execute_script("ferroui: visualAudit", vec![])?;
driver.quit()?;
```

### Standards coverage highlights

- **All 28/28 W3C WebDriver §6.6 error codes** with exact `{400, 404, 405, 500}` HTTP status mapping, canonical §6.2 `405 unknown method` vs `404 unknown command` route classification, and real detached-visual `stale element reference` detection.
- **Full HTTP/1.1 & Appium Inspector interop:** CORS headers, `OPTIONS` 204 preflight, `Transfer-Encoding: chunked`, 32 MiB HTTP body safety cap (`MAX_HTTP_BODY_BYTES`), strict §7.2 `alwaysMatch`/`firstMatch` conflict detection, strict §9.2 timeout validation (`[0, 2^53 - 1]`), §14 Cookie CRUD, §12.3 Shadow DOM endpoints, and enriched XML Page Source attributes honoring `appium:settings["snapshotMaxDepth"]`.
- **All 13 locator strategies:** `id`, `accessibility id`, `name`, `class name`, `tag name`, `css selector`, full 7-axis pure-Rust `xpath`, `link text`, `partial link text`, `-android uiautomator`, `-ios predicate string`, `-ios class chain`, and `-ferroui selector`.
- **All 45 `mobile:*` & `ferroui:*` script extensions:** touch/mouse/pinch/drag/swipe/fling/scroll/pen/gamepad gestures, keyboard, screen & battery info, orientation, settings, window switching, native dialog buttons, clipboard, `mobile: viewportScreenshot`, media projection recording, plus `ferroui: invokeAction`, `ferroui: invokePattern`, `ferroui: visualAudit`, and `ferroui: frameStats`.

## Fluent Rust DSL, waits, video recording & `.fauto` scripts

Use `Session` for concise, strongly typed Rust tests with Playwright-grade stability waits, multi-window/popup inspection, live animation checks, visual annotations, and lossless APNG video capture:

```rust
use ferroui_automation::prelude::*;
use std::time::Duration;

let mut session = Session::launch_desktop(LaunchConfig::new("target/debug/my-app"))?;
session.start_video("End-to-End Flow");

session.find(by::id("DemoButton")).wait_stable(Duration::from_secs(3))?.click()?;
session.find(by::id("ClickStatus")).wait_text_contains("1", Duration::from_secs(3))?;
session.touch().pinch(PointF::new(300.0, 300.0), 25.0, 80.0, 8).perform()?;
session.gamepad().dpad_down().a().perform()?;
session.verify_animation_progress(5, Duration::from_millis(120), 6, 200)?;

session.find(by::id("DemoButton")).annotate("Clicked", Rgba::GREEN)?;
session.capture_video_frame("Verified", 400)?;
session.save_video("target/flow.apng", VideoFormat::Apng)?;
```

Portable `.fauto` or JSON test scripts run via `session.run_script(&suite, out_dir)` or `ferroui-auto run <script.fauto>` across every transport (`--connect`, `--launch`, `--browser-site`, `--android`, `--ios`):

```text
suite "Smoke Check"
var target = "Buttons"
step "Navigate and click DemoButton"
  action catalog.navigate {"header":"${target}"}
  wait visible #DemoButton timeout 5000
  annotate #DemoButton "Clicking DemoButton" color=green
  click #DemoButton
  expect exists #ClickStatus
  screenshot "buttons.png"
```

## Six native OS automation drivers (`os` feature)

Every supported platform implements the unified `OsInteraction` trait (mouse, keyboard chords, touch & multi-touch, screen & per-window capture, window geometry/state management, clipboard, native OS modal dialogs, native accessibility tree inspection, appearance, and orientation):

| Platform | Backend | Native OS APIs |
| --- | --- | --- |
| **Desktop macOS** | `os::macos::MacOsBackend` (`macos-cgevent`) | CoreGraphics `CGEventPost`, `CGWindowListCopyWindowInfo`, ApplicationServices `AXUIElement` window/dialog/tree control, `screencapture`, `pbcopy`/`pbpaste` |
| **Desktop Windows** | `os::windows::WindowsOsBackend` (`windows-sendinput`) | Win32 `PER_MONITOR_AWARE_V2` 5-button `SendInput`, `InitializeTouchInjection` + `InjectTouchInput` multi-touch, `EnumWindows`/`SetWindowPos`/`SW_*`, `BitBlt`/`PrintWindow`, `CF_UNICODETEXT` clipboard, `#32770` dialogs |
| **Desktop Linux** | `os::linux::LinuxX11Backend` (`linux-xtest`) | Runtime `dlopen` of `libX11` + `libXtst` (zero build-time X11 link deps; works on X11 & Xvfb), `XGetImage`, EWMH window control, `WM_TRANSIENT_FOR` dialogs, `xclip`/`xsel`/`wl-copy` |
| **Browser WASM** | `os::browser::BrowserCdpOsBackend` (`browser-cdp-input`) | Chrome DevTools Protocol `Input.dispatch*`, 2-finger `touch_pinch`, `Page.captureScreenshot`, `Emulation.*`, `Browser.setWindowBounds`, `Page.handleJavaScriptDialog`, `Accessibility.getFullAXTree` |
| **Mobile Android** | `os::android::AndroidAdbBackend` (`android-adb`) | `adb shell input`/`wm`/`screencap` + `uiautomator dump` XML accessibility tree & `AlertDialog` button bounds parsing and tap |
| **Mobile iOS Simulator** | `os::ios::IosSimctlBackend` (`ios-simctl`) | `xcrun simctl` (`io screenshot`, `ui appearance`, `pbcopy`/`pbpaste`, `launch`/`terminate`) + macOS Quartz/AX `Simulator.app` canvas injection & Option-drag 2-finger pinch |

## Deterministic Lean 4 formal verification

Every standard, protocol state machine, security boundary, transport driver, native OS driver, and visual/reporting engine in `ferroui-automation` is formally verified in Lean 4 (`formal/FerroLean/Src/FerroUIAutomation/`, 10 proof modules, 56 registered theorems, **0 `sorry`**, **0 custom axioms**, replayed by `leanchecker --fresh FerroLean`), anchored to **100% of all 28 production files** via 32 live source contracts (`formal/contracts.json`) and live Rust ↔ Lean 4 differential tests (`src/FerroUI.Automation/lean_formal_tests.rs`):

- **W3C & Appium protocols:** 28/28 error bijection & HTTP status partition, `405` vs `404` route distinction, deleted-absorbing session lifecycle, capability conflict rejection, Cookie CRUD soundness, 32 MiB HTTP body & §9.2 timeout bounds, §15.7 LIFO `DELETE /actions` completeness, 13 locator roundtrips, injection-free XML escaping, and all 45 `mobile:*`/`ferroui:*` extensions.
- **Wire security & drivers:** constant-time XOR bearer-token equality, cycle-free `FlatTreeNode` reconstruction, detached-visual `StaleElementReference` fail-closed proof, static WASM path confinement, `HeadlessDriver` auto-pump completeness, `BrowserAutomationBridge` drop involution, and coordinate/modifier soundness across all 6 native OS drivers.
- **Standards catalog:** `automation_standards_catalog_complete_and_unique` machine-checks all 32 standards & driver conformance requirements and exports deterministic vectors to `formal/conformance_vectors.json`.

```sh
# Run live Rust <-> Lean 4 Oracle differential tests
FERROUI_REQUIRE_LEAN_ORACLE=1 cargo test -p ferroui-automation --features full --lib lean_formal_tests -- --nocapture
```

## ControlCatalog cross-platform integration suite

`tests/FerroUI.IntegrationTests.ControlCatalog` (`catalog_suite`) exercises 16 suites across all 171 ControlCatalog pages (222 cases in headless CI):

```sh
# Fast deterministic headless CI run with video & Golden verification
cargo test -p ferroui-integration-tests-control-catalog --test catalog_suite -- \
  --mode headless --all-pages --video --golden-mode missing --out target/automation-reports/headless
```

## Public APIs and related guides

- [`ferroui-automation`]({{BASE}}/api/ferroui-automation/) — complete crate API reference.
- [`Session`]({{BASE}}/api/ferroui-automation/session/struct-session/), [`Locator`]({{BASE}}/api/ferroui-automation/session/struct-locator/), and [`Expect`]({{BASE}}/api/ferroui-automation/session/struct-expect/) — fluent Rust automation DSL.
- [`AppiumDriver`]({{BASE}}/api/ferroui-automation/appium/client/struct-appiumdriver/), [`WebElement`]({{BASE}}/api/ferroui-automation/appium/client/struct-webelement/), [`By`]({{BASE}}/api/ferroui-automation/appium/enum-by/), and [`ActionChains`]({{BASE}}/api/ferroui-automation/appium/actions/struct-actionchains/) — W3C WebDriver & Appium 2/3 API.
- [`OsInteraction`]({{BASE}}/api/ferroui-automation/os/trait-osinteraction/) and [`OsCapabilities`]({{BASE}}/api/ferroui-automation/os/struct-oscapabilities/) — unified six-platform native OS automation contract.
- [`HeadlessDriver`]({{BASE}}/api/ferroui-automation/headless/struct-headlessdriver/) and [`AutomationDriver`]({{BASE}}/api/ferroui-automation/driver/trait-automationdriver/) — transport drivers.
- [Golden visual testing]({{BASE}}/tools/golden-testing/), [Testing]({{BASE}}/tools/testing/), [Chrome DevTools Protocol (CDP)]({{BASE}}/tools/cdp/), and [MCP inspection]({{BASE}}/tools/mcp/).
- Repository guide: [docs/automation.md](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/automation.md).
