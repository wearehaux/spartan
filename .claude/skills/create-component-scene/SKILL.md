---
name: create-component-scene
description: Builds the hero scene of a Spartan component documentation page in Figma, a small product screen where the component does real work. Use when creating or redoing the hero of a component documentation page, or when asked to create a scene for a component.
---

# Create a scene for a component

The hero answers one question before the reader reads anything: where does this component live in a product? A component floating alone on a grey card answers nothing. So the hero is a scene: a believable piece of a SaaS screen in which the component is the only thing drawn in full.

Use `references/prelude.js` from `create-component-docs`. The scene goes in the Hero's `Scene` slot:

```js
const hero = I(doc,'hero'); const sc = slot(hero,'Scene'); sc.primaryAxisAlignItems='MIN'; sc.paddingTop=40;
const win = AL(sc,'VERTICAL','App window',0); win.resize(912,100); win.primaryAxisSizingMode='AUTO';
win.fills=await paint('surface'); win.cornerRadius=16; await stroke(win,'borderSubtle'); await win.setEffectStyleIdAsync(ELEV);
```

## Pick the scene

```text
What does the component do?
├── Starts an action (Button, Toggle, Button Group)
│     → App window: top bar with actions, a content area, one secondary zone
├── Collects a value (Input, Textarea, Select, Native Select, Checkbox, Radio, Switch, Slider)
│     → Settings page: a section title, three to five labelled rows, a save bar
├── Floats over the page (Dialog, Popover, Tooltip, Dropdown Menu)
│     → App window with the overlay open, attached to the control that opened it
├── Moves between views (Tabs)
│     → A detail page: the tabs, then the content of the selected tab
└── Shows a file or an object (Attachment)
      → A message composer or a record page with the items attached
```

If two branches fit, take the one where the component appears more often.

## Rules

- The window is 912 px wide and 380 to 440 px tall. The Hero is a fixed 520 px and the scene starts 40 px down, so anything taller is cut off. Shorter than 380 looks like a toolbar.
- The documented component appears 3 to 6 times. Once reads as a specimen, more than six reads as a variant grid, and that grid already exists lower on the page. Exception: an overlay that a product shows one at a time (Tooltip, Popover, Dropdown Menu, Dialog) appears once, open, and its trigger sits among 3 to 6 similar controls.
- Show at least two of its variants or states, and exactly one instance with the strongest emphasis. Two equal focal points give the eye nowhere to land.
- Every control that has a Size property uses `Small`. Base controls in a 912 px window look oversized, and mixed sizes make a supporting control outweigh the main one.
- Everything that is not the documented component is a skeleton bar (`SK`), except one page title and at most two short labels in real text. Real text everywhere competes with the component. The component's own label, description and error text are part of the component and do not count.
- Skeleton fill is `border`. `subtle` disappears on `surface` and on dark backgrounds.
- Supporting controls are live Spartan instances when the library has the component (Button through `B`). When it does not, use a skeleton. Never draw a fake control from rectangles: it looks like a real component and it is not one.
- Labels are specific product words such as `New project` or `Delete workspace`. Never `Button`, `Label` or `Lorem`.
- Only a modal overlay (Dialog) dims the window behind it, with a `fg` rectangle at layer opacity 0.24. A non-modal overlay (Tooltip, Popover, Dropdown Menu) has no dim layer, because the page behind it stays usable.
- A Dialog is centered in the window. Every other overlay's edge sits 8 px from the control that opened it, with its arrow or edge aligned to that control's center. An overlay with no trigger does not show how it opens.
- Regions are divided by a 1 px `borderSubtle` stroke on one side, never by a gap alone.

## Check

Screenshot the hero. Squint: the documented component must be the first thing seen. If a skeleton block or a title wins, lower its contrast or remove it.
