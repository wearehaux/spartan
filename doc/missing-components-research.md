# Missing components research

Date: 2026-12-22. Research only: nothing in Figma, code, tokens or git was changed.

## Sources and method

- **Code**: folders in `packages/components/src/components` (41 components plus `shared/`) and `packages/components/src/templates` (13 templates: activity-feed, banner, chart-card, comments, empty-state, invoice-list, notifications, onboarding-checklist, plan-picker, profile-menu, search-input, stat-cards, usage-limit).
- **Figma** (PhcMPmdpkpgxH3N83SvpBY), read-only `use_figma` calls that returned names and counts only:
  - Component pages before the first `---` page: Button, Button group, Toggle, Checkbox, Radio, Switch, Input, Textarea, Select, Native select, Slider, Tabs, Tooltip, Popover, Dropdown menu, Dialog, File upload, Alert, Badge, Card, Avatar (with Avatar group), Kbd, Icon button, Separator, Accordion, Breadcrumb, Spinner, Progress (with Meter), Drawer, Stepper, Pagination, Toast, Skeleton, Segmented control, Hover card, Combobox, Field, Date picker (with Calendar, Calendar Group, Calendar Day, Calendar Week Number), Form layout. The `Docs / Index` Components grid has 40 cards.
  - Parked pages below `---`: Close Button, Link action, Charts (Chart plus Bar, Line, Area, Pie, Donut, Radar, Radial, Legend, Tooltip), Table (Table, Cell, Head, Row, Composed), Chips (Tag), Banner (Banner, System Banner), Empty states (Empty, Empty / Media), Input group (Input Group, Addon), Input OTP (Input OTP, Slot), Headers (Page Header), Navigation (Navigation Menu, Item, Link, Content), Sidebar (Menu Button, SubItem, Group Label, Group Action, Header Button, Nav Item, Nav Group, Nested Nav Group, Sidebar, plus `Sidebar1` and `Recovery / Sidebar before slots`), Loading (Loading plus 10 private loader sets).
  - `Attio` (556:66): 26 component sets and 2 standalone components (Data value, Header cell, Table cell, Filter segment, Filter chip, Attribute picker, Operator menu, Value editor, Sort rule, Sort panel, Condition row, Filter group, Column menu, Column settings, Condition menu, Calculation menu, Column visibility item, View settings, Save changes controls, Bulk toolbar, Column label modal, Filter chip menu, Bulk more menu, Sort direction menu, Table row, Table, Header row, Multiline editor) and 27 prototype or review frames.
  - `Reference Screens` (77:2): Attio captures (onboarding "Create your workspace", Home, Tasks with filter bar, Settings with grouped settings nav, Profile and Members pages, Chats, Lists, Reports, Workflows), Haux project details redesign and its "Component gap report" (8 composition gaps), Atlas screens with a dialog, a transaction details panel.
  - `Forms / Reference studies` (637:669): 4 form studies (Time off, Payment request, Personal profile, Team plan), each as original and Spartan rebuild. No component sets.
- **Repo docs**: `doc/attio-component-report.html`, `doc/attio-build-audit.json`, `doc/attio-built-assets/` (table, filter, no-results captures).
- **Base UI** (base-ui.com/react/components, v1.10.0): 39 components plus utilities. New in v1.10.0 and marked Preview: Listbox, Password Field. Recently stabilised: Drawer (v1.3.0), OTP Field (v1.6.0). Preview filtering for Menu (v1.9.0) and Select (v1.10.0). Descriptions after Dialog came from a summarised fetch.
- **shadcn/ui** (ui.shadcn.com/docs/components): 66 components. Marked New: Code Block, Trace.
- **Altitude** (altitude.pages.dev/docs, added later the same day): 76 Lit web components by Southleft (44 atoms, 27 molecules, 5 organisms) plus 2 dashboard patterns. All beta except Theme (stable) and Alert (undeclared). Read from the components index and `llms.txt`, not each component page.

Status legend: **Figma** yes = component page before `---`; parked = only on a page below `---` or only as an `Attio /` set; no = not found. **Code** yes = a component or template folder exists. Template status is noted because a template is not a reusable primitive.

## Attio patterns observed

Command menu (Cmd K), quick actions with shortcut hints, workspace switcher, grouped sidebar with lists and favourites, record table with typed cells, header cell menu, column settings and visibility, column calculation footer, filter bar with filter chips, attribute picker, operator menu, typed value editors, advanced filter groups (nested conditions), sort rule panel, saved views with "save for everyone" split button and discard, view switcher (table, board), bulk selection toolbar, inline cell editing and multiline editor, record page header with breadcrumbs and actions, properties panel (label and value rows), activity timeline, notes and rich text, mentions, comments, tasks list with assignee filter, chats, empty "no matching records" state, settings layout with section nav, members table with role select, onboarding form, status and category tags with colours, avatars and avatar stacks, relative and exact date pickers, read-only state, value history.

## (a) Missing in both Figma and code

| Component | What it is for | Seen in | Figma | Code | Priority | Reuses |
|---|---|---|---|---|---|---|
| Command menu (palette) | Global Cmd K search and actions, grouped results, shortcut hints | Attio, shadcn (Command) | no | no | P1 | Dialog, Input, Kbd, Item, Separator, Spinner |
| Filter bar and filter builder | Add, edit and clear filters: chip per condition, attribute picker, operator menu, value editor, nested groups | Attio | parked (`Attio /` Filter chip, Filter segment, Attribute picker, Operator menu, Value editor, Condition row, Filter group) | no | P1 | Popover, Dropdown menu, Combobox, Input, Date picker, Button, Badge |
| Data table (record table) | Sortable, selectable, resizable table with typed cells, header menus, column settings, sticky header and footer | Attio, shadcn (Data Table) | parked (Table page and `Attio / Table` sets) | no | P1 | Table, Checkbox, Dropdown menu, Avatar, Badge, Pagination, Skeleton, Empty state |
| Bulk action bar | Selection count, clear, actions and overflow for selected rows | Attio | parked (`Attio / Bulk toolbar`) | no | P1 | Button, Icon button, Dropdown menu, Toolbar |
| Inline editable field (cell editor) | Click or Enter to edit a value in place, Escape cancels; typed editors per attribute | Attio | parked (`Attio / Value editor`, `Multiline editor`) | no | P1 | Input, Textarea, Select, Combobox, Date picker, Popover |
| Properties panel (property list) | Aligned label and value rows for a record: text, status, people, date, priority | Attio, Haux gap 04 | no | no | P1 | Item, Badge, Avatar, Inline editable field |
| Item (list row) | Generic row with media, title, description and trailing actions; base for menus, lists, settings rows | shadcn (Item), Attio | no | no | P1 | Avatar, Badge, Button, Icon button |
| View switcher and saved views | Switch table, board and list views; save, discard, save for everyone | Attio, Haux gap 06 | parked (`Attio / View settings`, `Save changes controls`) | no | P1 | Segmented control, Dropdown menu, Button group, Tabs |
| Multi-select and tag input | Pick several values shown as removable tags (categories, teams, members) | Attio | no | no | P1 | Combobox, Tag, Avatar |
| Context menu | Right click or long press menu on rows and cells | Base UI, shadcn, Attio | no | no | P2 | Dropdown menu (same item model) |
| Alert dialog | Confirm or destroy dialog that requires a response | Base UI, shadcn, Attio (delete record) | no (check Dialog variants) | no | P2 | Dialog, Button |
| Sort panel | Ordered sort rules with drag handle, direction and remove | Attio | parked (`Attio / Sort rule`, `Sort panel`, `Sort direction menu`) | no | P2 | Popover, Select, Icon button |
| Kanban board | Board, column header with count, collapsed column, task card | Attio, Haux gap 08 | no | no | P2 | Card, Badge, Avatar, Button, Empty state |
| Rich text editor | Formatting toolbar, editable region, placeholder and focus states | Attio (notes), Haux gap 03 | no | no | P2 | Toolbar, Toggle, Icon button, Textarea styles |
| Mentions | `@` user or record picker inside text | Attio | no | no | P2 | Combobox, Avatar, Popover |
| Toolbar | Grouped buttons and controls with roving focus | Base UI, Attio | no | no | P2 | Button, Icon button, Toggle, Separator |
| Toggle group | Single or multiple pressed toggles sharing state | Base UI, shadcn | no | no | P2 | Toggle (overlaps Segmented control) |
| Collapsible | One show and hide region, used by sidebar groups and properties | Base UI, shadcn | no | no | P2 | Accordion internals |
| Number field | Numeric input with step buttons, units and currency | Base UI, Attio (currency, numbers) | no | no | P2 | Input, Icon button, Field |
| Password field | Password input with show and hide toggle | Base UI (Preview, v1.10.0) | no | no | P2 | Input, Icon button |
| Checkbox group | Shared state and label for several checkboxes | Base UI | no | no | P2 | Checkbox, Field, Fieldset |
| Scroll area | Styled scroll container for panels and menus | Base UI, shadcn | no | no | P2 | none |
| Relative date picker | Presets like today, a week ago, custom offset, exact date | Attio | parked (`Attio / Value editor` states) | no | P2 | Date picker, Calendar, Dropdown menu |
| Listbox | Always visible single or multi select list | Base UI (Preview, v1.10.0) | no | no | P3 | Item, Checkbox |
| Menubar | Horizontal application command bar | Base UI, shadcn | no | no | P3 | Dropdown menu |
| Resizable panels | Split panes for record and list views | shadcn, Attio (side panels) | no | no | P3 | Separator |
| Message and chat bubble | Chat thread, message, scroller | shadcn (Message, Bubble, Message Scroller), Attio (Chats) | no | no | P3 | Avatar, Comments template |
| Column calculation footer | Count, sum, average per column | Attio | parked (`Attio / Calculation menu`) | no | P3 | Dropdown menu, Data table |
| Typography (prose) | Styled long-form text for notes and docs | shadcn | no (Typography specimens is a foundation page) | no | P3 | Text styles |
| Code block | Highlighted code with copy action | shadcn (New) | no | no | P3 | Icon button |
| Carousel | Sliding media list | shadcn | no | no | P3 | Icon button |
| Aspect ratio | Fixed ratio media frame | shadcn | no | no | P3 | none |
| Rating | Star or score value, an Attio attribute type | Attio | no | no | P3 | Icon button |

shadcn Direction, Marker, Questionnaire, Trace and Base UI CSP Provider, Direction Provider, mergeProps, useRender are utilities or niche pieces, not product components; they are left out of the table.

## (b) In Figma but missing in code

| Component | What it is for | Seen in | Figma | Code | Priority | Reuses |
|---|---|---|---|---|---|---|
| Table | Static table with head, row and cell; base for the data table | Attio, shadcn | parked (Table page, 5 sets) | no | P1 | Checkbox, Badge, Avatar |
| Sidebar | App navigation with groups, nested items, workspace and account slots | Attio, shadcn, Haux gap 02 | parked (Sidebar page, 14 sets) | no | P1 | Item, Collapsible, Avatar, Badge, Tooltip, Kbd |
| Page header (record header) | Title, breadcrumbs, status, identity and trailing actions | Attio, Haux gap 01 | parked (Headers, `Page Header`) | no | P1 | Breadcrumb, Badge, Avatar, Button, Button group |
| Tag (chip) | Removable, coloured category or status label | Attio, shadcn (Badge) | parked (Chips, `Tag`) | no | P1 | Badge, Icon button |
| Input group | Input with leading and trailing icons, text or buttons | Attio, shadcn, Haux gap 07 | parked (Input Group, Addon) | no (search-input template only) | P1 | Input, Icon button, Kbd |
| Button group | Joined buttons and split buttons (save for everyone) | shadcn, Attio | yes | no | P2 | Button, Icon button, Dropdown menu |
| Native select | Platform select for simple and mobile forms | shadcn | yes | no | P2 | Field, Select styles |
| Navigation menu | Top navigation with links and flyout content | Base UI, shadcn | parked (Navigation, 4 sets) | no | P2 | Popover, Item |
| Input OTP | One-time code slots | Base UI (OTP Field), shadcn | parked (Input OTP, Slot) | no | P2 | Input, Field |
| Chart | Bar, line, area, pie, donut, radar, radial with legend and tooltip | shadcn, Attio (Reports) | parked (Charts, 20 sets) | no (chart-card template only) | P2 | Card, Tooltip |
| Close button | Dismiss control for dialogs, drawers, toasts | none directly | parked | no | P3 | Overlaps Icon button; likely a preset, not a component |
| Link action | Inline text link styled as an action | none directly | parked | no | P3 | Overlaps Button link variant |

## (c) In code but missing in Figma

| Component | What it is for | Seen in | Figma | Code | Priority | Reuses |
|---|---|---|---|---|---|---|
| Banner | Page or system level message bar | shadcn (Alert), Attio | parked (Banner, System Banner) | yes (template) | P2 | Alert, Button |
| Empty state | No data or no results with action | shadcn (Empty), Attio | parked (Empty, Empty / Media) | yes (template) | P1 | Button, icons |
| Search input | Search field with icon and shortcut | Attio | no (needs Input group) | yes (template) | P1 | Input, Kbd |
| Fieldset | Grouped controls with legend | Base UI | not seen as its own set (may sit on Field or Form layout pages, unverified) | yes (`sp-fieldset`) | P2 | Field |
| Profile menu | Account menu with avatar | Attio | no | yes (template) | P2 | Dropdown menu, Avatar |
| Activity feed (timeline) | Record activity timeline | Attio | no | yes (template) | P2 | Avatar, Badge, Item |
| Comments | Comment thread and composer | Attio | no | yes (template) | P2 | Avatar, Textarea, Button |
| Notifications | Notification list and panel | Attio | no | yes (template) | P2 | Item, Avatar, Badge |
| Stat cards | KPI tiles | shadcn blocks | no | yes (template) | P3 | Card |
| Chart card | Card wrapper for a chart | shadcn blocks | no | yes (template) | P3 | Card, Chart |
| Onboarding checklist | Setup progress list | Attio onboarding | no | yes (template) | P3 | Progress, Checkbox, Card |
| Plan picker | Plan selection | Forms studies (Team plan) | no | yes (template) | P3 | Radio, Card |
| Usage limit | Quota display | none | no | yes (template) | P3 | Meter, Card |
| Invoice list | Billing history list | none | no | yes (template) | P3 | Table, Badge |

All 41 code component folders have a Figma component page or a set inside one (Avatar group on Avatar, Calendar on Date picker, Meter on Progress). Only templates and `sp-fieldset` lack Figma counterparts.

## (d) Altitude comparison

Compared with the Figma component pages as of 2026-12-22, after the FIG-009 pages (Table, Close button, Input group, Chip, Loading, Empty, Input OTP, Banner, Link) were built.

### Altitude components Spartan lacks

| Altitude | What it is for | Also in | Priority | Reuses |
|---|---|---|---|---|
| Command Palette | Cmd or Ctrl+K modal search over app actions | shadcn (Command), Attio | P1 | Dialog, Input, Kbd, Item |
| List and List Item | Stacked or row list of items with media and actions | shadcn (Item), Attio | P1 | Avatar, Badge, Button |
| Menu and Menu Item | Standalone vertical menu with arrow keys and collapsible groups | Base UI | P2 | Dropdown menu item model |
| Input Stepper | Numeric field with decrease and increase buttons | Base UI (Number field) | P2 | Input group, Icon button |
| Search | Search field with clear button and suggestions | Attio, code search-input template | P1 | Input group, Combobox |
| Checkbox Group | Fieldset of related checkboxes under one legend | Base UI | P2 | Checkbox, Fieldset |
| Date & Time Picker, Time Selector List | Date field with a list of time slots | none | P2 | Date picker, Calendar |
| Stat | KPI tile with headline value and change line | code stat-cards template | P2 | Card, Delta |
| Delta | Signed change indicator with direction caret | none | P2 | Badge |
| Sparkline | Word-sized trend line without axes | none | P3 | Charts (parked) |
| Segmented Bar | One whole split into its parts in a single bar | none | P3 | Meter, Charts |
| Theme Switcher | Menu that switches colour mode | none | P3 | Dropdown menu |
| Heading, Text Block | Heading typography and styled long-form copy | shadcn (Typography) | P3 | Text styles |
| Footer | Page footer landmark | none | P3 | Separator, Link |
| Logo | Product wordmark in a link | none | P3 | none |
| Testimonial | Quotation with attribution | none | P3, likely skip | Avatar |

### Parked in Spartan

Side Nav (Sidebar), Header (Headers), Bar Chart, Line Chart and Candlestick Chart (Charts).

### Covered under another name

| Altitude | Spartan |
|---|---|
| Toggle | Switch |
| Toggle Button | Toggle |
| Range | Slider (two-thumb range not checked) |
| Divider | Separator |
| Field Note | Field |
| Dropdown Panel | Popover and Dropdown menu surfaces |
| Accordion Panel, Breadcrumbs Item, Pagination Item, Stepper Item, Tab, Tab Panel | Parts of Accordion, Breadcrumb, Pagination, Stepper, Tabs |
| Radio Group | Radio |
| Meter | Progress page (Meter) |
| Empty State | Empty |
| Chip, Link, Banner, Table, Combobox, Calendar, File Upload | Same names |

### Not a Figma component

Focus Trap (behaviour only), Icon (Assets and icon sets page), Layout (auto layout), Theme (variable modes and the code theme API).

### Patterns worth studying

Product Inventory Dashboard (Side Nav shell, KPI tiles, charts, filterable stock table) and Stock Trader Dashboard (compact density, candlestick chart, order ticket, positions and watchlist tables). Both show how Table, Stat and charts compose.

### What Altitude adds to the P1 list

Command Palette, List and Item, and Search were already P1 from Attio and shadcn. Altitude confirms them. It adds Stat with Delta and time selection on Date picker as P2 items not raised by the other sources.

## Duplicates and overlaps

- **Loading page vs Spinner**: the parked Loading page has 10 private loader styles; Spinner is the live component. Decide whether Loading becomes Spinner variants or is retired.
- **Chips / Tag vs Badge**: Tag adds remove and colour; consider a Badge variant with a remove slot instead of a second component.
- **Segmented control vs Tabs vs Toggle group**: all express one choice among options. Segmented control can cover the single-select Toggle group case; multi-select Toggle group is the remaining gap.
- **Combobox vs Autocomplete vs Select filtering vs Listbox**: Base UI now has four overlapping pickers. Spartan has Select and Combobox; add multi-select to Combobox rather than new primitives.
- **Hover card vs Preview card**: same pattern, different names (Base UI calls it Preview Card).
- **Banner**: parked Figma Banner and System Banner, a code `banner` template, and the Alert component overlap.
- **Empty states**: parked Figma `Empty` vs code `empty-state` template; the Haux gap report also asks for a compact empty section.
- **Close Button vs Icon button** and **Link action vs Button**: both parked pages look like presets of live components.
- **Native select vs Select**: intentional pair, but document when to use which.
- **Progress vs Meter**: both live; keep, but document the difference (task status vs measured value).
- **Dropdown menu vs Context menu**: share one item model; Context menu should reuse Dropdown menu parts.
- **Drawer vs Sheet**: shadcn has both; Spartan Drawer covers Sheet.
- **Attio sets vs Table page**: `Attio / Table`, `Table row`, `Table cell`, `Header cell` duplicate the parked Table page sets. Pick one source before building the data table.
- **Sidebar page hygiene**: `Sidebar1` and `Recovery / Sidebar before slots` look like leftovers next to `Sidebar`.
- **Search input template vs Input group**: the template should become a composition of Input group once that exists.

## P1 list

1. Command menu
2. Data table (with Table as its base)
3. Filter bar and filter builder
4. Bulk action bar
5. Inline editable field
6. Properties panel
7. Item (list row)
8. View switcher and saved views
9. Multi-select and tag input (with Tag)
10. Sidebar
11. Page header
12. Input group (and Search input on top of it)
13. Empty state (Figma side)

## Limits

- Figma reads returned names only; variant completeness of parked sets was not checked.
- "Alert dialog" and "Fieldset" were not checked against Dialog and Field variant properties.
- Base UI descriptions after Dialog came from a summarised page fetch.
- Attio behaviour comes from the repo report and captures, not a new live session.
- Altitude names and descriptions come from its components index and `llms.txt`; individual component pages were not opened.
