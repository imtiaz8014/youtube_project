# Channel Core — Shared Design System

The reusable engine and visual identity for all videos on this channel.
Every new video series copies or imports from here — never invents its own tokens.

## Files

| File | Purpose |
|---|---|
| `segment-engine.jsx` | The full React animation engine — copy into any new series |
| `MapEurope1914.jsx` | Political map of Europe, August 1914 — cartoon SVG, fully dynamic |
| `video-export.js` | Frame-accurate MP4 exporter (html-to-image + MediaRecorder) |
| `examples/standalone.html` | Zero-build browser host to preview any `.jsx` segment |
| `examples/map-preview.html` | Interactive map preview with region zoom buttons |

## MapEurope1914 — political map component

```jsx
// Full map, default 1914 colors
<MapEurope1914 />

// Zoom to a region (use MAP_REGIONS_1914 presets)
<MapEurope1914 zoom={MAP_REGIONS_1914.western_front} />

// Recolour a country to a different faction or hex
<MapEurope1914 colors={{ belgium: 'germany', italy: 'france' }} />
<MapEurope1914 colors={{ russia: '#888' }} />

// Pulse/highlight overlay (for invasion flash, territory change)
<MapEurope1914 highlights={[{ id:'belgium', color:'#fff', op: smoothstep(0,0.5,lt)*0.4 }]} />

// Show only specific city labels
<MapEurope1914 cityFilter={['paris','berlin','brussels','london']} />
```

**MAP_REGIONS_1914 zoom presets:** `europe` · `western_front` · `western` · `central`
· `eastern` · `balkans` · `scandinavia` · `turkey` · `iberia` · `britain`
· `eastern_front` · `italy_front`

**Country IDs:** `britain` `ireland` `france` `germany` `austria_hungary` `russia`
`finland` `ottoman` `italy` `belgium` `netherlands` `switzerland` `luxembourg`
`denmark` `norway` `sweden` `spain` `portugal` `serbia` `montenegro` `albania`
`romania` `bulgaria` `greece`

**FACTION_COLORS keys:** `britain` `france` `germany` `austria` `russia` `serbia`
`ottoman` `belgium` `usa` `italy` `neutral`

Load **before** the episode jsx: `<script type="text/babel" src="../channel_core/MapEurope1914.jsx"></script>`

---

## How to start a new video series

1. Create a new folder: `002_series_name/`, `003_series_name/`, etc.
2. Copy `segment-engine.jsx` into it and rename (e.g. `cold-war-engine.jsx`).
3. Add the EDIT BELOW section at the bottom (SEGMENT, SCENES, CAPS, SFX).
4. Create a `.dc.html` host — see `examples/standalone.html` for the minimal template.
5. `video-export.js` can be referenced from `../channel_core/video-export.js` or copied in.

## Visual identity (binding — reuse across ALL series)

**Outline ink:** `#2c2622` (`OL`). Every shape gets this stroke, ~5–7px.
**Skin:** `#f2c79c` (`SK`).

**Fonts (load in every .dc.html):**
- `Bangers` — titles, SFX comic words
- `Baloo 2` — narration captions, UI, labels (weight 700–800)
- `Patrick Hand` — hand-drawn asides and pointer labels

**Cartoon text rule:** always use `-webkit-text-stroke` + `paint-order: stroke` for the thick outline effect.

**Accent yellow:** `#ffd83b` · **Alert red:** `#d23b3b`

**Nation colors** (consistent across all history series — in `PAL`):
- britain `#7d5a3c`, france `#3f6fb0`, germany `#6f7566`, austria `#c29a3e`
- russia `#7c8c52`, serbia `#b5573e`, usa `#4a7a55`, italy `#5aa06a`
- ottoman `#a8794a`, belgium `#d8b24a`

**Surface tokens:** panel/bg `#0e1116`, day sky `#a9cde9`, map sea `#a9d2e0`,
land `#9aa86e`, dirt `#6f543c` / `#58422e`

**Stage:** 1920×1080. **FPS:** 30. **Segment length:** 30s (keep consistent across series).

## Engine kit reference

**`<Bean>`** — round cartoon character. Key props:
`left, top, s`(scale), `body`(color), `eyes`(dot|wide|happy|dead|angry),
`look`([dx,dy]), `mouth`(line|o|smile|frown|wavy), `mustache`, `hat`, `hatColor`, `hatDark`,
`arm`(none|up|point), `armAngle`, `sweat`(0–1), `rot`, `flip`, `z`, `label`, `extra`(svg)

**`<Hat>`** types: `brodie`(UK) `stahl`(DE helmet) `pickel`(Pickelhaube) `kepi`(FR)
`fur`(RU ushanka) `plume`(AU) `cap` `pith`(UK colonial) `fez`(Ottoman)

**Building blocks:** `<Bubble>` `<TitleCard text sub op>` `<EndCard op main sub>`
`<YearTicker t t0 t1 from to>` `<PopLabel t at x y text>` `<MapArrow from to progress>`
`<SnowFall op>` `<RainFall op>` · Backgrounds: `<SkyBg>` `<TrenchBg>` `<MapBg>`

**Timing helpers:** `popIn(t,at,dur)` `showWin(t,s,e,fade)` `ramp(t,[[time,val]…])`
`smoothstep` `ease` `lerp` `clamp` `noise(seed)`

**Tone across all series:** dry, anachronistic, "as one does." Clean full-frame, calm camera,
flat shapes. Comedy via captions + SFX words + reaction faces.
