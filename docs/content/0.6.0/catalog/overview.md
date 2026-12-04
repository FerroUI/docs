---
title: "Controls by category"
description: "Every control of FerroUI by what it is for, with a link to its reference, and the control libraries built on the control set."
---

FerroUI's controls are organized below by the task they solve. Each name links to its reference page: the registered properties, the base class, the XAML surface, and the Rust API. The [control gallery]({{BASE}}/controls/) has the same controls with a search and live examples, and [choose a control]({{BASE}}/guides/choosing-controls/) helps pick between similar ones.

## Buttons and commands

[Button]({{BASE}}/controls/reference/button/), [RepeatButton]({{BASE}}/controls/reference/repeatbutton/), [ToggleButton]({{BASE}}/controls/reference/togglebutton/), [HyperlinkButton]({{BASE}}/controls/reference/hyperlinkbutton/), [SplitButton]({{BASE}}/controls/reference/splitbutton/), [ToggleSplitButton]({{BASE}}/controls/reference/togglesplitbutton/), [DropDownButton]({{BASE}}/controls/reference/dropdownbutton/), [CommandBar]({{BASE}}/controls/reference/commandbar/), [RadioButtons]({{BASE}}/controls/reference/radiobuttons/).

## Text

- Display: [TextBlock]({{BASE}}/controls/reference/textblock/), [SelectableTextBlock]({{BASE}}/controls/reference/selectabletextblock/), [Label]({{BASE}}/controls/reference/label/), [RichTextBlock]({{BASE}}/controls/reference/richtextblock/).
- Input: [TextBox]({{BASE}}/controls/reference/textbox/), [MaskedTextBox]({{BASE}}/controls/reference/maskedtextbox/), [AutoCompleteBox]({{BASE}}/controls/reference/autocompletebox/), [AutoSuggestBox]({{BASE}}/controls/reference/autosuggestbox/), [NumberBox]({{BASE}}/controls/reference/numberbox/), [NumericUpDown]({{BASE}}/controls/reference/numericupdown/), [RichEditBox]({{BASE}}/controls/reference/richeditbox/), and [PasswordBox]({{BASE}}/controls/reference/passwordbox/).
- Code: [TextEditor]({{BASE}}/controls/reference/texteditor/); see [code editor]({{BASE}}/catalog/code-editor/).

See [text controls and rich text]({{BASE}}/catalog/text/).

## Selection and values

[CheckBox]({{BASE}}/controls/reference/checkbox/), [RadioButton]({{BASE}}/controls/reference/radiobutton/), [ComboBox]({{BASE}}/controls/reference/combobox/), [Slider]({{BASE}}/controls/reference/slider/), [ToggleSwitch]({{BASE}}/controls/reference/toggleswitch/), [RatingControl]({{BASE}}/controls/reference/ratingcontrol/), [Calendar]({{BASE}}/controls/reference/calendar/), [CalendarDatePicker]({{BASE}}/controls/reference/calendardatepicker/), [DatePicker]({{BASE}}/controls/reference/datepicker/), [TimePicker]({{BASE}}/controls/reference/timepicker/), [ColorPicker]({{BASE}}/controls/reference/colorpicker/), [ColorView]({{BASE}}/controls/reference/colorview/). See [color picker]({{BASE}}/catalog/color-picker/).

## Collections

[ItemsControl]({{BASE}}/controls/reference/itemscontrol/), [ListBox]({{BASE}}/controls/reference/listbox/), [ListView]({{BASE}}/controls/reference/listview/), [GridView]({{BASE}}/controls/reference/gridview/), [TreeView]({{BASE}}/controls/reference/treeview/), [TreeDataGrid]({{BASE}}/controls/reference/treedatagrid/), [ItemsRepeater]({{BASE}}/controls/reference/itemsrepeater/), [Carousel]({{BASE}}/controls/reference/carousel/), [PipsPager]({{BASE}}/controls/reference/pipspager/), [PagerControl]({{BASE}}/controls/reference/pagercontrol/), [ItemsView]({{BASE}}/controls/reference/itemsview/), [ItemContainer]({{BASE}}/controls/reference/itemcontainer/), and [FlipView]({{BASE}}/controls/reference/flipview/). See [lists & collections]({{BASE}}/guides/collections/), [TreeDataGrid]({{BASE}}/catalog/treedatagrid/), and [ItemsRepeater]({{BASE}}/catalog/repeater/).

## Layout

- Panels: [Grid]({{BASE}}/controls/reference/grid/), [StackPanel]({{BASE}}/controls/reference/stackpanel/), [WrapPanel]({{BASE}}/controls/reference/wrappanel/), [DockPanel]({{BASE}}/controls/reference/dockpanel/), [Canvas]({{BASE}}/controls/reference/canvas/), [RelativePanel]({{BASE}}/controls/reference/relativepanel/), [UniformGrid]({{BASE}}/controls/reference/uniformgrid/), [FlexPanel]({{BASE}}/controls/reference/flexpanel/).
- Containers: [Border]({{BASE}}/controls/reference/border/), [Viewbox]({{BASE}}/controls/reference/viewbox/), [ScrollViewer]({{BASE}}/controls/reference/scrollviewer/), [Expander]({{BASE}}/controls/reference/expander/), [SplitView]({{BASE}}/controls/reference/splitview/), [GridSplitter]({{BASE}}/controls/reference/gridsplitter/).

See [layout]({{BASE}}/concepts/layout/).

## Navigation and pages

- WinUI navigation: [NavigationView]({{BASE}}/controls/reference/navigationview/), [Frame]({{BASE}}/controls/reference/frame/), [TabView]({{BASE}}/controls/reference/tabview/), [Pivot]({{BASE}}/controls/reference/pivot/), [SelectorBar]({{BASE}}/controls/reference/selectorbar/), [TitleBar]({{BASE}}/controls/reference/titlebar/).
- Pages: [ContentPage]({{BASE}}/controls/reference/contentpage/), [NavigationPage]({{BASE}}/controls/reference/navigationpage/), [DrawerPage]({{BASE}}/controls/reference/drawerpage/), [TabbedPage]({{BASE}}/controls/reference/tabbedpage/), [CarouselPage]({{BASE}}/controls/reference/carouselpage/).
- Tabs and menus: [TabControl]({{BASE}}/controls/reference/tabcontrol/), [Menu]({{BASE}}/controls/reference/menu/), [ContextMenu]({{BASE}}/controls/reference/contextmenu/), [NativeMenuBar]({{BASE}}/controls/reference/nativemenubar/).

See [navigation]({{BASE}}/guides/navigation/) for the two navigation models.

## Dialogs, notifications, and progress

[ContentDialog]({{BASE}}/controls/reference/contentdialog/), [InfoBar]({{BASE}}/controls/reference/infobar/), [InfoBadge]({{BASE}}/controls/reference/infobadge/), [ToolTip]({{BASE}}/controls/reference/tooltip/), [ProgressBar]({{BASE}}/controls/reference/progressbar/), [ProgressRing]({{BASE}}/controls/reference/progressring/), [RefreshContainer]({{BASE}}/controls/reference/refreshcontainer/), [SwipeControl]({{BASE}}/controls/reference/swipecontrol/), [WindowNotificationManager]({{BASE}}/controls/reference/windownotificationmanager/), [TeachingTip]({{BASE}}/controls/reference/teachingtip/), [SplitMenuFlyoutItem]({{BASE}}/controls/reference/splitmenuflyoutitem/), and the managed dialogs [ManagedFileChooser]({{BASE}}/controls/reference/managedfilechooser/) and [AboutFerroDialog]({{BASE}}/controls/reference/aboutferrodialog/).

## Images, icons, and shapes

[Image]({{BASE}}/controls/reference/image/), [PathIcon]({{BASE}}/controls/reference/pathicon/), [SymbolIcon]({{BASE}}/controls/reference/symbolicon/), [FontIcon]({{BASE}}/controls/reference/fonticon/), [PersonPicture]({{BASE}}/controls/reference/personpicture/), [BitmapIcon]({{BASE}}/controls/reference/bitmapicon/), [ImageIcon]({{BASE}}/controls/reference/imageicon/), and the shapes [Path]({{BASE}}/controls/reference/path/), [Rectangle]({{BASE}}/controls/reference/rectangle/), [Ellipse]({{BASE}}/controls/reference/ellipse/).

## Media, inking, and 3D

- Media: [MediaPlayerElement]({{BASE}}/controls/reference/mediaplayerelement/), [CameraPreview]({{BASE}}/controls/reference/camerapreview/); see [video, camera & QR]({{BASE}}/catalog/media/).
- Inking: [InkCanvas]({{BASE}}/controls/reference/inkcanvas/), [InkToolbar]({{BASE}}/controls/reference/inktoolbar/); see [inking]({{BASE}}/catalog/inking/).
- 3D: [Viewport3D]({{BASE}}/controls/reference/viewport3d/); see [3D]({{BASE}}/catalog/3d/).

## Charts

- Native charts: [Chart]({{BASE}}/controls/reference/ferroui-controls-charts/chart/), with line, area, and bar series.
- LiveCharts: [CartesianChart]({{BASE}}/controls/reference/cartesianchart/), [PieChart]({{BASE}}/controls/reference/piechart/), [PolarChart]({{BASE}}/controls/reference/polarchart/), [GeoMap]({{BASE}}/controls/reference/geomap/), [SankeyChart]({{BASE}}/controls/reference/sankeychart/), [TreemapChart]({{BASE}}/controls/reference/treemapchart/).

See [charts]({{BASE}}/catalog/charts/).

## Windows and hosting

[Window]({{BASE}}/controls/reference/window/), [UserControl]({{BASE}}/controls/reference/usercontrol/), [NativeControlHost]({{BASE}}/controls/reference/nativecontrolhost/), [SystemBackdropElement]({{BASE}}/controls/reference/systembackdropelement/), [ExperimentalAcrylicBorder]({{BASE}}/controls/reference/experimentalacrylicborder/).

## Libraries built on the control set

| Library | What it adds | Guide |
| --- | --- | --- |
| WinUI controls | The controls of WinUI 3 with their WinUI templates | [WinUI controls]({{BASE}}/catalog/winui/) |
| TreeDataGrid | Hierarchical and tabular data with columns, sorting, editing | [TreeDataGrid]({{BASE}}/catalog/treedatagrid/) |
| ItemsRepeater | Virtualizing layouts for custom collection views | [ItemsRepeater]({{BASE}}/catalog/repeater/) |
| Charts and LiveCharts | Native charts and the LiveCharts2 engines | [Charts]({{BASE}}/catalog/charts/) |
| Color picker | Color picking with spectrum, sliders, and palettes | [Color picker]({{BASE}}/catalog/color-picker/) |
| Inking | Ink input, ink toolbar, stencils | [Inking]({{BASE}}/catalog/inking/) |
| Media | Video playback, camera preview, QR analysis | [Video, camera & QR]({{BASE}}/catalog/media/) |
| 3D | `Viewport3D` and the Media3D scene model | [3D]({{BASE}}/catalog/3d/) |
| Code editor | `TextEditor` with TextMate grammars | [Code editor]({{BASE}}/catalog/code-editor/) |
| Docking | Dockable documents and tools | [Docking]({{BASE}}/catalog/dock/) |
| Ribbon | A ribbon with adaptive layout, backstage, and Quick Access | [Ribbon]({{BASE}}/catalog/ribbon/) |
| On-screen keyboard | FerroBoard: `OnScreenKeyboard` and `ScreenKeyboardHost` | [On-screen keyboard]({{BASE}}/catalog/keyboard/) |

To write your own, see [custom controls]({{BASE}}/catalog/custom-controls/).
