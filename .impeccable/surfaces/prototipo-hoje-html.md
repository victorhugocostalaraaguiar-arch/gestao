---
version: 1
slug: "prototipo-hoje-html"
primary_target: "prototipo/hoje.html"
related_targets: []
---

## Escopo

The Hoje screen of Gestão, in operate mode. It is the screen opened three times a day: morning planning, quick marking throughout the day and the night review. Mobile-first (iPhone PWA), adapting to desktop. The content is synthetic for now.

## Direction contract

THESIS: The day as a passport page. Each goal of the day is a visa field that gets an ink stamp when completed, and the day fills up with stamps on the way to the intercâmbio. It refuses the category default: a gray list of checkboxes under a big title.

OWN-WORLD:
- Ground: near-black with a faint green tint (#0c0d0c). Panels: #171a18 with a 1px border #262a27. Every neutral comes from one fixed green-tinted ramp.
- Green stamp ink #3ad17f is the only accent. It marks the stamp, the "agora" item, completed items and the primary action.
- Visa panels carry a fine concentric security-line pattern.
- Bricolage Grotesque is the display voice, for the giant date numeral. Archivo Narrow, tracked caps, is the passport-field voice, for labels and times. The system sans is used for reading.
- The light theme is the same passport on pale paper (#f3f4ef).

STORY: In the morning the user sees the date and the 3 visa fields to fill in. During the day they tap to stamp a goal or mark a routine item. At night they see the stamp count and the day's bar, and write the good line.

FIRST VIEWPORT (390x844):
- Giant date numeral "29" top-left, at about 112px; weekday and greeting beside it; the stamp count "1/3 carimbos" on the right.
- A thin progress bar for the day.
- The 3 visa panels, each 84px tall, with a stamp slot on the right.
- The routine ruler starts below them, with the "agora" item lifted, past items dimmed and future items calm.
- The "Anotar" pill floats above the tab bar (Hoje, Metas, Rotina, Ajustes). The primary action is tapping a visa panel to stamp it.

FORM: Grounded candidate 4 of 7 (Passaporte) — seed:cfcfec43ac4f3063
- Raise from the zoo map: one region dominates the screen.
- Raise from the bitmap specimen: one display family at extreme size contrast.
- Raise from the streaming wall: the focused item lifts and the rest dims.
- Raise from the darkroom record: a fixed tonal ramp.
- Raise from the acetate manual: one 17px reading size.

SIGNATURE: The stamp lands. On completion, a circular ink stamp ("FEITO · 29·12") drops from scale 1.6 to 1 with a slight random rotation. The panel gets a brief ink-bleed shadow and the count ticks up. Under prefers-reduced-motion the stamp simply appears.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
