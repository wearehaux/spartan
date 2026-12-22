---
name: create-component-examples
description: Builds the "Examples in context" frame of a Spartan component documentation page in Figma, four product compositions each shown in Light and Dark. Use when creating or redoing the examples frame of a component documentation page.
---

# Create examples in context

The examples frame shows the component solving four real product problems. A designer copies a scene and swaps the content. The specimen grids on the documentation frame show what the component can be; this frame shows when to use which.

Use `references/prelude.js` from `create-component-docs`. The tested script is `references/button-examples-ready-made.example.js` there.

## Structure

```text
<Component> / Examples in context     shell(page, name, 1280, 1376, name)
  Examples in context                 vertical, gap 24, fill width
    Heading                           h2 + body, 640 wide
    Example pair x4                   horizontal, gap 24
      Doc/Example (Light)             I(row,'example',{Title,Description}), fill width
      Doc/Example (Dark)              same scene, title ends " · Dark"
```

Each example's `Content` slot holds one scene frame: vertical Auto Layout, padding 24, centered, `minHeight` 220, radius 12, fill `bg`, with `setMode(scene,'03 Semantic Color','Light' or 'Dark')` set before the fill.

## Pick the four scenes

Each scene must differ from the others in which variant, state or composition it teaches. Choose one from each row:

| Scene | Shows |
| --- | --- |
| The default job | The most common use, default variant, default state |
| A decision with a consequence | The destructive, invalid or warning treatment |
| A dense layout | The smallest size inside a toolbar, table row or filter bar |
| A changing state | Loading, empty, disabled, selected or open |

If the component has no treatment for a row, replace that row with the next most common real use of this component (for Tooltip: a keyboard shortcut, an unavailable action). Never invent a treatment the component does not have.

## Rules

- Set `layoutSizingVertical='FILL'` on both Example instances of a pair, so the twins end at the same height.
- Build each scene once as a function and call it for Light and for Dark. Two hand-built twins drift apart.
- The Dark description is always `The same scene with 03 Semantic Color set to Dark.`
- The title names the situation (`Confirm a destructive action`), never the variant (`Danger button`). The description is one or two sentences saying why this variant or state fits here.
- A scene is one raised card 340 to 400 px wide holding the composition: `surface`, radius 12, `borderSubtle` stroke. The stroke stays here because in Dark the shadow alone does not separate the card from `bg`.
- The documented component is a live instance. Other Spartan components are live instances when the library has them. Anything else is a skeleton with fill `border`.
- Real text is limited to a card title, one line of body copy and the component's own labels.
- Buttons are `Small` in the dense scene and `Base` in the other three. The dense scene exists to show the difference.
- Never reuse the hero scene. The reader has already seen it.

## Check

Screenshot the frame. Each Dark twin must have a dark background and readable content. A light Dark twin means the mode was set after the paint, or on the wrong node.
