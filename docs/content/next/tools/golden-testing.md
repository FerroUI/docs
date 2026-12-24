---
title: "Golden visual regression testing"
description: "Catch pixel, layout, theme, and rendering regressions deterministically with ferroui-automation's perceptual YIQ diff engine, anti-aliasing filter, SSIM, selector masking, SHA-256 baseline manifests, and interactive 4-mode HTML Review Workbench."
---

The `golden` feature of `ferroui-automation` provides a standalone, zero-UI-dependency **Golden visual regression testing engine** and `ferroui-auto golden` CLI workflow for protecting UI rendering across platforms, themes, and DPI scales.

## Perceptual comparison pipeline

Naive byte-for-byte PNG comparisons break on harmless subpixel font rasterization and GPU driver rounding. `compare_images` combines four industry-standard techniques in pure Rust:

1. **Perceptual YIQ color distance (Kotsarenko & Ramos, 2010):** compares pixels in luminance-weighted YIQ space rather than raw RGB so visually imperceptible rounding does not create false positives while subtle contrast shifts are caught.
2. **Anti-aliasing edge detector (Vysniauskas, 2009):** identifies 1-pixel anti-aliased edge gradients along glyph and vector borders and excludes them (highlighting ignored AA pixels in amber on diff images) when `ignore_antialiasing(true)` is enabled.
3. **8×8 block Structural Similarity Index (SSIM):** measures structural fidelity across luminance, contrast, and structure windows alongside raw pixel mismatch ratio.
4. **Selector-driven & rectangular region masking:** automatically masks dynamic widgets (clocks, cursors, animated indicators, search boxes) via live control selectors or explicit `MaskRegion` bounds, rendering cyan `MASK: <label>` borders on generated diff artifacts.

Size mismatches always fail closed (`size_mismatch = true`), and the comparison metric and pass/fail monotonicity properties are formally proven in Lean 4 (`FerroLean.Src.FerroUIAutomation.GoldenAnnotationVideoReport`).

## Running Golden checks in Rust tests

Use `GoldenSuite` standalone against any `ImageBuffer` or directly through `Session`:

```rust
use ferroui_automation::prelude::*;

let mut goldens = GoldenSuite::new(
    "tests/goldens",
    "target/automation-reports/golden",
    "desktop-macos-arm64",
    GoldenMode::from_env(), // reads FERROUI_UPDATE_GOLDENS=verify|missing|all|record
);

let opts = GoldenOptions::default()
    .color_threshold(0.10)      // YIQ perceptual color threshold
    .max_mismatch_ratio(0.002)  // 0.2% maximum unmasked differing pixels
    .min_ssim(0.985)            // 8x8 block SSIM floor
    .ignore_antialiasing(true)  // exclude subpixel AA edges
    .theme("light");

// Full-window capture with automatic selector-driven masking for dynamic controls
session.assert_golden(&mut goldens, "home_light", opts.clone(), &[by::id("SearchBox")])?;

// Single-element cropped golden
session.assert_element_golden(&mut goldens, by::id("DemoButton"), "demo_button", opts)?;

let report = goldens.finish()?;
assert_eq!(report.failed_count(), 0);
```

### Baseline lifecycle modes (`FERROUI_UPDATE_GOLDENS`)

| Mode | Environment value | Behavior |
| --- | --- | --- |
| `GoldenMode::Verify` | `verify` *(default)* | Fails on visual diff or missing baseline; strict CI verification mode |
| `GoldenMode::UpdateMissing` | `missing` | Creates missing baselines and updates `manifest.json`, while strictly verifying existing ones |
| `GoldenMode::UpdateAll` | `all` | Overwrites all baselines with fresh captures and updates SHA-256 checksums |
| `GoldenMode::RecordOnly` | `record` | Saves captures and artifacts without failing the run |

## Artifacts & interactive 4-mode Review Workbench

Calling `goldens.finish()` writes a complete, self-contained CI review bundle:

- `golden_results.json` — machine-readable per-case metrics (dimensions, diff pixels, ignored AA pixels, masked pixels, mismatch ratio, SSIM, SHA-256 hashes).
- `golden_junit.xml` — standard JUnit XML consumed directly by GitHub Actions and CI test reporters.
- `golden_summary.md` — Markdown status table ready to append to `$GITHUB_STEP_SUMMARY`.
- `golden_artifacts/<name>/{expected,actual,diff,side_by_side}.png` — 3-panel Expected / Actual / YIQ+AA Diff images with visual mask outlines.
- `golden_report.html` — standalone **interactive 4-mode HTML Review Workbench** (no external assets required) supporting:
  - **Side-by-Side** inspection
  - **Wipe Slider** comparison
  - **Onion-Skin** opacity overlay
  - **Blink** toggle comparison
- `<baselines>/manifest.json` — FIPS 180-4 SHA-256 integrity manifest guarding every committed baseline PNG against corruption or stale edits.

## CLI workflow (`ferroui-auto golden`)

Build or install the `ferroui-auto` binary (`--features cli`) to manage golden baselines locally and in CI:

```sh
# Compare two PNGs directly with YIQ + AA + SSIM and optional mask rectangles
ferroui-auto golden compare expected.png actual.png \
  --diff diff.png --sbs sbs.png \
  --threshold 0.002 --color-threshold 0.10 --min-ssim 0.985 --mask 0,0,120,32

# Approve failed or newly captured actuals from a CI run into your baseline directory
ferroui-auto golden approve \
  --results target/automation-reports/golden/golden_results.json \
  --baselines tests/goldens --filter buttons

# Rebuild the interactive 4-mode HTML Review Workbench from golden_results.json
ferroui-auto golden report \
  --results golden_results.json --out golden_report.html

# Emit GitHub Actions step-summary Markdown to stdout
ferroui-auto golden summary --results golden_results.json >> "$GITHUB_STEP_SUMMARY"

# Detect (or with --apply remove) orphaned baseline PNGs no longer referenced by any test
ferroui-auto golden prune --results golden_results.json --baselines tests/goldens --apply

# Verify every baseline listed in manifest.json exists and matches its SHA-256 digest (CI gate)
ferroui-auto golden check-manifest --baselines tests/goldens
```

## Public APIs and related guides

- [`GoldenSuite`]({{BASE}}/api/ferroui-automation/golden/struct-goldensuite/), [`GoldenOptions`]({{BASE}}/api/ferroui-automation/golden/struct-goldenoptions/), [`GoldenComparison`]({{BASE}}/api/ferroui-automation/golden/struct-goldencomparison/), [`GoldenReport`]({{BASE}}/api/ferroui-automation/golden/struct-goldenreport/), [`GoldenMode`]({{BASE}}/api/ferroui-automation/golden/enum-goldenmode/), and [`MaskRegion`]({{BASE}}/api/ferroui-automation/golden/struct-maskregion/) — Golden visual testing API.
- [`compare_images`]({{BASE}}/api/ferroui-automation/golden/function-compare_images/) — standalone RGBA8 YIQ/AA/SSIM comparator.
- [UI automation, Appium & W3C WebDriver]({{BASE}}/tools/automation/) — driving apps and capturing golden assertions across all six platforms.
- [Testing]({{BASE}}/tools/testing/) — choosing the right testing layer across models, controls, rendering, and full apps.
