// ════════════════════════════════════════════════════════════════════
// CHANNEL CORE — MAP EUROPE 1914
// Cartoon-style political map of Europe, circa August 1914.
//
// Usage:
//   <MapEurope1914 />                          — full map, default 1914 colors
//   <MapEurope1914 colors={{ belgium:'germany' }} />  — override one country's faction
//   <MapEurope1914 colors={{ france:'#3f6fb0' }} />   — or use a hex color directly
//   <MapEurope1914 zoom={MAP_REGIONS_1914.western_front} />  — zoom to a region
//   <MapEurope1914 highlights={[{ id:'belgium', color:'#fff', op:0.4 }]} />
//
// Coordinate system: viewBox 0 0 1000 700
//   x ≈ (longitude + 12) × 17.5   (covers ~-12°W to +45°E)
//   y ≈ (72 - latitude)  × 18.9   (covers ~72°N to ~35°N)
//
// Exposes: window.MapEurope1914, window.MAP_REGIONS_1914
// ════════════════════════════════════════════════════════════════════

// Use engine constants if loaded, else fall back to channel defaults
const _OL  = (typeof OL  !== 'undefined') ? OL  : '#2c2622';
const _PAL = (typeof PAL !== 'undefined') ? PAL : {};

// ── Faction colour palette ───────────────────────────────────────────
const FACTION_COLORS = {
  britain:  '#7d5a3c',
  france:   '#3f6fb0',
  germany:  '#6f7566',
  austria:  '#c29a3e',
  russia:   '#7c8c52',
  serbia:   '#b5573e',
  ottoman:  '#a8794a',
  belgium:  '#d8b24a',
  usa:      '#4a7a55',
  italy:    '#5aa06a',
  neutral:  '#b0a898',
  water:    '#a9cde9',
};

// Default 1914 political alignment
const DEFAULT_FACTIONS = {
  britain: 'britain', ireland: 'britain',
  france: 'france',
  germany: 'germany',
  austria_hungary: 'austria',
  russia: 'russia', finland: 'russia',
  ottoman: 'ottoman',
  italy: 'neutral',
  serbia: 'serbia',
  belgium: 'belgium',
  netherlands: 'neutral', switzerland: 'neutral',
  denmark: 'neutral', norway: 'neutral', sweden: 'neutral',
  spain: 'neutral', portugal: 'neutral',
  luxembourg: 'neutral',
  romania: 'neutral', bulgaria: 'neutral',
  greece: 'neutral', montenegro: 'neutral', albania: 'neutral',
};

// ── Country shape data ───────────────────────────────────────────────
// Render order matters — large countries first (they go behind smaller ones).
// Borders are intentionally simplified for cartoon-style animation.
const SHAPES = [

  // ═══ LAYER 1: Large background territories ═══════════════════════

  {
    id: 'russia',
    label: 'RUSSIAN\nEMPIRE', lx: 778, ly: 275, lsize: 32,
    // Covers European Russia + Finland + Baltic states + most of Poland
    d: `M 490,38 L 520,28 L 560,22 L 610,15 L 660,12 L 1000,12
        L 1000,700 L 855,680 L 825,652 L 800,625 L 778,598
        L 758,572 L 738,548 L 718,522 L 698,498 L 678,475
        L 658,455 L 638,438 L 618,422 L 598,408 L 578,396
        L 560,380 L 548,360 L 540,340 L 532,318 L 520,302
        L 505,290 L 488,285 L 470,290 L 452,302 L 432,315
        L 414,322 L 398,318 L 386,306 L 370,290 L 355,272
        L 342,252 L 332,228 L 325,202 L 320,175 L 320,148
        L 326,122 L 336,98 L 350,75 L 368,55 L 388,40
        L 412,30 L 452,28 L 490,38 Z`,
  },

  {
    id: 'ottoman',
    label: 'OTTOMAN\nEMPIRE', lx: 762, ly: 568, lsize: 28,
    // Two separate shapes: European Turkey (Thrace) + Anatolia
    d: `M 565,540 L 582,530 L 600,522 L 620,518 L 640,520
        L 658,528 L 672,542 L 680,558 L 680,576 L 672,594
        L 658,608 L 640,618 L 620,622 L 600,618 L 582,608
        L 565,594 L 556,578 L 554,560 L 560,546 Z
        M 650,538 L 668,530 L 690,524 L 715,520 L 740,520
        L 765,526 L 788,536 L 808,550 L 822,566 L 830,584
        L 830,604 L 820,622 L 805,635 L 786,643 L 762,648
        L 736,648 L 710,642 L 686,632 L 664,618 L 645,602
        L 632,584 L 626,564 L 628,545 L 638,534 L 650,530 Z`,
  },

  // ═══ LAYER 2: Scandinavian peninsula ═════════════════════════════

  {
    id: 'norway',
    label: 'NORWAY', lx: 360, ly: 198, lsize: 28,
    // West coast + narrow strip along Swedish border
    d: `M 382,312 L 342,285 L 318,258 L 308,228 L 314,198
        L 328,168 L 345,140 L 362,112 L 378,86 L 396,62
        L 416,42 L 440,28 L 465,22 L 492,22 L 498,28
        L 490,38 L 474,62 L 462,88 L 450,115 L 440,142
        L 428,170 L 415,198 L 405,228 L 398,258 L 394,285
        L 390,308 Z`,
  },

  {
    id: 'sweden',
    label: 'SWEDEN', lx: 518, ly: 238, lsize: 28,
    d: `M 490,38 L 498,28 L 518,22 L 542,18 L 565,22 L 582,38
        L 585,62 L 578,88 L 562,115 L 540,142 L 516,170
        L 490,198 L 465,228 L 440,258 L 416,288 L 398,308
        L 400,318 L 410,328 L 424,332 L 438,325 L 452,308
        L 464,288 L 476,268 L 486,248 L 494,228 L 500,205
        L 506,182 L 512,158 L 518,132 L 520,108 L 518,82
        L 510,58 L 498,40 L 490,38 Z`,
  },

  {
    id: 'finland',
    label: null, lx: 648, ly: 165, lsize: 24,
    // Grand Duchy of Finland — Russian Empire
    d: `M 490,38 L 452,28 L 412,30 L 388,40 L 368,55 L 350,75
        L 336,98 L 326,122 L 320,148 L 320,175 L 325,202
        L 332,228 L 342,252 L 355,272 L 370,290 L 386,306
        L 398,318 L 414,322 L 432,315 L 452,302 L 470,290
        L 488,285 L 505,290 L 516,295 L 518,280 L 512,258
        L 508,235 L 505,210 L 506,182 L 512,158 L 518,132
        L 520,108 L 518,82 L 510,58 L 498,40 L 490,38 Z`,
  },

  // ═══ LAYER 3: British Isles ═══════════════════════════════════════

  {
    id: 'britain',
    label: 'BRITAIN', lx: 172, ly: 342, lsize: 32,
    d: `M 108,415 L 132,410 L 160,406 L 192,400 L 215,390
        L 238,382 L 242,362 L 220,342 L 195,320 L 172,305
        L 155,268 L 130,260 L 116,275 L 128,302 L 118,322
        L 136,348 L 148,375 L 132,402 Z`,
  },

  {
    id: 'ireland',
    label: null, lx: 76, ly: 342, lsize: 22,
    d: `M 55,328 L 80,318 L 97,330 L 96,352 L 82,366 L 64,372 L 50,357 Z`,
  },

  // ═══ LAYER 4: Western Europe ══════════════════════════════════════

  {
    id: 'netherlands',
    label: 'NETH.', lx: 295, ly: 358, lsize: 22,
    d: `M 274,360 L 298,350 L 315,352 L 316,366 L 299,374 L 277,368 Z`,
  },

  {
    id: 'belgium',
    label: 'BEL.', lx: 292, ly: 387, lsize: 22,
    d: `M 264,380 L 277,368 L 299,374 L 316,366 L 322,380
        L 313,394 L 292,400 L 270,392 Z`,
  },

  {
    id: 'luxembourg',
    label: null, lx: 322, ly: 393, lsize: 18,
    d: `M 322,380 L 332,376 L 340,387 L 333,400 L 320,396 L 313,394 Z`,
  },

  {
    id: 'france',
    label: 'FRANCE', lx: 248, ly: 458, lsize: 38,
    // France 1914: does NOT hold Alsace-Lorraine (German since 1871)
    // Eastern border follows the Vosges mountains, not the Rhine
    d: `M 192,400 L 215,390 L 238,382 L 264,380 L 270,392
        L 292,400 L 322,396 L 340,410 L 346,428 L 336,450
        L 318,464 L 308,484 L 306,508 L 292,532 L 265,548
        L 240,542 L 218,528 L 196,502 L 190,472 L 200,447
        L 190,418 Z`,
  },

  {
    id: 'switzerland',
    label: 'SWISS', lx: 340, ly: 476, lsize: 22,
    d: `M 318,464 L 336,458 L 358,460 L 370,474 L 360,490
        L 337,494 L 318,480 Z`,
  },

  // ═══ LAYER 5: Iberian Peninsula ══════════════════════════════════

  {
    id: 'spain',
    label: 'SPAIN', lx: 170, ly: 535, lsize: 34,
    d: `M 108,488 L 145,478 L 178,478 L 208,482 L 240,480
        L 250,498 L 240,522 L 220,542 L 198,558 L 178,574
        L 155,580 L 128,569 L 106,553 L 90,531 L 90,509 Z`,
  },

  {
    id: 'portugal',
    label: 'PORT.', lx: 80, ly: 550, lsize: 22,
    d: `M 90,509 L 90,531 L 106,553 L 110,573 L 96,589
        L 76,583 L 62,568 L 60,549 L 68,527 L 80,513 Z`,
  },

  // ═══ LAYER 6: Central Europe ══════════════════════════════════════

  {
    id: 'denmark',
    label: 'DEN.', lx: 405, ly: 300, lsize: 22,
    // Jutland peninsula + simplified islands
    d: `M 374,315 L 366,298 L 372,280 L 385,268 L 400,265
        L 410,272 L 412,285 L 408,300 L 400,312 L 386,318
        L 374,315 Z
        M 430,295 L 442,288 L 452,295 L 450,308 L 438,312
        L 428,308 L 428,298 Z`,
  },

  {
    id: 'germany',
    label: 'GERMANY', lx: 462, ly: 368, lsize: 34,
    // Includes Alsace-Lorraine (W bulge) and East Prussia (NE extension)
    d: `M 336,352 L 374,315 L 386,318 L 400,312 L 408,300
        L 410,322 L 424,332 L 438,325 L 452,308 L 464,295
        L 480,288 L 500,285 L 522,285 L 545,288 L 568,292
        L 582,302 L 590,322 L 595,348 L 594,372 L 588,398
        L 572,415 L 548,430 L 524,442 L 500,452 L 476,457
        L 452,460 L 428,458 L 408,458 L 388,462 L 368,462
        L 348,460 L 336,450 L 346,428 L 340,410 L 322,396
        L 313,394 L 322,380 L 264,380 L 270,392 L 264,380
        L 277,368 L 299,374 L 316,366 L 315,352 L 336,352 Z`,
  },

  {
    id: 'austria_hungary',
    label: 'AUSTRIA-HUNGARY', lx: 548, ly: 440, lsize: 26,
    d: `M 452,460 L 476,457 L 500,452 L 524,442 L 548,430
        L 572,415 L 588,398 L 602,408 L 618,420 L 632,435
        L 638,452 L 634,470 L 620,484 L 604,494 L 585,500
        L 565,504 L 544,500 L 522,492 L 502,482 L 482,472
        L 460,465 L 445,456 L 440,440 L 446,428 L 452,420
        L 452,460 Z`,
  },

  // ═══ LAYER 7: Italy ═══════════════════════════════════════════════

  {
    id: 'italy',
    label: 'ITALY', lx: 415, ly: 545, lsize: 30,
    // Boot shape — simplified but recognizable
    d: `M 330,492 L 350,486 L 370,480 L 392,475 L 412,470
        L 432,468 L 445,476 L 448,494 L 452,514 L 456,534
        L 460,554 L 462,574 L 458,594 L 448,610 L 432,620
        L 415,623 L 398,613 L 385,596 L 372,576 L 358,553
        L 344,529 L 330,506 L 324,490 L 330,490 Z`,
  },

  // ═══ LAYER 8: Balkans ════════════════════════════════════════════

  {
    id: 'serbia',
    label: 'SERBIA', lx: 560, ly: 510, lsize: 24,
    d: `M 532,482 L 554,475 L 574,476 L 592,484 L 600,500
        L 596,518 L 582,528 L 563,533 L 545,526 L 533,512 Z`,
  },

  {
    id: 'montenegro',
    label: null, lx: 534, ly: 542, lsize: 18,
    d: `M 531,526 L 545,526 L 553,537 L 549,550 L 536,552 L 525,542 Z`,
  },

  {
    id: 'albania',
    label: null, lx: 550, ly: 563, lsize: 18,
    d: `M 549,550 L 562,544 L 572,554 L 570,570 L 556,575
        L 541,565 L 536,552 Z`,
  },

  {
    id: 'romania',
    label: 'ROMANIA', lx: 645, ly: 478, lsize: 26,
    d: `M 600,450 L 618,440 L 638,436 L 656,442 L 671,455
        L 683,470 L 686,488 L 679,504 L 665,516 L 648,522
        L 630,524 L 612,518 L 596,507 L 584,492 L 581,476
        L 587,462 L 600,452 Z`,
  },

  {
    id: 'bulgaria',
    label: 'BULGARIA', lx: 620, ly: 550, lsize: 24,
    d: `M 574,528 L 594,520 L 614,520 L 632,524 L 649,534
        L 663,548 L 668,564 L 664,580 L 650,590 L 632,595
        L 612,592 L 594,580 L 578,563 L 572,546 L 572,533 Z`,
  },

  {
    id: 'greece',
    label: 'GREECE', lx: 585, ly: 605, lsize: 24,
    d: `M 562,573 L 578,565 L 596,570 L 610,584 L 614,601
        L 608,618 L 594,628 L 578,633 L 562,627 L 550,613
        L 548,597 L 555,582 Z`,
  },

];

// ── City / location markers ──────────────────────────────────────────
const CITIES_1914 = [
  // Capitals
  { id: 'london',      label: 'London',          x: 196, y: 382 },
  { id: 'paris',       label: 'Paris',            x: 248, y: 448 },
  { id: 'berlin',      label: 'Berlin',           x: 452, y: 368 },
  { id: 'vienna',      label: 'Vienna',           x: 498, y: 452 },
  { id: 'budapest',    label: 'Budapest',         x: 542, y: 458 },
  { id: 'rome',        label: 'Rome',             x: 428, y: 572 },
  { id: 'madrid',      label: 'Madrid',           x: 148, y: 556 },
  { id: 'lisbon',      label: 'Lisbon',           x: 76,  y: 556 },
  { id: 'brussels',    label: 'Brussels',         x: 287, y: 390 },
  { id: 'warsaw',      label: 'Warsaw',           x: 576, y: 373 },
  { id: 'moscow',      label: 'Moscow',           x: 858, y: 306 },
  { id: 'stpete',      label: 'St. Petersburg',   x: 736, y: 234 },
  { id: 'istanbul',    label: 'Constantinople',   x: 720, y: 580 },
  { id: 'athens',      label: 'Athens',           x: 580, y: 617 },
  { id: 'belgrade',    label: 'Belgrade',         x: 563, y: 513 },
  { id: 'bucharest',   label: 'Bucharest',        x: 658, y: 520 },
  { id: 'sofia',       label: 'Sofia',            x: 618, y: 560 },
  { id: 'oslo',        label: 'Oslo',             x: 403, y: 230 },
  { id: 'stockholm',   label: 'Stockholm',        x: 526, y: 246 },
  { id: 'copenhagen',  label: 'Copenhagen',       x: 434, y: 298 },
  // Key WW1 sites
  { id: 'sarajevo',    label: 'Sarajevo',         x: 533, y: 481 },
  { id: 'verdun',      label: 'Verdun',           x: 302, y: 424 },
  { id: 'somme',       label: 'Somme',            x: 256, y: 398 },
  { id: 'ypres',       label: 'Ypres',            x: 262, y: 382 },
  { id: 'gallipoli',   label: 'Gallipoli',        x: 668, y: 568 },
  { id: 'tannenberg',  label: 'Tannenberg',       x: 540, y: 308 },
];

// ── Pre-defined zoom regions ─────────────────────────────────────────
const MAP_REGIONS_1914 = {
  europe:         { cx: 520, cy: 380, scale: 1    },  // full map
  western_front:  { cx: 282, cy: 410, scale: 2.8  },  // France/Belgium/Germany W
  western:        { cx: 280, cy: 430, scale: 1.8  },  // W Europe
  central:        { cx: 490, cy: 410, scale: 2.0  },  // Germany/AH
  eastern:        { cx: 660, cy: 370, scale: 1.6  },  // Russia/Poland
  balkans:        { cx: 585, cy: 525, scale: 2.4  },  // Balkans
  scandinavia:    { cx: 470, cy: 210, scale: 1.8  },  // Norway/Sweden
  turkey:         { cx: 725, cy: 582, scale: 2.2  },  // Ottoman/Gallipoli
  iberia:         { cx: 158, cy: 535, scale: 2.2  },  // Spain/Portugal
  britain:        { cx: 172, cy: 345, scale: 2.8  },  // British Isles
  eastern_front:  { cx: 560, cy: 340, scale: 1.8  },  // Poland/Russia/Germany E
  italy_front:    { cx: 460, cy: 475, scale: 2.4  },  // Italian peninsula
};

// ── Map sea/background colours ───────────────────────────────────────
const SEA_GRADIENT = ['#b8d8e8', '#9ec8de'];

// ════════════════════════════════════════════════════════════════════
// MapEurope1914 Component
// ════════════════════════════════════════════════════════════════════

function MapEurope1914({
  // Override faction OR hex color per country: { france: 'germany' } or { france: '#3f6fb0' }
  colors = {},
  // Zoom object or null (use MAP_REGIONS_1914 presets)
  zoom = null,
  // Show city/battle-site dots + labels
  cities = true,
  // Show country name labels
  labels = true,
  // Pulse highlights: [{ id:'belgium', color:'#fff', op:0.35 }]
  highlights = [],
  // Only render specific cities (by id). null = all.
  cityFilter = null,
  // Stage dimensions
  width = 1920,
  height = 1080,
  style = {},
}) {
  const resolveColor = (shape) => {
    const ov = colors[shape.id];
    if (ov) {
      if (typeof ov === 'string' && ov.startsWith('#')) return ov;
      return FACTION_COLORS[ov] || FACTION_COLORS.neutral;
    }
    const f = DEFAULT_FACTIONS[shape.id] || 'neutral';
    return FACTION_COLORS[f];
  };

  // Compute viewBox (zoom support)
  const vbW = 1000, vbH = 700;
  let viewBox = `0 0 ${vbW} ${vbH}`;
  if (zoom) {
    const { cx = 500, cy = 350, scale = 1.5 } = zoom;
    const w = vbW / scale, h = vbH / scale;
    viewBox = `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }

  const visibleCities = cityFilter
    ? CITIES_1914.filter(c => cityFilter.includes(c.id))
    : CITIES_1914;

  return (
    <div style={{ position: 'absolute', inset: 0, ...style }}>

      {/* Sea / background */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `linear-gradient(165deg, ${SEA_GRADIENT[0]} 0%, ${SEA_GRADIENT[1]} 100%)`,
      }} />

      <svg
        viewBox={viewBox}
        width={width}
        height={height}
        style={{ position: 'absolute', inset: 0 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Subtle drop-shadow on land masses */}
          <filter id="landShadow" x="-5%" y="-5%" width="115%" height="115%">
            <feDropShadow dx="1.5" dy="2.5" stdDeviation="2.5" floodColor="#000" floodOpacity="0.18" />
          </filter>
          {/* Hatch pattern for neutral / contested territory (optional use) */}
          <pattern id="hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(0,0,0,0.18)" strokeWidth="3" />
          </pattern>
        </defs>

        {/* ── Country land masses ────────────────────────────────── */}
        <g filter="url(#landShadow)">
          {SHAPES.map(shape => {
            const fill = resolveColor(shape);
            return (
              <path
                key={shape.id}
                d={shape.d}
                fill={fill}
                stroke={_OL}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* ── Highlight overlays (for animation — invasion, territory change) ── */}
        {highlights.length > 0 && SHAPES.map(shape => {
          const hi = highlights.find(h => h.id === shape.id);
          if (!hi) return null;
          return (
            <path
              key={shape.id + '_hi'}
              d={shape.d}
              fill={hi.color || '#fff'}
              opacity={hi.op ?? 0.35}
              stroke="none"
              style={{ pointerEvents: 'none' }}
            />
          );
        })}

        {/* ── Country name labels ────────────────────────────────── */}
        {labels && SHAPES.map(shape => {
          if (!shape.label) return null;
          const sz = shape.lsize || 26;
          const lines = shape.label.split('\n');
          const lineH = sz * 1.15;
          const totalH = lines.length * lineH;
          return (
            <text
              key={shape.id + '_lbl'}
              textAnchor="middle"
              fontFamily='"Baloo 2", sans-serif'
              fontWeight="800"
              fontSize={sz}
              fill="#fff"
              stroke={_OL}
              strokeWidth="3.5"
              paintOrder="stroke"
              style={{ pointerEvents: 'none', userSelect: 'none' }}
            >
              {lines.map((line, i) => (
                <tspan
                  key={i}
                  x={shape.lx}
                  y={shape.ly - totalH / 2 + i * lineH + lineH / 2}
                >
                  {line}
                </tspan>
              ))}
            </text>
          );
        })}

        {/* ── City & battle-site markers ─────────────────────────── */}
        {cities && visibleCities.map(city => (
          <g key={city.id} style={{ pointerEvents: 'none' }}>
            <circle cx={city.x} cy={city.y} r="5.5" fill={_OL} />
            <circle cx={city.x} cy={city.y} r="3.5" fill="#fff" />
            <text
              x={city.x + 9}
              y={city.y - 2}
              fontFamily='"Patrick Hand", cursive'
              fontSize="15"
              fill="#fff"
              stroke={_OL}
              strokeWidth="3"
              paintOrder="stroke"
            >
              {city.label}
            </text>
          </g>
        ))}

        {/* ── Compass rose (bottom-right) ───────────────────────── */}
        <g transform="translate(945,655)" opacity="0.5" style={{ pointerEvents: 'none' }}>
          <circle r="18" fill="rgba(255,255,255,0.15)" stroke={_OL} strokeWidth="1.5" />
          <path d="M0,-16 L3.5,0 L0,16 L-3.5,0 Z" fill="#fff" stroke={_OL} strokeWidth="1" />
          <path d="M-16,0 L0,3.5 L16,0 L0,-3.5 Z" fill="rgba(255,255,255,0.6)" stroke={_OL} strokeWidth="1" />
          <text y="-20" textAnchor="middle" fontSize="11" fontFamily='"Baloo 2",sans-serif'
                fontWeight="800" fill="#fff" stroke={_OL} strokeWidth="2" paintOrder="stroke">N</text>
        </g>

        {/* ── Scale bar (bottom-left) ───────────────────────────── */}
        <g transform="translate(28,668)" opacity="0.5" style={{ pointerEvents: 'none' }}>
          <rect x="0" y="-5" width="87.5" height="5" fill={_OL} />
          <rect x="0"  y="-5" width="17.5" height="5" fill="#fff" />
          <rect x="35" y="-5" width="17.5" height="5" fill="#fff" />
          <rect x="70" y="-5" width="17.5" height="5" fill="#fff" />
          <text x="0"  y="8" fontSize="11" fontFamily='"Patrick Hand",cursive'
                fill="#fff" stroke={_OL} strokeWidth="2" paintOrder="stroke">0</text>
          <text x="78" y="8" fontSize="11" fontFamily='"Patrick Hand",cursive'
                fill="#fff" stroke={_OL} strokeWidth="2" paintOrder="stroke">500 km</text>
        </g>

      </svg>
    </div>
  );
}

// ── Expose globals ───────────────────────────────────────────────────
if (typeof window !== 'undefined') {
  window.MapEurope1914    = MapEurope1914;
  window.MAP_REGIONS_1914 = MAP_REGIONS_1914;
  window.FACTION_COLORS   = FACTION_COLORS;
  window.CITIES_1914      = CITIES_1914;
}
if (typeof module !== 'undefined') {
  module.exports = { MapEurope1914, MAP_REGIONS_1914, FACTION_COLORS, CITIES_1914 };
}
