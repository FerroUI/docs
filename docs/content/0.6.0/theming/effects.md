---
title: "Effects and materials"
description: "Apply blur, shadows, and the effects library to visuals, animate effects, write your own GPU effects, and use window backdrops such as Mica and acrylic."
---

An effect changes how a visual and its children are drawn: blurred, shadowed, tinted, or processed by a shader of your own. Effects are values of `Visual.Effect`, so they are set from styles, markup, code, and animations like any other property, and every backend draws them on the GPU.

## Blur and drop shadow

```xml
<StackPanel xmlns="https://github.com/ferroui" Spacing="16">
  <Border Width="160" Height="80" Background="#2459E0">
    <Border.Effect>
      <DropShadowEffect OffsetX="0" OffsetY="4" BlurRadius="12" Opacity="0.4" />
    </Border.Effect>
  </Border>
  <TextBlock Text="Out of focus">
    <TextBlock.Effect>
      <BlurEffect Radius="4" />
    </TextBlock.Effect>
  </TextBlock>
</StackPanel>
```

For the shadow of a rounded rectangle, use `BoxShadow` on a `Border`, which draws the shadow with the rectangle instead of rendering the content into an effect layer.

## The effects library

The base library has a set of image effects, each written in markup as an effect string:

| Effect | Name in effect strings |
| --- | --- |
| `TintEffect` | `tint` |
| `GrayscaleEffect` | `grayscale` |
| `SepiaEffect` | `sepia` |
| `SaturationEffect` | `saturation` |
| `BrightnessContrastEffect` | `brightness-contrast` |
| `InvertEffect` | `invert` |
| `GlowEffect` | `glow` |
| `SharpenEffect` | `sharpen` |
| `EdgeDetectEffect` | `edge-detect` |

```xml
<Image xmlns="https://github.com/ferroui" Source="/Assets/photo.jpg"
       Effect="tint(color=#0F9D8E, strength=0.55)" />
```

An effect string is the name followed by named parameters in parentheses, as in the example; `Effect::parse` reads the same strings from code. The [API reference]({{BASE}}/api/ferroui-base/) lists the parameters of each effect type.

## Animate an effect

Effects interpolate parameter by parameter. An `EffectTransition` on `Effect` fades a change in, and fades the effect out through its neutral value when it is removed; key frames of `Visual.Effect` animate it continuously. Because the program of an effect is compiled once and an animation changes only its parameters, an animated effect costs no compilation per frame.

## Write your own effect

A custom effect is a Rust value type that implements `CustomEffect`: its name in effect strings, its parameters, its padding, its neutral value, and its interpolation. It provides its GPU program in two languages with one parameter convention: SkSL for Skia and WGSL for Vello and the native renderers. The build translates WGSL for WebGL2, so a browser module carries no shader compiler. Every effect the framework ships also has a CPU reference, which raster surfaces use and which tests compare the GPU output with.

Effects can respond to input (a spotlight that follows the pointer, a ripple on press) and can sample secondary images, which is how the page transitions of the library (a dissolve and a mask) blend two pages.

Run the gallery of the effects with `cargo run -p custom-effects`; its sections are also the Custom effects pages of the ControlCatalog. The [custom effects record](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/porting/custom-effects.md) describes the effect model and the backend factories.

## Window backdrops and materials

On Windows, a window can show the system backdrop behind its content. Set `TransparencyLevelHint` on the window to the levels you accept, in order of preference: `Mica`, `AcrylicBlur`, `Blur`, `Transparent`, or `None`. The platform chooses the first it supports, and `ActualTransparencyLevel` reports the result, so keep a background that works when no backdrop is available. Make the parts of the window that should show the backdrop transparent.

- `SystemBackdropElement`, from WinUI, draws a system backdrop within its own bounds and corner radius.
- `ExperimentalAcrylicBorder` with an `ExperimentalAcrylicMaterial` draws an acrylic surface in-app, on every platform.

## Public APIs

- [`Visual`]({{BASE}}/api/ferroui-base/struct-visual/) — the `Effect` property.
- [`BlurEffect`]({{BASE}}/api/ferroui-base/media/effects/struct-blureffect/) and [`DropShadowEffect`]({{BASE}}/api/ferroui-base/media/effects/struct-dropshadoweffect/).
- [`SystemBackdropElement`]({{BASE}}/controls/reference/systembackdropelement/) and [`ExperimentalAcrylicBorder`]({{BASE}}/controls/reference/experimentalacrylicborder/).
- [Rendering and the compositor]({{BASE}}/concepts/compositor/).
