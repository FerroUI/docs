---
title: "Chrome DevTools Protocol (CDP) & inspection"
description: "Inspect live native FerroUI windows from Chrome DevTools and automate them with Playwright over CDP using ferroui-devtools and ferroui-inspect."
---

FerroUI can expose its native top-level windows and popups as local **Chrome DevTools Protocol (CDP 1.3)** targets through `ferroui-devtools` and `ferroui-inspect`. It inspects real native FerroUI controls without embedding a browser or JavaScript engine, and works alongside the built-in F12 [Developer tools]({{BASE}}/tools/devtools/) and [MCP server]({{BASE}}/tools/mcp/).

## Quick start with ControlCatalog

Enable the `cdp` feature and opt in at runtime with `FERROUI_CDP_PORT` (pass `0` to pick any free loopback port):

```sh
FERROUI_CDP_PORT=9222 cargo run -p control-catalog-desktop --features cdp
```

Set `FERROUI_CDP_TRACE=1` to log connection diagnostics. The listener binds strictly to `127.0.0.1`, accepts at most 16 concurrent clients, and rejects non-loopback `Host` headers and ordinary web origins—only start it in builds you intend to debug.

## Enable CDP in your own application

Enable the `devtools` feature on `ferroui` (or depend on `ferroui-devtools` with its `server` feature), start `DevToolsServer::start(port)` on the UI thread, and keep the returned handle alive until shutdown:

```rust
let server = ferroui_devtools::DevToolsServer::start(9222)?;
// Desktop lifetimes discover windows and native popups automatically.
// For a custom lifetime, register each top-level explicitly:
server.register(&top_level);
```

Transport threads post JSON-RPC requests onto the UI dispatcher so framework objects, visual tree traversal, hit testing, overlays, and rendering remain strictly on the UI thread. Both CDP and MCP share `ferroui-inspect`, giving them identical weak node IDs and the same 1,024-entry framework log ring buffer.

## Connect Chrome DevTools

1. Open `chrome://inspect/#devices` in Chrome.
2. Click **Configure…**, add `127.0.0.1:9222`, and ensure network target discovery is enabled.
3. Click **inspect** next to your FerroUI window (or fetch `http://127.0.0.1:9222/json/list` and open `devtoolsFrontendUrl`).

Available panels:

- **Elements:** live visual tree with FerroUI control types, names, and interactive element picker/highlighter in the adorner layer.
- **Styles:** effective property values and active value frames (local setters, styles, and themes).
- **Console:** forwarded FerroUI framework logs (`Information` and above).
- **Accessibility:** live automation peer tree.

## Drive native FerroUI apps with Playwright over CDP

Attach Playwright with `chromium.connectOverCDP` and send CDP commands over a `CDPSession` (DOM queries, focus, raw keyboard/pointer input, and native window PNG screenshots):

```js
import { chromium } from 'playwright';

const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const page = browser.contexts()[0].pages()[0];
const cdp = await page.context().newCDPSession(page);

const { root } = await cdp.send('DOM.getDocument', { depth: 1 });
const { nodeId } = await cdp.send('DOM.querySelector', {
  nodeId: root.nodeId,
  selector: '#SearchBox',
});
await cdp.send('DOM.focus', { nodeId });
await cdp.send('Input.insertText', { text: 'Button' });

const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
// Buffer.from(data, 'base64') is a PNG of the native FerroUI window.

await cdp.detach();
await browser.close(); // Disconnects without closing the FerroUI app.
```

Because FerroUI is native Rust rather than a browser DOM, browser-only Playwright helpers (`page.evaluate`, HTML locators, script injection) are intentionally unsupported and fail explicitly.

## Related guides

- [Developer tools]({{BASE}}/tools/devtools/) (in-app F12 inspector)
- [UI automation, Appium & W3C WebDriver]({{BASE}}/tools/automation/) and [Golden visual testing]({{BASE}}/tools/golden-testing/) (`ferroui-automation`)
- [MCP & automation]({{BASE}}/tools/mcp/) (AI agent inspection and control over `ferroui-inspect`)
- [Testing]({{BASE}}/tools/testing/) and [Upstream CDP protocol details](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/devtools-cdp.md)
