---
title: "Animations, transitions, and visual states"
description: "Animate properties with transitions, key-frame animations, WinUI storyboards and visual state transitions, connected animations, and render-thread composition animations."
---

FerroUI provides four animation layers that share the same visual tree and clock infrastructure. Choose the layer that matches what you are animating: property transitions for simple state changes, key-frame animations and WinUI storyboards for coordinated sequences and control templates, connected animations for elements that fly between views, and composition animations for render-thread motion.

| Layer | Where it runs | Typical use |
| --- | --- | --- |
| Property `Transitions` | UI thread (animation priority) | Smoothly interpolate a property whenever its value changes (`Opacity`, `Transform`, `Background`, `Effect`) |
| Key-frame `Animation` | UI thread (animation priority) | Repeating or multi-step style animations (spinners, pulses, indeterminate progress) |
| WinUI `Storyboard` & `VisualStateManager` | UI thread (animation priority) | Control template visual states, `VisualTransition`s, coordinated multi-target timelines |
| `ConnectedAnimationService` | Compositor / overlay | Flying an element (such as a card image or title) from one page to another during navigation |
| `Compositor` animations | Render thread | Smooth offset, scale, rotation, opacity, and expression animations that stay fluid while the UI thread is busy |
| Physics & `ICompositionSimulation` | Compositor clock / UI bridge | Interruptible analytical springs, inertia scrollers, rigid/soft-body motion, and physics-driven shader effects via `ferroui-physics` |

## Property transitions

Attach a `Transitions` collection to a visual (or set it from a style) to animate any change to a property from its old value to its new value:

```xml
<Border xmlns="https://github.com/ferroui" Width="160" Height="64" Background="#2459E0">
  <Border.Transitions>
    <Transitions>
      <DoubleTransition Property="Opacity" Duration="0:0:0.18" />
      <BrushTransition Property="Background" Duration="0:0:0.18" />
    </Transitions>
  </Border.Transitions>
</Border>
```

Available transitions include `DoubleTransition`, `IntegerTransition`, `BrushTransition`, `ColorTransition`, `ThicknessTransition`, `CornerRadiusTransition`, `PointTransition`, `VectorTransition`, `TransformOperationsTransition`, `BoxShadowsTransition`, and `EffectTransition`. In declarative Rust, use `transition_double`, `transition_brush`, and the other helpers described in [styles, themes & motion]({{BASE}}/declarative/styling/).

## Key-frame animations

Key-frame `Animation`s attach to styles and run while the style's selector matches, or run explicitly from code with `Animation::try_apply`:

```xml
<Style xmlns="https://github.com/ferroui" Selector="Border.pulse">
  <Style.Animations>
    <Animation Duration="0:0:1.2" IterationCount="INFINITE" PlaybackDirection="Alternate">
      <KeyFrame Cue="0%">
        <Setter Property="Opacity" Value="0.35" />
      </KeyFrame>
      <KeyFrame Cue="100%">
        <Setter Property="Opacity" Value="1.0" />
      </KeyFrame>
    </Animation>
  </Style.Animations>
</Style>
```

In Rust, `Animation::try_apply` validates the target, property, and timing before applying anything and returns `Result<Option<Rc<dyn IDisposable>>, AnimationError>` instead of panicking on invalid inputs. `Animation::apply` routes any `AnimationError` to the dispatcher's unhandled-exception handler so applications compiled with `panic = "abort"` fail cleanly.

## WinUI storyboards and visual states

From 0.6.0, `ferroui-controls` implements WinUI's `Storyboard` timelines and `VisualStateManager` transitions on the global clock at animation priority:

- **Timelines:** `Storyboard`, `Timeline`, `DoubleAnimation`, `ColorAnimation`, and `PointAnimation` (from/to/by interpolation), plus key-frame animations (`DoubleAnimationUsingKeyFrames`, `ColorAnimationUsingKeyFrames`, `PointAnimationUsingKeyFrames`, `ObjectAnimationUsingKeyFrames`) with linear, discrete, easing, and spline key frames.
- **Easing functions:** all eleven WinUI easing functions (`BackEase`, `BounceEase`, `CircleEase`, `CubicEase`, `ElasticEase`, `ExponentialEase`, `PowerEase`, `QuadraticEase`, `QuarticEase`, `QuinticEase`, `SineEase`) with `EasingMode` (`EaseIn`, `EaseOut`, `EaseInOut`).
- **Visual states and transitions:** `VisualStateManager::go_to_state` activates a `VisualState` in a `VisualStateGroup`, selects the most specific `VisualTransition` (`From`, `To`, `GeneratedDuration`, `GeneratedEasingFunction`, or an explicit transition `Storyboard`), and runs the target state's `VisualState.Storyboard`.

Upstream-ported buttons, toggle buttons, check boxes, radio buttons, list box items, and text boxes drive the visual states of any template that declares them, matching WinUI's `ChangeVisualState` behavior.

```xml
<VisualStateManager.VisualStateGroups xmlns="https://github.com/ferroui">
  <VisualStateGroup Name="CommonStates">
    <VisualStateGroup.Transitions>
      <VisualTransition GeneratedDuration="0:0:0.15" />
    </VisualStateGroup.Transitions>
    <VisualState Name="Normal" />
    <VisualState Name="PointerOver">
      <Storyboard>
        <DoubleAnimation Storyboard.TargetName="RootBorder"
                         Storyboard.TargetProperty="Opacity"
                         To="0.85"
                         Duration="0:0:0.12" />
      </Storyboard>
    </VisualState>
  </VisualStateGroup>
</VisualStateManager.VisualStateGroups>
```

## Connected animations

`ConnectedAnimationService` coordinates element transitions across view changes (such as navigating from a list card to a detail view):

1. Before leaving the source view, call `ConnectedAnimationService::get_for_current_view().prepare_to_animate("key", &source_element)`.
2. Optionally set a configuration (`GravityConnectedAnimationConfiguration`, `BasicConnectedAnimationConfiguration`, or `DirectConnectedAnimationConfiguration`).
3. Once the destination view attaches, retrieve the animation with `get_animation("key")` and call `try_start(&destination_element)`.

## Render-thread composition animations

For animations that must stay at display refresh rate even while the UI thread is doing layout or data work, animate the element's composition visual on the render thread through `ElementComposition::get_element_visual(&control)`:

- **Key-frame animations:** `ScalarKeyFrameAnimation`, `Vector2KeyFrameAnimation`, `Vector3KeyFrameAnimation`, `ColorKeyFrameAnimation`, `QuaternionKeyFrameAnimation`.
- **Expression animations:** `Compositor::create_expression_animation` links one composition property (such as a parallax header's offset) to another (such as a scroll viewer's translation) directly on the render thread.
- **Implicit animations:** `ImplicitAnimationCollection` triggers a composition animation automatically whenever a targeted composition property changes.

See [rendering and the compositor]({{BASE}}/concepts/compositor/#composition-animations) for how composition visuals commit batches to the render thread.

## Accessible motion

Respect reduced-motion preferences and avoid fast flashing or mandatory long delays on everyday controls. The macOS 26 and Material 3 themes adjust motion timing automatically; custom storyboards should keep interactive state transitions brief and interruptible.

## Public APIs

- [`Storyboard`]({{BASE}}/api/ferroui-controls/animation/struct-storyboard/) and [`ConnectedAnimationService`]({{BASE}}/api/ferroui-controls/animation/struct-connectedanimationservice/) — WinUI storyboards, easing functions, and connected animations.
- [`Animation`]({{BASE}}/api/ferroui-base/animation/struct-animation/) and [`DoubleTransition`]({{BASE}}/api/ferroui-base/animation/struct-doubletransition/) — property transitions and key-frame animations.
- [`Compositor`]({{BASE}}/api/ferroui-base/rendering/composition/struct-compositor/) — render-thread composition animations and simulations.
- [Physics engine and UI motion]({{BASE}}/guides/physics/) — analytical springs, rubber-band inertia scrolling, visual-tree physics, and `CompositorPhysicsSimulation`.
- [Styles and templates]({{BASE}}/concepts/styling/) and [styles, themes & motion]({{BASE}}/declarative/styling/).
