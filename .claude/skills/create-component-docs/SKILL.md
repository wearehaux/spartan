---
name: create-component-docs
description: Builds the full Figma documentation for one Spartan component, as three frames plus a Components section on a page named after the component ("Button", not "Docs / Button"): the documentation, examples in context, ready-made groups, and the component masters themselves. Use when asked to document a component in Figma, or as /create-component-docs <component>. Runs the sub-skills create-component-scene, create-component-anatomy, create-component-examples and create-component-ready-made.
---

# Create component docs

`/create-component-docs <component>` builds one page, named `<Component>` with no `Docs /` prefix (for example `Button`), in Spartan DS (`fileKey PhcMPmdpkpgxH3N83SvpBY`). The layout is decision FIG-004 in `decisions/figma.md`. When that layout changes, change these skills in the same session, so the next page matches.

A reader uses the three frames for three different jobs, which is why they are separate frames and never one long page. The fourth item, a Section, holds the component masters, so the page is the component's only home in the file:

| Frame | x | Width | The reader's job |
| --- | --- | --- | --- |
| `<Component> / Documentation` | 0 | 1280 | Learn how the component works |
| `<Component> / Examples in context` | 1376 | 1280 | See it used in a real screen |
| `<Component> / Ready-made` | 2752 | 720 | Copy a finished group into a design |
| `<Component> / Components` (Section) | 3672 | Hugs the masters | Find and edit the main component |

Each component has exactly one page. Before building, search the whole file for the component under any name (for example File upload and Attachment, Listbox Item and Select Item, Field Message and Support Text). If a component with the same job already exists elsewhere, move or merge it into this page's Components section and remove the old page; never leave two components that do the same job.

## Before any write

1. Read `.doc/figma.md` and `decisions/figma.md`.
2. Load `figma:figma-use`. Call `create_session` and pass its id on every Figma call.
3. Read the code contract: `packages/components/src/components/<name>/` (source and stories) and, if it exists, `content/docs/components/<name>.mdx` in the [spartan-docs](https://github.com/iroshandezilva/spartan-docs) repository. Write down properties, values, slots, states and the keyboard behavior. Every sentence on the page comes from these files. If the code does not say it, the page does not say it.
4. Find the Figma component: `get_metadata` on its library page, then read `componentPropertyDefinitions` on the set (one node, never across a list). Write down the set id and the exact property names with their `#id` suffix.
5. Compare code and Figma. List every mismatch: a missing variant, state, size or property, a wrong name, a hard-coded color.

## Can the component itself be changed?

```text
Is the component's library page marked 🟢 or 🟣?
├── Yes → Never edit it. Instance it as it is. Report each mismatch as a finding.
└── No
    ├── Is the mismatch a missing or wrong state, size, variant, property name or token binding?
    │   └── Yes → Fix the main component in place first, then document it.
    │             Keep component ids, property names that already match code, and instance links.
    └── Is it a visual improvement that goes beyond the code?
        └── Yes → Apply it, and record it as a finding so the code issue can follow.
```

Marked pages were checked by Iroshan. An edit there silently changes work he signed off, and he cannot see what moved.

When code uses a token that has no Figma variable, never create the variable. Bind the nearest existing variable and report the gap. New variables belong to the foundations step, and a variable made here has no value in the other modes.

After rebinding anything on a component set, run `await fixPaints(set, [], true)`. Rebound fills render grey until rewritten.

Component work follows `.doc/figma.md`: variables for every color, size and radius, real variants for states, native slots, no 48 px Large size, `clipsContent = false`.

## Build order

Paste `references/prelude.js` at the top of every script. Each step is one `use_figma` call unless it exceeds 50,000 characters. The three `*.example.js` files in `references/` are the scripts that built the Button page; copy their structure. They predate the polish pass. Where an example and a skill disagree (card fill and radius, skeleton fill, page index, hero padding), the skill wins.

1. **Page.** Create the `<Component>` page and insert it just before the first `---` divider page, so it ends the run of documentation pages that starts with `Docs / Index`. Name it after the component alone, with no `Docs /` prefix (decision FIG-008). Find that index inside the same script that creates the page. Other builds add pages at the same time, so a hard-coded index lands in the wrong place. If the page exists, remove its three frames and rebuild; never leave two versions. Never delete the Components section: it holds the masters that every instance in the file links to.
2. **Documentation frame.** `AL(page,'VERTICAL','<Component> / Documentation',32,64)`, resized to 1280 wide, hug height, fill `bg`, radius 24, at x 0, y 0. Then, in this order:
   1. Page header (the Storybook, Code and Docs site links are part of the template; say in the report when one has no target): `I(doc,'header',{Breadcrumb,Title,Description,Status,Source,Updated})`. Breadcrumb is `Components / <Group> / <Component>`, with the group taken from the file's divider pages. Description is one sentence, 16 words or fewer. Status is `Draft`. Source is the code path. Updated is today's date.
   2. Hero: follow `create-component-scene`.
   3. Anatomy: follow `create-component-anatomy`.
   4. Sections, each `I(doc,'section',{Title,Body})` with previews placed in its `Preview` slot through `I(slot,'preview',{Label})`. Include a section only when the component has that thing:

      | Section | Include when | Preview shows |
      | --- | --- | --- |
      | Sizes and density | It has a size property or density tokens | Every size, once in Relaxed and once in Compact (`setMode(preview,'06 Density',…)`) |
      | Properties | Always | One instance per property change, the rest left at default |
      | States | It is interactive | Every state variant, in one row per main variant |
      | Variants | It has a variant or appearance property | Every value, labelled |
      | Modes | Always | Four stacked rows each for `03 Semantic Color`, `07 Style` and `02 Primary` |
      | Usage | Always | Two Do and Don't pairs: `I(row,'guideline',{Text},'Type=Do')` and `"Type=Don't"` |
      | Accessibility | Always | The focus state, plus disabled or invalid if they exist |

      Skip States for a component nobody interacts with (Tooltip). When the component ignores `02 Primary`, the Hue preview is one row and one sentence saying so. Four identical rows teach nothing.
   5. Footer: `I(doc,'footer',{Breadcrumb})`.
   There is no Tokens section. Tokens live on the token pages, and a second list goes stale.
3. **Examples frame.** Follow `create-component-examples`.
4. **Ready-made frame.** Follow `create-component-ready-made`.
5. **Components section.** Create a Section named `<Component> / Components` at x 3672, y 0. Move the component set and its nested item components into it with `section.appendChild(node)`, which keeps their ids, so every instance stays linked. Stack them vertically at x 80, starting at y 80, with 80 px between them, and resize the Section to hug them plus 80 px padding. If the masters live on an older library page, move them here, then delete that page once it holds nothing else that is used.
6. **Fix paints.** Last write: `await fixPaints(page)`. Bound paints sometimes keep a grey fallback and render grey until rewritten.

## Plugin API facts that cost a retry

- When the component exposes nested instances, write one helper per component at the top of each script that sets its properties (as `B` does for Button), and call only that. Hand-set properties drift between previews.
- An empty Auto Layout frame used as a spacer is 100 px tall. Resize it to 1 px on the cross axis.
- `minHeight` cannot be set on a slot inside an instance ("cannot be overridden in an instance"). Put it on your own frame inside the slot.
- A library variant with a fixed width collapses when set to Hug. Keep it Fixed and `resize()` it to the measured content width.
- A slot that already holds a default child after a boolean is turned on: edit that child. Appending adds a second one.
- To measure text that fills its parent, clone it, set `textAutoResize='WIDTH_AND_HEIGHT'`, read the width, remove the clone. Inside a rescaled instance the clone is already scaled; do not multiply again.

- Collect nodes into an array first, then mutate them in a second loop. Calling `setProperties` while iterating `findAll` results throws "node does not exist".
- Set an item's properties before appending it to a slot. Some library state variants do not bind their text property; set the text layer directly there.
- Find a swappable icon layer through `componentPropertyReferences`, never by layer name. A swap renames the layer.
- `resize()` pins both axes to Fixed. Set `primaryAxisSizingMode='AUTO'` or Hug again after it.
- A failed script rolls back completely. Retry the whole script; nothing from it exists.
- Look variable ids up by name with `getLocalVariablesAsync()` filtered to the names you need. Never guess an id.
- A preview that shows a filled or muted component sits on a `surface` card inside the well, or it disappears into the `muted` background.
- The `Preview` slot is 560 px wide. Anything wider stacks vertically.

- `fixPaints` skips everything inside an instance of a library component. On a component set you built or rebound, also rewrite the paints of its nested icon instances yourself.
- The `Content` slot of a Preview is 478 px wide inside, and ignores `layoutMode` and `layoutWrap` set on it. Put your own Auto Layout frame inside the slot.
- `get_screenshot` rejects ids inside an instance (`I…;…`). Use `await node.screenshot()` inside `use_figma` for those.
- A `use_figma` call that times out may still have applied its changes. Read the state before retrying.
- The Figma MCP has a call limit per seat. Batch writes, and screenshot one block per image, not one node per call.

## Rules for every frame

- Every component shown is a live instance. Never detach, never redraw a component with rectangles. A drawn copy stops following the library the day it changes.
- Surfaces have three levels, and each level changes fill: page `bg`, raised cards `surface` with the `ELEV` effect style and no stroke, wells inside a card `muted`. Two neighbors on the same level with the same fill read as one block.
- A nested radius is the outer radius minus the padding between them, never below 8. Frames 24, cards 20 or 16, wells 12.
- Text uses the text styles in `TS` and a variable fill. Never a raw color or a raw font size.
- Section body copy: sentences of 20 words or fewer, no em dashes, no marketing words. Name code and Figma terms exactly as they are spelled there.
- Do not edit `Docs / Template parts` or `Docs / Index` from a component build. Report what the template lacked instead. Both are shared, and parallel builds would overwrite each other.
- Remove every temporary node before the last call.

## Verify, then report

A long frame at 1x is unreadable. Screenshot each direct child of the documentation frame on its own, then the other two frames, and look at each image. Fix, then take one more screenshot of what changed.

Fail the page when any of these is true: text is clipped or overlaps, a card renders grey, a skeleton or border is invisible against its background, an instance shows default placeholder text, a preview is empty, the Dark twin is not dark.

Report: page id, the three frame ids, the code revision (`git rev-parse --short HEAD`), each code and Figma mismatch with what was done about it, and what was not verified. Screenshots through the MCP are not the Figma app; say so.
