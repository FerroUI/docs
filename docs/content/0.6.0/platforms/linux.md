---
title: "Linux: X11, Wayland, and the framebuffer"
description: "Run a FerroUI application on Linux under X11 or Wayland, or full screen on a framebuffer or KMS output, with the desktop services of freedesktop."
---

FerroUI runs on Linux in three ways: as windows of an X11 session, as toplevels of a Wayland compositor, or as one full-screen view on a framebuffer or KMS output without a display server. The application code is the same; the entry point selects the platform.

## Build requirements

Install the development packages of fontconfig and FreeType and a C++ compiler. The system libraries the platforms use (Xlib, GTK, GLib, EGL, Vulkan, `libwayland-client`, `libxkbcommon`, `libinput`, `libdrm`, `libgbm`) are opened at run time, not linked, so one executable runs on systems where some of them are absent.

## X11

`use_platform_detect` chooses X11 on Linux. It supports windows, input, input methods (XIM, IBus, and Fcitx), the clipboard, drag and drop, desktop portals, GTK file dialogs, menus and tray icons over D-Bus, session management, the native control host, and accessibility over AT-SPI. Rendering uses GLX, EGL, or Vulkan, or software.

The D-Bus services (input methods, portals, menus, tray icons, AT-SPI) are in `ferroui-freedesktop`, which the X11 and Wayland platforms share.

## Wayland

The Wayland platform, `ferroui-wayland`, is opt-in, as platform detection chooses X11. Select it explicitly, or prefer it when a compositor is reachable and keep X11 as the fallback:

```rust
use ferroui_desktop::AppBuilderDesktopExtensions;
use ferroui_wayland::FerroWaylandPlatformExtensions;

let builder = AppBuilder::configure::<App>()
    .use_platform_detect()
    .use_wayland_with_fallback();
```

It supports toplevels with server-side or drawn decorations, popups, pointer, keyboard, touch, and text input, the clipboard, drag and drop, and fractional scaling, and renders through EGL, a dmabuf swap chain, or shared memory. Options are a `WaylandPlatformOptions` registered with the builder.

## Framebuffer and KMS

`ferroui-linuxframebuffer` shows one full-screen top-level without a display server, for kiosks and embedded devices:

- `start_linux_fb_dev` draws in software to a framebuffer device such as `/dev/fb0`;
- `start_linux_drm` draws with OpenGL through EGL on GBM to a KMS output: the first connected connector of a card in its preferred mode;
- input comes from `libinput` or directly from the kernel's event devices.

The application gives the platform its main view instead of a window. The ControlCatalog runs this way with `--fbdev` or `--drm`.

## Try it

```sh
cargo run -p control-catalog-desktop             # X11, or Wayland when a compositor is reachable
FERROUI_CATALOG_WAYLAND=0 cargo run -p control-catalog-desktop   # keep X11
cargo run -p control-catalog-desktop -- --drm    # a KMS output, from a text console
```

The platform records have the details and verification of each: [X11](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/x11-platform.md) with [AT-SPI](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/atspi.md), [Wayland](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/wayland-platform.md), and [the framebuffer](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/linux-framebuffer-platform.md).

## Public APIs

- [`ferroui-x11`]({{BASE}}/api/ferroui-x11/), [`ferroui-wayland`]({{BASE}}/api/ferroui-wayland/), and [`ferroui-linuxframebuffer`]({{BASE}}/api/ferroui-linuxframebuffer/).
- [Desktop applications]({{BASE}}/platforms/desktop/).
