---
title: "Ribbon"
description: "FerroRibbon: a ribbon with adaptive layout, command controls, Quick Access, KeyTips, backstage, search, customization, and persistence, built from the FerroUI repository."
---

FerroRibbon is a ribbon control library for FerroUI: tabs of grouped commands that adapt their layout to the window width, a Quick Access Toolbar, KeyTips, a backstage, command search, user customization, and persistence of the ribbon's state. It is usable from Rust and from XAML.

:::note[Built from the repository]
FerroRibbon is in the FerroUI repository under `components/FerroRibbon`, a Cargo workspace of its own, and is not published to crates.io. Depend on it by path or Git revision. Nothing in the FerroUI workspace depends on it, so an application links none of it unless it adds `ferroribbon`.
:::

## The parts

| Crate | Contents |
| --- | --- |
| `ferroribbon-core` (`src/FerroRibbon.Core`) | Models, commands, adaptive layout, KeyTips, search, and state; no controls |
| `ferroribbon` (`src/FerroRibbon`) | The controls, their themes, and their markup metadata |
| `ferroribbon-platform` (`src/FerroRibbon.Platform`) | Collation and number formatting from the platform: ICU, Windows, and the browser's `Intl` |

## A ribbon in XAML

Call `ferroribbon::register_types()` at start-up, then describe tabs, groups, and commands:

```xml
<Ribbon xmlns="https://github.com/ferroui" x:Name="Ribbon"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Ribbon.QuickAccessToolBar>
    <RibbonQuickAccessToolBar>
      <RibbonButton Id="qat.save" Label="Save" Shortcut="Ctrl+S" />
    </RibbonQuickAccessToolBar>
  </Ribbon.QuickAccessToolBar>
  <RibbonTab Header="Home" Id="home" KeyTip="H">
    <RibbonGroup Header="Clipboard" Id="clipboard">
      <RibbonSplitButton Id="paste" Label="Paste" SizeDefinition="Large" Shortcut="Ctrl+V" KeyTip="V" />
      <RibbonButton Id="copy" Label="Copy" Shortcut="Ctrl+C" />
    </RibbonGroup>
  </RibbonTab>
</Ribbon>
```

Each command has a stable `Id`, which customization, search, and persistence refer to. `ReductionOrder` on a group sets the order in which groups give up space as the window narrows. `RibbonTitleBar` shows the document's title with start and end content and is connected to its ribbon, and `RibbonBackstage` holds the backstage pages (`RibbonBackstageItem`).

## Features

`ferroribbon` has optional features:

- `http-images` loads icons named by `http(s)` URIs on native targets, linking an HTTP client and TLS; the browser uses its own `fetch` and does not need it.
- `browser-icu` uses the Emscripten ICU port with a subset of its data in the browser instead of the browser's `Intl`. New since 0.6.0: by default the browser build collates, searches, and formats numbers with the browser's `Intl` and carries no ICU data.
- `svg-icons` loads `.svg` icons with usvg. Icons of the icon font, `PathGeometry`, and bitmaps need nothing. New since 0.6.0: without this feature, an application links neither usvg nor its text shaping and font tables.

## Run the gallery

From `components/FerroRibbon`:

```sh
cargo run -p ferroribbon-sample              # the gallery
cargo run -p ferroribbon-sample -- --word    # one page: --excel, --powerpoint, --tools, --cad, --settings
cargo test                                   # the libraries and their consumers
```

The gallery has Word, Excel, PowerPoint, Tools, CAD, and Settings pages, and runs in the browser as well (`samples/FerroRibbon.Browser`). On Linux, `ferroribbon-platform` needs the ICU development package and `pkg-config`.

See the [README of FerroRibbon](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/components/FerroRibbon/README.md).
