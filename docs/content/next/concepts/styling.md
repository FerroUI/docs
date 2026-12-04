---
title: "Styles and templates"
description: "Style controls with selectors and setters, understand control themes and templates, reach into templates, and react to state and container size."
---

Styles set property values on the controls their selectors match. Control themes give each control its template and default look. Together with [resources]({{BASE}}/concepts/resources/) they form the styling system that the five [themes]({{BASE}}/theming/themes/) are written in, and that your application uses for its own conventions. The system is the same in XAML and in declarative Rust.

## Style a class of controls

```xml
<StackPanel xmlns="https://github.com/ferroui" Spacing="12">
  <StackPanel.Styles>
    <Style Selector="Button.primary">
      <Setter Property="FontSize" Value="16" />
      <Setter Property="Padding" Value="16,8" />
    </Style>
  </StackPanel.Styles>
  <Button Classes="primary" Content="Continue" />
  <Button Content="Cancel" />
</StackPanel>
```

Only the first button matches `Button.primary`. Remove `Classes="primary"` and it returns to its theme's defaults. In `rsx!`, the class is `class: "primary"` and the style is `styles: [style("Button.primary").set(..)]`, or with a typed selector `style(of::<Button>().class("primary"))`; see [styles, themes & motion]({{BASE}}/declarative/styling/).

Use classes to express application intent, such as `primary` or `danger`, and keep styles at the narrowest scope that needs them: a view's `Styles` for a local convention, the application's styles for a shared one.

## Selectors

| Selector | Matches |
| --- | --- |
| `Button` | Controls of a type and its subclasses |
| `.primary` | Controls with a class |
| `#Save` | The control with a name |
| `Button:pointerover`, `:pressed`, `:focus`, `:disabled`, `:checked` | Controls in a state (pseudo-classes) |
| `[IsEnabled=False]` | Controls whose property has a value |
| `StackPanel > Button` | Direct children |
| `StackPanel Button` | Descendants |
| `Button /template/ ContentPresenter` | An element inside a control's template |
| `:not(.primary)`, `:nth-child(2n+1)`, `:nth-last-child(1)` | Negation and position |
| `Button, ToggleButton` | Either selector |
| `^:pointerover` | A nested style: the parent style's selector with a further condition |

A style whose selector depends on state, such as `:pointerover`, applies and removes its setters as the state changes. Its values have a higher priority than unconditional style values, so a state style wins over the default look. A local value always wins over both; see [value precedence]({{BASE}}/concepts/properties/#value-precedence).

## Control themes and templates

A **control theme** is a style for one control type that supplies its default values and its template. A **template** is the visual tree the control shows: a `Button` is a border with a content presenter, a `ListBox` a scroll viewer with an items presenter. Each control instance gets its own copy of its template.

Parts of a template bind to the control with template bindings, so `Background` on a button reaches the border inside its template. Named parts (`PART_ContentPresenter`) are the contract between a control and its template: the control finds them by name when the template is applied.

To change one element inside a template, select it from a style:

```xml
<Style Selector="Button.link /template/ ContentPresenter">
  <Setter Property="Foreground" Value="SteelBlue" />
</Style>
```

The setters of a control theme apply to the control, not to the elements of its template. To set an element of the template from a control theme, use a nested style, `^ /template/ TypeName`.

To replace the whole look, give the control a new control theme with `Theme="{StaticResource MyButtonTheme}"`, or replace the theme of every control of a type in a resource dictionary keyed by the type. Start from the theme you are replacing: a template that drops a named part, the focus indicator, or a visual state breaks behavior that the control relies on. Control themes can be written in Rust as well; see [custom controls]({{BASE}}/catalog/custom-controls/).

## Visual states

Templates react to state through pseudo-classes and nested styles. Controls ported from WinUI also drive the `VisualStateManager` states their WinUI templates declare, with `Storyboard`s and `VisualTransition`s, so the WinUI theme matches the original visual behavior.

## Transitions and animations

`Transitions` animate a property from its old to its new value whenever it changes, for example a `DoubleTransition` on `Opacity` over 150 ms. Key-frame `Animation`s in styles run while their style applies, such as an indeterminate progress animation. Both run through the property system with animation priority. For effects that should run on the render thread, use [composition animations]({{BASE}}/concepts/compositor/#composition-animations). See [animations, transitions, and visual states]({{BASE}}/theming/animations/) for transitions, key-frame animations, WinUI storyboards, connected animations, and composition animations.

## Container and screen queries

A `ContainerQuery` applies styles when an ancestor container's size meets a condition, so a component adapts to the space it is given rather than to the window. Mark the ancestor with `Container.Name` and `Container.Sizing`, then query its width or height. Screen queries do the same for the size of the top level.

## Diagnose a style

When a setter seems to have no effect, open the [developer tools]({{BASE}}/tools/devtools/), select the control, and read the property's value sources: a local value, a binding, or an animation outranks the setter. If the style is not listed at all, its selector does not match: check the class name, the type (a selector of a base class matches subclasses, not the reverse), and whether the element is inside a template, which needs `/template/`.

## Public APIs

- [`Style`]({{BASE}}/api/ferroui-base/styling/struct-style/), [`Setter`]({{BASE}}/api/ferroui-base/styling/struct-setter/), and [`Selector`]({{BASE}}/api/ferroui-base/styling/struct-selector/) — styles and selectors.
- [`ControlTheme`]({{BASE}}/api/ferroui-base/styling/struct-controltheme/) — a control's theme and template.
- [`TemplatedControl`]({{BASE}}/api/ferroui-controls/primitives/struct-templatedcontrol/) — the base of templated controls.
- [`style`]({{BASE}}/api/ferroui-view/prelude/style/function-style/) — styles from declarative Rust.
