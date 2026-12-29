---
name: Gestão
description: A personal day organizer where each goal of the day is a passport visa field that gets an ink stamp when it is done.
colors:
  ink-green: "#3ad17f"
  ink-on-green: "#062112"
  ink-wash: "rgba(58,209,127,0.10)"
  guilloche-line: "rgba(58,209,127,0.06)"
  ground: "#0c0d0c"
  ground-low: "#131513"
  panel: "#171a18"
  panel-raised: "#202421"
  rule: "#262a27"
  rule-strong: "#3a403c"
  ink-faint: "#5d6660"
  text-tertiary: "#7c867f"
  text-secondary: "#a3ada6"
  text-primary: "#f2f1ea"
  ink-green-paper: "#138a4b"
  ink-on-green-paper: "#ffffff"
  ink-wash-paper: "rgba(19,138,75,0.09)"
  guilloche-line-paper: "rgba(19,138,75,0.07)"
  paper-ground: "#f3f4ef"
  paper-ground-low: "#eceee7"
  paper-panel: "#ffffff"
  paper-panel-raised: "#eef1ea"
  paper-rule: "#dfe3db"
  paper-rule-strong: "#c3c9c0"
  paper-ink-faint: "#8d968f"
  paper-text-tertiary: "#66706a"
  paper-text-secondary: "#4f5852"
  paper-text-primary: "#121512"
typography:
  display:
    fontFamily: "Bricolage Grotesque, -apple-system, sans-serif"
    fontSize: "112px"
    fontWeight: 800
    lineHeight: 0.8
    letterSpacing: "-0.05em"
    fontFeature: "tnum"
  display-count:
    fontFamily: "Bricolage Grotesque, -apple-system, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  headline:
    fontFamily: "Bricolage Grotesque, -apple-system, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  wordmark:
    fontFamily: "Bricolage Grotesque, -apple-system, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.45
  body-strong:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.25
  body-meta:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.3
  field-time:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.06em"
    fontFeature: "tnum"
  field-label:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.12em"
  field-label-small:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.08em"
  stamp:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.1em"
rounded:
  bar: "9px"
  row: "14px"
  field: "16px"
  panel: "20px"
  sheet: "26px"
  pill: "99px"
  seal: "50%"
spacing:
  inset: "6px"
  tight: "8px"
  stack: "10px"
  grid: "12px"
  gutter: "16px"
  panel: "18px"
  section: "22px"
  column: "28px"
components:
  visa-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.panel}"
    padding: "16px 104px 16px 18px"
    height: "84px"
  visa-panel-stamped:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.panel}"
  stamp-slot:
    textColor: "{colors.text-tertiary}"
    typography: "{typography.field-label-small}"
    rounded: "{rounded.seal}"
    size: "72px"
  stamp:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink-green}"
    typography: "{typography.stamp}"
    rounded: "{rounded.seal}"
    size: "76px"
  button-anotar:
    backgroundColor: "{colors.ink-green}"
    textColor: "{colors.ink-on-green}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    padding: "0 20px 0 16px"
    height: "52px"
  button-primary:
    backgroundColor: "{colors.ink-green}"
    textColor: "{colors.ink-on-green}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.field}"
    height: "56px"
    width: "100%"
  button-text:
    textColor: "{colors.ink-green}"
    typography: "{typography.body-meta}"
  theme-toggle:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.seal}"
    size: "44px"
  routine-ruler:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    padding: "6px"
  routine-item:
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.row}"
    padding: "10px 12px"
    height: "54px"
  routine-item-now:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.row}"
    padding: "14px 12px"
  routine-item-past:
    textColor: "{colors.text-tertiary}"
  progress-bar:
    backgroundColor: "{colors.panel-raised}"
    rounded: "{rounded.bar}"
    height: "6px"
  chip-type:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.stamp}"
    rounded: "{rounded.row}"
    height: "48px"
  chip-type-active:
    backgroundColor: "{colors.ink-wash}"
    textColor: "{colors.ink-green}"
    rounded: "{rounded.row}"
  input-line:
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    padding: "13px 0"
    height: "52px"
  textarea:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "14px 16px"
    height: "112px"
  tab:
    textColor: "{colors.text-tertiary}"
    typography: "{typography.field-label-small}"
    rounded: "{rounded.row}"
    height: "56px"
  tab-active:
    textColor: "{colors.ink-green}"
  sheet:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.sheet}"
    padding: "12px 20px 20px"
  toast:
    backgroundColor: "{colors.text-primary}"
    textColor: "{colors.ground}"
    rounded: "{rounded.pill}"
    padding: "12px 18px"
---

# Design System: Gestão

## Overview

**Creative North Star: "The Passport Page"**

The day is a page in a passport. Each of its three goals is a visa field with a fine security pattern and an empty stamp slot, and finishing a goal lands a green ink stamp in that slot. The page fills with stamps over the day, on the way to the intercâmbio. One region dominates every screen (on Hoje, the giant date numeral and the three visa panels); everything else sits quietly beneath it.

The material is dark, near-black paper with a faint green cast, and panels one step lighter, all taken from one fixed tonal ramp. Green ink is the single accent and it means one thing: something has been marked, is happening now, or is the action to take. The light theme is the same passport on pale paper, not a different design. Density is calm: three goals, a routine ruler, one line of writing. The focused thing lifts and the rest dims.

Three voices: a big grotesque display for numerals and headings, a narrow tracked-caps face that reads like printed passport fields for labels and times, and the platform's own sans at one 17px reading size for everything the user reads or types. The craft bar is Apple's own apps (Fitness, Saúde, Lembretes). The user rejected a first, generic prototype; the system must not feel childish, cluttered, cold or like a spreadsheet.

**Key Characteristics:**
- One green-tinted tonal ramp (ten steps) for every neutral, mirrored for the light theme.
- One accent, green stamp ink, reserved for marked, current and primary.
- Visa panels with a concentric guilloche pattern and a circular stamp slot.
- Giant display numerals against small tracked-caps field labels: extreme size contrast.
- One 17px reading size for content and inputs.
- Celebration is a single earned moment: the stamp drop.

## Colors

A near-monochrome green-black ramp with a single saturated green ink.

### Primary
- **Stamp Ink Green** (dark `ink-green`, light `ink-green-paper`): the stamp ring and its text, completed routine dots, the filled part of the progress bar and the routine ruler, the "agora" time and marker, the active tab, the stamp count, focus rings, text cursor, selection, the Anotar pill and the Guardar button. Text placed on it uses `ink-on-green` (deep green-black in dark, white in light).
- **Ink Wash** (`ink-wash` / `ink-wash-paper`): a 9–10% tint of the ink. Used for the selected chip background, the halo around the "agora" marker and the ink-bleed ring when a visa is stamped. Never a fill for large areas.
- **Guilloche Line** (`guilloche-line` / `guilloche-line-paper`): 6–7% ink, used only for the security-line pattern inside visa panels.

### Neutral
The ramp runs t0 (ground) to t9 (text). Dark and light use the same roles; the light values are the `paper-` tokens.
- **Night Ground** (t0 `ground`): the page background, the desktop side menu, the inside of the "agora" marker. Also the browser `theme-color`.
- **Low Ground** (t1 `ground-low`): reserved step between ground and panel.
- **Passport Panel** (t2 `panel`): cards, visa panels, the routine ruler, sheets, the stamp's backing disc and the active desktop tab.
- **Raised Panel** (t3 `panel-raised`): the lifted "agora" row, the progress-bar track, chips and the textarea.
- **Panel Rule** (t4 `rule`): 1px panel borders, list dividers, the unfilled routine ruler line, scrollbar thumb.
- **Strong Rule** (t5 `rule-strong`): the dashed stamp slot, routine check circles, tick marks, the input underline, the sheet handle.
- **Faint Ink** (t6 `ink-faint`): reserved step, not yet used for text.
- **Tertiary Text** (t7 `text-tertiary`): field labels, times, inactive tabs, past routine items, placeholders.
- **Secondary Text** (t8 `text-secondary`): the date line, stamped goal text, chip text.
- **Paper White** (t9 `text-primary`): primary text; inverted as the toast background.

### Named Rules
**The One Ink Rule.** Green is the only hue. It marks what is done, what is now, and the one primary action; it is never decoration, never a second "brand" color, never a large background.

**The Fixed Ramp Rule.** Every neutral is a step of the t0–t9 ramp. New surfaces pick a step; they never introduce a new gray. A theme switch swaps the ramp, so components reference steps, not hex values.

**The Same Passport Rule.** The light theme is the same page on pale paper: same roles, same components, same motion. Only the ramp and the ink shade change.

## Typography

**Display Font:** Bricolage Grotesque (with -apple-system, sans-serif), self-hosted, variable 200–800.
**Body Font:** the system sans (-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto).
**Label Font:** Archivo Narrow (with Arial Narrow, sans-serif), self-hosted, 400–700.

**Character:** A wide, characterful grotesque at extreme weight supplies the warmth; the narrow tracked caps supply the official, printed-form feel of a passport; the system sans keeps reading native and effortless.

### Hierarchy
- **Display** (800, 112px on phone, 168px from 900px up, line-height 0.8, -0.05em, tabular): the day-of-month numeral. One per screen. Later screens may use it for their single dominant number (a month, a countdown, a total).
- **Display Count** (800, 30px, tabular, ink green): the stamp tally "1/3" and similar small scores.
- **Headline** (600, 22px, 1.2): section titles ("Rotina de terça", "Anotado hoje") and the greeting.
- **Wordmark** (800, 20px; 26px in the desktop menu, -0.03em): "Gestão" with a green full stop.
- **Body** (400, 17px, 1.45): all reading and input text. Goal titles use Body Strong (600, 17px, 1.25).
- **Body Meta** (15px): subordinate detail under a routine item and text buttons. 14px appears for routine sub-details; treat 15px as the floor for new work.
- **Field Time** (Archivo Narrow 700, 15px, 0.06em, tabular): routine times, the date line beside the numeral.
- **Field Label** (Archivo Narrow 700, 12px, 0.12em, uppercase, tertiary text): passport field labels ("Progresso do dia", "carimbos", "O que vivi de bom hoje", note types).
- **Field Label Small** (Archivo Narrow 700, 11px, 0.08–0.12em, uppercase): tab labels, the "carimbar" slot hint and the "AGORA" marker. Uppercase only; never for sentences.
- **Stamp** (Archivo Narrow 700, 13px, 1.05, 0.1em, uppercase): the stamp text "FEITO" with a 10px date beneath; also the type chips.

### Named Rules
**The One Reading Size Rule.** Anything the user reads as content or types is 17px system sans. Smaller sizes belong only to the narrow field voice or to clearly subordinate detail.

**The Field Voice Rule.** Archivo Narrow in tracked caps names a field or reads a time, like printed passport labels. It never carries a sentence and never sits above a heading as a decorative tag.

**The One Giant Rule.** Each screen has at most one display-size numeral; the size contrast between it and everything else is the hierarchy.

## Layout

Mobile-first single column, max 560px, centered, with 16px side gutters and generous top space (safe-area + 28px). Inner content aligns on a 6px inset so headings, the date row and the progress bar line up with panel interiors. Panels stack with a 12px grid gap; visa panels stack at 10px. Section headings sit 22px above their panel. The bottom of the page reserves safe-area + 110px so content clears the tab bar and the floating Anotar pill.

From 900px up the body becomes a two-column grid: a 232px sticky side menu and a main area (max 1120px, padding 44px 48px 72px). Hoje splits into two columns (1.05fr / 1fr, 28px gap): date, progress, visas, the good line and notes on the left; the routine ruler on the right, shown in full (no collapsed past items). The display numeral grows to 168px. The Anotar pill moves to the bottom-right corner (right 48px, bottom 40px) and the sheet becomes a centered 480px dialog.

On the phone the routine collapses everything before the item just before "agora" into one "N antes · Mostrar" row, so the current moment is always near the top of the ruler.

## Elevation & Depth

Depth is tonal, not shadowed. Surfaces rise one ramp step at a time (ground, panel, raised panel) and are outlined with a 1px rule. Shadows appear only on things that float above the page (the Anotar pill, the toast) and as brief or state-bound ink glows.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 10px 24px rgba(0,0,0,.35)`): the Anotar pill, which hovers over content and the tab bar.
- **Toast** (`box-shadow: 0 8px 20px rgba(0,0,0,.3)`): the top confirmation pill.
- **Now Halo** (`box-shadow: 0 0 0 4px` ink wash): the ring around the "agora" marker on the ruler.
- **Ink Bleed** (keyframed `0 0 0 6px` ink wash, 0.7s ease-out, then gone): the visa panel at the moment it is stamped.
- **Stamp Double Ring** (`box-shadow: inset 0 0 0 3px panel, inset 0 0 0 5px ink`): the inner ring of the stamp, drawn as an inset, not a lift.
- **Frosted Tab Bar** (ground at 88% with `backdrop-filter: blur(18px) saturate(1.4)`): the phone tab bar only; the desktop menu is opaque ground.

### Named Rules
**The Tonal Lift Rule.** To lift something, move it one step up the ramp (panel to raised panel), as the "agora" row does. Do not add a drop shadow to cards.

## Shapes

Soft, generous corners and true circles. Panels and visa fields are 20px; rows, tabs and chips inside them are 14px; the textarea and full-width button are 16px; the bottom sheet's top corners are 26px (24px all round as the desktop dialog). The Anotar pill and toast are full pills; the progress bar and handles use a 9px radius. Circles carry meaning: the stamp, the stamp slot, the check dot, the "agora" marker and the theme toggle. The stamp slot is a 2px dashed circle; the stamp is a solid 3px ring with an inset second ring, rotated between -22° and -6°. Borders are 1px rules for panels and 1.5px for interactive fields and chips.

## Components

### Visa Panel (signature)
The day's goal as a passport visa field. Tactile, quiet until stamped.
- **Shape:** 20px radius, min-height 84px, 1px rule border, padding 16px 104px 16px 18px so the text never runs under the slot.
- **Surface:** panel with a repeating radial guilloche (`repeating-radial-gradient(circle at 108% 50%, transparent 0 9px, guilloche 9px 10px)`) radiating from behind the slot.
- **Text:** Body Strong 17px; after stamping it drops to secondary text and the border mixes 40% ink into the rule.
- **Press:** scales to 0.985. The whole panel is the button; a tap toggles it (`aria-pressed`).
- **Stamp slot:** 72px dashed circle on the right, labelled "carimbar" in Field Label Small. Disappears under the stamp.

### Stamp (signature)
- **Form:** circle filling the slot, 3px ink ring plus an inset second ring, panel-colored backing, "FEITO" with the date ("29·12") beneath, rotated by a random angle between -22° and -6°.
- **Motion:** drops from scale 1.7 with 2px blur to 0.94 at 60%, settling at 1 over 0.42s on `cubic-bezier(.2,1.4,.4,1)`. The panel gets the Ink Bleed ring, the count rises 8px into place (0.4s ease-out), and a 12ms vibration fires where supported. When all three are stamped, a toast reads "Três carimbos. Dia cumprido!".

### Routine Ruler (signature)
A vertical timeline inside one panel. The focused moment lifts; the rest dims.
- **Row:** grid of time (58px), tick (14px), name (fluid), check (30px); min-height 54px, 14px radius; the whole row is the button.
- **Ruler:** a 2px rule line through the tick column, overlaid by an ink line that fills from the first item down to "agora" (0.6s ease-out).
- **Ticks:** 10×2px dashes; ink for past and done items. The "agora" tick is a 14px ground-filled circle with a 3px ink ring and the Now Halo.
- **Agora row:** raised panel background, 14px vertical padding, ink time, weight 650 name, "AGORA" marker in Field Label Small ink.
- **Past and done rows:** tertiary text. Future rows: primary text, calm.
- **Check:** 26px circle, 2px strong-rule border; done fills with ink and shows a white-on-ink check, with a 0.35s pop to 1.25.

### Buttons
- **Anotar pill:** ink fill, ink-on text, 17px bold, 52px tall (56px on desktop), full pill, plus icon, Float shadow. Fixed and centered above the tab bar on the phone, sitting in a 128px gap reserved in the bar; bottom-right on desktop. Press scales to 0.95.
- **Primary (Guardar):** full width, 56px, 16px radius, ink fill, 17px bold. Disabled at 40% opacity.
- **Text button (Editar):** ink text, 15px semibold, no fill, aligned to the section heading.
- **Theme toggle:** 44px circle, panel fill, 1px rule, 20px sun/moon line icon.

### Chips
- **Type chips (Ideia / Tarefa):** equal-width, 48px, 14px radius, raised panel fill, 1.5px rule border, Stamp type in secondary text. Selected: ink border, ink text, ink wash fill. Behave as a radio group.

### Cards / Containers
- **Corner Style:** 20px.
- **Background:** panel, 1px rule border.
- **Shadow Strategy:** none (see Tonal Lift Rule).
- **Internal Padding:** 18px for writing panels; 6px for list panels whose rows carry their own 10–12px padding. List rows inside a panel divide with a 1px rule.

### Inputs / Fields
- **Line input (the good line):** no box; 52px tall, 17px text, a 1.5px strong-rule underline that turns ink on focus. Labelled by a Field Label above.
- **Textarea:** raised panel fill, 16px radius, 1.5px transparent border that turns ink on focus, 112px min-height, 17px.
- **Focus (global):** 2.5px ink outline, 3px offset. Caret and selection are ink.

### Navigation
- **Phone:** fixed bottom tab bar, frosted ground, 1px rule top border, safe-area padding. Four tabs (Hoje, Metas, Rotina, Ajustes), 56px tall, 24px line icons over Field Label Small captions; tertiary text, active in ink. A 128px gap in the middle holds the Anotar pill. The wordmark and theme toggle sit in a small top bar above the date.
- **Desktop (900px+):** 232px sticky side menu on ground with a right rule; wordmark at 26px on top; tabs become 48px rows with icon and 13px caption; the active tab gets a panel fill; the theme toggle sits at the bottom.
- Icons are 2px-stroke line SVGs with round caps.

### Sheet and Toast
- **Sheet:** slides up from the bottom (0.35s ease-out) over a 55% black veil, 26px top corners, 40×5px handle. On desktop it is a centered 480px dialog that fades and settles 4% upward. Escape and the veil close it; focus returns to Anotar.
- **Toast:** inverted pill (text-primary background, ground text) dropping from the top for 2.4s.

### Motion
- **Ease-out curve** `cubic-bezier(.16,1,.3,1)` for every settle: progress fills, the ruler fill, the sheet, the toast, the count tick.
- **Overshoot curves** only for the two celebration moments: `cubic-bezier(.2,1.4,.4,1)` for the stamp, `cubic-bezier(.2,1.5,.4,1)` for the check pop.
- Color and theme changes cross-fade in 0.2–0.3s; presses respond in 0.15s.
- **Reduced motion:** all animation and transition durations collapse to 0.01ms; the stamp, fills and sheets simply appear in their final state.

## Do's and Don'ts

### Do:
- **Do** take every neutral from the t0–t9 ramp and reference it by role so the light theme follows automatically.
- **Do** keep green ink for marked, current and primary only (One Ink Rule).
- **Do** let one region dominate each screen, with one display-size numeral at most.
- **Do** use Archivo Narrow tracked caps for field labels and times, and 17px system sans for anything read or typed.
- **Do** make the whole row or panel the tap target, at least 44px in both directions (visa panels 84px, routine rows 54px, tabs 56px).
- **Do** lift the current item one ramp step and dim past items to tertiary text.
- **Do** keep the stamp drop as the one celebration, and make it simply appear under reduced motion.
- **Do** use ease-out `cubic-bezier(.16,1,.3,1)` for every non-celebration movement.

### Don't:
- **Don't** introduce a second accent hue or a new gray outside the ramp.
- **Don't** put drop shadows on cards or panels; shadows belong only to floating layers.
- **Don't** use tracked caps for sentences or as a decorative tag above a heading.
- **Don't** fall back to a plain checkbox list for goals; goals are visa panels that get stamped.
- **Don't** add confetti, bouncing or repeated celebrations; that reads as childish.
- **Don't** pack screens with tables or dense grids of numbers; that reads as a spreadsheet.
