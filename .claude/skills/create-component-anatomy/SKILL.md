---
name: create-component-anatomy
description: Builds the annotated anatomy block of a Spartan component documentation page in Figma, a full-width stage with the enlarged component, numbered callouts and native Figma annotations. Use when creating or redoing the anatomy of a component documentation page.
---

# Create a component anatomy

The anatomy names each part of the component and ties it to its name in code and in Figma. It is a full-width block, not a section with side copy, because the callouts need room on every side of the component.

Use `references/prelude.js` from `create-component-docs`. The tested script is `references/button-anatomy-and-split.example.js` there; reuse its `label`, `line`, `dot` and `vertical` helpers.

## Structure

```text
Anatomy            raised card: surface, radius 20, padding 32, ELEV, fill width
  Heading          h2 "Anatomy", then body text, 640 wide, 2 or 3 sentences
  Anatomy stage    plain frame 1088 x 420, muted, radius 12, clip off
    Grid dots      2 px ellipses, `border`, every 64 px
    <Component>    one live instance, enlarged, centered
    Leader, Anchor, Callout per part
```

Insert it at index 2 of the documentation frame, after the hero.

## Steps

1. **List the parts.** Take them from the code: the container, each slot, each named `part`, plus an indicator or icon that carries state. Between 3 and 6 parts. Fewer than 3 means the block says nothing; more than 6 and the leaders cross. If the component has more, keep the 6 a designer can change.
2. **Configure the instance** so every listed part is visible: turn on the optional icons, set a real label.
3. **Enlarge it** with `instance.rescale(n)`. Pick `n` so the instance is between 96 and 160 px tall and at most 560 px wide, capped at 3. Detail below 96 px cannot be pointed at. For a component taller than 160 px at 1x (Dialog, Dropdown Menu), use `n = 1` and raise the stage height to the instance height plus 240.
4. **Measure each part** from `absoluteBoundingBox`, relative to the stage. Never guess coordinates. For text that fills its parent, the box runs past the glyphs: measure the glyph width as described in `create-component-docs`.
5. **Draw the callouts.**
   - The container callout comes in from the left: a horizontal leader, 64 to 96 px, ending at the component's left edge. Place it at the height where no other callout sits, not always at the vertical center.
   - Every other part gets a vertical leader from its center. Alternate up and down in reading order, so neighbors never share a side.
   - When parts are stacked vertically (label, description, error), give them horizontal leaders to the right instead, one callout per line. A vertical leader there would cross the text below it.
   - When two parts share a center (a box and the mark inside it), anchor one off-center by a quarter of its width.
   - A leader is a 1 px `fg` rectangle. Its anchor is a 7 px `fg` ellipse with a 2 px `muted` outside stroke, placed where the leader meets the part.
   - A callout is a 24 px `fg` badge with the number in `inverse`, then a title in `label` and a second line in `caption`, `fgMuted`. The second line reads `<role in code>. Figma: <layer or property name>`.
   - Number 1 is the container. The rest follow reading order.
6. **Add native annotations in the Anatomy category.** For each part, set an annotation on the matching layer inside the instance, with its category set to **Anatomy**. The label is one or two sentences: what the part is, its code name, and which Figma property changes it. The drawn callouts are for reading the page; the annotations are what a developer sees in Dev Mode on the layer itself.

   Find the category by its label in the same script, never by a hard-coded id, and create it only if the file has none:

   ```js
   const cats = await figma.annotations.getAnnotationCategoriesAsync();
   const anatomy = cats.find(c => c.label === 'Anatomy')
     ?? await figma.annotations.addAnnotationCategoryAsync({ label: 'Anatomy', color: 'violet' });
   node.annotations = [{ label, categoryId: anatomy.id }];
   ```

   The file's categories are Development, Interaction, Accessibility and Content (Figma presets) plus Anatomy, Spacing, Usage and Brand. Every annotation on the anatomy stage uses Anatomy, so a developer can filter Dev Mode to the anatomy alone. An annotation without a category is incomplete: check `categoryId` on each annotated layer before you report the step done. `references/button-anatomy-and-split.example.js` predates this rule and sets no category; this skill wins.

## Rules

- The enlarged instance is for reading only. Its name ends with `(shown at <n>00%)`, because a rescaled instance carries size overrides and must not be copied into a design.
- No callout label may overlap another callout, a leader or the stage edge. Keep 16 px clear. When two collide, move one to the other side.
- Leaders are only horizontal or vertical. A diagonal reads as a different kind of line.

## Check

Screenshot the anatomy block. Every anchor must sit on its part, and every callout must be readable without zooming.
