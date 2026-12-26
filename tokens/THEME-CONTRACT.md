# Spartan theme and component contract

Implemented in HAUX-152, after the Git ownership migration in HAUX-151. The authored
contract is `tokens/source.json`; the public stylesheet is generated from it. The
interactive review is **Foundations / Theme contract** in Storybook. Its native fields,
selection control, menu and table are infrastructure fixtures. Production Input,
Checkbox, Table and other component delivery stays on their existing issues.

## Decisions and ownership

| Concern | Decision | Code API and Figma mapping |
| --- | --- | --- |
| Brand | Retain the four Primary hue modes and their identities. Primary aliases dedicated `color/brand/<hue>/<step>` primitives, seeded with the existing palette values. | `hue` / `data-sp-mode-primary`; Figma 02 Primary stays Blue, Purple, Orange, Sky. Products can hide the picker. A single-product ramp is not adopted. |
| System | Selected controls and selection text follow Primary ([TOK-005](../decisions/tokens.md)). Focus keeps the shared blue, independent of Brand. System is a semantic role group, not a sixth selector. | `color/system/focus`, `text`, `control/default`, `hover`, `active`, `foreground`, `track` in 03 Semantic Color. |
| Semantic scheme and contrast | Preserve two independent code settings and four combined Figma modes. Status colors keep their meaning in every Style. | `colorScheme`, `highContrast`; Light, Dark, Light High Contrast, Dark High Contrast in Figma. |
| Density | Keep existing control size tiers, typography, icons and approved Card padding. Add named roles for repeated content; never scale the primitive spacing ramp. | `density` / `data-sp-mode-density`; Relaxed and Compact in 06 Density. |
| Style | Own family geometry, neutral surface treatment, borders and elevation. Preserve Button's solid semantic fills and zero shadows. | `style` / `data-sp-mode-style`; Atlas, Selene, Helios, Ares in 07 Style. |
| Component anatomy | Value-mode aliases select the family role and size. Flexible content grows instead of being clipped to a nominal minimum height. | 05 Component stays Value. New tokens omit Figma bindings until verified creation. |

Primitive Brand ramps are separate from shared blue. Edit a complete dedicated ramp
and its foreground pairs through reviewed source changes, then rebuild. Editing a
shared blue primitive changes System consumers. Arbitrary CSS overrides of a primitive
on a nested element are not a supported rebranding API: inherited aliases may already
be resolved on an ancestor. Existing nested hue, scheme, contrast, density and style
attributes remain supported by the generator.

Compatibility `--sp-color-primary-*` roles now alias `--sp-color-brand-*`. Existing
`--sp-color-control-*` roles alias `--sp-color-system-control-*`. Existing keys,
variable IDs, collection IDs, mode IDs and the `applyTheme`/`readTheme` API remain.

## Alias direction

Build and check enforce these direct dependencies, in addition to the v2 type/unit,
complete-mode and cycle checks:

| Source | Permitted targets |
| --- | --- |
| Primitives | Primitives |
| Primary | Primitives, Primary |
| Semantic Color | Primitives, Primary, Semantic Color |
| Semantic Foundation | Primitives, Semantic Color, Semantic Foundation |
| Density | Primitives, Semantic Foundation, Density |
| Style | Primitives, Semantic Color, Semantic Foundation, Style |
| Component | Any valid collection; same-layer reuse remains cycle-checked |

Style cannot reach back into Component. For example, create `field/radius ->
style/field/radius`; do not point `radius/control` back into Style. Custom collections
retain the general v2 graph rules and need an explicit ownership decision before
becoming another canonical layer.

Existing Semantic Color alpha mixes may reference Semantic Foundation's percent
opacity roles. This explicit numeric-role exception preserves their bindings;
it does not permit a second Foundation color palette.
Existing Foundation `space/*` compatibility aliases may also reference Density's
length roles. New component anatomy uses named Component -> Density paths directly.

## System tone recipes

Selection roles alias Semantic Color Primary, so they follow all four hues. The role
names stay under `color/system/`. Only focus is a fixed blue.

| Role | Light | Dark | Light high contrast | Dark high contrast |
| --- | --- | --- | --- | --- |
| Focus | Blue 600 | Blue 400 | Blue 700 | Blue 300 |
| Selected default | Primary default | Primary default | Primary default | Primary default |
| Selected hover | Primary hover | Primary hover | Primary hover | Primary hover |
| Selected active | Primary active | Primary active | Primary active | Primary active |
| System text / field hover in Helios and Ares | Primary text | Primary text | Primary text | Primary text |
| Selected foreground | Primary foreground | Primary foreground | Primary foreground | Primary foreground |
| Unselected track | Neutral 100 | Neutral 800 | Neutral 300 | Neutral 700 |

Focus and selected colors can share a palette without sharing a tone. Danger borders
remain Danger while a separate System focus ring stays visible. Disabled takes
precedence over the invalid border; the validation message can remain present.
Readonly is focusable and suppresses hover treatment. Checked and disabled retain
the checked indicator with disabled colors. Forced-colors and production component
accessibility still need their component-level verification.

## Family recipes

| Family | Style response | Density response | Local override / stable parts |
| --- | --- | --- | --- |
| Button, Icon Button, Close | Existing Button recipe: radius 8 / 12 / pill / 0; semantic solid Primary/Danger/Warning; Secondary treatment and borders; no shadow. | Existing size aliases, optical padding, type and icon metrics. | State colors are semantic. Circle/icon artwork and behavior are separate from global Style. |
| Input, Select trigger, OTP and Input Group controls | Existing single-line Field recipe and focus geometry. | Field small 32/28, base 40/32, family padding, type and icons. | Default inherits Style. Outlined/Filled use the treatment rules below. |
| Textarea | Field treatment with radius 8 / 12 / 16 / 0, avoiding a pill around multiline content. | Field spacing; existing 72px minimum can grow and resize. | Appearance changes treatment, not multiline shape. |
| Checkbox and selection indicators | Indicator radius 4 / 8 / 12 / 0. System selection and focus colors. | Preserve existing 20px indicator; use control/row metrics for the surrounding hit area. | Radio and intentional circles stay circular. Switch's approved size anatomy remains unchanged. |
| Card and Surface | Shared surface radius 12 / 12 / 16 / 0; default / muted / elevated / default surfaces; stronger Ares boundary; Helios layer shadow. | Generic surface content 24/16. Card keeps 16px horizontal and 20px vertical padding in both densities. | Card anatomy is not replaced by generic surface padding. |
| Dialog, Drawer, Popover and Tooltip | Consume surface family roles where applicable; retain layer-specific anatomy and meaningful elevation. | Existing sizes and widths remain; section/content spacing is explicit. | Positioning, portal theme scope, close controls and clipping remain component responsibilities. |
| Menu and Listbox | Surface shell and semantic item states; shared menu radius. | Item minimum 32/28, vertical padding 6/4, gap 8/6. | Item state belongs to the item. Selection uses System. |
| Table | Surface shell radius; neutral/status/selection semantics remain. | New one-line row minimum 40/32, cell vertical padding 8/4 and horizontal padding 16/12. | Existing generic 64/56 rows are not changed; multiline rows grow. |
| Field and form layout | Child components own their recipes. | Form group gap 16/12; field aliases select size metrics. | Labels, assistance and semantic meaning remain readable. |
| Chart | Surrounding surface and tooltip can consume the surface family. Plot/series styling is intentionally independent of global Style. | Legend gap 12/8, tooltip padding 12/10. | Series colors, data, scales, labels and responsive tick/legend layout remain separate. |
| Badge, Chips, Tabs, Accordion, navigation and feedback | Use the applicable control, item or surface family; status/meaning remains semantic. Existing unsupported treatments are not inferred from a global radius. | Preserve existing named metrics until component adoption. | Each component issue records actual bindings and any intentionally unchanged properties. |

### Field appearance and precedence

| Property | Default | Outlined | Filled |
| --- | --- | --- | --- |
| Background | Style Field background | Semantic default surface | Semantic muted surface |
| Default boundary | Style side/bottom recipe | Full outline, 1px normal / 2px high contrast | 0px normal / 2px high contrast |
| Radius and focus geometry | Style Field roles | Same | Same |
| Elevation | Helios Field shadow, zero in other styles | Same | Same |
| Invalid | Danger border; Style error geometry (Ares underline) | Full emphasized Danger boundary | Full emphasized Danger boundary |
| Focus | Independent System ring; System focus border unless invalid | Same | Same |
| Disabled + invalid | Disabled surface/text/border wins; error message can remain | Same | Same |

This is property ownership, not one universal cascade order. The fixture adjusts
vertical padding within the chosen size budget so a thicker Style/high-contrast
border does not enlarge the single-line field. Multiline content can grow.

## Public token paths

```text
Primary hue palette -> primitive color/brand/<hue>/<step>
color/brand/default -> Primary / color/primary/600
color/focus-ring/default -> color/system/focus -> primitive blue tone
field/height/base -> density/control/height/base -> 40 or 32
field/radius -> style/field/radius
field/background/default -> style/field/background/default -> semantic surface
table/row/min-height -> density/table/row/min-height -> control/base height
chart/legend/gap -> density/chart/legend/gap -> primitive space/3 or space/2
```

The exact added keys and CSS names are in [theme-contract-migration.json](theme-contract-migration.json).
They use the existing `--sp-` naming algorithm. Examples: `--sp-color-system-focus`,
`--sp-color-brand-default`, `--sp-field-radius`, `--sp-style-field-filled-side-width`,
`--sp-table-row-min-height` and `--sp-chart-legend-gap`.

## Migration and Figma handoff

HAUX-93 adds 15 unbound Radio Group aliases, bringing the current source to 738.
Circle size 20, target 44 and dot 8 remain fixed in both densities. Labels 15/22 and
14/20, item gap 8/6, group gap 16/12 and boxed padding 12/10 reuse existing roles.
Radio radius remains pill; boxed radius uses bounded multiline Field geometry.
System focus is independent of Brand; selection was too until TOK-005. Every previous definition/value/ID
and collection/mode is preserved. Figma has 24px controls; code retains the 20px
Selection contract. No library writes; HAUX-93 records the stable handoff.

HAUX-88 adds 12 unbound Component definitions, bringing that revision to 723.
Checkbox size aliases the existing 20px Selection box, mark-size the 16px primitive,
gap/font-size/line-height the Base Density roles, radius the Selection Style role,
and border-width the existing semantic boundary. Focus color uses Selection System,
width/offset reuse Button, and radius reuses Field capped at Selection radius plus
offset. Target-size is 44px in both densities. All original 711 definitions, values,
identities and modes remain unchanged. The Figma box is 24px with a fixed 4px
primitive radius; this code-first difference is recorded on HAUX-88.

HAUX-101 adopts existing Field roles for Textarea with no token additions or changes;
that revision retains 711 definitions. The native control uses the 72px minimum, existing
Density type/padding and bounded multiline radius. Two Base rows can grow to 74px
in Helios High Contrast Relaxed Default to preserve the 3px boundary. Shared Field
CSS and text-entry mechanics also serve Input without changing its public contract.
Textarea's focus geometry caps the existing Field focus radius at multiline radius
plus focus offset. No Figma identities, modes or variable definitions change.


HAUX-91 adds seven unbound Field aliases, bringing that revision to 711.
`field/{font-size,line-height,icon-size,padding-x}/small` reuses existing Small
Density roles. `field/focus-color` references Semantic System focus, while
`field/focus-width` and `field/focus-offset` reuse the existing Button roles.
Input consumes the shared family recipe without changing any existing definition,
resolved value, identity or mode. The typography weight reuses the regular primitive.
The HAUX-152 JSON remains its historical migration snapshot.


HAUX-90 adds ten unbound Icon Button aliases after HAUX-113, bringing the current
total to 704. `icon-button/size/{xs,sm,base}` reuses the existing Button height
aliases. `icon-button/icon-size/{xs,sm,base}` reuses Button's glyph aliases, with
Extra small reusing Small. `icon-button/focus-{color,radius,width,offset}` reuses
the shared Button roles. Icon Button consumes these local aliases through the
shared action recipe, so products can adjust its anatomy without changing Button.
All existing token definitions, values and identities remain unchanged. Style
colors are reused directly; there is no duplicate Icon Button state palette.

HAUX-113 adds nine unbound Component aliases to the merged HAUX-152 contract,
bringing that revision's total to 694. `button/{font-size,line-height,icon-size}/{sm,base}`
aliases the existing Small/Base Density metrics. `button/focus-radius` aliases
Style's field focus radius, `button/focus-width` aliases the 2px thick border
primitive and `button/focus-offset` aliases the 4px space primitive. These additions
do not alter any existing definition, value or identity. The shared action focus
recipe consumes them for Button and Icon Button. The HAUX-152 JSON below remains
the historical migration snapshot; the nine follow-up aliases are recorded here.

The HAUX-152 baseline is dev commit `e769e7d` with 547 tokens. That migration delivered 685 tokens,
adding 138 unbound definitions. No existing key, collection, mode or binding identity
is removed or renamed. Twenty-six existing definitions change their alias structure.
Across all 128 setting combinations, only three existing tokens change resolved
values: `color/focus-ring/default`, `style/field/border/focus` and
`style/field/border/hover`. They moved to System independently of non-Blue Brand hues;
TOK-005 later returned the hover border, through System text, to Primary.
The Blue baseline and all other existing resolved values are preserved.

The JSON migration record is a review snapshot, not another authoring source or a
mandatory Figma drift gate. `pnpm tokens:drift` intentionally reports accepted
differences against the old Figma export. Do not erase them with an older import.

Figma keeps all seven existing collections and modes. New definitions belong to
their indicated collection; aliases remain typed and cross-collection. Instances
inherit collection modes through Auto. Local Appearance is a component property,
not another Style mode. Text/effect styles require property recipes in addition to
variable bindings. The v2 importer must preview these changes, retain existing IDs,
create identities only for new definitions, preserve aliases and rerun without
duplicates. That real-runtime gate remains HAUX-85. Protected green pages require
scope/consumer checks before shared-token application; there are no library writes
in this implementation.


## Switch adoption (HAUX-100)

Fourteen additive aliases bring 738 to 752 definitions without changing any previous definition, resolved value, identity or mode. Switch reuses approved switch/control/* dimensions (32×16, 40×20, 48×24); the older infrastructure Selection 40×24 fixture is unchanged. Target is at least 44×44, with Large 48×44. Density owns surrounding Base type, gaps and boxed padding. Default corners use Style Selection radii capped by visual height, while local Rounded/Square choices retain approved anatomy; bounded Field radii own boxed corners. System owns checked and focus roles, neutral track and semantic thumb retain contrast. Invalid boundaries and disabled states retain semantic precedence; forced colors retain platform contrast. No motion or invented shadow alias.

Native binary sp-switch and sp-checkbox share form/label/default-current mechanics. Switch has no mixed-state API: APG defines binary switch semantics; Checkbox owns mixed selection. Label/description/error/icon slots and Plain/Boxed, Start/End treatments provide upstream anatomy without React/Base UI dependencies. Optional reference icons remain dynamic slot content. No Figma writes; master 370:54/page 12:35 remains a later reconciliation checkpoint for Style/System/states/labels/targets, binary Value and legacy shadow differences.


## Select adoption (HAUX-95)

Fourteen additive Component definitions bring 752 to 766: thirteen aliases reuse Field Small typography/icons, Menu item size/padding/gap, Selection System fill/foreground and corners, Surface border width and Density popup spacing; viewport-max-height is a new 288px component geometry value. All previous definitions, values and identities remain unchanged. The trigger reuses the complete shared Field recipe, sizes and appearances. Popup and items use Surface/Menu anatomy and grow with content; System owns active/selected/focus independently of Brand. Default follows Style, invalid remains Danger with independent System ring, disabled wins and forced colors retain platform contrast.

Native top-layer content preserves theme inheritance while escaping clipping, flips/clamps to the visual viewport, and remeasures on content/viewport changes. Stable Lit group/item/label/separator components and slots support listbox anatomy. Form state is single-selection; Native Select and editable Combobox are separate families. The older Figma Multi/tag anatomy is an explicit future alignment gap. No Figma writes, invented IDs or historical migration JSON changes. Field master 32:159 and composition 749:813 on page 12:33 are the resume checkpoints.

## Dropdown Menu adoption (HAUX-89)

Eighteen additive Component definitions bring 766 to 784. Thirteen aliases reuse Menu rows, Density spacing, Small Field type/icons, Selection corners/System states and Surface border widths; width tiers 240/280/320 and viewport maximum 288 are explicit anatomy, and section padding aliases Density space/3. All previous definitions, values and identities remain unchanged. Button owns the native trigger; Surface owns popup Style elevation/boundary/corners; System owns active/checked/focus independently of Brand. Destructive and disabled remain semantic. Content grows and scrolls, with no motion.

Owned Root/Trigger/Content/Item/Group/Label/Separator/Shortcut and checkbox/radio/Sub parts share menu navigation and collision behavior. Popover manual top-layer content preserves DOM theme scope. Roving focus includes disabled items for discovery, while activation is suppressed. Figma master 34:54, Item 545:118 and Sub Trigger 918:1288 remain handoff checkpoints. Current code follows the adopted Style/Density/System recipe rather than older fixed shadows/type. No Figma writes, identity invention or historical migration JSON changes.

## Typography and Elevation scales

One hundred thirteen additive definitions bring 784 to 897. Four existing Avatar font-size aliases and the field and surface shadow Style tokens change alias target; every resolved value is unchanged in all 128 setting combinations except the Helios high-contrast shadow colors (see below). No Figma bindings are invented. Storybook: **Foundations / Typography** and **Foundations / Elevation**.

### Type scale (04 Semantic Foundation)

Each role has `size`, `line-height`, `weight`, `letter-spacing` and `family`, named `type/<role>/<property>` and `--sp-type-<role>-<property>`. They alias the existing `font/*` roles, so the old names and consumers are untouched.

| Role | Size | Line height | Weight | Tracking | Family |
| --- | --- | --- | --- | --- | --- |
| display, title, heading, subheading | 36, 30, 24, 20 | heading | heading | heading | body |
| body-large, body, body-small | 16, 14, 12 | body | body | body | body |
| label, label-small | 14, 12 | caption | emphasis | body | body |
| caption | 12 | caption | body | body | body |
| code | 14 | body | body | body | code |

`title` is `font/size/heading-large` and `subheading` is `font/size/heading-small`. Control type (Button, Field, Menu) stays on the Density collection (14/15/16 Relaxed, 13/14/15 Compact) and is deliberately not aliased to the scale, so changing a role cannot move density metrics. Avatar initials 32, 40, 48 and 64 alias caption, body-large and subheading sizes, which have identical values.

### Elevation scale

| Layer | Token | Collection |
| --- | --- | --- |
| Geometry | `elevation/<role>/{contact,ambient}/{offset-y,blur}` for `none, xs, sm, md, lg, overlay` | Semantic Foundation, aliasing the space primitives |
| Focus ring | `elevation/focus/{width,offset}` (2px and 4px, matching Button and Field focus) | Semantic Foundation |
| Color | `color/shadow/elevation/{contact,ambient}` | Semantic Color |
| Family recipe | `style/{field,surface,overlay}/shadow[-ambient][-offset-y or -blur]` selects a role per Style | Style |
| Consumption | `field`, `surface`, `popover` and `dropdown-menu` `shadow[-ambient][-offset-y or -blur]` | Component |

Roles (offset-y/blur, px): xs contact 2/4; sm contact 4/16; md 2/8 and 8/24; lg 4/12 and 12/32; overlay 8/16 and 16/40. A layer is two shadows because a tight contact shadow and a soft ambient shadow read as one light source. Composite `box-shadow` is not a token type, so components compose the two layers from tokens with `elevationShadow(family)` in `packages/components/src/components/shared/elevation.ts`.

Themeability: colors reuse the existing overlay shadow roles in Light and Dark, and use stronger neutral alpha in Light and Dark High Contrast (contact 15 and 20 percent, ambient 20 and 50 percent), so shadows respond to scheme and contrast through the existing Semantic Color modes. Style keeps current parity: Atlas, Selene and Ares have no field, surface or overlay shadow (borders carry the hierarchy); Helios uses xs for Field and sm for Surface and Overlay. The Helios high-contrast field and surface shadow colors therefore strengthen, the only visual change. Dropdown menu aliases Popover, and Select's popup consumes Popover.

## Motion and Batch 1 and 2 Component tokens

One hundred sixty-one additive definitions bring 897 to 1058, with no change to any existing token, value, alias or identity. Every new Component token aliases the variable its component read before, so resolved values are unchanged in all 128 setting combinations (`tests/component-tokens.test.ts`). No Figma bindings are invented.

| Group | Count | Collection | Names |
| --- | --- | --- | --- |
| Motion durations | 3 | 04 Semantic Foundation | `motion/duration/{fast,base,slow}` (150, 200 and 400 ms) |
| Motion easing | 8 | 04 Semantic Foundation | `motion/easing/{standard,loop}/{x1,y1,x2,y2}` (control points of ease-out and ease-in-out) |
| Status borders | 3 | 03 Semantic Color | `color/{success,information,danger}/border`, aliases of each tone's default, which outline Badge and Alert already drew |
| Segmented Control radius | 1 | 07 Style | `style/segmented-control/radius`, aliasing `style/button/radius` per Style |
| Component | 146 | 05 Component | Badge 3, Avatar 4, Skeleton 6, Spinner 7, Kbd 13, Separator 5, Tabs 26, Segmented Control 9, Toggle 24, Slider 20, Accordion 12, Alert 11 and the shared Raised family 6 |

Motion lives in Semantic Foundation because it is theme-independent behavior shared by components, like elevation geometry and border widths. Durations are plain millisecond numbers and an easing curve is its four control points, because the token build supports only `px` and `percent` units and quotes string values. Components write them through `motionDuration()`, `durationOf()` and `motionEasing()` in `packages/components/src/components/shared/motion.ts`, which expand to `calc(var(--sp-motion-duration-fast) * 1ms)` and `cubic-bezier(var(...), ...)`. `standard` is the decelerating curve for state changes (Tabs 150 ms, Segmented Control and Accordion 200 ms) and `loop` is the symmetric curve for repeating animation (Skeleton, Spinner dots and pulse). The Spinner ring keeps the `linear` keyword because constant-speed rotation has no curve. `slow` is reserved and not consumed yet. Looping cycle times are Component tokens (`skeleton/duration`, `spinner/{ring,dots,reduced-motion}-duration`) because they belong to one animation, not to the motion scale. Button's loading wave keeps its own literal timings until that component adopts the scale.

`raised/shadow[-ambient][-offset-y or -blur]` is one family for the Tabs pill, the Segmented Control indicator and the Slider thumb. It aliases the Style Field shadow roles, so a raised control lifts exactly like a Field, and `elevationShadow('raised')` consumes it. Splitting it per component later is a token-only change.

Open decisions, none applied: independent shadow families per component; Badge height and icon-size roles (sm and md are content-driven); Avatar status dot ramp (a ratio of 0.3 today, so 9.6, 12, 14.4 and 19.2 px, while the proposal snaps to 8, 10, 12 and 16 px); Avatar square radius as a Style role; a Segmented Control large height of 44 px Relaxed and 36 px Compact (today it equals Base); a Toggle large height role (today Base plus one spacing step); a neutral solid status role for Badge and Alert; whether Badge radius moves from pill to a Style role; whether Tabs get an enlarged 44 px hit area; Slider thumb elevation and a family-neutral selection thumb color name.

## Batch 3 overlay Component tokens

One hundred three additive definitions bring 1058 to 1161, with no change to any existing token, value, alias or identity. Every new Component token aliases the variable its component read before, or authors the literal or derived number the component wrote locally, so resolved values are unchanged in all 128 setting combinations (`tests/component-tokens.test.ts`). No Figma bindings are invented.

| Group | Count | Collection | Names |
| --- | --- | --- | --- |
| Overlay enter scale | 1 | 04 Semantic Foundation | `motion/overlay/scale-from` (0.96, a bare number) |
| Component | 102 | 05 Component | Tooltip 9, Popover 7, Dialog 18, Drawer 28, Toast 29 and Hover Card 11 |

Each overlay now reads its own `--sp-<component>-*` roles instead of local `--_` aliases of Surface, Density and type variables: radius, background, border and border width (Surface), foreground and description foreground, padding, gaps, edge insets, arrow size, close control, grip, loading ring and focus ring. Where the proposals named a new value, it is authored as a number: Dialog `max-width/{sm,lg}` are 384 and 768 px (the default 512 px times 0.75 and 1.5, which is no longer a derivation), Toast `width` is 352 px (Popover width 288 plus 64, no longer derived) and `toast/stack-scale-step` is 0.05. Arrow sizes alias `primitives/space/2` (8 px in both densities) and the Tooltip edge gap and Hover Card inset alias `density/space/2` (8 px in both densities). Toast `move-duration` and `fade-duration` alias `motion/duration/{slow,base}` and are read with `durationOf()`; the loading ring aliases the Spinner stroke and durations. Tooltip type size, line height and weight alias the Label small role like Kbd; the larger overlays keep reading their type roles directly.

`motion/overlay/scale-from` is the one starting scale for the enter and exit of Popover, Tooltip, Hover Card and Dialog, which alias it as `tooltip/scale-from`, `popover/scale-from`, `hover-card/scale-from` and `dialog/enter-scale`. Dropdown Menu has no enter scale and the Drawer slide is ui-sdk sheet physics, so neither consumes it. Popover, Hover Card, Tooltip, Dialog, Drawer and Toast still draw their lift from `elevationShadow('popover')`, the shared overlay recipe, so no per-component shadow family was added.

Left unchanged on purpose: the JavaScript defaults (Tooltip `open-delay` 600, `close-delay` 0 and `offset` 4, Popover and Hover Card `offset` 8, Hover Card delays 600 and 300, the collision padding of 8 and the arrow protrusion of 4 in the Tooltip, the Toast duration of 5000 ms) because no component reads a token from JavaScript today and the properties are public API. The Dialog narrow breakpoint stays `(width <= 40em)` in the component because a media query cannot read a variable.

Open decisions, none applied: independent shadow families for Tooltip, Dialog, Drawer, Toast and Hover Card (a family needs a new member in `elevationShadow`); a shared breakpoint token for Dialog and Drawer; Motion roles for hover-intent delays and for Drawer sheet physics; reading delays and offsets from tokens in JavaScript; Hover Card and Tooltip arrow at 6 px in Compact (today 8 px in both); whether Dialog sm and lg and the Toast width stay linked to their base values; whether the Drawer close button (32 px Relaxed, 28 px Compact, below the 44 px target) gets an enlarged hit area; whether sheet heights get roles of their own instead of reusing the three Drawer widths; whether Drawer corners use the Style surface radius (12 px today) or `radius/drawer` (14 px, unused by the Drawer and used only by the Dialog bottom sheet); a scheme-aware scrim role replacing the Dialog and Drawer backdrop colors; and the contrast of the Toast tone text roles on the Surface fill in every scheme and high contrast.

## Batch 4 Component tokens

Two hundred thirty additive definitions bring 1161 to 1391, with no change to any existing token, value, alias, mode or identity, and no new Semantic Foundation role. Every new Component token aliases the variable its component read before, or authors the number the component derived locally, so resolved values are unchanged in all 128 setting combinations (`tests/component-tokens.test.ts`). No Figma bindings are invented.

| Component | Count | Groups |
| --- | --- | --- |
| Card | 53 | surface (radius, background, border, border width), the default shadow family (6), the elevated shadow family (6), foreground and description foreground, `sm` and `lg` padding and gaps, title gap and action gap, title type for md and sm (size, line height, family, letter spacing) and weight, media and body basis, the variant surfaces (outline, filled, elevated) and their hairline, the selected ring, focus, hover and pressed tint opacity, duration |
| Breadcrumb | 26 | font size, line height, icon size, gap and ellipsis size for md and sm, item gap, underline offset, radius, link, hover, page and separator colors, page weight, hover and pressed surface, focus, menu width, menu enter scale, duration |
| Pagination | 27 | control height, type and icon size for base and sm, page and step padding, gaps, radius and border width, focus (color, width, offset, radius), foreground, muted and disabled colors, the current page surface |
| Progress | 34 | track and ring size and ring stroke for sm, base and lg, radius, gap, rail and rail border, ring rail, one fill and one edge per tone (primary, neutral, success, warning, danger), stripe size, color and opacity, current-tone rail opacity, indeterminate, ring, stripe and fill durations, foreground and muted |
| Meter | 19 | track size for sm, base and lg, radius, gap, rail and rail border, stripe size, color and opacity, fill and edge per band (optimal, suboptimal, critical), fill duration, foreground and muted |
| Stepper | 51 | indicator size and type for md and sm, radius, borders and halo, description and meta type, gaps and connector metrics, connector colors, the five status surfaces (upcoming, current, complete, error, locked), hover and pressed, focus, duration |
| Avatar group | 20 | overlap ratio for tight, default and loose, ring width and color, radius and square radius, foreground, overflow hover surface, focus, overflow type (font size and line height for each of the four Avatar sizes) |

Each component reads its own `--sp-<component>-*` roles through its local `--_` aliases. The borrowed cross-component reads are gone: Progress `indeterminate-duration` and `ring-duration` alias `skeleton/duration` (1600) and `spinner/ring-duration` (800), Pagination `current-*` aliases the Toggle pressed surface, Breadcrumb `menu-width` aliases `dropdown-menu/width/small`, the Breadcrumb, Pagination and Stepper focus roles alias the Button and System focus roles as before, and the three components that read `checkbox/target-size` now read the shared `size/min-target`. That role and the Checkbox token are both 44 px in every setting, so no per-component target token was added. Meter has its own tokens that alias the same roles as Progress, so the two keep one geometry today; `tests/component-tokens.test.ts` fails if they drift apart.

Authored numbers: Card `media-size` and `body-min-size` are 192 px (they were `space/16` times 3), and the Avatar group `overlap-ratio-{tight,default,loose}` are the bare numbers 0.4, 0.25 and 0.1, so they multiply a length in `calc()`. The Stepper `halo-offset` aliases `primitives/space/0-5` (2 px) instead of repeating the literal. Card draws both of its shadows from one local helper over its own two families; `card/shadow*` alias the Surface shadow and `card/elevated/shadow*` alias the `md` Elevation role and the elevation shadow colors, so the elevated variant still lifts in every Style. `elevationShadow` in `shared/elevation.ts` is unchanged.

Left unchanged on purpose: the JavaScript defaults (Pagination `page-size` 10, `siblings` 1, `boundaries` 1, Breadcrumb `items-before-collapse` 1, `max-items` 0, Avatar group `max` 0, Progress and Meter `min` 0 and `max` 100, Card `heading-level` 3) because they are public API and no component reads a token from JavaScript. The Progress indeterminate sweep stays `calc(100% / 3)` because its keyframes travel 300 percent of that third, so a token for the width alone would break the animation. The remaining CSS literals are the allowed geometry (0, 100%, 1 px and 2 px hit and clip boxes, the `70%` Stepper glyph, the `/ 4` square clamp of the Avatar group). Type roles (Body, Label, Caption, Code) and the Ghost button Style recipe that Pagination reads for resting controls are shared roles and stay read directly, as in Batch 3. The Avatar group reads the Avatar size tokens directly so the group cannot drift from the avatars it holds.

Open decisions, none applied: a `card` family in `elevationShadow` instead of the local helper; owning the nine Ghost button Style roles in Pagination, Stepper and Breadcrumb; independent Breadcrumb menu surface tokens instead of the shared Dropdown Menu roles; one shared `gauge` family for Progress and Meter instead of two; whether the `size/min-target` role should gain a Stepper or Breadcrumb override; a circle indicator in every Style for Stepper (today it follows the Button radius) and a larger Compact indicator (28 px relying on the 44 px hit area); snapping the Avatar group overlap to space steps per size (8, 10, 12, 16 px) instead of ratios; a real hover role for the Avatar group overflow avatar (it uses `border/default` as a fill because no hover role differs from `surface/muted`); and a neutral solid status role for Progress `fill-neutral`, which reuses muted foreground.

## Motion foundation for micro-interactions

Six additive Semantic Foundation definitions bring 1391 to 1397, with no change to any existing token, value, alias, mode or identity.

| Role | Count | Value |
| --- | --- | --- |
| `motion/duration/instant` | 1 | 100 ms, for hover color and press feedback |
| `motion/easing/emphasized/{x1,y1,x2,y2}` | 4 | 0.32, 0.72, 0, 1: the strong ease-out for elements entering the screen |
| `motion/press/scale` | 1 | 0.97, the pressed scale of buttons and pressable surfaces |

`shared/motion.ts` exposes them as `motionDuration('instant')`, `motionEasing('emphasized')` and `pressScale`. The rules every component follows: popups, menus and panels enter over `base` with `emphasized` from `var(--transform-origin)` and exit faster over `fast` with `standard`; elements already on screen that move (Switch thumb, Tabs and Segmented Control indicators) use `loop`; hover and press colors use `instant`; keyboard-driven changes (menu highlight, arrow keys in Tabs, Radio, Calendar and Segmented Control) never animate; nothing animates on first render; and every motion has a reduced-motion path that drops movement and keeps opacity and color at 200 ms or less. Theme, Style and scheme switches repaint at once in the controls, whose color transitions apply only under the pointer.

## Batch 5 Component tokens

Ninety-eight additive Component definitions bring 1397 to 1495, with no change to any existing token, value, alias, mode or identity. Every new token aliases the variable its component read before (three of them one alias hop closer to the Density role), so resolved values are unchanged.

| Component | Count | Groups |
| --- | --- | --- |
| Combobox | 14 | chip height, padding, gap, radius, type, background, border and enter scale; 44 px target size, item minimum height, popup padding, border width and icon size |
| Calendar and Date Picker | 16 | day size and radius, selected day background, foreground and hover (Primary through System selection, TOK-005), range band, day hover, today indicator, focus color, the month turn distance, popup padding and the preset row height and selected colors |
| File Upload | 37 | drop zone radius, padding, gap, border and fills for rest, hover, drag and reject, the zone icon box, the file list gap, row radius, padding, gap, surface and borders, row icon, error and success text, the 44 px target, the row action box, icon and hover and pressed fills, and focus |
| Field and Form Layout | 31 | field label, message and column gaps, label and message type, message, error, counter warning and disabled colors; form layout section, column, field and header gaps, heading and description type and color, divider, danger zone border and heading, radius, padding and the footer save bar surface, border and gap |

Compact Calendar day cells are 36 px, below the 44 px target, the same density trade as Compact rows.

## Empty Component tokens

Nineteen additive Component definitions bring 1495 to 1514, with no change to any existing token, value, alias, mode or identity (TOK-003, proposed).

| Group | Count | Roles |
| --- | --- | --- |
| Layout | 8 | `padding` and `gap` (Density space 6), `header-gap` (space 2), `content-gap` (space 4), `content-max-inline-size` (384 px), `radius` (Surface radius), `border-width` and `border` for the `bordered` dashed outline |
| Media | 5 | `media-size` (Density base control height, 40 and 32), `media-icon-size` (large control icon, 24 and 20), `media-radius` (large control radius), `media-background` (muted surface), `media-foreground` |
| Type | 6 | `title-font-size`, `title-line-height`, `title-weight` (subheading role), `description-font-size`, `description-line-height` (body small role), `description-color` (muted foreground) |

## Templates

Templates in `packages/components/src/templates` (stat cards, chart card, usage limit, plan picker, profile menu, invoice list, notifications, comments, activity feed, onboarding checklist, search input, banner, empty state) are a composition layer over the components. They add no tokens of their own: they read existing Component, Semantic and motion roles, so every Style, color scheme, contrast, hue and density applies to them unchanged. A template that needs a value no role provides asks for a new component role through a reviewed change rather than adding a template token.

Entrance motion plays only when the element has the `animate` attribute (property `animated`, because `animate` is the built-in `Element.animate()` method) or when `play()` is called. Live arrivals such as a pushed notification or a new comment always animate, since the user or the data caused them after load.
