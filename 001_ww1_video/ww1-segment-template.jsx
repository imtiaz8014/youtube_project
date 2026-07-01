// ═══════════════════════════════════════════════════════════════════
// WW1 SERIES KIT + SEGMENT TEMPLATE
// Flat-cartoon "oversimplified"-style explainer engine.
// To make a new 30s episode: COPY this file + its .dc.html, rename, and
// edit only the two clearly-marked blocks at the BOTTOM:
//   (1) SEGMENT  — title + export filename
//   (2) SCENES   — your scene components + the SCENES array
//   (3) CAPS/SFX — narration captions + comic sound-effect words
// Everything above the "EDIT BELOW" banner is the reusable kit — leave it.
// Exposes window.WW1Segment.
// ═══════════════════════════════════════════════════════════════════

const { useState, useEffect, useRef, useMemo, createContext, useContext } = React;

// ── math helpers ────────────────────────────────────────────────────
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function smoothstep(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function ramp(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  const last = pts[pts.length - 1]; if (t >= last[0]) return last[1];
  for (let i = 0; i < pts.length - 1; i++) { const [t0, v0] = pts[i], [t1, v1] = pts[i + 1]; if (t >= t0 && t <= t1) { const k = (t - t0) / (t1 - t0); return lerp(v0, v1, smoothstep(0, 1, k)); } }
  return last[1];
}
function noise(seed) { const s = Math.sin(seed * 12.9898) * 43758.5453; return s - Math.floor(s); }
// pop-in helper: 0 before `at`, springs to 1 over `dur`
function popIn(t, at, dur = 0.5) { return smoothstep(at, at + dur, t); }
// show window: fades 0→1→0 between s and e
function showWin(t, s, e, fade = 0.25) { return smoothstep(s, s + fade, t) * (1 - smoothstep(e - fade, e, t)); }

// ── PALETTE (the series style — reuse these, don't invent) ──────────
const OL = '#2c2622';     // universal outline / ink
const SK = '#f2c79c';     // skin
const INK = OL;
const PAL = {
  // nation colors (consistent across episodes)
  britain: '#7d5a3c', france: '#3f6fb0', germany: '#6f7566', austria: '#c29a3e',
  russia: '#7c8c52', serbia: '#b5573e', usa: '#4a7a55', italy: '#5aa06a',
  ottoman: '#a8794a', belgium: '#d8b24a',
  // surfaces
  daySky: '#a9cde9', mapSea: '#a9d2e0', land: '#9aa86e', dirt: '#6f543c', dirtDark: '#58422e',
  accent: '#ffd83b', warn: '#d23b3b', panel: '#0e1116',
};
const HAT_DARK = { germany: '#5d6254' }; // nations whose hat needs a custom dark

// ── timeline engine ─────────────────────────────────────────────────
const TLContext = createContext({ time: 0, duration: 30 });
const useTime = () => useContext(TLContext).time;

function StageLite({ width, height, duration, filename, children, persistKey = 'ww1seg' }) {
  const [time, setTime] = useState(() => { try { const v = parseFloat(localStorage.getItem(persistKey + ':t') || '0'); return isFinite(v) ? clamp(v, 0, duration) : 0; } catch { return 0; } });
  const [playing, setPlaying] = useState(true);
  const [scale, setScale] = useState(1);
  const wrapRef = useRef(null); const raf = useRef(null); const last = useRef(null); const stageRef = useRef(null);
  const [exp, setExp] = useState(null);
  useEffect(() => { try { localStorage.setItem(persistKey + ':t', String(time)); } catch {} }, [time]);
  useEffect(() => { window.__segSeek = (v) => { setPlaying(false); setTime(clamp(v, 0, duration)); }; }, [duration]);
  const doExport = async () => {
    if (exp != null) return;
    if (!window.exportStageVideo) { alert('Video exporter is still loading \u2014 try again in a second.'); return; }
    setPlaying(false); setExp(0);
    try { await window.exportStageVideo({ element: stageRef.current, duration, fps: 30, width, height, seek: (t) => setTime(t), onProgress: (p) => setExp(p), filename: filename || 'ww1-segment' }); }
    catch (e) { console.error(e); alert('Export failed: ' + (e && e.message || e)); }
    setExp(null); setTime(0);
  };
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
        <div ref={stageRef} style={{ width, height, position: 'relative', transform: `scale(${scale})`, transformOrigin: 'center', flexShrink: 0, overflow: 'hidden', background: '#0e1116' }}>
          <TLContext.Provider value={{ time, duration }}>{children}</TLContext.Provider>
        </div>
      </div>
      {exp != null ? (
        <div style={{ position: 'absolute', inset: 0, zIndex: 80, background: 'rgba(8,10,14,0.82)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, color: '#ffe8b8', fontFamily: '"Baloo 2", system-ui, sans-serif' }}>
          <div style={{ fontSize: 26, fontWeight: 800 }}>Rendering video\u2026</div>
          <div style={{ width: 380, height: 12, background: 'rgba(255,255,255,0.16)', borderRadius: 7, overflow: 'hidden' }}><div style={{ width: (exp * 100) + '%', height: '100%', background: '#ffb02e', transition: 'width 0.1s' }} /></div>
          <div style={{ fontSize: 15, opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>{Math.round(exp * 100)}%  \u00b7  keep this tab focused</div>
        </div>
      ) : null}
      <ScrubBar time={time} duration={duration} playing={playing} onToggle={() => setPlaying(p => !p)} onReset={() => setTime(0)} onSeek={setTime} onExport={doExport} exporting={exp != null} />
    </div>
  );
}

function ScrubBar({ time, duration, playing, onToggle, onReset, onSeek, onExport, exporting }) {
  const trackRef = useRef(null); const [drag, setDrag] = useState(false);
  const tFromE = (e) => { const r = trackRef.current.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * duration; };
  useEffect(() => { if (!drag) return; const up = () => setDrag(false); const mv = (e) => { if (trackRef.current) onSeek(tFromE(e)); }; window.addEventListener('mouseup', up); window.addEventListener('mousemove', mv); return () => { window.removeEventListener('mouseup', up); window.removeEventListener('mousemove', mv); }; }, [drag]);
  const pct = (time / duration) * 100;
  const fmt = (t) => { const m = Math.floor(t / 60), s = Math.floor(t % 60), cs = Math.floor((t * 100) % 100); return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`; };
  const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';
  const btn = { width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 8, color: '#ffe8b8', cursor: 'pointer', padding: 0 };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', background: 'rgba(20,18,24,0.95)', borderTop: '1px solid rgba(255,255,255,0.07)', width: '100%', maxWidth: 760, alignSelf: 'center', borderRadius: 10, marginBottom: 6, color: '#ffe8b8' }}>
      <button onClick={onReset} title="Restart (0)" style={btn}><svg width="13" height="13" viewBox="0 0 14 14"><path d="M3 2v10M12 2L5 7l7 5V2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" fill="none"/></svg></button>
      <button onClick={onToggle} title="Play/pause (space)" style={btn}>{playing ? <svg width="13" height="13" viewBox="0 0 14 14"><rect x="3" y="2" width="3" height="10" fill="currentColor"/><rect x="8" y="2" width="3" height="10" fill="currentColor"/></svg> : <svg width="13" height="13" viewBox="0 0 14 14"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg>}</button>
      <div style={{ fontFamily: mono, fontSize: 12, width: 62, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmt(time)}</div>
      <div ref={trackRef} onMouseDown={(e) => { setDrag(true); onSeek(tFromE(e)); }} style={{ flex: 1, height: 22, position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, height: 5, background: 'rgba(255,255,255,0.13)', borderRadius: 3 }} />
        <div style={{ position: 'absolute', left: 0, width: pct + '%', height: 5, background: '#ffb02e', borderRadius: 3 }} />
        <div style={{ position: 'absolute', left: pct + '%', top: '50%', width: 13, height: 13, marginLeft: -6, marginTop: -6, background: '#fff', borderRadius: 7, boxShadow: '0 2px 4px rgba(0,0,0,0.5)' }} />
      </div>
      <div style={{ fontFamily: mono, fontSize: 12, width: 62, color: 'rgba(255,232,184,0.5)', fontVariantNumeric: 'tabular-nums' }}>{fmt(duration)}</div>
      <button onClick={onExport} disabled={exporting} title="Export as video" style={{ display: 'flex', alignItems: 'center', gap: 7, height: 30, padding: '0 14px', background: exporting ? 'rgba(255,176,46,0.25)' : '#ffb02e', border: 'none', borderRadius: 8, color: exporting ? '#ffe8b8' : '#241a0a', fontFamily: '"Baloo 2", system-ui, sans-serif', fontWeight: 800, fontSize: 14, cursor: exporting ? 'default' : 'pointer', whiteSpace: 'nowrap' }}>
        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M7 1v8M3.5 6L7 9.5 10.5 6M2 12h10" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        {exporting ? 'Exporting\u2026' : 'Export'}
      </button>
    </div>
  );
}

// ═══ CHARACTER KIT ══════════════════════════════════════════════════
// <Bean> props: left, top, s(scale), body, skin, eyes('dot'|'wide'|'happy'|'dead'|'angry'),
//   look([dx,dy]), mouth('line'|'o'|'smile'|'frown'|'wavy'), mustache, hat, hatColor, hatDark,
//   arm('none'|'up'|'point'), armAngle, sweat(0..1), rot, flip, z, label, extra(svg), style
// Hats: brodie(UK) stahl(DE helmet) pickel(DE spike) kepi(FR) fur(RU) plume(AU) cap pith(UK colonial) fez(Ottoman)
function Hat({ type, color, dark }) {
  const c = color || '#5b6157', cd = dark || '#4a4f47';
  switch (type) {
    case 'brodie': return <g><path d="M34,46 C34,16 60,2 80,2 C102,2 126,18 126,46 C126,52 122,55 114,55 L46,55 C38,55 34,52 34,46 Z" fill={c} stroke={OL} strokeWidth="5" /><ellipse cx="80" cy="50" rx="58" ry="13" fill={c} stroke={OL} strokeWidth="5" /></g>;
    case 'stahl': return <g><path d="M40,52 C40,8 60,-10 80,-10 C100,-10 120,8 120,52 Z" fill={c} stroke={OL} strokeWidth="5" /><path d="M30,50 C30,64 42,74 58,76 L102,76 C118,74 130,64 130,50 C130,44 124,41 115,41 L45,41 C36,41 30,44 30,50 Z" fill={cd} stroke={OL} strokeWidth="5" /></g>;
    case 'pickel': return <g><path d="M38,52 C38,18 56,2 80,2 C104,2 122,18 122,52 Z" fill={c} stroke={OL} strokeWidth="5" /><ellipse cx="80" cy="54" rx="50" ry="11" fill={c} stroke={OL} strokeWidth="5" /><rect x="75" y="-22" width="10" height="26" rx="4" fill={cd} stroke={OL} strokeWidth="4" /><circle cx="80" cy="-24" r="6" fill={cd} stroke={OL} strokeWidth="4" /></g>;
    case 'kepi': return <g><rect x="44" y="20" width="72" height="34" rx="10" fill={c} stroke={OL} strokeWidth="5" /><rect x="40" y="48" width="86" height="14" rx="6" fill={cd} stroke={OL} strokeWidth="5" /><path d="M44,30 h72" stroke={cd} strokeWidth="5" /></g>;
    case 'fur': return <g><path d="M34,40 C34,8 56,-8 80,-8 C104,-8 126,8 126,40 C126,56 110,62 80,62 C50,62 34,56 34,40 Z" fill={c} stroke={OL} strokeWidth="5" /><circle cx="56" cy="22" r="9" fill={cd} opacity="0.7" /><circle cx="98" cy="18" r="8" fill={cd} opacity="0.7" /><circle cx="80" cy="34" r="9" fill={cd} opacity="0.6" /></g>;
    case 'plume': return <g><path d="M30,40 Q20,8 60,18 Q80,-20 100,18 Q140,8 130,40 Q80,30 30,40 Z" fill={c} stroke={OL} strokeWidth="5" /><path d="M78,18 Q70,-30 96,-44 Q104,-12 96,16 Z" fill={cd} stroke={OL} strokeWidth="4" /></g>;
    case 'cap': return <g><path d="M42,44 C42,24 58,14 80,14 C102,14 118,26 118,44 Z" fill={c} stroke={OL} strokeWidth="5" /><path d="M42,44 L132,46 L132,52 C108,58 60,58 42,52 Z" fill={cd} stroke={OL} strokeWidth="5" /></g>;
    case 'pith': return <g><ellipse cx="80" cy="44" rx="56" ry="16" fill={c} stroke={OL} strokeWidth="5" /><path d="M44,44 C44,18 60,6 80,6 C100,6 116,18 116,44 Z" fill={c} stroke={OL} strokeWidth="5" /></g>;
    case 'fez': return <g><path d="M52,48 L58,8 C58,2 64,-2 80,-2 C96,-2 102,2 102,8 L108,48 Z" fill={color || '#b23b2e'} stroke={OL} strokeWidth="5" /><circle cx="80" cy="-2" r="5" fill={OL} /><line x1="80" y1="-2" x2="92" y2="14" stroke={OL} strokeWidth="3" /></g>;
    default: return null;
  }
}

function Bean(props) {
  const { left = 0, top = 0, s = 1, w = 160, h = 210, body = '#8b7a4d', skin = SK, eyes = 'dot', look = [0, 0], mouth = 'line', mustache = false, hat = 'none', hatColor, hatDark, arm = 'none', armAngle = 0, sweat = 0, rot = 0, flip = false, z = 1, label, labelColor = '#fff', extra = null, style = {} } = props;
  const px = look[0], py = look[1];
  let eyeEls;
  if (eyes === 'wide') eyeEls = <g><ellipse cx="60" cy="70" rx="13" ry="16" fill="#fff" stroke={OL} strokeWidth="4" /><ellipse cx="100" cy="70" rx="13" ry="16" fill="#fff" stroke={OL} strokeWidth="4" /><circle cx={60 + px} cy={72 + py} r="6" fill={OL} /><circle cx={100 + px} cy={72 + py} r="6" fill={OL} /></g>;
  else if (eyes === 'happy') eyeEls = <g stroke={OL} strokeWidth="5" fill="none" strokeLinecap="round"><path d="M50,72 q10,-13 20,0" /><path d="M90,72 q10,-13 20,0" /></g>;
  else if (eyes === 'dead') eyeEls = <g stroke={OL} strokeWidth="5" strokeLinecap="round"><path d="M52,62 l16,16 M68,62 l-16,16" /><path d="M92,62 l16,16 M108,62 l-16,16" /></g>;
  else if (eyes === 'angry') eyeEls = <g><circle cx={60 + px} cy={72 + py} r="6.5" fill={OL} /><circle cx={100 + px} cy={72 + py} r="6.5" fill={OL} /><path d="M46,56 l22,8 M114,56 l-22,8" stroke={OL} strokeWidth="5" strokeLinecap="round" /></g>;
  else eyeEls = <g><ellipse cx={60 + px} cy={70 + py} rx="6" ry="8" fill={OL} /><ellipse cx={100 + px} cy={70 + py} rx="6" ry="8" fill={OL} /></g>;
  let mouthEl;
  if (mouth === 'o') mouthEl = <ellipse cx="80" cy="96" rx="8" ry="11" fill={OL} />;
  else if (mouth === 'smile') mouthEl = <path d="M64,92 q16,18 32,0" stroke={OL} strokeWidth="5" fill="none" strokeLinecap="round" />;
  else if (mouth === 'frown') mouthEl = <path d="M64,100 q16,-16 32,0" stroke={OL} strokeWidth="5" fill="none" strokeLinecap="round" />;
  else if (mouth === 'wavy') mouthEl = <path d="M62,95 q8,-8 16,0 q8,8 16,0" stroke={OL} strokeWidth="4.5" fill="none" strokeLinecap="round" />;
  else mouthEl = <line x1="70" y1="96" x2="90" y2="96" stroke={OL} strokeWidth="4.5" strokeLinecap="round" />;
  return (
    <div style={{ position: 'absolute', left, top, width: w * s, height: h * s, transform: `rotate(${rot}deg)${flip ? ' scaleX(-1)' : ''}`, transformOrigin: 'bottom center', zIndex: z, ...style }}>
      <svg viewBox="0 0 160 210" width={w * s} height={h * s} style={{ overflow: 'visible' }}>
        <ellipse cx="80" cy="205" rx="56" ry="12" fill="rgba(0,0,0,0.18)" />
        {arm === 'point' ? <g transform={`rotate(${armAngle} 120 150)`}><line x1="118" y1="150" x2="178" y2="150" stroke={body} strokeWidth="22" strokeLinecap="round" /><circle cx="184" cy="150" r="15" fill={skin} stroke={OL} strokeWidth="5" /></g> : null}
        <path d="M30,206 C16,150 26,108 80,104 C134,108 144,150 130,206 Z" fill={body} stroke={OL} strokeWidth="6" />
        {arm !== 'point' ? <ellipse cx="32" cy="150" rx="15" ry="24" fill={body} stroke={OL} strokeWidth="5" /> : null}
        {arm === 'up' ? <g><line x1="128" y1="150" x2="150" y2="86" stroke={body} strokeWidth="22" strokeLinecap="round" /><circle cx="152" cy="78" r="15" fill={skin} stroke={OL} strokeWidth="5" /></g> : <ellipse cx="128" cy="150" rx="15" ry="24" fill={body} stroke={OL} strokeWidth="5" />}
        <ellipse cx="80" cy="72" rx="48" ry="50" fill={skin} stroke={OL} strokeWidth="6" />
        <circle cx="30" cy="74" r="9" fill={skin} stroke={OL} strokeWidth="5" />
        <circle cx="130" cy="74" r="9" fill={skin} stroke={OL} strokeWidth="5" />
        {eyeEls}
        <circle cx="80" cy="84" r="4" fill="#d89e74" />
        {mustache ? <path d="M62,104 q18,10 36,0 q-6,12 -18,12 q-12,0 -18,-12 Z" fill={OL} /> : null}
        {mouthEl}
        <Hat type={hat} color={hatColor} dark={hatDark} />
        {sweat > 0.05 ? <path d="M118,52 q-7,11 0,17 q7,-6 0,-17 Z" fill="#9ad0f0" stroke={OL} strokeWidth="2.5" opacity={sweat} /> : null}
        {extra}
      </svg>
      {label ? <div style={{ position: 'absolute', left: '50%', top: h * s - 6, transform: `translateX(-50%)${flip ? ' scaleX(-1)' : ''}`, whiteSpace: 'nowrap', fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: 22, color: labelColor, WebkitTextStroke: '4px ' + OL, paintOrder: 'stroke' }}>{label}</div> : null}
    </div>
  );
}

// ═══ REUSABLE BUILDING BLOCKS ═══════════════════════════════════════
// speech bubble
function Bubble({ left, top, text, tail = 'down', color = '#fff', size = 30, rot = 0, z = 20 }) {
  return (
    <div style={{ position: 'absolute', left, top, transform: `rotate(${rot}deg)`, zIndex: z }}>
      <div style={{ position: 'relative', background: color, border: `5px solid ${OL}`, borderRadius: 18, padding: '10px 18px', fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: size, color: OL, whiteSpace: 'nowrap', boxShadow: '4px 5px 0 rgba(0,0,0,0.12)' }}>
        {text}
        <div style={{ position: 'absolute', left: tail === 'down' ? 40 : '50%', bottom: -22, width: 0, height: 0, borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: `22px solid ${OL}` }} />
        <div style={{ position: 'absolute', left: tail === 'down' ? 45 : '50%', bottom: -13, width: 0, height: 0, borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderTop: `15px solid ${color}` }} />
      </div>
    </div>
  );
}
// big comic title; op 0..1
function TitleCard({ text, sub, op = 1, top = 80, size = 120 }) {
  if (op <= 0.01) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: op, zIndex: 30, pointerEvents: 'none' }}>
      <div style={{ fontFamily: '"Bangers", cursive', fontSize: size, color: PAL.accent, WebkitTextStroke: '11px ' + OL, paintOrder: 'stroke', letterSpacing: '4px', textShadow: '9px 9px 0 rgba(0,0,0,0.2)' }}>{text}</div>
      {sub ? <div style={{ marginTop: 6, fontFamily: '"Baloo 2", sans-serif', fontWeight: 700, fontSize: 34, color: '#fff', WebkitTextStroke: '5px ' + OL, paintOrder: 'stroke', letterSpacing: '6px' }}>{sub}</div> : null}
    </div>
  );
}
// dark end-card "To be continued…"
function EndCard({ op = 1, main = 'To be continued\u2026', sub }) {
  if (op <= 0.01) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(20,24,30,0.82)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: op, zIndex: 40 }}>
      <div style={{ fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: 76, color: '#fff', WebkitTextStroke: '8px ' + OL, paintOrder: 'stroke' }}>{main}</div>
      {sub ? <div style={{ marginTop: 10, fontFamily: '"Patrick Hand", cursive', fontSize: 44, color: PAL.accent, WebkitTextStroke: '4px ' + OL, paintOrder: 'stroke' }}>{sub}</div> : null}
    </div>
  );
}
// big counting year readout; ticks `from`→`to` between t0 and t1
function YearTicker({ t, t0, t1, from, to, top = 360 }) {
  const k = clamp((t - t0) / (t1 - t0), 0, 1);
  const year = from + Math.floor(k * (to - from) + 0.001);
  const op = smoothstep(t0 - 0.2, t0 + 0.2, t);
  if (op <= 0.01) return null;
  return <div style={{ position: 'absolute', left: 0, right: 0, top, textAlign: 'center', zIndex: 32, opacity: op }}><span style={{ fontFamily: '"Bangers", cursive', fontSize: 86, color: '#fff', WebkitTextStroke: '8px ' + OL, paintOrder: 'stroke', letterSpacing: '4px' }}>{year}</span></div>;
}
// hand-drawn pointer label that pops in/out
function PopLabel({ t, at, dur = 2.0, x, y, text, rot = -4, size = 40 }) {
  const op = showWin(t, at, at + dur, 0.3);
  if (op <= 0.02) return null;
  return <div style={{ position: 'absolute', left: x, top: y, opacity: op, transform: `rotate(${rot}deg)`, zIndex: 28 }}><span style={{ fontFamily: '"Patrick Hand", cursive', fontSize: size, color: '#fff', WebkitTextStroke: '5px ' + OL, paintOrder: 'stroke', whiteSpace: 'nowrap' }}>{text}</span></div>;
}
// animated map arrow from [x0,y0] to [x1,y1]; progress 0..1 draws it in
function MapArrow({ from, to, progress = 1, color = PAL.warn, width = 8, curve = 0.25 }) {
  const [x0, y0] = from, [x1, y1] = to;
  const mx = (x0 + x1) / 2 + (y1 - y0) * curve, my = (y0 + y1) / 2 - (x1 - x0) * curve;
  const len = Math.hypot(x1 - x0, y1 - y0) * 1.6;
  const ang = Math.atan2(y1 - my, x1 - mx) * 180 / Math.PI;
  return (
    <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 16 }}>
      <path d={`M${x0},${y0} Q${mx},${my} ${x1},${y1}`} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={(1 - progress) * len} />
      <g transform={`translate(${x1},${y1}) rotate(${ang})`} opacity={clamp((progress - 0.85) / 0.15, 0, 1)}><path d="M0,0 L-26,-13 L-18,0 L-26,13 Z" fill={color} /></g>
    </svg>
  );
}
// weather
function SnowFall({ op = 1, count = 60 }) {
  const flakes = useMemo(() => Array.from({ length: count }, (_, i) => ({ x: noise(i) * 1920, delay: -noise(i + 30) * 4, dur: 4 + noise(i + 9) * 3, sz: 4 + noise(i + 4) * 7 })), []);
  if (op <= 0.02) return null;
  return <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', opacity: op, zIndex: 26 }}>{flakes.map((f, i) => <div key={i} style={{ position: 'absolute', left: f.x, top: -20, width: f.sz, height: f.sz, borderRadius: '50%', background: '#fff', animation: `segSnow ${f.dur}s linear ${f.delay}s infinite` }} />)}</div>;
}
function RainFall({ op = 0.4, count = 70 }) {
  const drops = useMemo(() => Array.from({ length: count }, (_, i) => ({ left: noise(i) * 2100 - 80, delay: -noise(i + 100) * 1.2, dur: 0.55 + noise(i + 50) * 0.4, len: 26 + noise(i + 200) * 46 })), []);
  if (op <= 0.02) return null;
  return <div style={{ position: 'absolute', inset: -100, overflow: 'hidden', pointerEvents: 'none', opacity: op, zIndex: 26 }}>{drops.map((dp, i) => <div key={i} style={{ position: 'absolute', left: dp.left, top: -120, width: 3, height: dp.len, borderRadius: 2, background: 'rgba(200,222,240,0.85)', transform: 'rotate(10deg)', animation: `segRain ${dp.dur}s linear ${dp.delay}s infinite` }} />)}</div>;
}
// backgrounds
function SkyBg({ children, from = '#a9cde9', to = '#e3edf0', clouds = true }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${from} 0%, ${to} 100%)` }}>
      {clouds ? <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, opacity: 0.85 }}><g fill="#eef4f8" stroke={OL} strokeWidth="4">
        <path d="M460,300 q-40,0 -40,-30 q0,-30 44,-26 q10,-34 56,-20 q30,-26 60,4 q48,-6 44,36 q0,26 -38,26 Z" />
        <path d="M1480,240 q-36,0 -36,-26 q0,-26 40,-22 q9,-30 50,-18 q27,-23 54,4 q43,-5 40,32 q0,23 -34,23 Z" />
      </g></svg> : null}
      {children}
    </div>
  );
}
function TrenchBg({ children, sky = '#8fa6b4' }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${sky} 0%, #b3c2cb 60%)` }}>
      <div style={{ position: 'absolute', left: 0, top: 660, width: 1920, height: 420, background: 'linear-gradient(180deg, #6f543c, #58422e)', borderTop: `7px solid ${OL}`, zIndex: 8 }} />
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: 120, background: '#4a3624', borderTop: `7px solid ${OL}`, zIndex: 25 }} />
      {children}
    </div>
  );
}
function MapBg({ children }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, #bfe0ea, ${PAL.mapSea})` }}>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <path d="M250,360 q140,-30 260,40 q120,-40 260,0 q150,-10 360,30 q220,20 470,-10 q120,80 40,200 q-200,60 -440,30 q-160,40 -360,-10 q-180,30 -340,-20 q-160,-30 -150,-150 q4,-90 60,-150 Z" fill={PAL.land} stroke={OL} strokeWidth="6" strokeLinejoin="round" opacity="0.6" />
      </svg>
      {children}
    </div>
  );
}

// ═══ CAPTIONS + SFX renderer (driven by CAPS / SFX arrays below) ════
function Captions({ t, caps, sfx }) {
  const items = [];
  (caps || []).forEach((c, i) => { const op = showWin(t, c.s, c.e, 0.25); if (op > 0.02) items.push(<div key={'c' + i} style={{ position: 'absolute', left: 80, right: 80, bottom: 70, textAlign: 'center', opacity: op }}><span style={{ fontFamily: '"Baloo 2", sans-serif', fontWeight: 700, fontSize: 46, color: '#fff', WebkitTextStroke: '7px ' + OL, paintOrder: 'stroke' }}>{c.text}</span></div>); });
  (sfx || []).forEach((c, i) => { const op = smoothstep(c.s, c.s + 0.12, t) * (1 - smoothstep(c.e - 0.25, c.e, t)); if (op > 0.02) items.push(<div key={'s' + i} style={{ position: 'absolute', left: c.x, top: c.y, opacity: op, transform: `rotate(${c.rot || 0}deg) scale(${0.8 + op * 0.25})`, zIndex: 35 }}><span style={{ fontFamily: '"Bangers", cursive', fontSize: c.size || 110, color: PAL.accent, WebkitTextStroke: '8px ' + OL, paintOrder: 'stroke', textShadow: '6px 6px 0 rgba(0,0,0,0.22)' }}>{c.text}</span></div>); });
  return <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 34 }}>{items}</div>;
}

// ═══ COMPOSITOR — hard-cuts between SCENES, white flash on each cut ══
function Show({ scenes, caps, sfx }) {
  const t = useTime();
  // cumulative bounds
  const bounds = [0]; scenes.forEach(s => bounds.push(bounds[bounds.length - 1] + s.dur));
  const total = bounds[bounds.length - 1];
  let scene = 0; for (let i = 0; i < scenes.length; i++) { if (t >= bounds[i] && t < bounds[i + 1]) { scene = i; break; } if (t >= total) scene = scenes.length - 1; }
  const lt = t - bounds[scene];
  const cutFlash = (scene > 0 && lt < 0.14) ? (1 - lt / 0.14) * 0.9 : 0;
  const startFade = t < 0.4 ? 1 - smoothstep(0, 0.4, t) : 0;
  return (
    <div style={{ position: 'absolute', inset: 0, background: PAL.panel, overflow: 'hidden' }}>
      {scenes[scene].render(lt)}
      <Captions t={t} caps={caps} sfx={sfx} />
      {cutFlash > 0 ? <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: cutFlash, pointerEvents: 'none', zIndex: 50 }} /> : null}
      {startFade > 0 ? <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: startFade, pointerEvents: 'none', zIndex: 51 }} /> : null}
    </div>
  );
}

// inject keyframes once
if (typeof document !== 'undefined' && !document.getElementById('seg-kf')) {
  const s = document.createElement('style'); s.id = 'seg-kf';
  s.textContent = '@keyframes segSnow{from{transform:translateY(-30px) translateX(0)}to{transform:translateY(1150px) translateX(40px)}}@keyframes segRain{from{transform:translateY(-160px) rotate(10deg)}to{transform:translateY(1400px) rotate(10deg)}}';
  document.head.appendChild(s);
}

// ═══════════════════════════════════════════════════════════════════
// ███  EDIT BELOW — this is the only part you change per episode  ████
// ═══════════════════════════════════════════════════════════════════

// (1) SEGMENT META ───────────────────────────────────────────────────
const SEGMENT = {
  title: 'WW1 \u2014 SEGMENT TITLE',   // shown on the title card
  filename: 'ww1-segment',             // exported video file name
  duration: 30,                        // seconds (keep 30 for the series)
};

// (2) SCENES ──────────────────────────────────────────────────────────
// Each scene is a component taking `lt` (local time, secs since the scene started).
// Use the building blocks above. Replace these three with your episode's beats.

function SceneTitle({ lt }) {
  const titleOp = showWin(lt, 0.2, 7.6, 0.6);
  const roster = [
    { col: PAL.britain, hat: 'brodie', name: 'BRITAIN' },
    { col: PAL.france, hat: 'kepi', name: 'FRANCE' },
    { col: PAL.germany, hat: 'pickel', name: 'GERMANY', hd: HAT_DARK.germany },
    { col: PAL.russia, hat: 'fur', name: 'RUSSIA' },
  ];
  return (
    <SkyBg>
      {roster.map((r, i) => <Bean key={i} left={300 + i * 360} top={560 + (1 - popIn(lt, 0.3 + i * 0.15)) * 50} s={0.85} body={r.col} hat={r.hat} hatColor={r.hd ? undefined : undefined} hatDark={r.hd} eyes="happy" mouth="smile" label={r.name} style={{ opacity: popIn(lt, 0.3 + i * 0.15) }} />)}
      <TitleCard text={SEGMENT.title} op={titleOp} />
    </SkyBg>
  );
}

function SceneDemo({ lt }) {
  // example: two beans argue with bubbles + a map arrow drawing across
  const arrowP = clamp((lt - 1) / 2.5, 0, 1);
  return (
    <MapBg>
      <Bean left={300} top={560} s={0.9} body={PAL.austria} hat="plume" eyes="angry" mouth="o" label="AUSTRIA" arm="point" armAngle={4} />
      <Bean left={1300} top={580} s={0.85} flip body={PAL.serbia} hat="cap" eyes="wide" mouth="wavy" sweat={0.7} label="SERBIA" />
      {showWin(lt, 0.4, 3.2) > 0.02 ? <Bubble left={300} top={420} text="THIS IS YOUR FAULT!" size={34} /> : null}
      <MapArrow from={[460, 520]} to={[1340, 560]} progress={arrowP} />
      <PopLabel t={lt} at={3.2} x={760} y={360} text="(it escalates quickly)" />
    </MapBg>
  );
}

function SceneOutro({ lt }) {
  const sag = smoothstep(2.0, 3.0, lt);
  const endOp = showWin(lt, 4.4, 99, 0.6);
  const soldiers = [PAL.britain, PAL.germany, PAL.france, PAL.russia, PAL.britain];
  const hats = ['brodie', 'stahl', 'kepi', 'fur', 'brodie'];
  return (
    <TrenchBg>
      {soldiers.map((c, i) => <Bean key={i} left={170 + i * 350} top={560 + (1 - popIn(lt, 0.2 + i * 0.1)) * 60} s={0.74} body={c} hat={hats[i]} hatDark={hats[i] === 'stahl' ? HAT_DARK.germany : undefined} eyes="wide" mouth="wavy" z={20 + (i % 2)} style={{ opacity: popIn(lt, 0.2 + i * 0.1) }} />)}
      <SnowFall op={smoothstep(1.2, 2.4, lt)} />
      <YearTicker t={lt} t0={2.6} t1={4.2} from={1914} to={1918} />
      <EndCard op={endOp} sub="(for four years)" />
    </TrenchBg>
  );
}

const SCENES = [
  { name: 'Title', dur: 8, render: (lt) => <SceneTitle lt={lt} /> },
  { name: 'Demo', dur: 14, render: (lt) => <SceneDemo lt={lt} /> },
  { name: 'Outro', dur: 8, render: (lt) => <SceneOutro lt={lt} /> },
];

// (3) NARRATION CAPTIONS + SFX ────────────────────────────────────────
// caps: bottom-screen narration. {s,e,text}.  sfx: comic words. {s,e,text,x,y,rot,size}.
const CAPS = [
  { s: 0.5, e: 4.0, text: 'This is the part where you write the narration.' },
  { s: 8.5, e: 12.0, text: 'Austria blamed Serbia. As one does.' },
  { s: 22.5, e: 26.0, text: 'And it would all be over by Christmas.' },
];
const SFX = [
  { s: 9.0, e: 10.0, text: 'POW!', x: 760, y: 300, rot: -8, size: 110 },
];

// ── root ─────────────────────────────────────────────────────────────
function WW1Segment() {
  const label = useRef(null);
  return (
    <div ref={label} data-screen-label="Scene 1" style={{ position: 'absolute', inset: 0 }}>
      <StageLite width={1920} height={1080} duration={SEGMENT.duration} filename={SEGMENT.filename}>
        <Labeler targetRef={label} scenes={SCENES} />
        <Show scenes={SCENES} caps={CAPS} sfx={SFX} />
      </StageLite>
    </div>
  );
}
function Labeler({ targetRef, scenes }) {
  const t = useTime();
  const bounds = [0]; scenes.forEach(s => bounds.push(bounds[bounds.length - 1] + s.dur));
  let scene = 0; for (let i = 0; i < scenes.length; i++) { if (t >= bounds[i] && t < bounds[i + 1]) { scene = i; break; } }
  useEffect(() => { if (targetRef.current) targetRef.current.setAttribute('data-screen-label', 'Scene ' + (scene + 1) + ' \u00b7 ' + scenes[scene].name); }, [scene]);
  return null;
}

if (typeof window !== 'undefined') window.WW1Segment = WW1Segment;
if (typeof module !== 'undefined') module.exports = { WW1Segment };
