# WW1 Series — Claude Code Handoff

A flat-cartoon ("oversimplified"-style) comedy series covering all of World War 1 as a
sequence of self-contained **30-second** animated segments. Each segment is a single
React component that plays on a 1920×1080 stage with a scrubber + **Export to MP4** button.
Concatenate the exported clips for the full film.

## About these files
The `.jsx` files are the **real source** — plain React (no build step, no JSX framework
deps beyond React itself). They were authored in a browser-based design tool where each
`*.dc.html` is a thin host that mounts the matching `.jsx` via Babel-in-the-browser.

To continue in a standard dev environment you have two clean paths:
- **Keep it zero-build:** load React + Babel standalone from a CDN and mount the component
  (see `examples/standalone.html`). Fastest way to preview and keep authoring episodes.
- **Port to Vite/CRA:** drop the `.jsx` components into a React app, `import React`, and
  render `<WW1Segment />`. The components use only React + inline styles + SVG — nothing else.

You are **continuing an animation series**, not recreating a static UI. "Implement the
design" here means: author more 30-second episode components using the documented kit.

## How a segment works
Every segment is built from one reusable kit (`ww1-segment-template.jsx`). The kit provides:
- a **timeline stage** (`StageLite`) — play/pause, scrub, arrow-key seek, and the Export button;
- a **compositor** (`Show`) — hard-cuts between scenes with a white flash; drives captions/SFX;
- the **cast** (`Bean` + `Hat`) and **building blocks** (`Bubble`, `TitleCard`, `EndCard`,
  `YearTicker`, `PopLabel`, `MapArrow`, `SnowFall`, `RainFall`, `SkyBg`/`TrenchBg`/`MapBg`);
- **timing helpers** (`popIn`, `showWin`, `ramp`, `smoothstep`, `ease`, `lerp`, `clamp`, `noise`).

A scene is just a function `(lt) => <JSX/>` where `lt` is seconds since that scene started.
Animate by reading `lt` and feeding it through the timing helpers — every value is a pure
function of time, so the timeline is fully scrubbable and frame-exact for export.

## To build episode N
1. Copy `ww1-segment-template.jsx` → `epNN.jsx`, and `WW1 Segment Template.dc.html` → `EpNN Title.dc.html`
   (point its `<x-import from="./epNN.jsx">` at the new file).
2. Edit ONLY the three marked blocks at the bottom of the jsx (everything above the
   `EDIT BELOW` banner is the shared kit — leave it):
   - **`SEGMENT`** — `title`, `filename` (exported video name), `duration` (keep 30).
   - **`SCENES`** — `[{ name, dur, render:(lt)=><Scene lt={lt}/> }]`; the `dur`s must sum to 30.
   - **`CAPS` / `SFX`** — narration `{s,e,text}` and comic words `{s,e,text,x,y,rot,size}`
     on the GLOBAL 0–30s clock.
3. Write each `Scene*` from the building blocks. Verify at a few timestamps; ship.

`SCRIPT.md` contains the full 14-episode script (narration + visual beats + SFX) to work from.

## Visual system (binding — reuse, don't invent)
- **Outline ink** `#2c2622` on every shape, ~5–7px. **Skin** `#f2c79c`.
- **Fonts:** `Bangers` (titles + SFX), `Baloo 2` (narration/UI, 700–800), `Patrick Hand`
  (hand-drawn labels/asides). Cartoon text uses `-webkit-text-stroke` + `paint-order: stroke`.
- **Accent** `#ffd83b`, **alert red** `#d23b3b`.
- **Nation colors** (`PAL` in the kit): britain `#7d5a3c`, france `#3f6fb0`, germany `#6f7566`,
  austria `#c29a3e`, russia `#7c8c52`, serbia `#b5573e`, usa `#4a7a55`, italy `#5aa06a`,
  ottoman `#a8794a`, belgium `#d8b24a`.
- **Hats:** `brodie` (UK), `stahl` (German helmet), `pickel` (Pickelhaube), `kepi` (FR),
  `fur` (RU ushanka), `plume` (AU), `cap`, `pith` (UK colonial), `fez` (Ottoman).
- **Tone:** dry, anachronistic, "as one does." Clean full-frame, calm camera, flat shapes.
- Stage **1920×1080**, 30fps, export **MP4** (falls back to WebM).

## Export
`video-export.js` rasterizes each frame with `html-to-image` and feeds a `MediaRecorder`
canvas stream via `requestFrame()` for frame-accurate output. The Export button in
`StageLite` calls `window.exportStageVideo({ element, duration, fps, width, height, seek, onProgress, filename })`.
Both the `html-to-image` CDN script and `video-export.js` must be loaded for export to work.

## Files in this bundle
- `ww1-segment-template.jsx` / `WW1 Segment Template.dc.html` — the preset to copy per episode.
- `video-export.js` — the MP4 exporter (shared).
- `greatwar.jsx` / `The Great War.dc.html` — Episode 1, fully built (reference implementation).
- `flare.jsx` / `The Flare.dc.html` — earlier cinematic short (its own engine; not the series kit).
- `flare-os.jsx` / `The Flare (OverSimplified).dc.html` — cartoon retelling (own engine).
- `CLAUDE.md` — the system doc Claude Code reads automatically.
- `SCRIPT.md` — the full 14-segment series script.
- `examples/standalone.html` — minimal React+Babel host to preview a `.jsx` with no build step.

## Design tokens (quick reference)
- Colors: see `PAL` above + ink `#2c2622`, skin `#f2c79c`, accent `#ffd83b`, red `#d23b3b`,
  panel/bg `#0e1116`, day sky `#a9cde9`, dirt `#6f543c`/`#58422e`.
- Stroke widths: shapes 5–7px; text stroke 4–11px depending on size.
- Stage: 1920×1080. FPS: 30. Segment length: 30s.
