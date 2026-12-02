---
title: "ItemsRepeater"
description: "Build a custom virtualized collection view with ItemsRepeater: layouts, templates, element recycling, and scrolling."
---

`ItemsRepeater` is the building block for collection views of your own design. It has no look and no selection; it creates elements for the items of a source with a template, places them with a layout, and creates only the elements near the viewport, recycling them as the user scrolls. Use it when `ListBox`, `ListView`, or `GridView` impose structure you do not want, such as a dashboard of cards or a custom feed. It is the port of WinUI's Repeater family, in the crate `ferroui-controls-repeater`.

## A virtualized list

Add the crate at your FerroUI version and call `ferroui_controls_repeater::register_types()` at start-up. Put the repeater in a `ScrollViewer`, give it a layout and a template, and set its `ItemsSource`:

```xml
<ScrollViewer xmlns="https://github.com/ferroui" Height="320">
  <ItemsRepeater Name="Repeater">
    <ItemsRepeater.Layout>
      <StackLayout Spacing="8" />
    </ItemsRepeater.Layout>
    <DataTemplate>
      <Border MinWidth="128" Height="64" Padding="16,8" CornerRadius="4"
              Background="#244C8BF5" BorderBrush="#4C8BF5" BorderThickness="1">
        <TextBlock Text="{ReflectionBinding}" VerticalAlignment="Center" />
      </Border>
    </DataTemplate>
  </ItemsRepeater>
</ScrollViewer>
```

The scroll viewer gives the repeater its viewport. A repeater in a container that offers unbounded size creates every element, so keep it in a scrolling region with a finite size.

## Layouts

| Layout | Arrangement |
| --- | --- |
| `StackLayout` | One item after another, vertically or horizontally, with `Spacing` |
| `UniformGridLayout` | A grid of equal cells (`MinItemWidth`, `MinItemHeight`, `MinColumnSpacing`, `MinRowSpacing`), filling the available width |
| `FlowLayout` | Items of different sizes flowing into rows |
| `LinedFlowLayout` | Rows of equal height whose items keep their aspect ratio, as in a photo gallery |

All of them virtualize. Write your own layout by deriving from the virtualizing or non-virtualizing layout base and implementing its measure and arrange over the layout context.

## Templates and recycling

The template creates an element for each realized item; elements leaving the viewport return to a recycle pool and are reused for items entering it. A `RecyclingElementFactory` chooses among several templates and keeps a `RecyclePool`. Keep templates small and free of state that belongs to the item: a recycled element receives a new item as its data context.

`HorizontalCacheLength` and `VerticalCacheLength` set how much beyond the viewport is kept realized, in multiples of the viewport, which trades memory for smoother fast scrolling.

## Where it is used

The ControlCatalog's ItemsRepeater page and the WinUI Gallery's ItemsRepeater page show each layout. With the `repeater` feature of `ferroui-view`, the repeater and its layouts have builders.

## Public APIs

- [`ItemsRepeater`]({{BASE}}/api/ferroui-controls-repeater/struct-itemsrepeater/).
- [`StackLayout`]({{BASE}}/api/ferroui-controls-repeater/layouts/struct-stacklayout/), [`UniformGridLayout`]({{BASE}}/api/ferroui-controls-repeater/layouts/struct-uniformgridlayout/), [`FlowLayout`]({{BASE}}/api/ferroui-controls-repeater/layouts/struct-flowlayout/), [`LinedFlowLayout`]({{BASE}}/api/ferroui-controls-repeater/layouts/struct-linedflowlayout/).
- [Lists & collections]({{BASE}}/guides/collections/).
