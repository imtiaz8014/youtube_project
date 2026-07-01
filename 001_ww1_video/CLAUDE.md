# WW1 Series — "Oversimplified-style" 30-second segments

Flat-cartoon comedy history series covering all of World War 1, built as a sequence of
self-contained **30-second** animated segments that stitch into one full video.

Engine and visual system live in `../channel_core/` — see that CLAUDE.md for design tokens,
kit reference, and how to use the building blocks.

## Episode status

| # | Title | File | Status |
|---|---|---|---|
| 1 | The Powder Keg | `greatwar.jsx` | ✅ Built |
| 2 | The Schlieffen Plan | — | Not started |
| 3 | Race to the Sea | — | Not started |
| 4 | Life in the Trenches | — | Not started |
| 5 | New Ways to Die | — | Not started |
| 6 | War at Sea | — | Not started |
| 7 | Gallipoli | — | Not started |
| 8 | Verdun | — | Not started |
| 9 | The Somme | — | Not started |
| 10 | The Air War | — | Not started |
| 11 | Russia Bows Out | — | Not started |
| 12 | America Joins | — | Not started |
| 13 | The Last Push | — | Not started |
| 14 | The 11th Hour | — | Not started |

Full narration + visual beats for all 14 episodes are in `SCRIPT.md`.

## How to build a new episode

1. Copy `ww1-segment-template.jsx` → `ep02.jsx` (and `WW1 Segment Template.dc.html` → `Ep02 The Schlieffen Plan.dc.html`, pointing its `<x-import>` at the new jsx).
2. Edit only the three marked blocks below the `EDIT BELOW` banner:
   - **`SEGMENT`** — `title`, `filename`, `duration` (keep 30).
   - **`SCENES`** — `[{ name, dur, render:(lt)=><Scene lt={lt}/> }]`; `dur`s must sum to 30.
   - **`CAPS` / `SFX`** — narration `{s,e,text}` and comic words `{s,e,text,x,y,rot,size}` on the global 0–30s clock.
3. Write each `Scene*` component from the kit building blocks. `lt` = seconds since that scene started.
4. Keep finished episodes — never overwrite a previous one.

## Other files

- `flare.jsx` / `The Flare.dc.html` — cinematic WW1 trench short (its own engine, not the series kit).
- `flare-os.jsx` / `The Flare (OverSimplified).dc.html` — cartoon retelling of the same.
  These predate the series; treat them as standalone shorts.
