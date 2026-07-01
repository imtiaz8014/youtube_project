// flare-os.jsx — "The Flare", OverSimplified-style flat-cartoon retelling.
// Flat vector characters, bold outlines, comedic captions, SFX text.
// Exposes window.FlareOS / module.exports.FlareOS.

const { useState, useEffect, useRef, useMemo, createContext, useContext } = React;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function smoothstep(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
function ramp(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  const last = pts[pts.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [t0, v0] = pts[i], [t1, v1] = pts[i + 1];
    if (t >= t0 && t <= t1) { const k = (t - t0) / (t1 - t0); return lerp(v0, v1, smoothstep(0, 1, k)); }
  }
  return last[1];
}
function noise(seed) { const s = Math.sin(seed * 12.9898) * 43758.5453; return s - Math.floor(s); }
function hx(c) { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
function mix(a, b, t) { const A = hx(a), B = hx(b); return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`; }

// ── timeline engine ─────────────────────────────────────────────────
const TLContext = createContext({ time: 0, duration: 30 });
const useTime = () => useContext(TLContext).time;

function StageLite({ width, height, duration, children, persistKey = 'flareos' }) {
  const [time, setTime] = useState(() => { try { const v = parseFloat(localStorage.getItem(persistKey + ':t') || '0'); return isFinite(v) ? clamp(v, 0, duration) : 0; } catch { return 0; } });
  const [playing, setPlaying] = useState(true);
  const [scale, setScale] = useState(1);
  const wrapRef = useRef(null); const raf = useRef(null); const last = useRef(null);
  useEffect(() => { try { localStorage.setItem(persistKey + ':t', String(time)); } catch {} }, [time]);
  useEffect(() => { window.__flareSeek = (v) => { setPlaying(false); setTime(clamp(v, 0, duration)); }; }, [duration]);
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const measure = () => { const barH = 46; const s = Math.min(el.clientWidth / width, (el.clientHeight - barH) / height); setScale(Math.max(0.05, s)); };
    measure(); const ro = new ResizeObserver(measure); ro.observe(el); window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [width, height]);
  useEffect(() => {
    if (!playing) { last.current = null; return; }
    const step = (ts) => { if (last.current == null) last.current = ts; const dt = (ts - last.current) / 1000; last.current = ts; setTime(t => { let n = t + dt; if (n >= duration) n = n % duration; return n; }); raf.current = requestAnimationFrame(step); };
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
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [duration]);
  return (
    <div ref={wrapRef} style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#0e1116', fontFamily: '"Baloo 2", system-ui, sans-serif' }}>
      <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', minHeight: 0 }}>
        <div style={{ width, height, position: 'relative', transform: `scale(${scale})`, transformOrigin: 'center', flexShrink: 0, overflow: 'hidden', background: '#0e1116', boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }}>
          <TLContext.Provider value={{ time, duration }}>{children}</TLContext.Provider>
        </div>
      </div>
      <ScrubBar time={time} duration={duration} playing={playing} onToggle={() => setPlaying(p => !p)} onReset={() => setTime(0)} onSeek={setTime} />
    </div>
  );
}

function ScrubBar({ time, duration, playing, onToggle, onReset, onSeek }) {
  const trackRef = useRef(null); const [drag, setDrag] = useState(false);
  const tFromE = (e) => { const r = trackRef.current.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * duration; };
  useEffect(() => { if (!drag) return; const up = () => setDrag(false); const mv = (e) => { if (trackRef.current) onSeek(tFromE(e)); }; window.addEventListener('mouseup', up); window.addEventListener('mousemove', mv); return () => { window.removeEventListener('mouseup', up); window.removeEventListener('mousemove', mv); }; }, [drag]);
  const pct = (time / duration) * 100;
  const fmt = (t) => { const m = Math.floor(t / 60), s = Math.floor(t % 60), cs = Math.floor((t * 100) % 100); return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`; };
  const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';
  const btn = { width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 8, color: '#ffe8b8', cursor: 'pointer', padding: 0 };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', background: 'rgba(20,18,24,0.95)', borderTop: '1px solid rgba(255,255,255,0.07)', width: '100%', maxWidth: 720, alignSelf: 'center', borderRadius: 10, marginBottom: 6, color: '#ffe8b8' }}>
      <button onClick={onReset} title="Restart (0)" style={btn}><svg width="13" height="13" viewBox="0 0 14 14"><path d="M3 2v10M12 2L5 7l7 5V2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" fill="none"/></svg></button>
      <button onClick={onToggle} title="Play/pause (space)" style={btn}>{playing ? <svg width="13" height="13" viewBox="0 0 14 14"><rect x="3" y="2" width="3" height="10" fill="currentColor"/><rect x="8" y="2" width="3" height="10" fill="currentColor"/></svg> : <svg width="13" height="13" viewBox="0 0 14 14"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg>}</button>
      <div style={{ fontFamily: mono, fontSize: 12, width: 62, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmt(time)}</div>
      <div ref={trackRef} onMouseDown={(e) => { setDrag(true); onSeek(tFromE(e)); }} style={{ flex: 1, height: 22, position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, height: 5, background: 'rgba(255,255,255,0.13)', borderRadius: 3 }} />
        <div style={{ position: 'absolute', left: 0, width: pct + '%', height: 5, background: '#ffb02e', borderRadius: 3 }} />
        <div style={{ position: 'absolute', left: pct + '%', top: '50%', width: 13, height: 13, marginLeft: -6, marginTop: -6, background: '#fff', borderRadius: 7, boxShadow: '0 2px 4px rgba(0,0,0,0.5)' }} />
      </div>
      <div style={{ fontFamily: mono, fontSize: 12, width: 62, color: 'rgba(255,232,184,0.5)', fontVariantNumeric: 'tabular-nums' }}>{fmt(duration)}</div>
    </div>
  );
}

// ── director ────────────────────────────────────────────────────────
function director(t) {
  let bright;
  if (t < 7) bright = 0.0;
  else if (t < 7.15) bright = lerp(0, 1.35, smoothstep(0, 1, (t - 7) / 0.15));
  else if (t < 7.7) bright = lerp(1.35, 0.92, smoothstep(0, 1, (t - 7.15) / 0.55));
  else if (t < 24) bright = ramp(t, [[7.7, 0.92], [16, 0.9], [22, 0.85], [24, 0.82]]) + 0.025 * Math.sin(t * 13);
  else if (t < 24.5) bright = lerp(0.82, 0.5, smoothstep(0, 1, (t - 24) / 0.5)) + 0.08 * Math.sin(t * 46);
  else if (t < 25.0) bright = lerp(0.5, 0.0, smoothstep(0, 1, (t - 24.5) / 0.5));
  else bright = 0.0;
  bright = Math.max(0, bright);
  const flash = bright > 1 ? clamp((bright - 1) * 1.7, 0, 0.96) : 0;

  const flareLife = clamp((t - 7) / 17, 0, 1);
  const flareX = 1330 + Math.sin(t * 0.7 + 1) * 70 * (0.5 + flareLife);
  const flareY = lerp(70, 420, flareLife) + Math.sin(t * 1.2) * 6;
  const flareOn = (t >= 7 && t < 25) ? clamp((t - 7) / 0.12, 0, 1) * (t < 24.5 ? 1 : clamp((25 - t) / 0.5, 0, 1)) : 0;

  const shock = ramp(t, [[6.95, 0], [7.18, 1], [10, 0.85], [16, 0.8], [24, 0.85], [25, 0.2]]);
  const headUp = ramp(t, [[6.95, 0], [7.3, 0.5], [9, 0.62], [13, 0.78], [18, 1], [23.5, 1], [25, 0.4]]);
  const reach = ramp(t, [[16.5, 0], [18, 0.35], [20.5, 0.8], [23.5, 1], [25, 0.6]]);
  const photoDown = ramp(t, [[7, 0], [16.5, 0.1], [19, 0.85], [22, 1]]);
  const handShake = ramp(t, [[15, 0], [18, 0.4], [21, 1], [24, 1], [24.6, 0.2]]);
  const hans = ramp(t, [[14.2, 0], [15.0, 0.5], [16.2, 0.82], [19, 1], [23.5, 1], [24.3, 1], [24.7, 0.15], [25, 0]]);

  let heart = 0;
  if (t > 15.3 && t < 25) {
    const period = lerp(0.92, 0.5, clamp((t - 15.3) / 8, 0, 1));
    const amp = ramp(t, [[15.3, 0], [18, 0.5], [22, 1], [24, 1], [24.6, 0.2]]);
    const ph = ((t - 15.3) % period) / period;
    const beat = Math.exp(-Math.pow((ph - 0.08) / 0.06, 2)) + 0.7 * Math.exp(-Math.pow((ph - 0.26) / 0.07, 2));
    heart = beat * amp;
  }

  // shiver (cold) at night
  let jx = 0, jy = 0;
  if (t < 7) { jx = (noise(Math.floor(t * 18)) - 0.5) * 5; jy = (noise(Math.floor(t * 18) + 4) - 0.5) * 4; }

  // camera
  let camScale = ramp(t, [[0, 1.12], [6.8, 1.22], [7.0, 1.22], [7.7, 1.0], [12, 1.04], [14.5, 1.05], [16, 1.08], [19, 1.14], [20.5, 1.14], [21.8, 1.24], [24, 1.26], [25, 1.22], [30, 1.22]]);
  let camY = ramp(t, [[0, -10], [7, -10], [12, 8], [14.5, 24], [18, 150], [19.5, 150], [21, -30], [24, -50], [25, -30], [30, -30]]);
  let camX = ramp(t, [[0, 0], [16, 0], [19, -50], [21, 30], [24, 45], [30, 45]]);
  let shX = 0, shY = 0;
  const jolt = t >= 7 && t < 7.4 ? Math.exp(-(t - 7) * 12) : 0;
  shX += jolt * (noise(Math.floor(t * 60)) - 0.5) * 18; shY += jolt * (noise(Math.floor(t * 60) + 9) - 0.5) * 12;
  // very light handheld drift only (clean explainer look — no jitter)
  if (t > 7.5 && t < 25) { const hh = ramp(t, [[7.5, 1.5], [22, 3], [24, 3.5], [25, 1]]); shX += Math.sin(t * 1.3) * hh; shY += Math.sin(t * 1.7 + 1) * hh * 0.6; }

  const endFade = t > 28.6 ? smoothstep(28.6, 29.85, t) : (t < 0.4 ? 1 - smoothstep(0, 0.4, t) : 0);
  const endDark = ramp(t, [[24.9, 0], [25.2, 1], [28.4, 1], [29, 1]]);

  const dropT = clamp((t - 25.6) / 0.9, 0, 1);
  const dropVisible = t > 25.6 && t < 26.6 ? 1 : 0;
  const rippleT = clamp((t - 26.5) / 1.9, 0, 1);
  const ripple = t > 26.5 && t < 28.4 ? rippleT : 0;
  const puddleGlow = t > 25.4 && t < 28.6 ? smoothstep(25.4, 26.2, t) * (1 - smoothstep(27.8, 28.6, t)) : 0;

  return { t, bright, flash, flareX, flareY, flareOn, flareLife, shock, headUp, reach, photoDown, handShake, hans, heart, jx, jy, camScale, camX: camX + shX, camY: camY + shY, endFade, endDark, dropT, dropVisible, rippleT, ripple, puddleGlow };
}

const OL = '#2c2622'; // outline
const SK = '#f2c79c'; // skin

// ── scene ───────────────────────────────────────────────────────────
function Sky({ d }) {
  // flat pale-blue day sky (night comes from the overlay) + simple flat clouds
  const cloudOp = clamp(d.bright * 1.2, 0, 1);
  return (
    <div style={{ position: 'absolute', left: -200, top: -200, width: 2320, height: 760 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #a9cde9 0%, #c7e0ef 64%, #e3edf0 100%)' }} />
      <svg width="2320" height="760" viewBox="0 0 2320 760" style={{ position: 'absolute', inset: 0, opacity: 0.9 }}>
        <g fill="#eef4f8" stroke={OL} strokeWidth="4" opacity={0.55 + cloudOp * 0.35}>
          <path d="M520,360 q-46,0 -46,-34 q0,-34 50,-30 q12,-40 64,-24 q34,-30 70,4 q56,-6 50,42 q0,30 -42,30 Z" />
          <path d="M1640,300 q-40,0 -40,-30 q0,-30 44,-26 q10,-34 56,-20 q30,-26 60,4 q48,-6 44,36 q0,26 -38,26 Z" />
          <path d="M1180,440 q-32,0 -32,-24 q0,-24 36,-22 q8,-28 46,-16 q24,-22 50,2 q40,-4 36,30 q0,22 -32,22 Z" opacity="0.8" />
        </g>
      </svg>
    </div>
  );
}

function MoonStars({ d }) {
  const nightAmt = clamp(1 - d.bright * 1.3, 0, 1);
  if (nightAmt <= 0.01) return null;
  const stars = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: noise(i) * 1900, y: 30 + noise(i + 9) * 300, r: 1.5 + noise(i + 4) * 2.4, tw: noise(i + 2) })), []);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 560, opacity: nightAmt }}>
      <svg width="1920" height="560" viewBox="0 0 1920 560">
        {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r * (0.7 + 0.3 * Math.sin(d.t * 2 + s.tw * 9))} fill="#fff6cf" opacity={0.5 + 0.4 * Math.sin(d.t * 1.5 + s.tw * 6)} />)}
        {/* moon */}
        <circle cx="300" cy="150" r="60" fill="#fdf3c4" stroke={OL} strokeWidth="5" />
        <circle cx="282" cy="135" r="11" fill="#e9dba2" /><circle cx="320" cy="165" r="8" fill="#e9dba2" /><circle cx="300" cy="178" r="6" fill="#e9dba2" />
      </svg>
    </div>
  );
}

function Hills() {
  // distant broken no-man's-land ridge — flat shapes
  return (
    <svg width="1920" height="280" viewBox="0 0 1920 280" style={{ position: 'absolute', left: 0, top: 300 }}>
      <path d="M0,150 Q300,90 600,140 Q900,180 1200,120 Q1500,80 1920,140 L1920,280 L0,280 Z" fill="#8c9aa0" stroke={OL} strokeWidth="4" />
      {/* dead trees */}
      <g stroke={OL} strokeWidth="6" fill="none">
        <path d="M250,150 L250,90 M250,116 L228,98 M250,124 L274,104" />
        <path d="M980,135 L980,70 M980,100 L958,86 M980,108 L1004,92" />
        <path d="M1520,128 L1520,66 M1520,96 L1498,82 M1520,104 L1546,86" />
      </g>
    </svg>
  );
}

function Parapet({ d }) {
  // sandbag ridge (rounded bumps) along the trench lip
  const bags = [];
  let x = -40;
  let row = 0;
  while (x < 1960) {
    const w = 150, h = 64;
    const y = 392 + (row % 2) * 6;
    bags.push(<g key={x} transform={`translate(${x},${y})`}><rect x="0" y="0" width={w} height={h} rx="32" fill="#a98b56" stroke={OL} strokeWidth="5" /><line x1={w * 0.5} y1="8" x2={w * 0.5} y2={h - 8} stroke={OL} strokeWidth="3" opacity="0.5" /></g>);
    x += w - 18; row++;
  }
  return <svg width="1960" height="160" viewBox="0 0 1960 160" style={{ position: 'absolute', left: -20, top: 0 }}>{bags}</svg>;
}

function BarbedWire() {
  const strand = (yBase, sag) => {
    let dPath = `M-20,${yBase}`;
    for (let x = 0; x <= 1960; x += 80) { const yy = yBase + Math.sin(x / 1960 * Math.PI) * sag; dPath += ` Q${x + 40},${yy + sag * 0.3} ${x + 80},${yBase + Math.sin((x + 80) / 1960 * Math.PI) * sag}`; }
    return <path d={dPath} stroke={OL} strokeWidth="4" fill="none" />;
  };
  const barbs = [];
  for (let x = 20; x < 1940; x += 58) {
    const y1 = 250 + Math.sin(x / 1960 * Math.PI) * 40;
    barbs.push(<g key={x} stroke={OL} strokeWidth="3.5" transform={`translate(${x},${y1}) rotate(${(noise(x) - 0.5) * 40})`}><line x1="-8" y1="-8" x2="8" y2="8" /><line x1="-8" y1="8" x2="8" y2="-8" /></g>);
  }
  const posts = [120, 560, 1020, 1480, 1860].map((x) => <line key={x} x1={x} y1="170" x2={x + 5} y2="320" stroke={OL} strokeWidth="9" strokeLinecap="round" />);
  return <svg width="1960" height="340" viewBox="0 0 1960 340" style={{ position: 'absolute', left: 0, top: 110 }}>{posts}{strand(250, 40)}{strand(300, 46)}{barbs}</svg>;
}

function TrenchWall() {
  return (
    <div style={{ position: 'absolute', left: -100, top: 440, width: 2120, height: 700 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #6f543c 0%, #5b4530 100%)' }} />
      {/* top dirt rim */}
      <svg width="2120" height="60" viewBox="0 0 2120 60" style={{ position: 'absolute', left: 0, top: -14 }}><path d="M0,40 Q120,10 260,34 Q420,8 600,34 Q800,12 1000,34 Q1220,8 1440,34 Q1660,12 1880,34 Q2000,18 2120,38 L2120,60 L0,60 Z" fill="#6f543c" stroke={OL} strokeWidth="4" /></svg>
      {/* gouges */}
      <svg width="2120" height="700" viewBox="0 0 2120 700" style={{ position: 'absolute', inset: 0 }}>
        <g stroke="#4d3a28" strokeWidth="5" fill="none" opacity="0.7" strokeLinecap="round">
          <path d="M260,120 q40,40 20,90" /><path d="M620,200 q-30,50 10,100" /><path d="M1500,150 q40,60 0,120" /><path d="M1820,260 q-20,50 20,90" />
        </g>
        <ellipse cx="430" cy="300" rx="70" ry="34" fill="#4d3a28" opacity="0.35" /><ellipse cx="1650" cy="360" rx="90" ry="40" fill="#4d3a28" opacity="0.3" /><ellipse cx="1180" cy="250" rx="60" ry="28" fill="#4d3a28" opacity="0.3" />
        {/* dugout beam */}
        <rect x="120" y="250" width="320" height="26" rx="6" transform="rotate(-2 280 263)" fill="#5a4126" stroke={OL} strokeWidth="4" />
      </svg>
    </div>
  );
}

function Floor() {
  return <div style={{ position: 'absolute', left: -100, top: 980, width: 2120, height: 200, background: 'linear-gradient(180deg, #4a3624, #3a2a1c)' }} />;
}

function Hans({ d }) {
  if (d.hans <= 0.001) return null;
  const e = d.hans;
  const rise = lerp(160, 0, e); // slides up from behind parapet
  const FG = '#717667', FGD = '#5d6254', HELM = '#5b6157', HELMD = '#4a4f47';
  return (
    <div style={{ position: 'absolute', left: 1180, top: 120, width: 520, height: 420, transform: `translateY(${rise}px)`, opacity: clamp(e * 1.6, 0, 1) }}>
      <svg width="520" height="420" viewBox="0 0 520 420" style={{ overflow: 'visible' }}>
        {/* raised rifle + bayonet */}
        <g stroke={OL} strokeWidth="3"><rect x="150" y="40" width="220" height="15" rx="6" transform="rotate(-32 260 47)" fill="#6b4a2c" /></g>
        <line x1="372" y1="92" x2="430" y2="58" stroke="#cfd3d6" strokeWidth="8" strokeLinecap="round" /><line x1="372" y1="92" x2="430" y2="58" stroke={OL} strokeWidth="2.5" strokeLinecap="round" />
        {/* shoulders / greatcoat */}
        <path d="M70,420 C74,300 120,250 200,244 C232,228 288,228 320,244 C400,250 446,300 450,420 Z" fill={FG} stroke={OL} strokeWidth="6" />
        <path d="M200,250 L200,210 L320,210 L320,250 Z" fill={FGD} stroke={OL} strokeWidth="5" />
        {/* head */}
        <ellipse cx="260" cy="196" rx="44" ry="46" fill={SK} stroke={OL} strokeWidth="6" />
        {/* dot eyes (narrowed, mean) */}
        <ellipse cx="244" cy="190" rx="6" ry="7" fill={OL} /><ellipse cx="278" cy="190" rx="6" ry="7" fill={OL} />
        <path d="M232,176 L252,182 M288,182 L268,176" stroke={OL} strokeWidth="4" strokeLinecap="round" />
        {/* Stahlhelm: dome + flared neck rim (coal-scuttle) */}
        <path d="M206,196 C206,128 232,104 260,104 C288,104 314,128 314,196 Z" fill={HELM} stroke={OL} strokeWidth="6" />
        <path d="M196,194 C196,210 208,222 226,224 L294,224 C312,222 324,210 324,194 C324,188 318,185 309,185 L211,185 C202,185 196,188 196,194 Z" fill={HELMD} stroke={OL} strokeWidth="6" />
        {/* hands on rifle */}
        <circle cx="214" cy="300" r="17" fill={SK} stroke={OL} strokeWidth="5" />
        <circle cx="300" cy="232" r="16" fill={SK} stroke={OL} strokeWidth="5" />
      </svg>
    </div>
  );
}

function Rifle({ d }) {
  // Gary's rifle leaning to his right
  return (
    <svg width="220" height="430" viewBox="0 0 220 430" style={{ position: 'absolute', left: 1190, top: 600 }}>
      <g transform="rotate(15 110 215)">
        <rect x="98" y="18" width="14" height="320" rx="6" fill="#7a5733" stroke={OL} strokeWidth="5" />
        <path d="M92,300 C86,340 96,400 116,420 C134,420 132,386 122,350 C116,326 114,316 114,300 Z" fill="#6b4a2c" stroke={OL} strokeWidth="5" />
        <rect x="112" y="210" width="30" height="9" rx="4" fill="#4d3a28" stroke={OL} strokeWidth="3" />
        <rect x="100" y="-30" width="8" height="56" rx="3" fill="#cfd3d6" stroke={OL} strokeWidth="3" />
      </g>
    </svg>
  );
}

function Gary({ d }) {
  const COAT = '#8b7a4d', COATD = '#71623c', HELM = '#857f4a', HELMD = '#6f6a3e', BOOT = '#3a2f25';
  const shock = d.shock;
  const eyeW = lerp(7, 13, shock), eyeH = lerp(9, 16, shock), pupil = lerp(4, 6.5, shock);
  const headRot = lerp(10, -16, d.headUp);
  const armRot = lerp(-4, 72, d.reach);
  const hs = d.handShake;
  const shx = (noise(Math.floor(d.t * 24)) - 0.5) * 9 * hs;
  const shy = (noise(Math.floor(d.t * 24) + 7) - 0.5) * 8 * hs;
  // worried wavy mouth vs shocked O vs neutral
  let mouth;
  if (shock > 0.55) mouth = <ellipse cx="0" cy="26" rx="8" ry="10" fill={OL} />;
  else mouth = <path d="M-12,24 q6,-7 12,0 q6,7 12,0" stroke={OL} strokeWidth="4" fill="none" strokeLinecap="round" />;
  // sweat drops when scared
  const sweat = clamp((shock - 0.4) * 1.6, 0, 1);
  const sweatY = (d.t * 60) % 40;

  return (
    <div style={{ position: 'absolute', left: 760, top: 520, width: 520, height: 560, transform: `translate(${d.jx}px, ${d.jy}px)` }}>
      <svg width="520" height="560" viewBox="0 0 520 560" style={{ overflow: 'visible' }}>
        {/* contact shadow */}
        <ellipse cx="250" cy="540" rx="210" ry="26" fill="rgba(0,0,0,0.28)" />

        {/* boots peeking */}
        <ellipse cx="150" cy="520" rx="46" ry="26" fill={BOOT} stroke={OL} strokeWidth="6" />
        <ellipse cx="232" cy="528" rx="44" ry="24" fill={BOOT} stroke={OL} strokeWidth="6" />

        {/* huddled coat mass (hugged knees) */}
        <path d="M70,520 C50,400 70,300 150,272 C210,250 300,250 360,286 C420,322 440,430 430,520 Z" fill={COAT} stroke={OL} strokeWidth="7" />
        {/* knee highlight seam */}
        <path d="M150,300 C220,278 300,282 350,316" stroke={COATD} strokeWidth="6" fill="none" opacity="0.6" />

        {/* resting arm hugging knees + photo */}
        <g transform={`translate(0,${d.photoDown * 36})`}>
          <path d="M150,330 C150,400 200,452 280,460 C300,462 308,444 296,430 C240,420 196,388 188,338 C184,322 162,320 150,330 Z" fill={COAT} stroke={OL} strokeWidth="7" />
          <circle cx="292" cy="446" r="20" fill={SK} stroke={OL} strokeWidth="6" />
          {/* the photo */}
          <g transform="translate(300,430) rotate(-10)">
            <rect x="0" y="0" width="60" height="46" rx="3" fill="#efe4cf" stroke={OL} strokeWidth="4" />
            <rect x="6" y="6" width="48" height="26" fill="#bcd0d8" />
            <circle cx="22" cy="20" r="6" fill="#7d6a52" /><circle cx="38" cy="22" r="5" fill="#7d6a52" />
          </g>
        </g>

        {/* reaching arm */}
        <g transform={`translate(352,326) rotate(${armRot}) translate(${shx},${shy})`}>
          <path d="M0,-8 C44,-2 86,26 110,76 C120,96 108,116 84,112 C56,86 26,50 6,16 C-4,0 -8,-6 0,-8 Z" fill={COAT} stroke={OL} strokeWidth="7" />
          <circle cx="96" cy="98" r="21" fill={SK} stroke={OL} strokeWidth="6" />
        </g>

        {/* neck */}
        <rect x="222" y="232" width="44" height="40" rx="14" fill={SK} stroke={OL} strokeWidth="6" />

        {/* head group */}
        <g transform={`translate(244,228) rotate(${headRot})`} style={{ transformOrigin: '244px 228px' }}>
          {/* face */}
          <ellipse cx="0" cy="0" rx="50" ry="52" fill={SK} stroke={OL} strokeWidth="7" />
          {/* ears */}
          <circle cx="-48" cy="4" r="11" fill={SK} stroke={OL} strokeWidth="6" />
          {/* eyes */}
          <ellipse cx="-18" cy="-4" rx={eyeW} ry={eyeH} fill="#fff" stroke={OL} strokeWidth="4" />
          <ellipse cx="18" cy="-4" rx={eyeW} ry={eyeH} fill="#fff" stroke={OL} strokeWidth="4" />
          <circle cx={-18 + shock * 1} cy={-2 + shock * 2} r={pupil} fill={OL} />
          <circle cx={18 + shock * 1} cy={-2 + shock * 2} r={pupil} fill={OL} />
          {/* worried brows */}
          <path d={`M-34,${-20 - shock * 4} q14,-6 24,2`} stroke={OL} strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d={`M34,${-20 - shock * 4} q-14,-6 -24,2`} stroke={OL} strokeWidth="4.5" fill="none" strokeLinecap="round" />
          {/* nose */}
          <circle cx="0" cy="10" r="4" fill="#d8a880" />
          {mouth}
          {/* Brodie helmet: shallow dome + wide flat brim */}
          <path d="M-46,-30 C-46,-66 -16,-84 6,-84 C30,-84 60,-68 60,-34 C60,-28 56,-25 48,-25 L-38,-25 C-44,-25 -46,-28 -46,-30 Z" fill={HELM} stroke={OL} strokeWidth="7" />
          <ellipse cx="6" cy="-28" rx="64" ry="14" fill={HELM} stroke={OL} strokeWidth="7" />
          <path d="M-40,-40 C-36,-64 -8,-78 8,-78" stroke={HELMD} strokeWidth="5" fill="none" opacity="0.7" />
        </g>

        {/* sweat drops */}
        {sweat > 0.05 ? <g opacity={sweat}>
          <path d={`M300,${150 + sweatY * 0.6} q-7,10 0,16 q7,-6 0,-16 Z`} fill="#9ad0f0" stroke={OL} strokeWidth="2.5" />
        </g> : null}
      </svg>
    </div>
  );
}

function HeartBeat({ d }) {
  if (d.heart <= 0.02) return null;
  const s = 1 + d.heart * 0.5;
  return (
    <div style={{ position: 'absolute', left: 1000, top: 700, transform: `scale(${s})`, transformOrigin: 'center', opacity: clamp(d.heart * 1.4, 0, 1) }}>
      <svg width="90" height="84" viewBox="0 0 90 84"><path d="M45,78 C-8,40 6,4 45,28 C84,4 98,40 45,78 Z" fill="#ff4d5e" stroke={OL} strokeWidth="6" /></svg>
    </div>
  );
}

function Flare({ d }) {
  if (d.flareOn <= 0.001) return null;
  const x = d.flareX, y = d.flareY;
  const core = d.flareOn;
  const flick = 0.9 + 0.1 * Math.sin(d.t * 30) + 0.05 * Math.sin(d.t * 67);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: x - 700, top: y - 600, width: 1400, height: 1300, background: 'radial-gradient(circle, rgba(255,240,200,0.5), rgba(255,220,150,0.18) 35%, rgba(255,210,150,0) 66%)', opacity: core * flick }} />
      {/* smoke trail */}
      <div style={{ position: 'absolute', left: x - 8, top: -40, width: 16, height: y + 50, background: 'linear-gradient(180deg, rgba(255,235,200,0), rgba(255,235,200,0.5))', filter: 'blur(5px)', opacity: core * 0.6 }} />
      <svg width="200" height="240" viewBox="0 0 200 240" style={{ position: 'absolute', left: x - 100, top: y - 100, opacity: core }}>
        {/* parachute */}
        <path d="M40,52 Q100,-8 160,52 Z" fill="#ffe9b0" stroke={OL} strokeWidth="4" opacity={0.9 * d.flareLife} />
        <g stroke={OL} strokeWidth="2.5" opacity={0.8 * d.flareLife}><line x1="44" y1="52" x2="96" y2="96" /><line x1="100" y1="48" x2="100" y2="96" /><line x1="156" y1="52" x2="104" y2="96" /></g>
        {/* glow + hot core */}
        <circle cx="100" cy="104" r={42 * flick} fill="#fff6d8" opacity="0.85" />
        <circle cx="100" cy="104" r="22" fill="#fff" stroke="#ffe27a" strokeWidth="5" />
      </svg>
    </div>
  );
}

function Rain({ d }) {
  const op = clamp(0.5 - d.bright * 0.2, 0.18, 0.5);
  const drops = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ left: noise(i) * 2100 - 80, delay: -noise(i + 100) * 1.2, dur: 0.55 + noise(i + 50) * 0.4, len: 26 + noise(i + 200) * 46 })), []);
  return (
    <div style={{ position: 'absolute', inset: -100, overflow: 'hidden', pointerEvents: 'none', opacity: op }}>
      {drops.map((dp, i) => <div key={i} style={{ position: 'absolute', left: dp.left, top: -120, width: 3, height: dp.len, borderRadius: 2, background: 'rgba(200,222,240,0.85)', transform: 'rotate(10deg)', animation: `osRain ${dp.dur}s linear ${dp.delay}s infinite` }} />)}
    </div>
  );
}

function EndDrop({ d }) {
  if (d.puddleGlow <= 0.001 && d.dropVisible <= 0 && d.ripple <= 0) return null;
  const cx = 980, cy = 760;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 27 }}>
      <div style={{ position: 'absolute', left: cx - 240, top: cy - 22, width: 480, height: 50, borderRadius: '50%', background: 'radial-gradient(ellipse at center, rgba(120,150,190,0.25), rgba(90,110,150,0) 72%)', opacity: d.puddleGlow }} />
      {d.dropVisible ? <div style={{ position: 'absolute', left: cx - 2, top: lerp(cy - 540, cy - 6, d.dropT), width: 5, height: lerp(10, 24, d.dropT), borderRadius: 3, background: 'rgba(190,212,238,0.9)' }} /> : null}
      {d.ripple > 0 ? <React.Fragment>
        <div style={{ position: 'absolute', left: cx - 150 * d.rippleT, top: cy - 22 * d.rippleT, width: 300 * d.rippleT, height: 44 * d.rippleT, borderRadius: '50%', border: '2.5px solid rgba(150,180,220,0.75)', opacity: (1 - d.rippleT) * 0.95 }} />
        <div style={{ position: 'absolute', left: cx - 85 * d.rippleT, top: cy - 13 * d.rippleT, width: 170 * d.rippleT, height: 26 * d.rippleT, borderRadius: '50%', border: '2.5px solid rgba(150,180,220,0.6)', opacity: (1 - d.rippleT) * 0.85 }} />
      </React.Fragment> : null}
    </div>
  );
}

function Scene({ d }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Sky d={d} />
      <Hills />
      <BarbedWire />
      <Hans d={d} />
      <Parapet d={d} />
      <TrenchWall />
      <Floor />
      <Rifle d={d} />
      <Gary d={d} />
    </div>
  );
}

// ── captions / SFX ──────────────────────────────────────────────────
const CAPS = [
  { s: 1.0, e: 3.7, kind: 'label', text: 'This is Gary.', x: 360, y: 470, tx: 720, ty: 560 },
  { s: 4.0, e: 6.8, kind: 'narr', text: 'Gary drew night watch in No Man\u2019s Land.' },
  { s: 7.0, e: 8.3, kind: 'sfx', text: 'WHOOSH!', x: 1180, y: 230, rot: -8 },
  { s: 8.4, e: 11.4, kind: 'narr', text: 'Somebody fired a flare.' },
  { s: 11.6, e: 14.0, kind: 'narr', text: 'Now everyone can see Gary.' },
  { s: 14.7, e: 17.6, kind: 'label', text: 'Meet Hans.', x: 1500, y: 250, tx: 1380, ty: 360 },
  { s: 17.9, e: 20.4, kind: 'narr', text: 'Hans is on the wrong side of the wire.' },
  { s: 20.6, e: 23.6, kind: 'narr', text: 'Gary reaches for his rifle. Slowly.' },
  { s: 24.0, e: 24.5, kind: 'sfx', text: 'FZZT\u2014', x: 1200, y: 300, rot: 6 },
  { s: 24.5, e: 25.05, kind: 'sfx', text: '*pop*', x: 1230, y: 360, rot: -5, small: true },
  { s: 25.7, e: 26.9, kind: 'small', text: 'drip.', x: 1010, y: 690 },
  { s: 27.3, e: 29.7, kind: 'tbc', text: 'To be continued\u2026' },
];

function Captions({ d }) {
  const t = d.t;
  const items = [];
  CAPS.forEach((c, i) => {
    const op = smoothstep(c.s, c.s + 0.3, t) * (1 - smoothstep(c.e - 0.3, c.e, t));
    if (op <= 0.01) return;
    if (c.kind === 'narr') {
      items.push(<div key={i} style={{ position: 'absolute', left: 0, right: 0, bottom: 120, textAlign: 'center', opacity: op }}>
        <span style={{ fontFamily: '"Baloo 2", sans-serif', fontWeight: 700, fontSize: 50, color: '#fff', WebkitTextStroke: '7px ' + OL, paintOrder: 'stroke', letterSpacing: '0.2px' }}>{c.text}</span>
      </div>);
    } else if (c.kind === 'label') {
      const dx = c.tx - c.x, dy = c.ty - c.y;
      items.push(<div key={i} style={{ position: 'absolute', left: c.x, top: c.y, opacity: op }}>
        <span style={{ fontFamily: '"Patrick Hand", cursive', fontSize: 46, color: '#fff', WebkitTextStroke: '5px ' + OL, paintOrder: 'stroke', whiteSpace: 'nowrap' }}>{c.text}</span>
        <svg width={Math.abs(dx) + 60} height={Math.abs(dy) + 60} viewBox={`0 0 ${Math.abs(dx) + 60} ${Math.abs(dy) + 60}`} style={{ position: 'absolute', left: dx < 0 ? dx : 30, top: 40, overflow: 'visible' }}>
          <path d={`M${dx < 0 ? Math.abs(dx) + 20 : 10},10 q${dx * 0.4},${dy * 0.2} ${dx * 0.86},${dy * 0.86}`} stroke={OL} strokeWidth="5" fill="none" strokeLinecap="round" markerEnd="" />
          <path d={`M${dx < 0 ? Math.abs(dx) + 20 + dx * 0.86 : 10 + dx * 0.86},${10 + dy * 0.86} l-16,-2 m16,2 l-4,-16`} stroke={OL} strokeWidth="5" fill="none" strokeLinecap="round" transform={`rotate(${dx < 0 ? 20 : -10} ${dx < 0 ? Math.abs(dx) + 20 + dx * 0.86 : 10 + dx * 0.86} ${10 + dy * 0.86})`} />
        </svg>
      </div>);
    } else if (c.kind === 'sfx') {
      items.push(<div key={i} style={{ position: 'absolute', left: c.x, top: c.y, opacity: op, transform: `rotate(${c.rot}deg) scale(${0.8 + op * 0.25})`, transformOrigin: 'center' }}>
        <span style={{ fontFamily: '"Bangers", cursive', fontSize: c.small ? 60 : 110, color: '#ffd83b', WebkitTextStroke: '8px ' + OL, paintOrder: 'stroke', letterSpacing: '2px', textShadow: '6px 6px 0 rgba(0,0,0,0.25)' }}>{c.text}</span>
      </div>);
    } else if (c.kind === 'small') {
      items.push(<div key={i} style={{ position: 'absolute', left: c.x, top: c.y, opacity: op }}>
        <span style={{ fontFamily: '"Patrick Hand", cursive', fontSize: 38, color: '#cfe0ee', WebkitTextStroke: '3px ' + OL, paintOrder: 'stroke' }}>{c.text}</span>
      </div>);
    } else if (c.kind === 'tbc') {
      items.push(<div key={i} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: op }}>
        <span style={{ fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: 78, color: '#fff', WebkitTextStroke: '9px ' + OL, paintOrder: 'stroke', letterSpacing: '1px' }}>{c.text}</span>
      </div>);
    }
  });
  return <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 28 }}>{items}</div>;
}

function TitleCard({ d }) {
  const op = smoothstep(1.0, 2.0, d.t) * (1 - smoothstep(5.0, 6.2, d.t));
  if (op <= 0.01) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 130, textAlign: 'center', opacity: op, pointerEvents: 'none', zIndex: 28 }}>
      <div style={{ fontFamily: '"Bangers", cursive', fontSize: 130, color: '#ffd83b', WebkitTextStroke: '11px ' + OL, paintOrder: 'stroke', letterSpacing: '4px', textShadow: '10px 10px 0 rgba(0,0,0,0.22)' }}>THE FLARE</div>
      <div style={{ marginTop: 6, fontFamily: '"Baloo 2", sans-serif', fontWeight: 700, fontSize: 34, color: '#fff', WebkitTextStroke: '5px ' + OL, paintOrder: 'stroke', letterSpacing: '6px' }}>WW1  ·  1917  ·  oversimplified</div>
    </div>
  );
}

function FlareScene() {
  const t = useTime();
  const d = useMemo(() => director(t), [t]);
  const nightOp = clamp(1 - d.bright, 0, 1) * 0.72 + d.endDark * clamp(1 - d.bright, 0, 1) * 0.22;
  const warmOp = clamp(d.bright, 0, 1) * 0.42 * (d.flareOn > 0 ? 1 : 0);
  const vig = d.heart * 0.16;

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0e1116', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${d.camX}px, ${d.camY}px) scale(${d.camScale})`, transformOrigin: '1000px 720px', willChange: 'transform' }}>
        <Scene d={d} />
        {/* night gel overlay (normal blend, keeps everything readable) */}
        <div style={{ position: 'absolute', inset: -400, background: 'linear-gradient(180deg, rgba(20,30,66,1) 0%, rgba(26,34,64,1) 55%, rgba(18,22,40,1) 100%)', opacity: nightOp, pointerEvents: 'none' }} />
        {/* warm flare wash above the night */}
        <div style={{ position: 'absolute', left: d.flareX - 800, top: d.flareY - 650, width: 1600, height: 1500, background: 'radial-gradient(circle, rgba(255,225,150,0.55), rgba(255,210,140,0) 60%)', opacity: warmOp, mixBlendMode: 'screen', pointerEvents: 'none' }} />
        {/* moon + stars + flare above overlay */}
        <MoonStars d={d} />
        <Flare d={d} />
        <Rain d={d} />
        <EndDrop d={d} />
      </div>

      {/* ignition white flash */}
      <div style={{ position: 'absolute', inset: 0, background: '#fffaf0', opacity: d.flash, pointerEvents: 'none', zIndex: 25 }} />

      {/* gentle vignette */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 85% 80% at 52% 56%, transparent 45%, rgba(0,0,0,${vig}) 100%)`, pointerEvents: 'none', zIndex: 24 }} />

      <Captions d={d} />
      <TitleCard d={d} />

      {/* fade */}
      <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: d.endFade, pointerEvents: 'none', zIndex: 31 }} />
    </div>
  );
}

function FlareOS() {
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

if (typeof document !== 'undefined' && !document.getElementById('os-rain-kf')) {
  const s = document.createElement('style'); s.id = 'os-rain-kf';
  s.textContent = '@keyframes osRain{from{transform:translateY(-160px) rotate(10deg)}to{transform:translateY(1400px) rotate(10deg)}}';
  document.head.appendChild(s);
}

if (typeof window !== 'undefined') window.FlareOS = FlareOS;
if (typeof module !== 'undefined') module.exports = { FlareOS };
