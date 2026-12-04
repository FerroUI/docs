---
title: "Code editor"
description: "Add TextEditor, a code editor with TextMate highlighting for 51 languages, 21 themes, folding, completion, snippets, and search."
---

`ferroui-edit` provides `TextEditor`, a code editor control built on a persistent document model (`ferroui-edit-core`) with syntax highlighting by TextMate grammars (`ferroui-textmate`). It has undo, search and replace, folding, completion, signature help, snippets with linked fields, indentation strategies, virtual space, and automation support for screen readers. `ferroui-textmate-grammars` bundles 51 language packages and 21 themes, with their licenses.

## Place an editor

Call `ferroui_edit::register_types()` at start-up, before markup that names `TextEditor` loads:

```xml
<Border xmlns="https://github.com/ferroui" BorderThickness="1" BorderBrush="#808080" CornerRadius="4">
  <TextEditor ShowLineNumbers="True" FontSize="15" Watermark="Enter code" />
</Border>
```

## Give it a document and a grammar

```rust
use ferroui_base::Ref;
use ferroui_edit::core::document::TextDocument;
use ferroui_edit::TextEditor;
use ferroui_textmate::{BundledCatalog, ThemeName};

fn show_rust(editor: &Ref<TextEditor>, source: &str) -> Result<(), String> {
    let catalog = BundledCatalog::new().map_err(|e| e.to_string())?;
    let registry = catalog.registry().map_err(|e| e.to_string())?;
    let language = catalog.language_by_id("rust").ok_or("no Rust package")?;
    let scope = language.scope_name.as_deref().ok_or("no grammar")?;
    let grammar = registry.load_grammar(scope).map_err(|e| e.to_string())?;
    let theme = catalog.theme(ThemeName::DarkPlus).map_err(|e| e.to_string())?;
    editor.set_document(TextDocument::from_text(source));
    editor.install_textmate(grammar, theme);
    editor.install_language_folding();
    Ok(())
}
```

- `TextDocument` is the text: a UTF-16 document with persistent snapshots of its versions and its own undo history.
- `BundledCatalog` lists the bundled languages and themes; `language_by_id` finds a package by its identifier and `theme` loads a theme by name.
- `install_textmate` highlights with the grammar and theme, tokenizing incrementally as the text changes.
- `install_language_folding` installs the folding of the document's language.

## Completion, snippets, and services

The editor exposes services for language features: completion with signature help, snippets with tab stops and linked fields, folding strategies, and indentation strategies, which an application connects to its own language logic. What the editor needs from the platform (text ranges for VoiceOver, input method commit tags on macOS, the browser's custom clipboard formats) is linked only into applications that use it.

## Try it

`cargo run -p editor-demo` runs the [EditorDemo sample](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/EditorDemo), which switches languages and themes and shows completion, snippets, and folding. The design records are [the editor source map](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/editor-source-map.md) and [the TextMate engine](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/textmate-engine.md).

## Public APIs

- [TextEditor]({{BASE}}/controls/reference/texteditor/) — control reference, registered properties, and events.
- [`TextEditor`]({{BASE}}/api/ferroui-edit/struct-texteditor/) and the [crate index]({{BASE}}/api/ferroui-edit/).
- [`TextDocument`]({{BASE}}/api/ferroui-edit-core/document/struct-textdocument/).
- [`BundledCatalog`]({{BASE}}/api/ferroui-textmate/struct-bundledcatalog/) and [`ferroui-textmate-grammars`]({{BASE}}/api/ferroui-textmate-grammars/).
