---
title: "WinUI controls"
description: "The WinUI 3 controls in FerroUI: what is available, where each control lives, their templates, the WinUI navigation model, WinUI XAML, and the WinUI Gallery."
---

FerroUI includes native ports of the WinUI 3 controls: the controls that WinUI applications use beyond the core control set, with WinUI's names, members, events, templates, and automation peers. They are Rust controls on the same object model as every other control, so they bind, style, and lay out the same way, and they run on every platform, not only on Windows.

## The controls

| Area | Controls |
| --- | --- |
| Input | [NumberBox]({{BASE}}/controls/reference/numberbox/), [AutoSuggestBox]({{BASE}}/controls/reference/autosuggestbox/), [RadioButtons]({{BASE}}/controls/reference/radiobuttons/), [RatingControl]({{BASE}}/controls/reference/ratingcontrol/), [PasswordBox]({{BASE}}/controls/reference/passwordbox/) |
| Status | [InfoBar]({{BASE}}/controls/reference/infobar/), [InfoBadge]({{BASE}}/controls/reference/infobadge/), [ProgressRing]({{BASE}}/controls/reference/progressring/), [TeachingTip]({{BASE}}/controls/reference/teachingtip/) |
| Icons | [SymbolIcon]({{BASE}}/controls/reference/symbolicon/) with the 197 values of `Symbol`, [FontIcon]({{BASE}}/controls/reference/fonticon/), the icon sources (`BitmapIconSource`, `ImageIconSource`), [BitmapIcon]({{BASE}}/controls/reference/bitmapicon/), [ImageIcon]({{BASE}}/controls/reference/imageicon/) |
| Navigation | [NavigationView]({{BASE}}/controls/reference/navigationview/), [Frame]({{BASE}}/controls/reference/frame/) with `FramePage`, [TabView]({{BASE}}/controls/reference/tabview/), [Pivot]({{BASE}}/controls/reference/pivot/), [SelectorBar]({{BASE}}/controls/reference/selectorbar/), [PagerControl]({{BASE}}/controls/reference/pagercontrol/), [TitleBar]({{BASE}}/controls/reference/titlebar/) |
| Collections | [ListView]({{BASE}}/controls/reference/listview/), [GridView]({{BASE}}/controls/reference/gridview/), [ItemsRepeater]({{BASE}}/controls/reference/itemsrepeater/), [ItemsView]({{BASE}}/controls/reference/itemsview/) with [ItemContainer]({{BASE}}/controls/reference/itemcontainer/), [FlipView]({{BASE}}/controls/reference/flipview/) |
| Dialogs and gestures | [ContentDialog]({{BASE}}/controls/reference/contentdialog/), [SwipeControl]({{BASE}}/controls/reference/swipecontrol/), [SplitMenuFlyoutItem]({{BASE}}/controls/reference/splitmenuflyoutitem/) |
| People and text | [PersonPicture]({{BASE}}/controls/reference/personpicture/), [RichEditBox]({{BASE}}/controls/reference/richeditbox/), [RichTextBlock]({{BASE}}/controls/reference/richtextblock/) |
| Windows | [SystemBackdropElement]({{BASE}}/controls/reference/systembackdropelement/) |
| Libraries | [Inking]({{BASE}}/catalog/inking/) (`InkCanvas`, `InkToolbar`), [ItemsRepeater]({{BASE}}/catalog/repeater/) layouts |

Most of them are in `ferroui-controls` and the default XML namespace. A few are crates of their own, so an application links them only when it uses them: `ferroui-controls-flip-view`, `ferroui-controls-items-view`, `ferroui-controls-teaching-tip`, `ferroui-controls-password-box`, `ferroui-controls-split-menu`, and `ferroui-controls-icons`. Call a crate's `register_types()` before markup that names its controls loads. Repeater and inking are the library crates `ferroui-controls-repeater` and `ferroui-controls-inking`.

```xml
<StackPanel xmlns="https://github.com/ferroui" Spacing="12" Width="360">
  <InfoBar IsOpen="True" Severity="Success" Title="Saved" Message="Your changes were saved." />
  <NumberBox Header="Quantity" Value="1" SpinButtonPlacementMode="Inline" />
  <RatingControl Value="3" />
</StackPanel>
```

`Pivot` shows one item at a time under a row of headers:

```xml
<Pivot xmlns="https://github.com/ferroui" Title="EMAIL" Height="260">
  <PivotItem Header="All"><TextBlock Text="Every message" /></PivotItem>
  <PivotItem Header="Unread"><TextBlock Text="Unread messages" /></PivotItem>
  <PivotItem Header="Flagged"><TextBlock Text="Flagged messages" /></PivotItem>
</Pivot>
```

## Templates and themes

The templates of the WinUI controls are WinUI's own templates and theme resources, converted to FerroUI XAML in the [WinUI theme]({{BASE}}/theming/themes/). Use `WinUITheme` in an application that uses these controls. Some of them, such as `SwipeControl`, are also styled by the macOS and Material themes. Visual states, storyboards, and `VisualTransition`s run as WinUI defines them. On `main`, `DataTemplateSelector` (`ItemTemplateSelector`, `ContentTemplateSelector`, `MenuItemTemplateSelector`) and `RichEditBox` paragraph lists (`ListType`, `MarkerType`, list keyboard shortcuts) are also implemented alongside the WinUI Gallery's `ToggleSplitButton` and `CustomXamlConditionals` pages.

## Two navigation models

FerroUI has two navigation models, and both are complete:

| | Pages | WinUI frame |
| --- | --- | --- |
| Types | `ContentPage`, `NavigationPage`, `DrawerPage`, `TabbedPage`, `CarouselPage` | `Frame`, `FramePage`, `NavigationView` |
| What is navigated | Page instances: `push_async(page)` | Page types with a parameter: `navigate(type, parameter)` |
| Timing | Asynchronous; `NavigatingFrom` handlers may defer | Synchronous; `Navigating` may cancel |
| History | A navigation stack and a modal stack | Back and forward stacks, `CacheSize`, `NavigationCacheMode` |

Use `Frame` with `NavigationView` for an application structured like a WinUI application, and for WinUI XAML brought in through the importer. A `Frame` hosts `FramePage`s. See [navigation]({{BASE}}/guides/navigation/).

## WinUI XAML

The WinUI XAML importer, `ferroui-markup-xaml-winui` (the `winui-xaml` feature of the facade), loads markup written for WinUI: it maps WinUI's namespaces, members, `ThemeResource` and `ms-appx:` forms, and compiles `{x:Bind}` with the same core as FerroUI XAML. See [x:Bind]({{BASE}}/xaml/x-bind/#winui-xaml).

## The WinUI Gallery

The repository's WinUI Gallery sample ports the pages of the WinUI Gallery with their examples, events, and bindings, and with interaction tests:

```sh
cargo run -p winui-gallery
```

The ControlCatalog has pages for the WinUI controls as well. The [WinUI controls record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/winui-controls.md) lists, control by control, what is ported and what remains.

## Public APIs

- [`ferroui-controls`]({{BASE}}/api/ferroui-controls/) — the controls in the core crate.
- [`FlipView`]({{BASE}}/api/ferroui-controls-flip-view/struct-flipview/), [`ItemsView`]({{BASE}}/api/ferroui-controls-items-view/struct-itemsview/), [`TeachingTip`]({{BASE}}/api/ferroui-controls-teaching-tip/struct-teachingtip/), [`PasswordBox`]({{BASE}}/api/ferroui-controls-password-box/struct-passwordbox/), [`SplitMenuFlyoutItem`]({{BASE}}/api/ferroui-controls-split-menu/struct-splitmenuflyoutitem/), [`BitmapIcon`]({{BASE}}/api/ferroui-controls-icons/struct-bitmapicon/).
- [`WinUITheme`]({{BASE}}/api/ferroui-themes-winui/struct-winuitheme/).
