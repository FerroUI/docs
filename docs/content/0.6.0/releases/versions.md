---
title: "Versions and release guarantees"
description: "Choose the right documentation snapshot, align dependencies, and verify a version upgrade."
sidebar:
  order: 1
---

The version picker selects a complete documentation snapshot: guides, API, search, examples, and source links all refer to the same framework revision.

## Stable, preview, and next

**Stable** identifies an official release. **Preview** identifies an explicitly published prerelease. **Next** follows development on the FerroUI main branch and can contain APIs that are not on crates.io yet.

The workspace version alone does not establish publication. The release pipeline promotes a documentation snapshot only after the official release succeeds. The 0.6.0 snapshot is pinned to the commit of the published release. Earlier releases are described in the [release history]({{BASE}}/releases/history/); their documentation snapshots are no longer published, to keep the site within its hosting limit.

## Dependency alignment

FerroUI crates are released together and use exact internal version requirements. Keep all framework dependencies aligned. A facade feature does not necessarily make the same individual crate name available to build-generated Rust code.

## Corrections

A documentation correction can improve prose or examples for an existing release, but it keeps the same framework source identity. Build provenance records the framework commit, documentation revision, compiler configuration, and API digest.

## Moving between versions

The picker retains the current page when the destination contains it. If a page is unavailable, the version landing page explains the missing destination rather than redirecting silently to another version's API.

Consult the release notes and migration guidance before changing minor versions. Current compatibility guarantees are stated by the framework's release policy; do not infer compatibility from a similar-looking signature alone.

## Example: migrate a search screen to 0.6

1. Select the 0.6.0 documentation snapshot.
2. Align every direct FerroUI dependency to `=0.6.0`. If a browser host depends on `ferroui-browser` with default features off, enable its `skia` or `vello` feature.
3. Rebuild, and fix what the compiler reports. Converters such as `StringFormatConverter` are now made with `::new()` or `::default()`, panicking members such as `StyleInclude::loaded` are replaced by their `try_` forms, and a property value type of your own implements `StyledValue`.
4. Open the screen and check its styles: setters of a control theme no longer reach the elements of its template, so a theme that relied on that needs a nested `^ /template/` style.
5. Type a query, clear it, select a result, and leave the screen while a search is running, using both keyboard and pointer. If the screen has a password field, check that copy and cut are refused while it is masked.

Check [what's new in 0.6]({{BASE}}/releases/whats-new/) for the full migration table and new features, and [release guarantees]({{BASE}}/releases/policy/) for what remains compatible within a minor series.
