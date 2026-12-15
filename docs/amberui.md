# AmberUI

AmberUI is Amber Hub's design system: the visual and component language for the Hub and
every app it serves. It is dark by default, rounded throughout, built on gray depth, and
uses one confident accent.

This document is the source of truth for implementing AmberUI in code.
Code implements this document. If code and this document disagree, fix one of them in the
same change. Don't leave them drifting.

## 1. Principles

1. **Dark by default.** Every screen is built for low-light, screen-first use. There is no
   light mode, and none is planned.
2. **Depth through gray.** Neutral steps build hierarchy and separation. Separation never
   relies on blur or transparency.
3. **Rounded, always.** Every surface, control and container is rounded. Nothing ships with
   a sharp corner.
4. **One accent, used with intent.** Orange marks the single most important action on a
   screen. It is never decoration and never a large surface fill.

## 2. Tokens

Every token is a CSS custom property prefixed `--amber-`. Components and apps use tokens,
never raw values.

### 2.1 Grayscale

There are eight steps, dark to light. Every surface in the product maps to one of them.
The deck's principles page says "twelve"; the eight below are the real scale.

| Token                    | Value     | Use                                         |
| ------------------------ | --------- | ------------------------------------------- |
| `--amber-canvas`         | `#0A0A0A` | page background (E0)                        |
| `--amber-base`           | `#111111` | content panels on the canvas                |
| `--amber-card`           | `#1D1D1D` | cards, inputs, top bar, drawer (E1)         |
| `--amber-raised`         | `#2F2F2F` | raised controls, dialogs, hairlines (E2/E3) |
| `--amber-border`         | `#454545` | control borders, unchecked toggles          |
| `--amber-text-muted`     | `#6B6B6B` | disabled text, placeholders, section labels |
| `--amber-text-secondary` | `#C6C6C6` | body copy, inactive navigation              |
| `--amber-text-primary`   | `#F5F5F3` | headings, values, active text               |

### 2.2 Accent

| Token                 | Value     | Use                                                     |
| --------------------- | --------- | ------------------------------------------------------- |
| `--amber-accent-600`  | `#E67A00` | pressed state of accent controls                        |
| `--amber-accent-500`  | `#FF8C00` | **the** accent: primary buttons, checked toggles, focus |
| `--amber-accent-400`  | `#FFA733` | accent text on tinted fills; hover of accent controls   |
| `--amber-accent-300`  | `#FFC066` | rare highlights                                         |
| `--amber-on-accent`   | `#111111` | text and icons on accent-500 [measured]                 |
| `--amber-accent-tint` | `#3C2C18` | "selected" fill: active nav item, badges [measured]     |

Use the accent for primary buttons and calls to action, and for active, selected and focus
states. Use it sparingly, and never as a large surface fill.

### 2.3 Status

These are the only hues besides orange. They're reserved for feedback and never used for
surfaces or branding.

| Token             | Value     | Use                             |
| ----------------- | --------- | ------------------------------- |
| `--amber-success` | `#3DDC84` | confirmations, completed states |
| `--amber-warning` | `#F5C518` | caution, approaching limits     |
| `--amber-error`   | `#FF5C5C` | failures, destructive actions   |
| `--amber-info`    | `#C6C6C6` | neutral, non-urgent messages    |

### 2.4 Typography

The only family is **Inter**, self-hosted. Never load it from a third-party CDN. Code in
Markdown (4.19, derived) is the one exception: it uses the system monospace stack, which loads
no font.

| Token prefix                | Weight | Size | Line height | Use                                                           |
| --------------------------- | ------ | ---- | ----------- | ------------------------------------------------------------- |
| `--amber-type-display-*`    | 800    | 48px | 56px        | page hero, one per screen at most                             |
| `--amber-type-heading-*`    | 700    | 36px | 44px        | page titles                                                   |
| `--amber-type-subheading-*` | 600    | 22px | 28px        | section and card titles                                       |
| `--amber-type-body-*`       | 400    | 16px | 24px        | descriptions, table cells, body copy                          |
| `--amber-type-caption-*`    | 500    | 13px | 18px        | timestamps, labels, metadata                                  |
| `--amber-type-overline-*`   | 500    | 13px | 18px        | section labels: uppercase, `letter-spacing: 0.12em` [derived] |

Each style exposes `-size`, `-weight` and `-line-height`. Buttons and nav items use body
size at weight 600.

### 2.5 Spacing and grid

There is a 4px base scale. Use only these values for padding, gaps and margins.

| Token              | Value |
| ------------------ | ----- |
| `--amber-space-1`  | 4px   |
| `--amber-space-2`  | 8px   |
| `--amber-space-4`  | 16px  |
| `--amber-space-6`  | 24px  |
| `--amber-space-8`  | 32px  |
| `--amber-space-12` | 48px  |

The grid has 12 columns with a 24px gutter. Page margins are 80px on desktop (≥1280px),
32px on tablet (768–1279px) and 16px on phone (<768px).

### 2.6 Corner radius

| Token                 | Value  | Use                                                         |
| --------------------- | ------ | ----------------------------------------------------------- |
| `--amber-radius-sm`   | 8px    | small controls: checkbox (6px, see below), nav items, chips |
| `--amber-radius-md`   | 14px   | inputs, selects                                             |
| `--amber-radius-lg`   | 20px   | cards, panels                                               |
| `--amber-radius-xl`   | 28px   | large panels, top bar, drawer, dialogs                      |
| `--amber-radius-2xl`  | 36px   | hero tiles, app icons                                       |
| `--amber-radius-full` | 9999px | buttons, pills, avatars, switches, radios                   |

Radius scales with control size. The checkbox (20px) uses 6px; that's the only exception.

### 2.7 Elevation

Each level pairs a surface step with a shadow.

| Token                 | Shadow                        | Surface       | Use                     |
| --------------------- | ----------------------------- | ------------- | ----------------------- |
| `--amber-elevation-0` | none                          | canvas / base | page, content panels    |
| `--amber-elevation-1` | `0 6px 16px rgba(0,0,0,.35)`  | card          | cards, top bar, drawer  |
| `--amber-elevation-2` | `0 14px 30px rgba(0,0,0,.45)` | raised        | menus, popovers, toasts |
| `--amber-elevation-3` | `0 26px 54px rgba(0,0,0,.55)` | raised        | dialogs                 |

### 2.8 Focus

Every focusable element shows the same focus ring when focused from the keyboard
(`:focus-visible`): a 1px `--amber-accent-500` border or outline, plus a 3px outer ring
`--amber-focus-ring: 0 0 0 3px rgba(255,140,0,.18)`. Focus is never removed without a
replacement.

### 2.9 Motion

| Token                     | Value                    | Use                      |
| ------------------------- | ------------------------ | ------------------------ |
| `--amber-duration-fast`   | 120ms                    | hover, press, toggle     |
| `--amber-duration-normal` | 200ms                    | dialogs, drawers, toasts |
| `--amber-easing`          | `cubic-bezier(.2,0,0,1)` | everything               |

Under `prefers-reduced-motion: reduce`, durations are 0ms.

## 3. Iconography

Icons sit on a 24px grid with a 2px stroke and rounded caps and joins. The library is
**Lucide** (ISC licence), which matches this spec by default. Icons inherit `currentColor`.
Icon-only controls always have an accessible name.

## 4. Components

All sizes are in CSS px. Interactive controls are at least 44px tall, or have a 44px hit
area. Every component is reachable and usable from the keyboard.

### 4.1 Button

The button is a pill (`radius-full`), 48px tall, with 24px inline padding and body text at
weight 600. An optional leading or trailing icon sits 8px from the label.

| Variant   | Fill                                                                          | Text         | Notes                                                                  |
| --------- | ----------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------- |
| primary   | accent-500                                                                    | on-accent    | at most one per screen or dialog; hover accent-400, pressed accent-600 |
| secondary | one step above its surface (raised on canvas, base or card; border on raised) | text-primary | 1px border one step above the fill                                     |
| ghost     | none                                                                          | accent-500   | hover: accent-tint fill                                                |
| danger    | error                                                                         | on-accent    | destructive confirmations only                                         |

- **Disabled:** card fill, text-muted, no border, `cursor: not-allowed`, not focusable via
  the `disabled` attribute.
- **Loading:** keeps its width, shows a spinner in place of the label, and is
  `aria-busy="true"`.
- **Size `sm`:** 36px tall, 16px inline padding, caption-size text. Use it in
  dense rows only.
- **Hover and pressed beyond the table** [derived]:
  - secondary hover moves the fill one step up (border, or text-muted on raised), and
    pressed moves it one step down (card, or raised on raised);
  - ghost pressed keeps the accent-tint fill with accent-600 text;
  - danger has no hover or pressed change, because no token exists for one.
- **Spinner colours in a button** [derived]: the in-button spinner (4.11) uses the raised
  track and accent-500 arc, and in the primary button the accent-600 track and on-accent arc.
- **Form and link buttons** [derived]:
  - `type` (`button`, `submit` or `reset`) defaults to `button`; a loading `submit` or `reset`
    button does not submit or reset its form, so a form can't be sent twice;
  - with `href` the button is an `<a>`; with `as` it renders that component, such as a router
    link, which receives whichever of `to` and `href` were given, like the nav item (4.9);
    without `as`, a string `to` becomes the `href`. `@amber-hub/ui` never imports `vue-router`;
  - a disabled link has no `href` and is `aria-disabled`; a disabled or loading `as` link
    renders a bare `<a>` instead of the component, so it can't navigate.

- **Icon-only on phones** [derived]: `iconOnlyOnPhone` lets a button with a leading icon,
  such as the account button at the end of a top bar, shrink to that icon inside an
  `AmberAppShell` in phone size (below 768px). It is then a 48px circle (36px for `sm`) with
  the same fill and states; the label stays as its accessible name, visually hidden, and a
  trailing icon is hidden. Outside a shell, in wider sizes, or without a leading icon it is an
  ordinary button. It follows the shell's size class, not the window width.

**Icon button:** circular, 48px, with a raised fill and a 20px icon. A notification dot
(8px, accent-500) sits at the top right when flagged. It requires `aria-label`. Its hover
(border fill) and pressed (card fill) follow the secondary button [derived].

- **Icon button as a link** [derived]: like the button (4.1), `href`, `to` and `as` make it an
  `<a>` or the given component, such as a router link for a Back button; a disabled link has no
  `href`, is `aria-disabled` and takes the disabled look.
- **Icon button `sm`** [derived]: 36px with a 16px icon, for dense rows such as table row
  actions (4.15). An invisible 4px overhang keeps the 44px hit area. Fill, states and dot are
  the same as the default size.

### 4.2 Text input

The input is 48px tall, uses `radius-md` and 16px inline padding. It has a card fill, a 1px
raised border, body text in text-primary and a text-muted placeholder.

- **Focused:** accent-500 border plus the focus ring.
- **Disabled:** base fill, a 1px border just above base, and text-muted.
- **Error:** error border, plus an error message below it in caption size, in
  error colour, linked with `aria-describedby`.
- **Field:** a label above the input (caption, text-secondary, 8px gap) and an
  optional hint below (caption, text-muted). A label is required, either visible or as
  `aria-label`.
- **Leading icon and focus over error** [derived]: a leading icon is 20px, text-muted and
  sits 16px from the start edge, with the text starting 8px after it. While focused, the
  focus styling (accent-500 border plus ring) wins over the error border.
- **Prefix, suffix and trailing control** [derived]: for amounts and similar fields.
  - `prefix` is a short sign or unit before the text, such as "×" on a quantity, in body
    text-muted, 16px from the start edge, with the text starting 8px after it. Like the suffix,
    it's part of the input's description, read before the suffix. A field has a leading icon or
    a prefix, not both; with both, the icon shows.
  - `suffix` is a short unit such as "€" or "kg", in body text-muted, 16px from the end edge.
    It's part of the input's description (`aria-describedby`), so it's read with the field.
  - The `trailing` slot holds one small control inside the field's end, such as an `sm` icon
    button (4.1) that flips an amount between asset and liability. The button sits 6px from the
    end edge, centred in the 48px input; a suffix sits 8px before it.
  - The input's end padding grows so text never runs under the suffix or the control.
- **Multi-line** [derived]: `AmberTextArea` is the text input for text longer than a line, such
  as a note's Markdown. It has the same fill, border, radius, type, label, hint, error, focus
  and disabled states, with 12px block padding and the usual 16px inline padding.
  - It's `rows` lines tall (default 4, never under 48px) and scrolls inside once the text is
    longer; the user can drag it taller.
  - With `autoGrow`, it starts `rows` lines tall and grows with its text instead, so a long text
    scrolls with the page, not inside the field. It has no drag handle then.
  - Long words and URLs wrap, so the text never scrolls sideways. There's no leading icon,
    prefix, suffix or trailing control.

### 4.3 Select

The select looks the same as the text input, with a trailing chevron-down icon in
text-muted. Version 1 wraps a native `<select>` for accessibility and mobile behaviour.
The chevron is 20px and sits 16px from the end edge [derived].

- **Placeholder** [derived]: forms that start with nothing chosen give `placeholder`, such as
  "Choose a location". It's a disabled first option, shown in text-muted while the value
  (`null` or `undefined`) matches no item, so the select never looks as if the first item were
  chosen. It can't be picked again once a value is chosen; to clear a value, set it to `null`.

### 4.4 Switch, checkbox, radio

- **Switch:** a 36×20 track with a 16px knob (`radius-full`). Off: raised track, knob
  text-secondary. On: accent-500 track, white knob. It has `role="switch"` and
  `aria-checked`.
- **Checkbox:** a 20px box with a 6px radius. Unchecked: 1.5px border-colour outline.
  Checked: accent-500 fill with an on-accent check icon. It supports `indeterminate`.
- **Radio:** a 20px circle. Unselected: 1.5px border-colour outline. Selected: 1.5px
  accent-500 ring with a 8px accent-500 dot. Radios are grouped in a radio group with arrow-key
  navigation.
- **Labels:** each control has a label to its right, 12px from the control, in body
  text-secondary. The whole row is the click target (≥44px).
- **Switch, checkbox and radio details** [derived]:
  - the on-state switch knob uses text-primary, because there is no white token;
  - the check and dash icons are 14px Lucide `Check` and `Minus`;
  - an indeterminate checkbox (it wins over checked) has the checked fill with the dash
    instead of the check;
  - disabled loses the accent and keeps the on/off position: the switch track is card with a
    text-muted knob, the checkbox and radio outlines are raised, a checked checkbox is a raised
    fill with a text-muted icon, a selected radio has a raised ring and dot, and the label is
    text-muted;
  - a radio group's label sits above the radios in caption size, text-secondary, 8px from them,
    and the group is named by it with `aria-labelledby`;
  - arrow keys move between the enabled radios of a group, wrap at both ends and skip disabled
    radios.

### 4.5 Card

A card has a card fill, `radius-lg` (`radius-xl` when it's a page-level panel), elevation
1 and 32px padding. Its title is subheading, text-primary. Its body is body
text-secondary. A card holds at most one primary action, aligned to the start of the
card. Header, body and actions are spaced 16px apart.

- **Card details** [derived]:
  - the card has three slots, `title`, the default body and `actions`, and renders each
    wrapper only when its slot has content;
  - title, body and actions are a flex column with a 16px gap, and the actions sit in a row
    aligned to the start with a 16px gap;
  - the `panel` prop switches the radius to `radius-xl`.
- **Interactive card** [derived]: a card that opens something, such as an asset in a grid of
  assets.
  - It's a summary tile, such as a name and a total, so it's tighter than a content card: 24px
    padding and 8px between its title and body.
  - With `interactive`, the card shows a raised fill on hover and the focus ring (with its
    accent outline) while its link has keyboard focus. Pressing returns it to the card fill.
  - It holds one link or button with the global class `amber-card__link`, usually inside the
    card's heading, such as `<h2><button class="amber-card__link">Gold bar</button></h2>`. The
    link stretches over the whole card, like the table's row link (4.15), so the whole card is
    the click target while the heading stays a heading and the link keeps its own name.
  - The link is unstyled: it takes the text style of where it sits.

### 4.6 Badge

A badge is a pill with accent-tint fill, accent-400 text in caption size at weight 600,
and 4px × 12px padding. It marks a selected or active state, such as "Active plan".
Status-coloured badges use the status colour as text on a raised fill.

- **Badge details** [derived]:
  - the optional `status` prop (`success`, `warning`, `error`, `info`) gives the raised fill
    and the status colour as text; without it the badge is the accent one;
  - the badge is an inline-flex `span` with the label in its default slot.

### 4.7 Status message

This is an inline feedback message. It has a raised fill, `radius-md`, 16px padding, a
24px circular status icon in the status colour (check, exclamation, x or info glyph, drawn
in canvas colour), and body text in text-primary. It needs
`role="status"` (success, info) or `role="alert"` (warning, error). It can optionally be dismissed.

- **Status message details** [derived]:
  - the `variant` defaults to `info`;
  - the status icons are the Lucide `CircleCheck`, `CircleAlert`, `CircleX` and `Info`, drawn
    as a 24px status-coloured disc with the icon's own circle hidden and a canvas-coloured
    glyph, because Lucide has no bare exclamation or info glyph;
  - the layout is a row aligned to the top with a 16px gap;
  - the dismiss button appears with `dismissible` and is a plain 20px Lucide `X`, text-secondary,
    on a transparent background, with a 44px hit area and the standard focus ring;
  - its `aria-label` is "Dismiss" unless `dismissLabel` says otherwise;
  - it emits `dismiss` and doesn't hide itself, because the parent owns that state.

### 4.8 Dialog

A dialog has a raised fill, `radius-xl`, elevation 3, 32px padding and a width of
min(480px, 100% − 32px). The title is subheading text-primary. The body is body
text-secondary. Actions are aligned to the end, 8px apart, with the primary action last.

- **Scrim:** `rgba(0,0,0,.6)` over the page.
- **Behaviour:** it's a modal with `role="dialog"`, `aria-modal="true"`, and is
  labelled by its title. Focus moves inside on open and is trapped there. Escape and
  clicking the scrim close it unless it's marked persistent. Focus returns to the trigger
  on close.
- **Confirm dialog:** a title, a message, Cancel (secondary) and Confirm (primary, or
  danger for destructive actions). It resolves to true or false.

- **Dialog details** [derived]:
  - `AmberDialog` takes `v-model` for the open state, a `title` prop (or `title` slot), a default
    body slot and an `actions` slot, and renders the body and actions wrappers only when their
    slot has content; `persistent` turns off closing by Escape and scrim click;
  - it is a native `<dialog>` opened with `showModal()`, so it sits in the top layer, makes the
    page inert and works inside a shadow root;
  - it sets `margin: auto` itself, the browser's own centring for a modal, so a host page's CSS
    reset (such as `* { margin: 0 }`) can't pin it to the top-left corner;
  - all content and padding sit in a `.amber-dialog__panel` wrapper, so a click whose
    `pointerdown` and `click` both target the `<dialog>` itself is a scrim click, and a text
    selection drag that ends outside does not close it;
  - the scrim is a literal `rgba(0, 0, 0, 0.6)` on `::backdrop` rather than a token, because a
    custom property on `::backdrop` only resolves in recent browsers;
  - the component records the focused element, looking through open shadow roots, and focuses
    it again after closing;
  - `AmberConfirmDialog` takes `title`, `message`, `confirmLabel` (default "Confirm"),
    `cancelLabel` (default "Cancel") and `destructive`; Cancel comes first and gets initial
    focus; it emits `result` (`true` for Confirm, `false` otherwise) once per close, then
    `update:modelValue`;
  - an app or the Hub wraps its root content in one `AmberConfirmHost`, inside its shadow root,
    and any component below it calls `useConfirm()` to get `confirm(options)`, which returns a
    `Promise<boolean>`;
  - confirms requested while one is open are queued and open one after another, each promise
    resolving once.
- **Wide dialog, scrolling and start actions** [derived]:
  - `size="lg"` widens the dialog to min(960px, 100% − 32px), for forms with rows of fields,
    such as a month of net worth entries. The default `md` is the 480px dialog;
  - the dialog is at most the viewport height minus 32px. When the content is taller, only the
    body scrolls, so the title and the actions stay in view. The scroll area reaches the
    panel's edges, so field focus rings aren't clipped;
  - an `actions-start` slot puts a secondary action at the start of the actions row, such as
    "Delete month" beside Cancel and Save. On phones (below 768px) it takes a row of its own
    above the other actions, so they stay together at the end.
- **Bottom sheet on phones** [derived]:
  - below 768px every dialog (both sizes) is a bottom sheet: full width, anchored to the bottom
    edge, `radius-xl` on the top corners only, 24px padding, and at most the viewport height
    minus 24px, so a sliver of the page stays visible above it. It slides up from the bottom
    edge (normal duration) instead of fading in;
  - the panel's bottom padding adds `env(safe-area-inset-bottom)`, so the actions clear the
    home indicator of a phone with no home button;
  - the actions share their row equally, so Cancel and Save are both wide, easy thumb targets;
    a start action's row does the same.

### 4.9 Top navigation bar

The top bar is 72px tall, with a card fill, `radius-xl` and elevation 1, and sits within
the page margins. From the start: the name (subheading 600 text-primary), then section links (body, weight 500, text-secondary). The
active section is accent-500 text at weight 600, with `aria-current="page"`. At the end:
icon buttons and the avatar, all with 48px targets.

- **Top bar details** [derived]:
  - `AmberTopBar` takes `appName`, `navLabel` (default "Sections") and `menuLabel` (default
    "Open navigation"); the default slot holds the section links inside a `<nav>` labelled by
    `navLabel`, and the `end` slot sits at the end edge;
  - a `start` slot sits after the menu button and before the name, for a leading action
    such as a Back icon button; its wrapper is rendered only when the slot has content;
  - links are `AmberNavItem`s: an `<a>` with `href` (or a string `to`), or, with `as`, any
    component such as a router link, which receives whichever of `to` and `href` were given;
    `active` sets `aria-current="page"` and the `amber-nav-item--active` class, and wins over a
    component's own `aria-current`; `@amber-hub/ui` never imports `vue-router`, so callers pass
    the link component through `as`;
  - the same `AmberNavItem` serves the drawer and is styled by its container: in the top bar
    it is body size, weight 500, text-secondary with a 48px target, and the nav scrolls
    horizontally when the links do not fit, so no link is hidden on phones;
  - inside an `AmberAppShell` in narrow mode the bar starts with an `AmberIconButton` (Lucide
    `Menu`) that has `aria-label` set to `menuLabel`, `aria-expanded` for the overlay drawer and
    `aria-controls` set to the drawer's id; outside a shell, or when the shell is wide, there is
    no menu button;
  - the shell and the bar share state through an injection key (`components/appShell.ts`).

### 4.10 Left navigation drawer

The drawer has a card fill and `radius-xl`, and is 280–320px wide on desktop (default
288px). Below 1024px it hides behind a menu icon button in the top bar and opens as an
overlay with a scrim.

- **Header:** the name, optional. Leave it out where the top bar already names the area,
  such as a settings page.
- **Sections:** an overline label (text-muted), followed by nav items.
- **Nav item:** 44px tall, `radius-sm`, 20px inline padding, body text-secondary. Hover:
  raised fill. Active: accent-tint fill, accent-400 text at weight 600,
  `aria-current="page"`.
- **Account switcher:** pinned to the bottom and separated by a 1px raised hairline. It
  shows a 44px avatar circle (raised), the name in body text-primary and a trailing
  chevron-right.

- **Drawer details** [derived]:
  - `AmberNavDrawer` takes an optional `appName` and `label` (default "Main") and renders a
    `<nav>` of 288px width as a flex column: the header (only with `appName`), the default slot (the sections) in an area that scrolls
    vertically, and an `account` slot whose pinned wrapper is rendered only when the slot has
    content;
  - `AmberNavSection` takes `label` and renders a `role="group"` labelled (`aria-labelledby`, a
    unique id) by its overline label, uppercase with `letter-spacing: 0.12em` in text-muted; its
    `AmberNavItem`s follow it in the default slot, where the caller controls `as`, `to` and
    `active`;
  - `AmberAccountSwitcher` takes `name` and renders a full-width `<button type="button">` that
    emits `click` and does nothing else; its avatar circle shows the uppercased first letters of
    the first two words of `name`, because there is no image source;
  - hover (`:hover`, `.amber-is-hover`) is a raised fill, active is an accent-tint fill with
    accent-400 text at weight 600, and keyboard focus uses the standard focus ring (section 2.8);
  - the overlay scrim is `rgba(0, 0, 0, 0.6)`, declared once in a selector list shared with the
    dialog's `::backdrop`, so it is still the only raw colour.

**App shell** [derived]: `AmberAppShell` lays out the top bar, the drawer and the page
(`top-bar`, `drawer` and default slots).

- It reads its own border-box inline size, from `getBoundingClientRect()` on mount and then a
  `ResizeObserver`, never the window width, and sets a size class: `amber-app-shell--phone`
  (<768px, 16px inline margins), `--tablet` (768-1279px, 32px) or `--desktop` (≥1280px, 80px).
  It also sets `amber-app-shell--narrow` below 1024px.
- The top bar sits across the full width inside the margins, 24px above the body (16px block
  padding in phone size, 24px otherwise). In wide mode the body has the 288px drawer column and
  the content area with a 24px gap; in narrow mode it has only the content area.
- The body grows to fill the shell, and in wide mode the drawer stretches to the body's full
  height, so a shell that fills the page (such as with `amber-grow` in a flex column) gives a
  drawer that runs to the bottom of the screen. The overlay drawer in narrow mode is the
  screen's height less 16px above and below.
- The content area is a `<main>` with a 12-column grid (24px column and row gap); pages place
  their children with `grid-column: span N`.
- In narrow mode the menu button opens the drawer as an overlay that covers the shell's own box
  (not the window), with a scrim and the drawer at the start edge, inset by the margin and no
  taller than the visible viewport. It slides in over `--amber-duration-normal`. It is not modal:
  there is no focus trap.
- On open, focus moves to the first focusable element in the drawer. Escape, a click on the
  scrim and a click on one of the drawer's nav items close it, and focus returns to the menu
  button. Closing on a nav item matters where the shell stays mounted across routes, so the
  drawer doesn't stay over the page that was just picked. If the shell becomes wide while it is
  open, the overlay closes and the drawer moves back into the body.

### 4.11 Spinner

The spinner shows that something is in progress when you can't tell how long it will
take.

- **Sizes:** 16px (inline text, `sm` buttons), 20px (default, buttons), 32px (a section or
  page that is loading).
- **Drawing:** a 2px ring. The track is raised and the arc is accent-500, covering a
  quarter of the circle. It turns once every 800ms at linear speed. Inside an accent fill
  (a loading primary button), the track is accent-600 and the arc is on-accent.
- **Reduced motion:** it keeps turning, because it is the only sign of progress, but
  slows to one turn every 1.6s.
- **Delay:** in sections and pages, it appears only after 300ms, so fast loads don't
  flicker. Inside buttons there's no delay.
- **Accessibility:** `role="progressbar"`, without `aria-valuenow`, with `aria-label`
  ("Loading" by default). Inside a button that is already `aria-busy`, it's
  `aria-hidden`.
- **Use:** use it for actions and refreshes. For the first load of a content area, use
  skeletons (4.17).

- **Spinner details** [derived]:
  - the `size` prop is 16, 20 or 32, and `onAccent` selects the accent-fill colours;
  - the `delay` prop (default on) holds the spinner back for 300ms, and `delay: false` shows it
    at once, as the button does;
  - while it waits, the spinner keeps its space but is `visibility: hidden`, so the layout
    doesn't jump and it stays out of the accessibility tree.

- **Loading state** [derived]: for a section or page that is loading and whose layout isn't
  known yet, so skeletons can't copy it (such as an app's frontend loading in the Hub).
  `AmberLoadingState` takes `label` (default "Loading…") and lays out like the empty state
  (4.16): a centred column, at most 400px wide, with 48px vertical padding, holding a 32px
  spinner and, 16px below, the label in body text-secondary. The whole state appears after
  300ms and keeps its space with `visibility: hidden` while it waits. It is a
  `role="status"` live region with `aria-busy="true"`, and the visible label names it, so the
  spinner inside is `aria-hidden`.

### 4.12 Toast

A toast briefly confirms something that just happened, such as "Entry saved", without
interrupting.

- **Container:** raised fill, `radius-md`, elevation 2 and 16px padding. Its width is at
  least 280px and at most min(480px, 100% − 32px).
- **Anatomy, start to end:** an optional 24px status icon (as in 4.7), the message in
  body text-primary (it wraps and isn't truncated), an optional single action (ghost
  button, `sm`) and a close icon button (`sm`).
- **Variants:** neutral (no icon), success, info, warning, error.
- **Position:** bottom-centre, 24px above the bottom of the viewport plus the device's
  safe area. At most three show at once, stacked with 8px gaps and the newest at the
  bottom. A fourth closes the oldest.
- **Timing:** neutral, success and info close after 5s. Warning, error and any toast with
  an action stay until dismissed. The timer pauses while hovered, while focus is inside
  the toast, and while the page is hidden.
- **Motion:** it enters fading in and rising 8px (normal duration), and exits fading out
  (fast duration).
- **Accessibility:** each app renders one live region once at its root. Neutral, success
  and info toasts are announced politely (`aria-live="polite"`); warning and error use
  `role="alert"`. A toast never takes focus. Its action and close button can be reached
  by keyboard, and Escape closes it while focus is inside.
- **Use:** use toasts for outcomes of the user's own actions. Never use one for an error
  the user must fix in a form; that belongs in the field (4.2) or a status message (4.7).

- **Toast details** [derived]:
  - an app or the Hub wraps its root content in one `AmberToastHost`, inside its shadow root;
    it renders the live region (`role="region"`, `aria-live="polite"`, labelled
    "Notifications" unless `label` says otherwise) and any component below it calls
    `useToast()` to get `show(options)`, which returns an id, and `dismiss(id)`;
  - `show` takes `message`, `variant` (default `neutral`), an optional
    `action: { label, onClick }` and `closeLabel` (default "Close"); the action runs its
    `onClick` and then closes the toast;
  - `AmberToast` is the single toast, used by the host and on its own in the gallery; its
    `duration` prop overrides the timing in milliseconds, or `false` to stay;
  - warning and error toasts carry `role="alert"`, which overrides the polite region;
  - the status icons are drawn as in the status message details (4.7);
  - the close button is a transparent 36px circle with a 16px Lucide `X` in text-secondary
    and a 44px hit area, because the icon button's raised fill would vanish on the raised
    toast; its hover and pressed fills follow the icon button;
  - the action and close buttons overlap the padding by 6px, so a one-line toast is 56px
    tall;
  - the minimum width is min(280px, 100%), so a toast never overflows a narrow container;
  - the region is `position: fixed` at `z-index: 1000`, and other toasts slide into place
    (normal duration) when one closes.

### 4.13 Menu

A menu is a short list of actions that opens from a button, such as the user menu or a
row's "more" actions.

- **Trigger:** any button. While open it has `aria-haspopup="menu"` and
  `aria-expanded="true"`.
- **Panel:** raised fill, `radius-md`, elevation 2 and 8px padding. Its width is at least
  200px (or the trigger's width, if larger) and at most 320px. Its height is at most 50%
  of the viewport, and it scrolls beyond that. It opens 8px below the trigger, aligned to
  its start, and flips above or to the end when there isn't room. It uses the browser's
  top layer (the `popover` attribute), so containers don't clip it and it works inside a
  shadow root.
- **Item:** 44px tall, `radius-sm`, 16px inline padding, body text-secondary. It can have
  a 20px leading icon (text-muted) and trailing caption text (text-muted), such as a
  shortcut.
  - Hover or keyboard highlight: card fill, text-primary.
  - Disabled: text-muted. It's skipped by arrow keys and can't be activated.
  - Destructive: error text and icon.
  - Checkable items (`menuitemcheckbox`, `menuitemradio`) show a trailing check in
    accent-500 when on.
- **Separator and group label:** a 1px raised hairline with 8px above and below; group
  labels use the overline style in text-muted.
- **Keyboard:**
  - Enter, Space or ↓ on the trigger opens the menu and highlights the first item. ↑
    opens it and highlights the last.
  - ↑ and ↓ move through items and wrap at the ends. Home and End jump to the first and
    last item. Typing a letter jumps to the next item that starts with it.
  - Enter or Space activates an item and closes the menu.
  - Escape closes the menu and returns focus to the trigger. Tab closes it and moves on.
    Clicking outside closes it.
- **Accessibility:** the panel has `role="menu"` and is labelled by its trigger. Items are
  `role="menuitem"`.
- **Use:** use menus for actions only. To choose a value in a form, use a select (4.3). To
  move between pages, use navigation (4.9, 4.10).

- **Menu details** [derived]:
  - `AmberMenu` renders its `trigger` slot with `{ props }`, which the trigger button binds with
    `v-bind="props"`: an id, `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` while open,
    and the click and keydown handlers. The open state is an optional `v-model`;
  - the panel's children are `AmberMenuItem` (`type` `item`, `checkbox` or `radio`, `checked`,
    `icon`, `caption`, `disabled`, `destructive`; emits `select`, and `update:checked` for
    checkable items), `AmberMenuSeparator` and `AmberMenuGroup` (`label`, rendered as a
    `role="group"` labelled by its overline label);
  - the panel is `popover="manual"`, positioned with `position: fixed` and kept 8px inside the
    viewport. The menu closes itself on outside clicks (seen through open shadow roots with
    `composedPath()`), Escape and Tab, and repositions on scroll and resize;
  - highlight is real focus: arrow keys and the pointer both focus the item, so one rule styles
    both. Keyboard focus (`:focus-visible`) adds a 1px accent-500 outline inside the item, per
    2.8. A pointer click on the trigger opens the menu with nothing highlighted; Enter and
    Space (a click with `detail` 0) highlight the first item;
  - activating an item closes the menu and returns focus to the trigger before `select` is
    emitted, so a dialog opened from it returns focus to the trigger too; Escape is stopped at
    the menu so a surrounding dialog stays open;
  - the separator uses `--amber-border`, not `--amber-raised`: on the raised panel, a raised
    hairline would not be visible;
  - the panel fades in over `--amber-duration-fast`; under reduced motion it doesn't animate.

### 4.14 Segmented control

A segmented control switches between two to five views or filters of the same content,
such as "Month / Year".

- **Container:** card fill, `radius-full`, 4px padding, 48px tall (`sm`: 36px). By
  default it's as wide as its content; with `block` it fills its parent and the segments
  share the width equally.
- **Segment:** a pill, 40px tall (`sm`: 28px), with 16px inline padding and body text at
  weight 500 in text-secondary. It can have a 20px icon. Icon-only segments need an
  `aria-label`. Labels are at most two words.
  - Hover: raised fill.
  - Selected: accent-tint fill, accent-400 text at weight 600. The fill slides between
    segments (fast duration).
  - Disabled: text-muted, can't be selected.
  - Focus: the focus ring on the segment.
- **Behaviour:** it's a radio group (`role="radiogroup"` with `role="radio"` segments)
  and needs a group label. Only the selected segment is in the tab order. The arrow keys
  move to the next or previous segment and select it immediately, wrapping at the ends.
  It supports `v-model`.
- **Use:** use it for switching what's shown. Never use it for actions or for more than
  five options; use a select instead.

- **Segmented control details** [derived]:
  - `AmberSegmentedControl` takes `items` (`value`, `label`, `icon`, `ariaLabel`, `disabled`),
    `v-model`, `size` (`md` or `sm`), `block` and `disabled`. It's named with `aria-label` or
    `aria-labelledby`; there's no visible group label, as a segmented control usually sits beside
    what it switches. It warns without a name, for an icon-only segment without `ariaLabel`, and
    for fewer than two or more than five items;
  - segments are buttons with `role="radio"` and `aria-checked`. Only the selected segment is
    in the tab order, or the first enabled one when nothing is selected. The arrow keys skip
    disabled segments. A disabled segment, or a disabled control, uses the native `disabled`
    attribute;
  - the selected fill is one element positioned from the selected segment's box. It slides only
    when the selection changes, not on mount or when fonts or the container resize it;
  - a label reserves the width of its weight-600 version, so selecting doesn't change a
    segment's width or shift its neighbours;
  - hover has no effect on the selected segment, so its accent-tint fill stays visible;
  - `sm` uses caption-size text and 16px icons, like the `sm` button, and each 28px segment has
    a 44px hit area. Icon-only segments use 8px inline padding, so they're 36px (28px when `sm`)
    wide;
  - when the container is too narrow, labels end in an ellipsis rather than overflow. Four
    labels such as the Treasury categories (All, Gold, Collectible, Inheritance) don't fit at
    phone width: use a select there;
  - under reduced motion the fill doesn't slide, because `--amber-duration-fast` is 0ms.
- **Select on phones** [derived]: with `selectOnPhone`, the control renders as a select (4.3)
  with the same items, value and `aria-label` at viewport widths below 768px, the same phone
  width as the table (4.15), and as segments above. Use it for filters whose labels don't fit at
  phone width, such as the Treasury categories. An icon-only segment uses its `ariaLabel` as the
  option text. It follows the viewport, so it works inside an app's shadow root.

### 4.15 Table

A table shows rows of records that people compare by column, such as transactions or
monthly values.

- **Container:** card fill, `radius-lg`, elevation 1, with content clipped to the
  corners. It scrolls horizontally inside the container when the columns don't fit. When
  the container has a fixed height, it scrolls vertically and the header row stays
  pinned.
- **Header row:** 44px tall. Cells use the overline style (caption, weight 500,
  uppercase, 0.12em letter-spacing) in text-muted, with a 1px raised hairline below.
- **Body rows:** at least 52px tall. Cells have 16px inline padding (24px on the first and
  last column) and use body text-secondary. The row's main column is text-primary. A 1px
  raised hairline separates rows; there's none after the last one.
  - Hover, only when rows are interactive: base fill.
  - Selected: accent-tint fill.
- **Footer row:** optional, for totals. It has a 1px raised hairline above and uses
  text-primary at weight 600.
- **Numbers:** numeric columns and their headers are right-aligned and use
  `font-variant-numeric: tabular-nums`. Amounts are formatted by the app, not the table.
- **Sorting:** a sortable header is a button with a 16px chevron. The chevron is
  text-muted when the column isn't sorted and accent-500 when it is. Clicking switches
  between ascending and descending. The sorted column's `<th>` has `aria-sort`. One
  column is sorted at a time.
- **Row actions:** a trailing column of `sm` icon buttons, or one "more" icon button that
  opens a menu (4.13). Its header is visually empty but has a label for screen readers.
- **Opening a row:** when a row leads somewhere, its main cell holds a link or button that
  stretches over the whole row. The table stays a plain `<table>`, not a grid.
- **States:** these fill the table body across all columns.
  - Loading with no data yet: five skeleton rows (4.17).
  - Refreshing existing data: a 16px spinner at the end of the header row.
  - Empty: an empty state (4.16).
  - Error: an error status message (4.7) with a "Try again" ghost button.
- **Narrow screens:** a column can be marked to hide below tablet (1024px) or phone
  (768px) widths. The columns that remain scroll horizontally.
- **Stacked on phones** [derived]: a table of records that are read one at a time rather than
  compared by column, such as Treasury entries or API keys, can stack instead. Below 768px each
  row is then a block with 16px block and 24px inline padding and a raised hairline between
  blocks: the main cell on top in text-primary, weight 500, then one line per other column
  with its title as a caption text-muted label at the start and the value at the end. Empty
  cells leave out their line. Row actions sit at the block's top end. The header row stays for
  screen readers only.
- **Accessibility:** it uses semantic `<table>`, `<thead>`, `<th scope="col">` and
  `<tbody>`, and a `<caption>` that can be visually hidden.

- **Table details** [derived]:
  - `AmberTable` is generic over the row type and takes `columns`, `rows`, `rowKey` (a field
    name or a function) and a required `caption`, with `hideCaption` to hide it visually;
  - a column has `key`, `title`, and optionally `value` (the display text, formatted by the
    app), `numeric`, `main`, `sortable`, `sortValue` (what it sorts by, so a formatted column
    still sorts by the raw number or date; defaults to `row[key]`), `hideBelow`
    (`'tablet'` or `'phone'`) and `wrap`; without a `main` column, the first column is the main one;
  - the table sorts its rows itself; `v-model:sort` (`{ key, order }` or `null`) is optional,
    a newly sorted column starts ascending, and empty values stay last in both directions;
  - the unsorted and descending chevron is Lucide `ChevronDown`, ascending is `ChevronUp`,
    sitting 4px after the header text;
  - a `cell-{key}` slot replaces a cell's content and gets `row` and `value`; an `actions` slot
    adds the trailing row actions column, whose header label is `actionsLabel` ("Actions");
  - a link or button in the main cell with the global `amber-table__row-link` class stretches
    over the row; row actions sit above it. The class also resets the button or link to read as
    the cell's own text, so its only styling is the focus ring (1px accent-500 outline plus the
    ring, 2.8);
  - `interactive` turns on the hover fill and `selectedKeys` marks selected rows; the table
    doesn't select rows itself;
  - `footer` maps column keys to text, such as totals;
  - `error` wins over `loading`; the body states span every column, the empty state defaults to
    an `Inbox` icon with `emptyTitle` ("No entries yet") and `emptyDescription`, and an `empty`
    slot replaces it, such as for "Nothing matches these filters";
  - the refresh spinner sits in the last header cell, 4px from its end;
  - the header row is always sticky, so it pins as soon as the container has a height;
  - cells don't wrap, so columns that don't fit scroll; the body states stay pinned to the
    visible width (a size container on the table and `100cqi`);
  - `wrap` on a column lets its cells wrap, for a column of long free text such as names. The
    table then narrows that column before it scrolls, so five columns of a Treasury entry fit a
    1280px laptop instead of cutting off the last one. It wraps between words, never inside one,
    and is never narrower than 160px or its longest word. Its header doesn't wrap, and its cells
    get 12px block padding, so a one-line row keeps its 52px height and a two-line row is 72px.
    A numeric column ignores `wrap`, so amounts stay on one line;
  - `stackOnPhone` turns on the stacked phone layout. Each body cell carries its column title in
    `data-label`, and a cell with an empty display value and no `cell-{key}` slot is marked
    empty, so the stacked layout can leave it out;
  - "below tablet" and "below phone" mean viewport widths under 1024px and 768px.

### 4.16 Empty state

An empty state explains why an area has no content and what to do about it.

- **Layout:** a centred column, at most 400px wide, with 48px vertical padding. From top
  to bottom:
  - a 40px icon in text-muted
  - 16px below, the title in subheading text-primary
  - 8px below, a description in body text-secondary, centred and at most two sentences
  - 24px below, an optional single action
- **Variants:**
  - First use ("No entries yet"): the action creates the first item. It's a primary button
    only if that is the screen's main action; otherwise it's secondary.
  - No results ("Nothing matches these filters"): a ghost "Clear filters" action.

- **Empty state details** [derived]:
  - the component has no variant prop: first use and no results differ only in the content of
    the `action` slot, and the icon, title and description passed in;
  - the description and action wrappers are rendered only when given.
- **Copy:** say what's missing and what to do next, without blaming the user.
- **Placement:** it fills the body of its container (a card, table or page section).
  Errors use a status message (4.7) instead.

### 4.17 Skeleton

Skeletons hold the place of content during a first load, so the layout doesn't jump.

- **Shapes:**
  - Text line: 16px tall for body text and 12px for caption, with a given width and
    `radius-sm`.
  - Block: any size, with the radius of the element it stands in for.
  - Circle: avatars.
- **Look:** raised fill. It pulses from full opacity to 60% and back over 1.6s
  (ease-in-out). Under reduced motion it's static.
- **Behaviour:** skeletons copy the shape of the real layout. They appear after 300ms, and
  the real content replaces them without changing the layout.
- **Accessibility:** skeleton shapes are `aria-hidden`. Their container has
  `aria-busy="true"` and a visually hidden "Loading" label.
- **Use:** use them for the first load of content areas. For actions and refreshes, use the
  spinner (4.11).

- **Skeleton details** [derived]:
  - `AmberSkeleton` is the container, with the `aria-busy` and the hidden label, and the shapes
    are global classes used inside it, sized by inline styles: `amber-skeleton__line` (with
    `--caption`), `amber-skeleton__block` and `amber-skeleton__circle`;
  - the 300ms delay always applies, and the container keeps its space with
    `visibility: hidden` while it waits.

### 4.18 Page header [derived]

A page header is the title row at the top of a page or an app's view, such as "Treasury" with
a "New" button, or an asset's name with Back and a "more" menu.

- **Layout:** a row, at least 48px tall, with items centred. An optional leading control (such
  as a Back icon button) comes first, then the title, then the actions at the end, 8px apart
  with the primary action last. Leading, title and actions are 16px apart.
- **Title:** heading type (2.4) in text-primary, subheading on phones (below 768px). It stays on
  one line.
- **Narrow widths:** the title takes the space the leading control and the actions leave, and
  ends in an ellipsis there, as long as that is at least 160px. When it isn't, such as two text
  buttons on a phone, the actions wrap onto a second row, 8px below: aligned to the end on
  tablet and desktop, and to the start on phones, so they sit under the title like a toolbar.
- **Accessibility:** it's a `<header>`, and the title is an `<h1>` (or `<h2>` with
  `level="2"`), since it names the page.

- **Page header details** [derived]:
  - `AmberPageHeader` takes `title` (or a `title` slot), `level` (1 or 2, default 1), and the
    `leading` and `actions` slots, and renders their wrappers only when the slot has content;
  - it has no fill, border or padding: it sits at the top of the page's content, which owns the
    space around it.

### 4.19 Markdown [derived]

`AmberMarkdown` shows Markdown text, such as a note, as formatted text. It takes the text as
`source` and fills the width it's given; it has no fill, border or padding of its own.

- **What it reads:** CommonMark, plus tables, strikethrough (`~~text~~`), task items (`- [ ]`
  and `- [x]`) and bare web addresses, which become links. A line break in the text is a line
  break on the page, as it looks in the editor.
- **Safety:** raw HTML in the text is shown as text, never run, and links with unsafe targets
  (such as `javascript:`) don't become links.
- **Text:** body type in text-secondary, bold in text-primary at 600. Blocks are 16px apart; the
  first and last block have no outer margin. Long words and URLs wrap.
- **Headings:** one level down from the Markdown, so the page's own title keeps the only
  `<h1>`: `#` is an `<h2>`, `##` an `<h3>`, and so on, with `#####` and `######` both `<h6>`.
  They're text-primary. `#` is 28px/36px at 700 with 32px above it, `##` is subheading (2.4),
  `###` is 18px/26px, and the rest are body size; all but `#` are 600 with 24px above. Every
  heading has 8px below, and none is as large as the page title.
- **Links:** text-primary, underlined in the border colour; the underline turns accent-500 on
  hover. Web links (`http`, `https`) open in a new tab. Other links, such as an app's own paths,
  are left as they are, so an app can handle them on click.
- **Lists:** 24px indent, items 4px apart, markers in text-muted. A task item shows a 16px box
  (5px radius, border colour) in place of its bullet; done, it's filled accent-500 with an
  on-accent check. Task boxes show state only; they can't be clicked.
- **Quotes:** 16px start padding behind a 3px bar in the border colour.
- **Code:** the system monospace stack, which loads no font (the one exception to Inter). Inline
  code is 0.875em on a raised fill with 6px radius and 2px × 6px padding. A code block is
  14px/22px on a card fill with a 1px raised border, `radius-md` and 16px padding, and scrolls
  sideways instead of wrapping.
- **Images:** their own size, but never wider than the text; `radius-md`; they load lazily.
- **Tables:** 8px × 12px cell padding, raised hairlines, and a header row in text-primary at 600
  on a card fill. As in the table component (4.15), headers and number columns (right-aligned,
  `---:`) never wrap; other cells wrap between words. A table wider than the text scrolls
  sideways in its own box.
- **Rule:** a 1px raised hairline with 24px above and below.

### 4.20 Tree [derived]

A nested list of pages that opens and closes level by level, such as the pages of a notebook.
Its rows follow the drawer's nav items (4.10), a size smaller, since a tree is usually long.

- **Row:** 36px tall (44px on phones), `radius-sm`, body text-secondary on one line, cut with
  an ellipsis. Each level is indented 16px. Hover: raised fill. Active: accent-tint fill,
  accent-400 text at weight 600, `aria-current="page"`.
- **Toggle:** an entry with children starts with a 16px chevron-right in text-muted (text-primary
  on hover), in a 24px box (32px on phones), that turns down when it's open. Entries without
  children get an empty box of the same size, so the titles line up. A list with no nesting at
  all, such as filter results, has no boxes.
- **Description:** an optional second line in caption text-muted, also cut with an ellipsis,
  such as where an entry sits when the list is filtered.
- **Behaviour:** the toggle opens and closes the entry; the title selects it. The tree keeps no
  page state of its own: the caller says which entry is active and which are open.
- **Accessibility:** a list (`<ul>`, nested lists with `role="group"`) of buttons. The toggle has
  `aria-expanded` and an "Expand …"/"Collapse …" label.

- **Tree details** [derived]:
  - `AmberTree` takes `items` (each an `AmberTreeItem` with `id`, `label`, optional
    `description` and `children`), `activeId` and an optional `ariaLabel`. `v-model:expanded`
    is the list of open ids (default none); it emits `select` with the id of a picked entry;
  - it has no fill or padding: it sits in the panel or card that holds it.

## 5. Utilities

A small set of utility classes in `styles.css` covers spacing, flex layout and text, so screens
don't need one-off CSS for them. They use tokens only, and they come after the component rules,
so a utility on a component overrides its default.

- **Spacing:** `amber-{property}{side}-{step}`, where property is `m` (margin) or `p`
  (padding), side is none (all), `t`, `b`, `x` or `y`, and step is `0` or a spacing token
  (`1`, `2`, `4`, `6`, `8`, `12`). `amber-mb-4` is `margin-bottom: var(--amber-space-4)`.
  `amber-mx-auto` centres a block. There are no in-between steps: round to the scale.
- **Flex:** `amber-flex`, `amber-inline-flex`, `amber-flex-column`, `amber-flex-wrap`,
  `amber-grow`; `amber-items-{start,center,end}`; `amber-justify-{start,center,end,between}`;
  `amber-gap-{1,2,4,6,8,12}`.
- **Text:** `amber-type-{display,heading,subheading,body,caption,overline}` apply a type style
  (2.4); `amber-text-{primary,secondary,muted,success,warning,error}` set the text colour;
  `amber-text-center`, `amber-text-end`.
- **Grid:** `amber-grid` is a 12-column grid with the 24px gutter (2.5), like the app shell's
  content area. `amber-col-span-{1..12}` sets `grid-column: span N` in either.
  `amber-col-span-tablet-{1..12}` applies below 1024px and `amber-col-span-phone-{1..12}` below
  768px, the table's breakpoints (4.15); the phone class wins over the tablet one. A grid of
  cards that is four across on desktop, two on tablet and one on phone is
  `amber-col-span-3 amber-col-span-tablet-6 amber-col-span-phone-12`.
- **Accessibility:** `amber-sr-only` hides content visually but keeps it for screen readers.

Prefer a component's own layout when it has one (a card's padding, a dialog's actions row).
Utilities are for the space between and around components.

## 7. How AmberUI ships in code

- **Package:** `@amber-hub/ui` in `tools/ui/`, built on Vue 3. It provides
  - `@amber-hub/ui/tokens.css`: the custom properties, declared on `:root, :host`
  - `@amber-hub/ui/styles.css`: all component styles as plain global CSS with `amber-`
    prefixed class names. There are no scoped or runtime-injected styles, so the file can
    be inlined into an app's shadow root.
  - `@amber-hub/ui`: the components (`AmberButton`, `AmberTextField`, …), fully typed
  - `@amber-hub/ui/tokens`: the same token values as a typed object, for charts and other
    places CSS can't reach. A test fails if it drifts from `tokens.css`.
  - `@amber-hub/ui/icons`: the Lucide icons (`@lucide/vue`), re-exported
- **The Hub** loads `tokens.css`, `styles.css` and the Inter font at document level, and wraps
  every page in `AmberToastHost` and `AmberConfirmHost` so screens can call `useToast()` and
  `useConfirm()`. Fonts must load at
  document level because `@font-face` inside a shadow root is not applied. Custom
  properties inherit through shadow boundaries, so apps receive the tokens automatically.
- **Apps** import `@amber-hub/ui` directly, as a dependency in their own `package.json` that
  their build bundles. The package is marked free of side effects (except its CSS), so an app's
  bundle only holds the components it imports: the Markdown parser behind `AmberMarkdown`
  (4.19) only ships in apps that use it. It is the one Hub repo package besides `@amber-hub/app-sdk` that the app
  boundary lint allows. Apps inline `styles.css` into their own shadow root at mount, and mount
  their own toast and confirm hosts if they use them.
- **The gallery** in `tools/ui-gallery/` (`npm run gallery`) shows every token, component,
  state and layout. It's the place to review AmberUI changes.
- **Growing AmberUI:** when a screen or app needs a component, variant or style that isn't
  here yet, it's added to AmberUI: first to this document, then to `tools/ui/` with tests, and
  to the gallery. It isn't built as a one-off in the screen or app.
- **Vuetify** has been removed: every Hub screen and app is built from AmberUI. The Hub's own
  document baseline (box sizing, body margin, inherited type, a full-height `#app` column) lives
  in `frontend/src/styles/document.css`; AmberUI components don't depend on it.
