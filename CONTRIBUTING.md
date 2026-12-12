# Contributing to FerroUI Documentation

Official documentation for [FerroUI](https://github.com/wieslawsoltes/FerroUI), published from `docs/content/`.

## Keeping optimizations, guides, and templates in sync

Whenever a binary-size, startup, rendering, or compiler/toolchain optimization lands in `wieslawsoltes/FerroUI`, contributors must document it across all three repositories so users and newly scaffolded applications benefit immediately:

1. **`wieslawsoltes/FerroUI`**:
   - Record before/after measurements and engineering details in `docs/binary-size.md` (or the relevant performance guide under `docs/porting/`).
   - Update `CONTRIBUTING.md` and `docs/apps.md` whenever new build flags, profiles, cfgs, or contributor rules are introduced.
2. **`FerroUI/docs` (this repository)**:
   - Update `docs/content/next/performance/size.md`, `docs/content/next/performance/build-profiles.md`, and `docs/content/next/performance/measure.md` (and `docs/content/next/interop/` for C ABI / language binding guides, plus the active release directory when the technique applies to the published release as well).
   - Include exact reproducible commands, measured before/after numbers, platform scope, and any compatibility trade-offs.
3. **`FerroUI/templates`**:
   - Update template manifests (`Cargo.toml`), build profiles/flags, `README.md`, and `CONTRIBUTING.md` so generated projects adopt the recommended shipping configuration and documentation automatically.

## Local checks

- Do not include the upstream framework name or emoji in documentation prose.
- Verify internal links use `{{BASE}}/...` and GitHub links use `{{COMMIT}}`.
