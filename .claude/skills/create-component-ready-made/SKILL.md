---
name: create-component-ready-made
description: Builds the "Ready-made" frame of a Spartan component documentation page in Figma, eight copyable groups made of live component instances. Use when creating or redoing the ready-made frame of a component documentation page.
---

# Create ready-made groups

The ready-made frame is a shelf. A designer drags one group into a design and it is already correct: the right variants together, in the right order, with real labels. Nothing on this frame explains anything.

Use `references/prelude.js` from `create-component-docs`. The tested script is `references/button-examples-ready-made.example.js` there.

## Structure

```text
<Component> / Ready-made       shell(page, name, 720, 2752, name)
  Ready-made                   vertical, gap 24, fill width
    Heading                    h2 + body, fill width, wrapping
    Ready-made grid            horizontal, wrap, gap 16, row gap 16, fill width
      Ready-made / <Name> x8   raised card, 288 wide, padding 20, radius 16, minHeight 132, top aligned, gap 12
        Name                   labelCap, fgMuted
        <Name>                 Auto Layout frame of live instances: the part a designer copies
```

Two cards fit per row in the 592 px content width.

## Pick the eight groups

Write down every combination of this component that ships in a product, then keep eight in this order of preference:

1. Groups a designer builds every week (the default pairing, the form field with its label).
2. Groups that are easy to get wrong (action order, which variant sits beside which).
3. Groups for a specific state (saving, empty, error).

For a component that is used alone (Slider, Switch), a group is the component with its usual companions: label, helper text, value, or the row it sits in.

## Rules

- The inner frame is named after the group and contains only live instances and plain text. No skeletons here: a copied skeleton is useless in a design.
- The inner frame is a plain Auto Layout frame, never a new component. These groups are recipes; a ninth published component would have to be maintained.
- Each group differs from the others by at least one variant, state, size or neighbor. Two cards that differ only in label count as one.
- All eight cards are the same height. After building them, set every card's `minHeight` to the tallest card's height. Uneven cards in a wrapped grid look like a mistake.
- A group wider than 248 px wraps or stacks vertically. It never overflows the card. A component that is itself wider than 248 px (Dialog) is represented by its parts: its footer actions, its header, its close control. Popover is the same: show its trigger and its content blocks.
- Labels are real product words. Never `Button`, `Label` or `Option 1`.
- Use the overlay components closed or as their trigger plus content side by side. An open overlay taller than 320 px goes in the examples frame instead.

## Check

Screenshot the frame. Every card must be a white raised card on the page background. A grey card means `fixPaints` has not run.
