---
title: "Build accessible interfaces"
description: "Label inputs, preserve keyboard and focus behavior, and verify an accessible user journey."
sidebar:
  order: 3
---

Accessibility includes understandable labels, predictable keyboard operation, visible focus, semantic roles, and a usable reading order. It must be considered while choosing controls and structuring views.


## Give a field a persistent label

A placeholder disappears as soon as the user enters text. Use a visible label and an explicit label relationship:

```xml
<StackPanel xmlns="https://github.com/ferroui"
            xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Spacing="8">
  <TextBlock x:Name="NameLabel" Text="Display name" />
  <TextBox AutomationProperties.LabeledBy="{Binding #NameLabel}"
           PlaceholderText="For example, Ada" />
  <Button Content="Save profile" />
</StackPanel>
```

In declarative Rust, attached properties are written with their owner's name, so the accessible name of the field is `AutomationProperties.name` in `rsx!` (`.automation_properties_name(..)` with the builders):

```rust
use ferroui_view::prelude::*;

let field = rsx! {
    StackPanel { spacing: 8.0,
        TextBlock { text: "Display name" }
        TextBox { AutomationProperties.name: "Display name", placeholder_text: "For example, Ada" }
        Button { "Save profile" }
    }
};
```

Tab to the input and check that the platform's screen reader announces “Display name.” The save action should be understandable out of context. For an icon-only action, set `AutomationProperties.Name` to the action, such as “Open settings,” rather than the icon's shape.

## Use the control's behavior

A Button already has activation and focus behavior. Replacing it with a clickable border makes the application responsible for rebuilding those semantics. Prefer the built-in control and customize its template carefully.

Give inputs meaningful labels and actions specific names. Icon-only buttons need an accessible name that explains the action. Do not rely solely on color to communicate selection, validation, or progress.

## Keyboard and focus

Walk through every task using only the keyboard. Check tab order, arrow navigation in selection controls, Enter and Escape behavior, and whether focus remains visible. After closing a dialog or popup, restore focus to a sensible location.

## Check high contrast

Windows high contrast themes and the macOS "Increase contrast" setting are reported to the application with the system colours of the active scheme (`PlatformColorValues::system_colors`). The WinUI theme follows them while its `UseSystemHighContrast` property is on, the default: it switches to its high contrast variant and takes its `SystemColor*Color` resources from the system. A theme of your own can name the variant to use with `ThemeVariant::set_high_contrast_variant`.

Turn high contrast on and walk through your main screens. Literal colours do not follow the system palette, so a brush written as `#1E293B` can disappear against a contrast theme's background; use theme resources for ordinary controls. In tests, `DefaultPlatformSettings::set_color_values` simulates the setting.

## Keep masked text private

A `TextBox` with a `PasswordChar` keeps its real text from accessibility clients, input methods, the browser DOM, the primary selection, and the clipboard: copy and cut do nothing while the text is masked, and it exposes neither the value nor the text pattern. Releases before 0.6.0 did not; see advisory [GHSA-grfr-rvxp-m75w](https://github.com/wieslawsoltes/FerroUI/security/advisories/GHSA-grfr-rvxp-m75w). An unmasked `TextBox` provides the UI Automation text pattern, so screen readers can read the text at the caret.

## Layout and text

Allow text to grow and wrap. Test with long localized strings and increased display scaling. Avoid fixed-height containers that clip input text, error messages, or focus outlines.

## Platform verification

FerroUI provides platform accessibility integrations, but actual support and verification vary by backend and platform. Use the relevant screen reader and operating system on your supported targets. Browser canvas rendering alone does not establish accessible semantics; verify the browser accessibility bridge and real assistive-technology behavior.

Automated checks on this documentation site cover its HTML navigation and editor. Application accessibility requires tests against the FerroUI control tree and platform automation peers as well.

## Walk through one complete task

For a profile form, use only the keyboard to reach the name, edit it, submit, correct an error, and submit again. Repeat with a screen reader. Confirm the field's name, error text, focused control, and save result are understandable without seeing color or position.

If a custom template removes the focus indicator, fix the template before shipping. If a browser screen reader sees only a canvas, check that the application's browser accessibility option is enabled and verify the exposed semantics.

## Public APIs and controls

- [`AutomationProperties`]({{BASE}}/api/ferroui-controls/automation/struct-automationproperties/) — names and label relationships.
- [`BrowserAccessibility`]({{BASE}}/api/ferroui-browser/struct-browseraccessibility/) — browser accessibility configuration.
- [TextBox]({{BASE}}/controls/reference/textbox/), [Button]({{BASE}}/controls/reference/button/), and [TextBlock]({{BASE}}/controls/reference/textblock/) — accessible form building blocks.
- [Forms]({{BASE}}/guides/forms/) and [localization]({{BASE}}/ecosystem/localization/).
