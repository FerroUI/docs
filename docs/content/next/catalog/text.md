---
title: "Text controls and rich text"
description: "Show and edit text: TextBlock with inlines, SelectableTextBlock, TextBox and its variants, PasswordBox, and rich text with RichTextBlock and RichEditBox."
---

FerroUI has a control for each kind of text: labels and paragraphs, single- and multi-line input, masked and numeric input, rich formatted documents, and source code. All of them shape text with the platform's fonts and fallback, support bidirectional text and input methods, and expose their text to screen readers.

## Show text

| Need | Control |
| --- | --- |
| A label or paragraph | [TextBlock]({{BASE}}/controls/reference/textblock/): wrapping, trimming, alignment, line height, decorations, and inlines |
| Text the user can select and copy | [SelectableTextBlock]({{BASE}}/controls/reference/selectabletextblock/) |
| A label with an access key that focuses a target | [Label]({{BASE}}/controls/reference/label/) |
| Formatted paragraphs, possibly flowing into columns | [RichTextBlock]({{BASE}}/controls/reference/richtextblock/) with [RichTextBlockOverflow]({{BASE}}/controls/reference/richtextblockoverflow/) |

`TextBlock` takes inlines for mixed formatting in one paragraph:

```xml
<TextBlock xmlns="https://github.com/ferroui" TextWrapping="Wrap">
  <Run Text="Saved " /><Bold>3 files</Bold><Run Text=" to " /><Italic>Documents</Italic>
</TextBlock>
```

## Edit text

| Need | Control |
| --- | --- |
| One line or many lines of plain text | [TextBox]({{BASE}}/controls/reference/textbox/) (`AcceptsReturn` for several lines, `PlaceholderText`, `MaxLength`) |
| Input that follows a mask, such as a phone number | [MaskedTextBox]({{BASE}}/controls/reference/maskedtextbox/) |
| A number with validation, spin buttons, and expressions | [NumberBox]({{BASE}}/controls/reference/numberbox/) or [NumericUpDown]({{BASE}}/controls/reference/numericupdown/) |
| Suggestions while typing | [AutoCompleteBox]({{BASE}}/controls/reference/autocompletebox/) (the control filters) or [AutoSuggestBox]({{BASE}}/controls/reference/autosuggestbox/) (the application filters) |
| A password | [PasswordBox]({{BASE}}/controls/reference/passwordbox/) from `ferroui-controls-password-box`, or a `TextBox` with `PasswordChar` |
| A formatted document | [RichEditBox]({{BASE}}/controls/reference/richeditbox/) |
| Source code | [TextEditor]({{BASE}}/controls/reference/texteditor/); see [code editor]({{BASE}}/catalog/code-editor/) |

A text box with `PasswordChar` keeps its real text from accessibility clients, input methods, the browser page, the primary selection, and the clipboard: copy and cut do nothing while the text is masked. An unmasked `TextBox` provides the UI Automation text pattern, so a screen reader can read the text at the caret.

## Rich text

`RichTextBlock` shows and `RichEditBox` edits a document of blocks (paragraphs) and inlines (runs, bold, italic, underline, hyperlinks), the document model of WinUI:

```xml
<StackPanel xmlns="https://github.com/ferroui" Spacing="12">
  <RichTextBlock TextWrapping="Wrap" IsTextSelectionEnabled="True">
    <Paragraph><Bold><Run Text="A shared document" /></Bold></Paragraph>
    <Paragraph>
      <Run Text="Start with a thought, add " /><Italic><Run Text="emphasis" /></Italic>
    </Paragraph>
  </RichTextBlock>
  <RichEditBox Header="Project notes" PlaceholderText="Write your notes here" Height="200">
    <Paragraph><Run Text="Edit me" /></Paragraph>
  </RichEditBox>
</StackPanel>
```

From code, `RichEditBox::document()` returns the text object model, `RichEditTextDocument`: `get_text` and `set_text`, ranges (`get_range`), the selection, character and paragraph formatting, undo and redo, and RTF import and export. The editor supports the rich clipboard, input method composition on every platform, and the UI Automation text pattern. `rich_document()` gives the shared document model, which a `RichTextBlock` can show; the ControlCatalog's RichEditBox page keeps a live preview this way. RTF code pages beyond Windows-1252 and Unicode are the `rtf-codepages` feature of `ferroui-controls`.

:::note[New since 0.6.0 · Paragraph lists in `RichEditBox`]
`ParagraphFormat` and `Paragraph` support bulleted and numbered lists (`ListType` / `MarkerType`, `ListStyle` / `MarkerStyle`, `ListStart`, `ListTab`, `ListLevelIndex`, and `ListAlignment` / `MarkerAlignment`). Apply or clear a list in a single undo unit via `set_paragraph_format` or `RichEditBox::apply_paragraph_format`. Consecutive items at the same level number automatically (supporting bullets, Arabic, Latin letters, Roman numerals, circled numbers, CJK, Hebrew, Arabic, Thai, Devanagari, and `UnicodeSequence`), with hanging indents and RTL marker placement. Keyboard editing supports Enter (continue list or exit/outdent on empty item), Backspace at item start (clear marker), and Tab / Shift+Tab (`AcceptsTab`, changing list nesting via `RichTextEditor::change_list_level`).
:::

The template of `RichEditBox` is in the [WinUI theme]({{BASE}}/theming/themes/).

## Fonts and shaping

Text controls take `FontFamily`, `FontSize`, `FontWeight`, `FontStyle`, `FontStretch`, and OpenType `FontFeatures`. Families fall back per character to fonts that have the glyphs, so mixed scripts and emoji render without configuration. See [fonts and web fonts]({{BASE}}/text/fonts/) and [text shaping and rendering]({{BASE}}/text/shaping/). For custom text layout outside controls, see [prepared text]({{BASE}}/text/prepared-text/).

## Public APIs

- [`TextBlock`]({{BASE}}/api/ferroui-controls/struct-textblock/), [`TextBox`]({{BASE}}/api/ferroui-controls/struct-textbox/), [`RichTextBlock`]({{BASE}}/api/ferroui-controls/struct-richtextblock/), [`RichEditBox`]({{BASE}}/api/ferroui-controls/struct-richeditbox/).
- [`PasswordBox`]({{BASE}}/api/ferroui-controls-password-box/struct-passwordbox/).
- The [rich text record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/winui-rich-text.md) describes the document model, the text object model, RTF, and the input method connection.
