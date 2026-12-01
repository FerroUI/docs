---
title: "Release history"
description: "Every stable FerroUI release, newest first, with a summary and a detailed article for each."
---

FerroUI releases are published to crates.io as one set: every crate of a release has the same version and depends on the others at exactly that version. Each article below covers the major features of a release with examples written for its API, the measured performance and size work, migration notes, and known limitations.

| Version | Released | Article |
| --- | --- | --- |
| 0.6.0 | 2026-12-01 | [What's new in 0.6]({{BASE}}/releases/whats-new/) |
| 0.5.0 | 2026-11-14 | [What's new in 0.5]({{BASE}}/releases/whats-new/0-5/) |
| 0.4.0 | 2026-10-31 | [What's new in 0.4]({{BASE}}/releases/whats-new/0-4/) |
| 0.3.0 | 2026-10-19 | [What's new in 0.3]({{BASE}}/releases/whats-new/0-3/) |
| 0.2.0 | 2026-10-18 | [What's new in 0.2]({{BASE}}/releases/whats-new/0-2/) |
| 0.1.0 | 2026-10-17 | [What's new in 0.1]({{BASE}}/releases/whats-new/0-1/) |

## 0.6.0

The largest release so far, with 138 crates on crates.io. It adds a code editor with TextMate grammars, typed forms of the declarative API (selectors, grid lengths, paths, bindings, routes, resource keys, and control themes as Rust values), Vello without Skia on the desktop and in the browser, interactive 3D, high contrast on Windows and macOS, web fonts, 30 more WinUI Gallery pages with `SwipeControl` and `Pivot`, and theme trimming for applications without markup. A first start paints its first frame in 137 ms where it took 814 ms, and it fixes a security issue in masked text boxes. [Read the article]({{BASE}}/releases/whats-new/).

## 0.5.0

Compiled bindings became the default, with compiled `{x:Bind}` shared by FerroUI XAML and WinUI XAML. The release added custom effects and page transitions, portable video, camera, and QR crates, WPF-style 3D scenes, idiomatic Rust signatures under the .NET-named API, two experimental native renderers, and new charts and WinUI controls. Trimmed type tables and abort on panic took hello world's `dist` build from 50.78 MB to 35.71 MB, and theme trimming became the default. [Read the article]({{BASE}}/releases/whats-new/0-5/).

## 0.4.0

The declarative Rust UI arrived: builders, `rsx!`, signals, and React-style components with hooks, interoperating with XAML in both directions. The release also brought developer tools, native WinUI controls and WinUI XAML loading, visual states, WinUI composition with materials and shadows, rich text, charts, behaviors, `ItemsRepeater`, and localization. [Read the article]({{BASE}}/releases/whats-new/0-4/).

## 0.3.0

Reactive programming for MVVM applications: ports of Rx, DynamicData, and ReactiveUI, with reactive view models and commands, observable collection pipelines, view location and routing, and testing with virtual time. [Read the article]({{BASE}}/releases/whats-new/0-3/).

## 0.2.0

TreeDataGrid, a virtualizing control for flat and hierarchical data with sorting, filtering, editing, and selection, as fast as or faster than the reference implementation in all 71 of its benchmarks. Work for it also made the visual tree faster for every control. [Read the article]({{BASE}}/releases/whats-new/0-2/).

## 0.1.0

The first stable release: a cross-platform UI framework for Rust with a styled property system, data binding, XAML compiled to Rust, the Fluent, Simple, and WinUI 3 themes, and support for desktop, mobile, and browser platforms. [Read the article]({{BASE}}/releases/whats-new/0-1/).

For what each release promises to keep compatible, see [release guarantees]({{BASE}}/releases/policy/); to move between versions, see [versions and migration]({{BASE}}/releases/versions/).
