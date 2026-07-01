// flare.jsx — "The Flare" — a 30s WWI trench cinematic, light-driven silhouette piece.
// Self-contained: its own timeline engine + scene. Exposes window.Flare / module.exports.Flare.

const { useState, useEffect, useRef, useMemo, createContext, useContext } = React;

// ── tiny math helpers ───────────────────────────────────────────────
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
// piecewise linear interpolation across keyframes
function ramp(t, pts) {
  // pts = [[time,val],...] sorted
  if (t <= pts[0][0]) return pts[0][1];
  const last = pts[pts.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [t0, v0] = pts[i], [t1, v1] = pts[i + 1];
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / (t1 - t0);
      return lerp(v0, v1, smoothstep(0, 1, k));
    }
  }
  return last[1];
}
// deterministic pseudo-noise
function noise(seed) {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

// ── timeline engine (lite Stage) ────────────────────────────────────
const TLContext = createContext({ time: 0, duration: 30 });
const useTime = () => useContext(TLContext).time;

function StageLite({ width, height, duration, children, persistKey = 'flare' }) {
  const [time, setTime] = useState(() => {
    try { const v = parseFloat(localStorage.getItem(persistKey + ':t') || '0'); return isFinite(v) ? clamp(v, 0, duration) : 0; } catch { return 0; }
  });
  const [playing, setPlaying] = useState(true);
  const [scale, setScale] = useState(1);
  const wrapRef = useRef(null);
  const raf = useRef(null);
  const last = useRef(null);

  useEffect(() => { try { localStorage.setItem(persistKey + ':t', String(time)); } catch {} }, [time]);

  useEffect(() => { window.__flareSeek = (v) => { setPlaying(false); setTime(clamp(v, 0, duration)); }; }, [duration]);

  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const measure = () => {
      const barH = 46;
      const s = Math.min(el.clientWidth / width, (el.clientHeight - barH) / height);
      setScale(Math.max(0.05, s));
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [width, height]);

  useEffect(() => {
    if (!playing) { last.current = null; return; }
    const step = (ts) => {
      if (last.current == null) last.current = ts;
      const dt = (ts - last.current) / 1000; last.current = ts;
      setTime(t => { let n = t + dt; if (n >= duration) n = n % duration; return n; });
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); last.current = null; };
  }, [playing, duration]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') { e.preventDefault(); setPlaying(p => !p); }
      else if (e.code === 'ArrowLeft') setTime(t => clamp(t - (e.shiftKey ? 1 : 0.1), 0, duration));
      else if (e.code === 'ArrowRight') setTime(t => clamp(t + (e.shiftKey ? 1 : 0.1), 0, duration));
      else if (e.key === '0' || e.code === 'Home') setTime(0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [duration]);

  return (
    <div ref={wrapRef} style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#000', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', minHeight: 0 }}>
        <div style={{ width, height, position: 'relative', transform: `scale(${scale})`, transformOrigin: 'center', flexShrink: 0, overflow: 'hidden', background: '#000', boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }}>
          <TLContext.Provider value={{ time, duration }}>{children}</TLContext.Provider>
        </div>
      </div>
      <ScrubBar time={time} duration={duration} playing={playing} onToggle={() => setPlaying(p => !p)} onReset={() => setTime(0)} onSeek={setTime} />
    </div>
  );
}

function ScrubBar({ time, duration, playing, onToggle, onReset, onSeek }) {
  const trackRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const tFromE = (e) => { const r = trackRef.current.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * duration; };
  useEffect(() => {
    if (!drag) return;
    const up = () => setDrag(false);
    const mv = (e) => { if (trackRef.current) onSeek(tFromE(e)); };
    window.addEventListener('mouseup', up); window.addEventListener('mousemove', mv);
    return () => { window.removeEventListener('mouseup', up); window.removeEventListener('mousemove', mv); };
  }, [drag]);
  const pct = (time / duration) * 100;
  const fmt = (t) => { const m = Math.floor(t / 60), s = Math.floor(t % 60), cs = Math.floor((t * 100) % 100); return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`; };
  const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';
  const btn = { width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, color: '#e9e4d8', cursor: 'pointer', padding: 0 };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', background: 'rgba(14,14,14,0.95)', borderTop: '1px solid rgba(255,255,255,0.07)', width: '100%', maxWidth: 720, alignSelf: 'center', borderRadius: 8, marginBottom: 6, color: '#e9e4d8' }}>
      <button onClick={onReset} title="Restart (0)" style={btn}><svg width="13" height="13" viewBox="0 0 14 14"><path d="M3 2v10M12 2L5 7l7 5V2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" fill="none"/></svg></button>
      <button onClick={onToggle} title="Play/pause (space)" style={btn}>{playing ? <svg width="13" height="13" viewBox="0 0 14 14"><rect x="3" y="2" width="3" height="10" fill="currentColor"/><rect x="8" y="2" width="3" height="10" fill="currentColor"/></svg> : <svg width="13" height="13" viewBox="0 0 14 14"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg>}</button>
      <div style={{ fontFamily: mono, fontSize: 12, width: 62, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmt(time)}</div>
      <div ref={trackRef} onMouseDown={(e) => { setDrag(true); onSeek(tFromE(e)); }} style={{ flex: 1, height: 22, position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, height: 4, background: 'rgba(255,255,255,0.13)', borderRadius: 2 }} />
        <div style={{ position: 'absolute', left: 0, width: pct + '%', height: 4, background: 'oklch(72% 0.14 60)', borderRadius: 2 }} />
        <div style={{ position: 'absolute', left: pct + '%', top: '50%', width: 12, height: 12, marginLeft: -6, marginTop: -6, background: '#fff', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.5)' }} />
      </div>
      <div style={{ fontFamily: mono, fontSize: 12, width: 62, color: 'rgba(233,228,216,0.5)', fontVariantNumeric: 'tabular-nums' }}>{fmt(duration)}</div>
    </div>
  );
}

// ── master director: derive every drivable value from time ──────────
// Beats:
//  0.0–7.0  DARK      huddled soldier, photo glow, rain, distant artillery
//  7.0      IGNITE    flare fires — whoosh, overexposure spike
//  7.0–24   BURN      harsh light, descends + sways, soldier looks up, wire+enemy revealed, reaches for rifle
//  24–25    FIZZLE    light collapses
//  25–30    BLACK     a single drop, ripple, fade
function director(t) {
  // --- master light L (0 black .. 1 full, can spike >1 for overexposure) ---
  let L;
  if (t < 7) {
    L = 0.05 + 0.012 * Math.sin(t * 1.7);
  } else if (t < 7.18) {
    L = lerp(0.05, 1.25, smoothstep(0, 1, (t - 7) / 0.18)); // ignition overexposure
  } else if (t < 7.7) {
    L = lerp(1.25, 0.95, smoothstep(0, 1, (t - 7.18) / 0.52));
  } else if (t < 24) {
    const base = ramp(t, [[7.7, 0.95], [16, 0.9], [22, 0.82], [24, 0.78]]);
    const flick = 0.05 * Math.sin(t * 11) + 0.03 * Math.sin(t * 27 + 1) + 0.02 * noise(Math.floor(t * 18));
    L = base + flick;
  } else if (t < 24.55) {
    L = lerp(0.78, 0.32, smoothstep(0, 1, (t - 24) / 0.55)) + 0.06 * Math.sin(t * 40); // sputtering
  } else if (t < 25.0) {
    L = lerp(0.32, 0.0, smoothstep(0, 1, (t - 24.55) / 0.45));
  } else {
    L = 0;
  }
  L = Math.max(0, L);

  // artillery flashes on horizon during dark
  let artillery = 0;
  if (t < 7) {
    const flashes = [1.6, 3.4, 5.1, 6.2];
    for (const f of flashes) {
      const d = t - f;
      if (d > 0 && d < 0.5) artillery = Math.max(artillery, Math.exp(-d * 7) * (0.5 + 0.5 * noise(f)));
    }
  }

  // flare position (within sky), descends + sways. units: fraction of 1920x1080
  const flareLife = clamp((t - 7) / 17, 0, 1);
  const flareX = 1330 + Math.sin(t * 0.8 + 1) * 90 * (0.4 + flareLife); // sways
  const flareY = lerp(70, 470, flareLife) + Math.sin(t * 1.3) * 8;
  const flareOn = t >= 7 && t < 25 ? clamp((t - 7) / 0.12, 0, 1) * (t < 24.55 ? 1 : clamp((25 - t) / 0.45, 0, 1)) : 0;

  // soldier head look-up (0 down .. 1 up) — startled at ignite, fully up by ~16
  const headUp = ramp(t, [[6.9, 0], [7.25, 0.55], [9, 0.7], [13, 0.85], [18, 1], [24, 1], [25, 0.5]]);
  // reach for rifle (0 photo-at-chest .. 1 hand on rifle)
  const reach = ramp(t, [[16.5, 0], [18, 0.35], [20.5, 0.8], [23.5, 1], [25, 0.6]]);
  // photo lowered as he reaches
  const photoDown = ramp(t, [[7, 0], [8.5, 0.15], [16.5, 0.2], [19, 0.85], [22, 1]]);

  // hand shake intensity
  const shakeAmt = ramp(t, [[15, 0], [18, 0.4], [21, 0.9], [24, 1], [24.6, 0.2]]);

  // enemy approach (0 hidden .. 1 looming). appears at parapet ~14.5
  const enemy = ramp(t, [[14.2, 0], [15.5, 0.25], [19, 0.6], [23.5, 1], [24.4, 1], [24.7, 0]]);

  // heartbeat phase 16..25, period shrinking, amplitude growing
  let heart = 0;
  if (t > 15.5 && t < 25) {
    const period = lerp(0.95, 0.52, clamp((t - 15.5) / 8, 0, 1));
    const amp = ramp(t, [[15.5, 0], [18, 0.5], [22, 1], [24, 1], [24.6, 0.2]]);
    const ph = ((t - 15.5) % period) / period; // 0..1
    // double-thump
    const beat = Math.exp(-Math.pow((ph - 0.08) / 0.06, 2)) + 0.7 * Math.exp(-Math.pow((ph - 0.26) / 0.07, 2));
    heart = beat * amp;
  }

  // --- camera ---
  // scale push-ins
  let camScale = ramp(t, [
    [0, 1.16], [6.8, 1.30],        // slow intimate push on huddle
    [7.0, 1.30], [7.6, 1.02],      // pull back to reveal at ignite
    [12, 1.06], [14.5, 1.06],
    [16, 1.10], [19, 1.16],        // push toward lip/enemy
    [20.5, 1.16], [21.5, 1.30],    // down to shaking hand, tight
    [24, 1.34], [25, 1.30], [30, 1.30],
  ]);
  // vertical pan (positive = world down = camera looks up to parapet)
  let camY = ramp(t, [
    [0, -20], [7, -20], [12, 10],
    [14.5, 30], [18, 175],         // tilt UP to reveal wire + enemy
    [19.5, 175], [21, -40],        // tilt back DOWN to the hand/rifle
    [24, -70], [25, -40], [30, -40],
  ]);
  let camX = ramp(t, [[0, 0], [16, 0], [19, -70], [21, 40], [24, 60], [30, 60]]);

  // ignition jolt + handheld shake
  let shX = 0, shY = 0;
  const jolt = t >= 7 && t < 7.5 ? Math.exp(-(t - 7) * 9) : 0;
  shX += jolt * (noise(Math.floor(t * 60)) - 0.5) * 60;
  shY += jolt * (noise(Math.floor(t * 60) + 9) - 0.5) * 40;
  if (t > 7.5 && t < 25) {
    const hh = ramp(t, [[7.5, 6], [18, 7], [22, 12], [24, 14], [25, 3]]);
    shX += (noise(Math.floor(t * 14)) - 0.5) * hh + heart * 4 * (noise(Math.floor(t * 30)) - 0.5);
    shY += (noise(Math.floor(t * 14) + 3) - 0.5) * hh * 0.7 + heart * 5;
  }

  // global fade to black at the very end
  const fade = t > 28.4 ? smoothstep(28.4, 29.8, t) : (t < 0.5 ? smoothstep(0, 0.5, t) === 0 ? 0 : 0 : 0);
  const endFade = t > 28.4 ? smoothstep(28.4, 29.8, t) : 0;

  // final water drop & ripple (in the black)
  // drop falls 25.6 -> 26.5, ripple 26.5 -> 28.4
  const dropT = clamp((t - 25.6) / 0.9, 0, 1);
  const dropVisible = t > 25.6 && t < 26.6 ? 1 : 0;
  const rippleT = clamp((t - 26.5) / 1.9, 0, 1);
  const ripple = t > 26.5 && t < 28.4 ? rippleT : 0;
  const puddleGlow = t > 25.4 && t < 28.6 ? smoothstep(25.4, 26.2, t) * (1 - smoothstep(27.8, 28.6, t)) : 0;

  return { t, L, artillery, flareX, flareY, flareOn, flareLife, headUp, reach, photoDown, shakeAmt, enemy, heart, camScale, camX: camX + shX, camY: camY + shY, endFade, dropT, dropVisible, rippleT, ripple, puddleGlow };
}

// ── scene layers ────────────────────────────────────────────────────
const SILHOUETTE = '#04050a';

function Sky({ d }) {
  const litWarm = clamp(d.L, 0, 1);
  // base night
  const top = `oklch(${18 + litWarm * 30}% ${0.03 + litWarm * 0.03} ${250 - litWarm * 120})`;
  const bottom = `oklch(${10 + litWarm * 22}% ${0.02 + litWarm * 0.04} ${250 - litWarm * 150})`;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 540, background: `linear-gradient(${bottom}, ${top} 0%, ${bottom} 100%)` }}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${top}, ${bottom})` }} />
    </div>
  );
}

function Horizon({ d }) {
  // jagged broken battlefield silhouette + artillery glow
  const aGlow = d.artillery;
  return (
    <div style={{ position: 'absolute', left: 0, top: 300, width: 1920, height: 260 }}>
      {/* artillery flash on far horizon */}
      <div style={{ position: 'absolute', left: 250, top: -30, width: 700, height: 200, background: 'radial-gradient(ellipse at center bottom, rgba(255,150,70,0.9), rgba(255,120,50,0) 70%)', opacity: aGlow * 0.8, filter: 'blur(8px)' }} />
      <div style={{ position: 'absolute', left: 1150, top: -10, width: 500, height: 160, background: 'radial-gradient(ellipse at center bottom, rgba(255,170,90,0.7), rgba(255,120,50,0) 70%)', opacity: aGlow * 0.5 * noise(Math.floor(d.t)), filter: 'blur(10px)' }} />
      {/* broken trees / ridge */}
      <svg width="1920" height="260" viewBox="0 0 1920 260" style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(d.L * 1.6, 0, 1) }}>
        <path d="M0,140 L0,260 L1920,260 L1920,120 C1840,118 1820,90 1800,120 C1760,70 1740,124 1690,110 L1660,40 L1648,112 C1600,110 1580,130 1540,122 C1500,118 1470,96 1430,126 C1360,120 1330,150 1280,138 L1255,60 L1242,140 C1180,134 1150,120 1100,140 C1040,120 1010,150 950,140 L930,90 L918,142 C860,138 840,120 790,140 C720,128 690,150 640,140 L612,55 L600,142 C540,136 510,124 460,142 C400,128 360,150 300,140 C240,134 210,120 150,142 C90,130 60,150 0,140 Z" fill="#020306" />
      </svg>
    </div>
  );
}

function Flare({ d }) {
  if (d.flareOn <= 0.001) return null;
  const x = d.flareX, y = d.flareY;
  const core = d.flareOn * (1.0);
  const flick = 0.88 + 0.12 * Math.sin(d.t * 33) + 0.06 * Math.sin(d.t * 71);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, pointerEvents: 'none' }}>
      {/* big atmospheric wash */}
      <div style={{ position: 'absolute', left: x - 900, top: y - 700, width: 1800, height: 1500, background: 'radial-gradient(ellipse at center, rgba(255,240,210,0.55), rgba(255,210,150,0.18) 32%, rgba(180,200,255,0) 68%)', opacity: core * flick, mixBlendMode: 'screen' }} />
      {/* smoke trail above */}
      <div style={{ position: 'absolute', left: x - 14, top: -40, width: 28, height: y + 60, background: 'linear-gradient(180deg, rgba(255,230,190,0) , rgba(255,225,180,0.10) 70%, rgba(255,225,180,0.18))', filter: 'blur(7px)', opacity: core * 0.7 }} />
      {/* glow halo */}
      <div style={{ position: 'absolute', left: x - 170, top: y - 170, width: 340, height: 340, background: 'radial-gradient(circle, rgba(255,255,250,0.95), rgba(255,235,195,0.5) 28%, rgba(255,210,150,0) 70%)', opacity: core * flick, mixBlendMode: 'screen' }} />
      {/* hot core */}
      <div style={{ position: 'absolute', left: x - 26, top: y - 26, width: 52, height: 52, background: 'radial-gradient(circle, #ffffff, #fff3d8 45%, rgba(255,225,170,0) 72%)', opacity: core * flick, mixBlendMode: 'screen', filter: 'blur(0.5px)' }} />
      {/* parachute hint */}
      <div style={{ position: 'absolute', left: x - 30, top: y - 64, width: 60, height: 34, borderRadius: '60px 60px 0 0', background: 'rgba(255,240,210,0.25)', opacity: core * 0.5 * d.flareLife }} />
    </div>
  );
}

function Parapet({ d }) {
  // sandbag ridge + barbed wire silhouettes along the trench lip (top of wall)
  const lit = clamp(d.L * 1.5, 0, 1);
  return (
    <div style={{ position: 'absolute', left: 0, top: 330, width: 1920, height: 170 }}>
      {/* sandbags */}
      <svg width="1920" height="170" viewBox="0 0 1920 170" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d="M0,60 Q40,30 90,46 Q150,18 220,44 Q300,16 380,46 Q470,20 560,44 Q650,18 740,46 Q840,22 930,44 Q1030,16 1120,46 Q1220,20 1320,44 Q1420,16 1520,46 Q1620,20 1720,44 Q1820,18 1920,48 L1920,170 L0,170 Z" fill={SILHOUETTE} />
        {/* sandbag seams (faint rim light) */}
        <g stroke="rgba(255,230,190,0.16)" strokeWidth="2" fill="none" opacity={lit}>
          <path d="M0,60 Q40,30 90,46 Q150,18 220,44 Q300,16 380,46 Q470,20 560,44 Q650,18 740,46 Q840,22 930,44 Q1030,16 1120,46 Q1220,20 1320,44 Q1420,16 1520,46 Q1620,20 1720,44 Q1820,18 1920,48" />
        </g>
      </svg>
    </div>
  );
}

function BarbedWire({ d }) {
  // two sagging strands with X-barbs, stark against lit sky. Only meaningful when lit.
  const lit = clamp((d.L - 0.2) * 1.6, 0, 1);
  if (lit <= 0.001) return null;
  const strand = (yBase, sag, op) => {
    let dPath = `M-20,${yBase}`;
    for (let x = 0; x <= 1940; x += 80) {
      const yy = yBase + Math.sin(x * 0.012 + yBase) * 6 + Math.sin(x / 1940 * Math.PI) * sag;
      dPath += ` Q${x + 40},${yy + sag * 0.25} ${x + 80},${yBase + Math.sin((x + 80) * 0.012 + yBase) * 6 + Math.sin((x + 80) / 1940 * Math.PI) * sag}`;
    }
    return <path d={dPath} stroke={SILHOUETTE} strokeWidth="3.5" fill="none" opacity={op} />;
  };
  const barbs = [];
  for (let x = 30; x < 1920; x += 62) {
    const y1 = 250 + Math.sin(x * 0.012) * 6 + Math.sin(x / 1940 * Math.PI) * 40;
    barbs.push(<g key={x} stroke={SILHOUETTE} strokeWidth="3" transform={`translate(${x},${y1}) rotate(${(noise(x) - 0.5) * 50})`}><line x1="-9" y1="-9" x2="9" y2="9" /><line x1="-9" y1="9" x2="9" y2="-9" /></g>);
    const y2 = 300 + Math.sin(x * 0.012 + 2) * 6 + Math.sin(x / 1940 * Math.PI) * 48;
    if (x % 124 < 62) barbs.push(<g key={x + 'b'} stroke={SILHOUETTE} strokeWidth="3" transform={`translate(${x + 31},${y2}) rotate(${(noise(x + 5) - 0.5) * 50})`}><line x1="-8" y1="-8" x2="8" y2="8" /><line x1="-8" y1="8" x2="8" y2="-8" /></g>);
  }
  // support posts
  const posts = [120, 520, 980, 1430, 1820].map((x) => <line key={x} x1={x} y1="180" x2={x + 6} y2="360" stroke={SILHOUETTE} strokeWidth="9" />);
  return (
    <svg width="1920" height="380" viewBox="0 0 1920 380" style={{ position: 'absolute', left: 0, top: 80, opacity: lit }}>
      {posts}
      {strand(250, 40, 1)}
      {strand(300, 48, 1)}
      {barbs}
    </svg>
  );
}

function EnemyShadow({ d }) {
  if (d.enemy <= 0.001) return null;
  const e = d.enemy;
  // approach: grows + rises from behind parapet at right side
  const scale = lerp(0.6, 1.5, e);
  const baseX = lerp(1480, 1180, e);
  const baseY = lerp(395, 360, e); // top of parapet ~ y 360
  const lit = clamp(d.L * 1.4, 0, 1);
  // long cast shadow sliding down the wall (driven by flare height)
  const shadowLen = lerp(420, 900, d.flareLife);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, pointerEvents: 'none' }}>
      {/* cast shadow on the back wall */}
      <div style={{ position: 'absolute', left: baseX - 150 * scale, top: baseY, width: 360 * scale, height: shadowLen, transformOrigin: 'top center', transform: 'skewX(-9deg)', background: 'linear-gradient(180deg, rgba(0,0,0,0.62), rgba(0,0,0,0) 90%)', filter: 'blur(10px)', opacity: e * 0.8 * lit, borderRadius: '40% 40% 0 0' }} />
      {/* the figure rising over the lip: clean Stahlhelm + shoulders + raised rifle */}
      <svg width="520" height="460" viewBox="0 0 520 460" style={{ position: 'absolute', left: baseX - 260 * scale, top: baseY - 360 * scale, width: 520 * scale, height: 460 * scale, opacity: clamp(e * 1.4, 0, 1) }}>
        {/* greatcoat shoulders — smooth, broad, hunched */}
        <path d="M64,460 C66,356 104,318 176,312 C206,296 228,296 260,298 C292,296 314,296 344,312 C416,318 454,356 456,460 Z" fill={SILHOUETTE} />
        {/* neck / collar */}
        <path d="M230,300 L230,262 L290,262 L290,300 Z" fill={SILHOUETTE} />
        {/* head */}
        <ellipse cx="260" cy="250" rx="30" ry="34" fill={SILHOUETTE} />
        {/* Stahlhelm — dome */}
        <path d="M212,250 C212,200 234,178 260,178 C286,178 308,200 308,250 Z" fill={SILHOUETTE} />
        {/* Stahlhelm — flared rim / neck guard (the coal-scuttle tell) */}
        <path d="M202,248 C202,262 212,272 228,274 L292,274 C308,272 318,262 318,248 C318,243 313,241 306,241 L214,241 C207,241 202,243 202,248 Z" fill={SILHOUETTE} />
        {/* raised rifle held across the body, advancing */}
        <g stroke={SILHOUETTE} strokeWidth="13" strokeLinecap="round"><line x1="150" y1="402" x2="372" y2="214" /></g>
        {/* bayonet */}
        <line x1="372" y1="214" x2="420" y2="172" stroke={SILHOUETTE} strokeWidth="5" strokeLinecap="round" />
        {/* hands on rifle */}
        <circle cx="210" cy="360" r="15" fill={SILHOUETTE} />
        <circle cx="300" cy="282" r="15" fill={SILHOUETTE} />
      </svg>
    </div>
  );
}

function TrenchWall({ d }) {
  const lit = clamp(d.L, 0, 1);
  // dirt wall, mid-tone when lit, near-black when dark. Top edge at y=420.
  const dirtL = 12 + lit * 16;
  return (
    <div style={{ position: 'absolute', left: 0, top: 420, width: 1920, height: 660, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, oklch(${dirtL + 4}% 0.03 60), oklch(${dirtL - 4}% 0.025 50))` }} />
      {/* gouges / texture via layered radial darks */}
      <div style={{ position: 'absolute', inset: 0, opacity: 0.5 + lit * 0.3, background: 'radial-gradient(ellipse 300px 120px at 20% 30%, rgba(0,0,0,0.4), transparent 60%), radial-gradient(ellipse 220px 90px at 60% 55%, rgba(0,0,0,0.5), transparent 60%), radial-gradient(ellipse 260px 110px at 85% 25%, rgba(0,0,0,0.4), transparent 60%), radial-gradient(ellipse 180px 80px at 40% 80%, rgba(0,0,0,0.45), transparent 65%)' }} />
      {/* protruding plank / dugout beam */}
      <div style={{ position: 'absolute', left: 40, top: 250, width: 360, height: 26, background: `oklch(${dirtL - 3}% 0.04 55)`, transform: 'rotate(-2deg)', boxShadow: 'inset 0 -6px 8px rgba(0,0,0,0.4)' }} />
      {/* top lit edge */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 60, background: 'linear-gradient(180deg, rgba(255,225,180,0.18), transparent)', opacity: lit }} />
    </div>
  );
}

function Soldier({ d }) {
  const lit = clamp(d.L, 0, 1);
  const rim = clamp((d.L - 0.15) * 1.3, 0, 1);
  // pivot the head/helmet up
  const headRot = lerp(14, -16, d.headUp); // degrees, down -> up
  // reaching arm angle
  const armRot = lerp(-6, 64, d.reach);
  // hand shake jitter
  const j = d.shakeAmt;
  const jx = (noise(Math.floor(d.t * 22)) - 0.5) * 10 * j;
  const jy = (noise(Math.floor(d.t * 22) + 7) - 0.5) * 9 * j;
  const fill = SILHOUETTE;
  // soldier anchored: world position
  return (
    <div style={{ position: 'absolute', left: 720, top: 470, width: 620, height: 610 }}>
      <svg width="620" height="610" viewBox="0 0 620 610" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        {/* contact shadow on floor */}
        <ellipse cx="300" cy="598" rx="230" ry="26" fill="rgba(0,0,0,0.6)" opacity={0.5 + lit * 0.4} />

        {/* legs / knees mound (huddled) */}
        <path d="M150,600 C150,470 200,452 250,460 C300,468 330,500 356,470 C380,520 420,520 452,540 C492,564 500,600 500,600 Z" fill={fill} />
        {/* boots */}
        <path d="M150,600 C150,575 175,560 205,566 C220,569 230,584 232,600 Z" fill="#020306" />

        {/* torso leaning back against wall */}
        <path d="M210,470 C188,400 196,330 250,300 C300,274 352,286 372,332 C392,378 386,440 360,478 C320,500 250,505 210,470 Z" fill={fill} />

        {/* far/resting arm across knees, holding photo */}
        <g transform={`translate(0, ${d.photoDown * 40})`}>
          <path d="M250,360 C292,372 330,398 348,440 C356,460 344,478 322,476 C290,452 262,420 244,388 C236,372 240,360 250,360 Z" fill={fill} />
          {/* photograph (emissive — drawn again above darkness in Emissive layer); here a dark base */}
          <g transform={`translate(322,452) rotate(-12)`}>
            <rect x="-2" y="-2" width="66" height="50" rx="2" fill="#0a0b10" />
          </g>
        </g>

        {/* reaching arm (to rifle) — rotates down/out, with shake */}
        <g transform={`translate(360,318) rotate(${armRot}) translate(${jx},${jy})`}>
          <path d="M0,0 C40,8 78,30 104,72 C116,92 110,116 86,118 C58,96 28,64 8,30 C-2,16 -6,2 0,0 Z" fill={fill} />
          {/* hand */}
          <circle cx="98" cy="104" r="20" fill={fill} />
        </g>

        {/* neck */}
        <rect x="276" y="276" width="48" height="44" rx="16" fill={fill} />

        {/* head + Brodie helmet (wide shallow dome + brim), pivots to look up */}
        <g transform={`translate(300,272) rotate(${headRot})`} style={{ transformOrigin: '300px 272px' }}>
          {/* face/head */}
          <path d="M-30,-6 C-30,-44 -14,-66 16,-66 C44,-66 60,-44 60,-10 C60,18 44,36 14,38 C-12,38 -30,20 -30,-6 Z" fill={fill} />
          {/* Brodie helmet: shallow dome + flat wide brim */}
          <path d="M-44,-44 C-44,-78 -8,-96 18,-96 C46,-96 74,-78 74,-46 C74,-40 70,-36 62,-36 L-34,-36 C-42,-36 -44,-40 -44,-44 Z" fill={fill} />
          <ellipse cx="14" cy="-40" rx="62" ry="13" fill={fill} />
          {/* rim light on helmet top */}
          <path d="M-40,-50 C-38,-78 -6,-92 18,-92 C40,-92 64,-80 70,-56" stroke="rgba(255,232,196,0.85)" strokeWidth="3" fill="none" opacity={rim} />
        </g>

        {/* shoulder rim light */}
        <path d="M232,306 C268,282 318,282 352,316" stroke="rgba(255,230,190,0.6)" strokeWidth="3" fill="none" opacity={rim} />
      </svg>
    </div>
  );
}

function Rifle({ d }) {
  // rifle leaning against trench wall, to the soldier's right; he reaches toward grip
  const lit = clamp(d.L, 0, 1);
  if (lit <= 0.02 && d.t < 7) {
    // barely visible in dark — keep faint
  }
  return (
    <svg width="320" height="520" viewBox="0 0 320 520" style={{ position: 'absolute', left: 1180, top: 540, opacity: clamp(d.L * 1.3, 0.04, 1) }}>
      {/* barrel + stock leaning */}
      <g transform="rotate(17 160 260)">
        <rect x="150" y="20" width="13" height="380" rx="5" fill={SILHOUETTE} />
        {/* wooden stock */}
        <path d="M146,360 C140,400 150,470 168,500 C188,500 188,470 178,430 C172,400 170,378 170,360 Z" fill={SILHOUETTE} />
        {/* bolt */}
        <rect x="163" y="250" width="34" height="9" rx="4" fill={SILHOUETTE} />
        {/* bayonet */}
        <rect x="153" y="-40" width="7" height="70" rx="3" fill={SILHOUETTE} />
        {/* rim light */}
        <rect x="150" y="20" width="3" height="380" rx="2" fill="rgba(255,228,188,0.5)" opacity={lit} />
      </g>
    </svg>
  );
}

function Puddle({ d }) {
  // foreground puddle sheen on trench floor (only the lit reflection; the closing
  // drop + ripple are screen-space in EndDrop so they survive the darkness overlay)
  const lit = clamp(d.L * 0.8, 0, 1);
  if (lit <= 0.02) return null;
  return (
    <div style={{ position: 'absolute', left: 560, top: 1000, width: 800, height: 80, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 130, top: 18, width: 540, height: 46, borderRadius: '50%', background: 'radial-gradient(ellipse at center, rgba(150,170,210,0.22), rgba(120,140,180,0) 70%)', opacity: lit * 0.5 }} />
    </div>
  );
}

// the closing beat — one drop into the dark, rendered in screen space above darkness
function EndDrop({ d }) {
  if (d.puddleGlow <= 0.001 && d.dropVisible <= 0 && d.ripple <= 0) return null;
  const cx = 960, cy = 752;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 27 }}>
      {/* faint puddle catching the last ambient */}
      <div style={{ position: 'absolute', left: cx - 260, top: cy - 26, width: 520, height: 56, borderRadius: '50%', background: 'radial-gradient(ellipse at center, rgba(120,140,180,0.16), rgba(90,110,150,0) 72%)', opacity: d.puddleGlow }} />
      {/* the drop falling */}
      {d.dropVisible ? <div style={{ position: 'absolute', left: cx - 2, top: lerp(cy - 540, cy - 6, d.dropT), width: 5, height: lerp(10, 24, d.dropT), borderRadius: 3, background: 'rgba(190,205,235,0.85)', opacity: 0.85 }} /> : null}
      {/* ripple rings */}
      {d.ripple > 0 ? (
        <React.Fragment>
          <div style={{ position: 'absolute', left: cx - 150 * d.rippleT, top: cy - 22 * d.rippleT, width: 300 * d.rippleT, height: 44 * d.rippleT, borderRadius: '50%', border: '2px solid rgba(175,195,230,0.72)', opacity: (1 - d.rippleT) * 0.95 }} />
          <div style={{ position: 'absolute', left: cx - 85 * d.rippleT, top: cy - 13 * d.rippleT, width: 170 * d.rippleT, height: 26 * d.rippleT, borderRadius: '50%', border: '2px solid rgba(175,195,230,0.6)', opacity: (1 - d.rippleT) * 0.85 }} />
          {/* tiny splash at impact */}
          <div style={{ position: 'absolute', left: cx - 3, top: cy - 6, width: 6, height: 6, borderRadius: 3, background: 'rgba(200,215,240,0.7)', opacity: (1 - d.rippleT * 2 > 0 ? 1 - d.rippleT * 2 : 0) }} />
        </React.Fragment>
      ) : null}
    </div>
  );
}

function Rain({ d }) {
  // rain only catches the flare light; opacity scales with L. Continuous CSS fall.
  const op = clamp(d.L * 1.1, 0, 0.85);
  const drops = useMemo(() => Array.from({ length: 90 }, (_, i) => ({
    left: noise(i) * 2000 - 40, delay: -noise(i + 100) * 1.2, dur: 0.5 + noise(i + 50) * 0.45, len: 30 + noise(i + 200) * 70, o: 0.3 + noise(i + 300) * 0.6, w: noise(i + 400) > 0.85 ? 2 : 1,
  })), []);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', opacity: op }}>
      {drops.map((dp, i) => (
        <div key={i} style={{
          position: 'absolute', left: dp.left, top: -120, width: dp.w, height: dp.len,
          background: 'linear-gradient(180deg, rgba(220,228,245,0), rgba(220,228,245,0.9))',
          opacity: dp.o, transform: 'rotate(9deg)',
          animation: `flareRain ${dp.dur}s linear ${dp.delay}s infinite`,
        }} />
      ))}
    </div>
  );
}

function Emissive({ d }) {
  // light SOURCES that must show even through the darkness (rendered above the dark overlay)
  // photo glow in the dark phase
  const photoLit = (1 - smoothstep(7, 9, d.t)) * (d.t < 9 ? 1 : 0); // glows before flare, fades after ignite
  const photoGlow = clamp(0.5 + 0.5 * Math.sin(d.t * 0.9), 0.4, 1) * (d.t < 9.5 ? (1 - smoothstep(7.1, 9.3, d.t)) : 0);
  // photo world position ~ matches Soldier's held photo (720+322, 470+452) before lowering
  const px = 720 + 322 + Math.cos(-0.2) * 0;
  const py = 470 + 452 + d.photoDown * 40;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {photoGlow > 0.001 ? (
        <React.Fragment>
          <div style={{ position: 'absolute', left: px - 90, top: py - 80, width: 220, height: 200, background: 'radial-gradient(circle, rgba(255,225,170,0.4), rgba(255,210,150,0) 68%)', opacity: photoGlow, mixBlendMode: 'screen' }} />
          <div style={{ position: 'absolute', left: px - 4, top: py - 6, width: 66, height: 50, transform: 'rotate(-12deg)', borderRadius: 2, background: 'linear-gradient(150deg, #e8ddc4, #b9ad8e)', opacity: photoGlow * 0.95, boxShadow: '0 0 16px rgba(255,220,170,0.5)' }}>
            {/* faint figures on the photo */}
            <div style={{ position: 'absolute', inset: 6, background: 'radial-gradient(circle at 35% 45%, rgba(80,70,55,0.5) 0 6px, transparent 7px), radial-gradient(circle at 60% 50%, rgba(80,70,55,0.4) 0 5px, transparent 6px)' }} />
          </div>
        </React.Fragment>
      ) : null}
    </div>
  );
}

function World({ d }) {
  // everything that lives in the trench, under the darkness overlay
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Sky d={d} />
      <Horizon d={d} />
      <BarbedWire d={d} />
      <Parapet d={d} />
      <EnemyShadow d={d} />
      <TrenchWall d={d} />
      <Rifle d={d} />
      <Soldier d={d} />
      <Puddle d={d} />
    </div>
  );
}

function FlareScene() {
  const t = useTime();
  const d = useMemo(() => director(t), [t]);

  // darkness overlay opacity: high when unlit
  const darkness = clamp(1 - d.L, 0, 0.965);
  // overexposure white flash on ignition
  const flash = d.L > 1 ? clamp((d.L - 1) * 1.6, 0, 0.9) : 0;
  // heartbeat vignette pulse
  const vig = 0.35 + d.heart * 0.45;
  // contrast/cool grade when lit
  const coolGrade = clamp((d.L - 0.3), 0, 1) * 0.12;

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000', overflow: 'hidden' }}>
      {/* CAMERA — transforms the whole world */}
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${d.camX}px, ${d.camY}px) scale(${d.camScale})`, transformOrigin: '1010px 760px', willChange: 'transform' }}>
        <World d={d} />
        {/* rain rides with the world but above wall for parallax feel */}
        <Rain d={d} />
        {/* DARKNESS — multiply everything down when unlit */}
        <div style={{ position: 'absolute', inset: -400, background: '#000308', opacity: darkness, mixBlendMode: 'multiply' }} />
        {/* flare + emissive light sources sit ABOVE darkness */}
        <Flare d={d} />
        <Emissive d={d} />
      </div>

      {/* full-frame overexposure flash on ignition */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,250,238,1)', opacity: flash, mixBlendMode: 'screen', pointerEvents: 'none' }} />

      {/* the closing drop — screen space, above the dark */}
      <EndDrop d={d} />

      {/* cool cinematic grade in shadows when lit */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(40,60,110,0.0), rgba(20,30,60,0.5))', opacity: coolGrade, pointerEvents: 'none', mixBlendMode: 'multiply' }} />

      {/* vignette (pulses with heartbeat) */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 80% 75% at 52% 60%, transparent 35%, rgba(0,0,0,${vig}) 100%)`, pointerEvents: 'none' }} />

      {/* film grain */}
      <Grain t={t} />

      {/* letterbox bars */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 64, background: '#000', zIndex: 30 }} />
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 64, background: '#000', zIndex: 30 }} />

      {/* title card */}
      <TitleCard t={t} />

      {/* end / start fade */}
      <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: d.endFade, pointerEvents: 'none', zIndex: 31 }} />
    </div>
  );
}

function Grain({ t }) {
  const url = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(%23n)"/></svg>'.replace(/%23/g, '#'));
  const shift = Math.floor(t * 24) % 6;
  return <div style={{ position: 'absolute', inset: 0, backgroundImage: `url("${url}")`, backgroundSize: '300px 300px', opacity: 0.055, mixBlendMode: 'overlay', transform: `translate(${shift * 3}px, ${(shift * 5) % 11}px)`, pointerEvents: 'none', zIndex: 29 }} />;
}

function TitleCard({ t }) {
  // "THE FLARE" — faint, lower third, early; and a quiet credit at the very end
  const op1 = (smoothstep(1.2, 2.4, t) * (1 - smoothstep(5.4, 6.6, t)));
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 28 }}>
      <div style={{ position: 'absolute', left: 130, bottom: 150, opacity: op1 }}>
        <div style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 64, fontWeight: 400, color: '#d9cfbb', letterSpacing: '0.22em', textShadow: '0 2px 30px rgba(0,0,0,0.9)' }}>THE FLARE</div>
        <div style={{ marginTop: 14, fontFamily: 'ui-monospace, monospace', fontSize: 15, color: 'rgba(217,207,187,0.6)', letterSpacing: '0.42em' }}>NO MAN'S LAND &nbsp;·&nbsp; 1917</div>
      </div>
    </div>
  );
}

function Flare30() {
  // label root by second for comment context
  const label = useRef(null);
  return (
    <div ref={label} data-screen-label="0s" style={{ position: 'absolute', inset: 0 }}>
      <StageLite width={1920} height={1080} duration={30}>
        <SecondLabeler targetRef={label} />
        <FlareScene />
      </StageLite>
    </div>
  );
}

function SecondLabeler({ targetRef }) {
  const t = useTime();
  useEffect(() => { if (targetRef.current) targetRef.current.setAttribute('data-screen-label', Math.floor(t) + 's'); }, [Math.floor(t)]);
  return null;
}

// keyframes for rain (injected once)
if (typeof document !== 'undefined' && !document.getElementById('flare-rain-kf')) {
  const s = document.createElement('style'); s.id = 'flare-rain-kf';
  s.textContent = '@keyframes flareRain{from{transform:translateY(-160px) rotate(9deg)}to{transform:translateY(1300px) rotate(9deg)}}';
  document.head.appendChild(s);
}

if (typeof window !== 'undefined') window.Flare = Flare30;
if (typeof module !== 'undefined') module.exports = { Flare: Flare30 };
