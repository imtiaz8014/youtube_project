// greatwar.jsx — "The Great War (in 30 seconds)" — flat-cartoon WW1 comedy.
// Four hard-cut scenes. Reusable bean characters. Exposes window.GreatWar.

const { useState, useEffect, useRef, useMemo, createContext, useContext } = React;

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

const OL = '#2c2622';
const SK = '#f2c79c';

// ── timeline ────────────────────────────────────────────────────────
const TLContext = createContext({ time: 0, duration: 30 });
const useTime = () => useContext(TLContext).time;

function StageLite({ width, height, duration, children, persistKey = 'greatwar' }) {
  const [time, setTime] = useState(() => { try { const v = parseFloat(localStorage.getItem(persistKey + ':t') || '0'); return isFinite(v) ? clamp(v, 0, duration) : 0; } catch { return 0; } });
  const [playing, setPlaying] = useState(true);
  const [scale, setScale] = useState(1);
  const wrapRef = useRef(null); const raf = useRef(null); const last = useRef(null); const stageRef = useRef(null);
  const [exp, setExp] = useState(null); // null = idle, else 0..1 progress
  useEffect(() => { try { localStorage.setItem(persistKey + ':t', String(time)); } catch {} }, [time]);
  const doExport = async () => {
    if (exp != null) return;
    if (!window.exportStageVideo) { alert('Video exporter is still loading \u2014 try again in a second.'); return; }
    setPlaying(false); setExp(0);
    try {
      await window.exportStageVideo({ element: stageRef.current, duration, fps: 30, width, height, seek: (t) => setTime(t), onProgress: (p) => setExp(p), filename: 'the-great-war' });
    } catch (e) { console.error(e); alert('Export failed: ' + (e && e.message || e)); }
    setExp(null); setTime(0);
  };
  useEffect(() => { window.__gwSeek = (v) => { setPlaying(false); setTime(clamp(v, 0, duration)); }; }, [duration]);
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
      <button onClick={onExport} disabled={exporting} title="Export as video" style={{ display: 'flex', alignItems: 'center', gap: 7, height: 30, padding: '0 14px', background: exporting ? 'rgba(255,176,46,0.25)' : '#ffb02e', border: 'none', borderRadius: 8, color: exporting ? '#ffe8b8' : '#241a0a', fontFamily: '"Baloo 2", system-ui, sans-serif', fontWeight: 800, fontSize: 14, cursor: exporting ? 'default' : 'pointer', whiteSpace: 'nowrap' }}>
        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M7 1v8M3.5 6L7 9.5 10.5 6M2 12h10" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        {exporting ? 'Exporting\u2026' : 'Export'}
      </button>
    </div>
  );
}

// ── reusable bean character ─────────────────────────────────────────
// viewBox 0..160 x 0..210, feet at bottom-center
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
    default: return null;
  }
}

function Bean(props) {
  const { left = 0, top = 0, s = 1, w = 160, h = 210, body = '#8b7a4d', bodyDark, skin = SK, eyes = 'dot', look = [0, 0], mouth = 'line', mustache = false, hat = 'none', hatColor, hatDark, arm = 'none', armAngle = 0, sweat = 0, rot = 0, flip = false, z = 1, label, labelColor = '#fff', extra = null, style = {} } = props;
  const bd = bodyDark || 'rgba(0,0,0,0.12)';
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
        {/* shadow */}
        <ellipse cx="80" cy="205" rx="56" ry="12" fill="rgba(0,0,0,0.18)" />
        {/* back arm */}
        {arm === 'point' ? <g transform={`rotate(${armAngle} 120 150)`}><line x1="118" y1="150" x2="178" y2="150" stroke={body} strokeWidth="22" strokeLinecap="round" /><line x1="118" y1="150" x2="178" y2="150" stroke={OL} strokeWidth="22" strokeLinecap="round" fill="none" opacity="0" /><circle cx="184" cy="150" r="15" fill={skin} stroke={OL} strokeWidth="5" /></g> : null}
        {/* body */}
        <path d="M30,206 C16,150 26,108 80,104 C134,108 144,150 130,206 Z" fill={body} stroke={OL} strokeWidth="6" />
        {/* side arms (stubs) */}
        {arm !== 'point' ? <ellipse cx="32" cy="150" rx="15" ry="24" fill={body} stroke={OL} strokeWidth="5" /> : null}
        {arm === 'up' ? <g><line x1="128" y1="150" x2="150" y2="86" stroke={body} strokeWidth="22" strokeLinecap="round" /><circle cx="152" cy="78" r="15" fill={skin} stroke={OL} strokeWidth="5" /></g> : <ellipse cx="128" cy="150" rx="15" ry="24" fill={body} stroke={OL} strokeWidth="5" />}
        {/* head */}
        <ellipse cx="80" cy="72" rx="48" ry="50" fill={skin} stroke={OL} strokeWidth="6" />
        {/* ears */}
        <circle cx="30" cy="74" r="9" fill={skin} stroke={OL} strokeWidth="5" />
        <circle cx="130" cy="74" r="9" fill={skin} stroke={OL} strokeWidth="5" />
        {eyeEls}
        {/* nose */}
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

// speech bubble
function Bubble({ left, top, text, tail = 'down', color = '#fff', size = 30, rot = 0 }) {
  return (
    <div style={{ position: 'absolute', left, top, transform: `rotate(${rot}deg)`, zIndex: 20 }}>
      <div style={{ position: 'relative', background: color, border: `5px solid ${OL}`, borderRadius: 18, padding: '10px 18px', fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: size, color: OL, whiteSpace: 'nowrap', boxShadow: '4px 5px 0 rgba(0,0,0,0.12)' }}>
        {text}
        <div style={{ position: 'absolute', left: tail === 'down' ? 40 : '50%', bottom: -22, width: 0, height: 0, borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: `22px solid ${OL}` }} />
        <div style={{ position: 'absolute', left: tail === 'down' ? 45 : '50%', bottom: -13, width: 0, height: 0, borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderTop: `15px solid ${color}` }} />
      </div>
    </div>
  );
}

// ── SCENE A — alliance map ──────────────────────────────────────────
const COUNTRIES = {
  uk: { name: 'BRITAIN', col: '#7d5a3c', land: '#9a7a52', x: 250, y: 250, hat: 'pith' },
  fr: { name: 'FRANCE', col: '#3f6fb0', land: '#5d86c2', x: 360, y: 430, hat: 'kepi' },
  de: { name: 'GERMANY', col: '#6f7566', land: '#8a907f', x: 620, y: 330, hat: 'pickel' },
  au: { name: 'AUSTRIA-HUNGARY', col: '#c29a3e', land: '#d6b25a', x: 700, y: 480, hat: 'plume' },
  ru: { name: 'RUSSIA', col: '#7c8c52', land: '#9aa86e', x: 1080, y: 300, hat: 'fur' },
  rs: { name: 'SERBIA', col: '#b5573e', land: '#c87a5e', x: 760, y: 600, hat: 'cap' },
};

function SceneMap({ lt }) {
  // lt 0..5
  const linap = clamp(lt / 2.2, 0, 1); // alliance lines draw in
  const labelOp = smoothstep(2.6, 3.4, lt);
  const titleOp = smoothstep(0.2, 1.0, lt) * (1 - smoothstep(3.0, 4.2, lt));
  const sweat = smoothstep(3.0, 4.0, lt) * 0.9;
  // tangled alliance pairs
  const links = [['uk', 'fr'], ['fr', 'ru'], ['ru', 'rs'], ['de', 'au'], ['au', 'rs'], ['de', 'ru'], ['uk', 'de'], ['fr', 'de'], ['au', 'ru']];
  const beans = Object.entries(COUNTRIES);
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #bfe0ea, #a9d2e0)' }}>
      {/* sea texture */}
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g stroke="#9ec6d6" strokeWidth="4" fill="none" opacity="0.6" strokeLinecap="round">
          <path d="M120,180 q20,-10 40,0 q20,10 40,0" /><path d="M1500,820 q20,-10 40,0 q20,10 40,0" /><path d="M200,920 q20,-10 40,0 q20,10 40,0" /><path d="M1600,200 q20,-10 40,0 q20,10 40,0" />
        </g>
        {/* land blobs */}
        <g stroke={OL} strokeWidth="6" strokeLinejoin="round">
          <path d="M180,180 q120,-40 150,30 q-20,60 -80,70 q-90,10 -110,-40 q-10,-40 40,-60 Z" fill={COUNTRIES.uk.land} />
          <path d="M250,360 q140,-30 260,40 q120,-40 260,0 q150,-10 360,30 q220,20 470,-10 q120,80 40,200 q-200,60 -440,30 q-160,40 -360,-10 q-180,30 -340,-20 q-160,-30 -150,-150 q4,-90 60,-150 Z" fill="#9aa86e" opacity="0.5" />
          {/* individual country pads */}
          <ellipse cx="360" cy="430" rx="120" ry="95" fill={COUNTRIES.fr.land} />
          <ellipse cx="620" cy="335" rx="120" ry="92" fill={COUNTRIES.de.land} />
          <ellipse cx="700" cy="485" rx="135" ry="88" fill={COUNTRIES.au.land} />
          <ellipse cx="1090" cy="320" rx="240" ry="130" fill={COUNTRIES.ru.land} />
          <ellipse cx="760" cy="600" rx="78" ry="58" fill={COUNTRIES.rs.land} />
        </g>
        {/* tangled alliance lines */}
        <g stroke="#d23b3b" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="3 16">
          {links.map(([a, b], i) => {
            const A = COUNTRIES[a], B = COUNTRIES[b];
            const mx = (A.x + B.x) / 2 + (noise(i) - 0.5) * 220, my = (A.y + B.y) / 2 + (noise(i + 7) - 0.5) * 160;
            const path = `M${A.x},${A.y - 40} Q${mx},${my} ${B.x},${B.y - 40}`;
            const len = Math.hypot(B.x - A.x, B.y - A.y) * 1.5;
            return <path key={i} d={path} strokeDashoffset={(1 - linap) * len} style={{ opacity: clamp(linap * 1.4 - i * 0.04, 0, 1) }} />;
          })}
        </g>
      </svg>
      {/* country beans */}
      {beans.map(([k, c], i) => {
        const pop = smoothstep(0.2 + i * 0.12, 0.7 + i * 0.12, lt);
        return <Bean key={k} left={c.x - 55} top={c.y - 150 - pop * 0 + (1 - pop) * 30} s={0.7} body={c.col} eyes={lt > 3 ? 'wide' : 'happy'} mouth={lt > 3 ? 'wavy' : 'smile'} hat={c.hat} hatColor={c.col === '#6f7566' ? '#5d6254' : undefined} sweat={sweat * (0.5 + noise(i))} label={c.name} style={{ opacity: pop }} z={5} />;
      })}
      {/* ALLIANCES label */}
      <div style={{ position: 'absolute', left: 1180, top: 640, opacity: labelOp, zIndex: 12 }}>
        <span style={{ fontFamily: '"Patrick Hand", cursive', fontSize: 46, color: '#fff', WebkitTextStroke: '5px ' + OL, paintOrder: 'stroke' }}>ALLIANCES (it&rsquo;s fine)</span>
        <svg width="160" height="120" viewBox="0 0 160 120" style={{ position: 'absolute', left: -120, top: -70, overflow: 'visible' }}><path d="M150,20 Q40,0 20,90" stroke={OL} strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M20,90 l-4,-22 m4,22 l20,-12" stroke={OL} strokeWidth="5" fill="none" strokeLinecap="round" /></svg>
      </div>
      {/* title */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', opacity: titleOp, zIndex: 14 }}>
        <div style={{ fontFamily: '"Bangers", cursive', fontSize: 120, color: '#ffd83b', WebkitTextStroke: '11px ' + OL, paintOrder: 'stroke', letterSpacing: '4px', textShadow: '9px 9px 0 rgba(0,0,0,0.2)' }}>THE GREAT WAR</div>
      </div>
    </div>
  );
}

// ── SCENE B — Sarajevo wrong turn ───────────────────────────────────
function SceneCar({ lt }) {
  // lt 0..7
  // car drives in, then reverses next to Princip; assassination at ~4.0
  const carX = ramp(lt, [[0, -700], [1.7, 640], [2.2, 690], [2.7, 690], [3.4, 980], [7, 980]]);
  const bob = Math.sin(lt * 18) * (lt < 1.8 ? 3 : 0);
  const shrug = smoothstep(2.2, 2.6, lt) * (1 - smoothstep(3.0, 3.4, lt));
  const shot = lt >= 4.0;
  const flash = lt >= 4.0 && lt < 4.18 ? 1 : 0;
  const pistolUp = smoothstep(3.5, 3.95, lt);
  const sandwichDrop = clamp((lt - 4.1) / 0.6, 0, 1) * (lt > 4.1 ? 1 : 0);
  const smoke = clamp((lt - 4.1) / 1.5, 0, 1);
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #cfe2ef 0%, #e6eef1 62%)' }}>
      {/* buildings */}
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g stroke={OL} strokeWidth="6" strokeLinejoin="round">
          <rect x="60" y="240" width="300" height="520" fill="#caa86e" />
          <rect x="380" y="180" width="260" height="580" fill="#b98f63" />
          <rect x="660" y="280" width="280" height="480" fill="#d2b27e" />
          <rect x="1300" y="210" width="300" height="550" fill="#bf9a6a" />
          <rect x="1620" y="300" width="260" height="460" fill="#cbab78" />
        </g>
        {/* windows */}
        <g fill="#7d6a4e" stroke={OL} strokeWidth="4">
          {[110, 230].map(x => [300, 400, 500, 600].map(y => <rect key={x + '-' + y} x={x} y={y} width="60" height="70" rx="4" />))}
          {[700, 820].map(x => [340, 450, 560].map(y => <rect key={x + '-' + y} x={x} y={y} width="60" height="70" rx="4" />))}
          {[1350, 1470].map(x => [280, 390, 500, 610].map(y => <rect key={x + '-' + y} x={x} y={y} width="60" height="70" rx="4" />))}
        </g>
        {/* road */}
        <rect x="0" y="760" width="1920" height="320" fill="#8c8a86" />
        <rect x="0" y="760" width="1920" height="14" fill="#6f6d69" />
        <g stroke="#e7e4dd" strokeWidth="8" strokeDasharray="46 40">{<line x1="0" y1="900" x2="1920" y2="900" />}</g>
      </svg>
      {/* SARAJEVO sign */}
      <div style={{ position: 'absolute', left: 1040, top: 360, zIndex: 6 }}>
        <div style={{ width: 14, height: 250, background: '#7d6a52', border: `4px solid ${OL}`, margin: '0 auto', position: 'absolute', left: 30, top: 70 }} />
        <div style={{ background: '#3f7d4a', border: `5px solid ${OL}`, borderRadius: 8, padding: '8px 20px', fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: 30, color: '#fff', position: 'relative' }}>SARAJEVO</div>
      </div>

      {/* Princip on the corner (right), flipped so he aims left at the car */}
      <div style={{ position: 'absolute', left: 1600, top: 560, zIndex: 7 }}>
        <Bean left={0} top={0} s={0.92} flip body="#5a6470" eyes={pistolUp > 0.3 ? 'angry' : 'dot'} mouth="flat" hat="cap" hatColor="#444b54" arm={pistolUp > 0.2 ? 'point' : 'none'} armAngle={-8}
          extra={<g>
            {/* sandwich (in hand) or dropping */}
            {sandwichDrop < 0.99 ? <g transform={`translate(${36 - sandwichDrop * 4}, ${150 + sandwichDrop * 90}) rotate(${sandwichDrop * 60})`} opacity={1}><path d="M0,0 q14,-14 28,0 l-4,8 q-10,8 -20,0 Z" fill="#e8c987" stroke={OL} strokeWidth="4" /><path d="M2,4 q12,6 24,0" stroke="#7aa44e" strokeWidth="4" fill="none" /></g> : null}
            {/* pistol */}
            {pistolUp > 0.2 ? <g transform="translate(150,150)" opacity={pistolUp}><rect x="0" y="-6" width="34" height="12" rx="3" fill="#3a3a3a" stroke={OL} strokeWidth="3" /><rect x="6" y="6" width="12" height="18" rx="2" fill="#3a3a3a" stroke={OL} strokeWidth="3" /></g> : null}
          </g>} />
      </div>

      {/* the car */}
      <div style={{ position: 'absolute', left: carX, top: 600 + bob, zIndex: 8, width: 520, height: 320 }}>
        <svg viewBox="0 0 520 320" width="520" height="320" style={{ overflow: 'visible' }}>
          {/* body */}
          <path d="M20,210 C20,150 70,150 120,150 L150,110 C160,96 180,90 210,90 L330,90 C360,90 372,110 380,140 L470,150 C500,154 500,200 490,220 L40,220 C24,220 20,216 20,210 Z" fill="#3c2f2a" stroke={OL} strokeWidth="6" />
          {/* seats / open top */}
          <path d="M170,120 L320,120 L320,150 L170,150 Z" fill="#5a4a40" stroke={OL} strokeWidth="5" />
          {/* wheels */}
          <circle cx="130" cy="232" r="48" fill="#222" stroke={OL} strokeWidth="6" /><circle cx="130" cy="232" r="18" fill="#777" stroke={OL} strokeWidth="4" />
          <circle cx="400" cy="232" r="48" fill="#222" stroke={OL} strokeWidth="6" /><circle cx="400" cy="232" r="18" fill="#777" stroke={OL} strokeWidth="4" />
          {/* headlamp */}
          <circle cx="478" cy="168" r="16" fill="#ffe27a" stroke={OL} strokeWidth="4" />
        </svg>
        {/* driver */}
        <Bean left={150} top={30} s={0.6} body="#5b5048" eyes="dot" mouth={shrug > 0.3 ? 'wavy' : 'flat'} hat="cap" hatColor="#473f39" arm={shrug > 0.3 ? 'up' : 'none'} z={9} />
        {/* Franz Ferdinand */}
        <Bean left={250} top={8} s={0.72} body="#2f3a52" eyes={shot ? 'dead' : 'dot'} mouth={shot ? 'o' : (lt < 2 ? 'smile' : 'flat')} mustache hat="plume" hatColor="#1f2738" hatDark="#cfd6e2" arm={lt < 2 ? 'up' : 'none'} z={10} />
      </div>

      {/* muzzle flash */}
      {flash ? <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: 0.85, zIndex: 20 }} /> : null}
      {/* smoke puff */}
      {smoke > 0.02 && smoke < 0.98 ? <div style={{ position: 'absolute', left: 1480, top: 700, width: 80 + smoke * 80, height: 80 + smoke * 80, borderRadius: '50%', background: 'rgba(120,120,120,0.4)', opacity: (1 - smoke), zIndex: 15 }} /> : null}
    </div>
  );
}

// ── SCENE C — domino declarations ───────────────────────────────────
const DOMINO = [
  { k: 'au', name: 'AUSTRIA', col: '#c29a3e', hat: 'plume' },
  { k: 'rs', name: 'SERBIA', col: '#b5573e', hat: 'cap' },
  { k: 'ru', name: 'RUSSIA', col: '#7c8c52', hat: 'fur' },
  { k: 'de', name: 'GERMANY', col: '#6f7566', hat: 'pickel' },
  { k: 'fr', name: 'FRANCE', col: '#3f6fb0', hat: 'kepi' },
  { k: 'be', name: 'BELGIUM', col: '#d8b24a', hat: 'none' },
  { k: 'uk', name: 'BRITAIN', col: '#7d5a3c', hat: 'pith' },
];
function SceneDomino({ lt }) {
  // lt 0..10
  const n = DOMINO.length;
  const x0 = 150, gap = 250;
  const introOp = smoothstep(0.2, 1.0, lt);
  const bubbleOp = smoothstep(0.5, 1.0, lt) * (1 - smoothstep(2.0, 2.4, lt));
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #efe2c8 0%, #e3d2ad 100%)' }}>
      {/* floor line */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 240, background: '#cdb583', borderTop: `6px solid ${OL}` }} />
      {DOMINO.map((c, i) => {
        const x = x0 + i * gap;
        const topple = clamp((lt - (1.9 + i * 0.85)) / 0.55, 0, 1);
        const lean = ease(topple) * 13;
        const isBe = c.k === 'be';
        const pop = smoothstep(0.2 + i * 0.08, 0.7 + i * 0.08, lt);
        const cardT = clamp((lt - (2.0 + i * 0.85)) / 0.5, 0, 1);
        const cardUp = cardT > 0 && cardT < 1;
        return (
          <React.Fragment key={c.k}>
            <Bean left={x - 55} top={620 + (1 - pop) * 40} s={isBe ? 0.52 : 0.72} body={c.col} hatColor={c.k === 'de' ? '#5d6254' : undefined}
              eyes={topple > 0.3 ? 'wide' : 'dot'} mouth={topple > 0.3 ? 'o' : 'flat'} hat={c.hat} rot={lean} sweat={topple * 0.8}
              arm={i === 0 ? 'point' : 'none'} armAngle={topple > 0 ? 6 : 0} label={c.name} z={n - i} style={{ opacity: pop }} />
            {/* WAR! declaration card */}
            {cardUp ? <div style={{ position: 'absolute', left: x - 50, top: 470 - cardT * 120, opacity: clamp(cardT * 2, 0, 1) * (1 - smoothstep(0.8, 1, cardT)), transform: `rotate(${(noise(i) - 0.5) * 24}deg)`, zIndex: 30 }}>
              <div style={{ background: '#fff', border: `5px solid ${OL}`, borderRadius: 6, padding: '6px 16px', fontFamily: '"Bangers", cursive', fontSize: 40, color: '#d23b3b', letterSpacing: '1px' }}>WAR!</div>
            </div> : null}
          </React.Fragment>
        );
      })}
      {/* Austria accuses Serbia */}
      {bubbleOp > 0.02 ? <div style={{ opacity: bubbleOp }}><Bubble left={150} top={430} text="THIS IS YOUR FAULT!" size={34} color="#fff" /></div> : null}
      {/* sub-labels popping */}
      <PopLabel lt={lt} at={3.0} x={560} text="declares war" />
      <PopLabel lt={lt} at={4.7} x={1060} text="ALSO declares war" />
      <PopLabel lt={lt} at={6.3} x={1560} text="war (reluctantly)" />
    </div>
  );
}
function PopLabel({ lt, at, x, text }) {
  const op = smoothstep(at, at + 0.3, lt) * (1 - smoothstep(at + 1.8, at + 2.2, lt));
  if (op <= 0.02) return null;
  return <div style={{ position: 'absolute', left: x, top: 360, opacity: op, transform: `rotate(${-4}deg)`, zIndex: 28 }}>
    <span style={{ fontFamily: '"Patrick Hand", cursive', fontSize: 40, color: '#fff', WebkitTextStroke: '5px ' + OL, paintOrder: 'stroke' }}>{text}</span>
  </div>;
}

// ── SCENE D — trench / Home by Christmas ────────────────────────────
function SceneTrench({ lt }) {
  // lt 0..8
  const pop = smoothstep(0.2, 1.2, lt);
  const snow = smoothstep(2.0, 3.2, lt);
  const sag = smoothstep(3.4, 4.4, lt);
  const yearT = clamp((lt - 4.2) / 2.4, 0, 1);
  const year = 1914 + Math.floor(yearT * 4 + 0.001);
  const endOp = smoothstep(6.2, 7.0, lt);
  const soldiers = [
    { col: '#8b7a4d', hat: 'brodie' }, { col: '#6f7566', hat: 'stahl', hd: '#5d6254' }, { col: '#7c8c52', hat: 'fur' },
    { col: '#3f6fb0', hat: 'kepi' }, { col: '#8b7a4d', hat: 'brodie' }, { col: '#6f7566', hat: 'stahl', hd: '#5d6254' },
  ];
  const snowFlakes = useMemo(() => Array.from({ length: 60 }, (_, i) => ({ x: noise(i) * 1920, delay: -noise(i + 30) * 4, dur: 4 + noise(i + 9) * 3, sz: 4 + noise(i + 4) * 7, drift: (noise(i + 50) - 0.5) * 40 })), []);
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #8fa6b4 0%, #b3c2cb 60%)' }}>
      {/* banner posts */}
      <div style={{ position: 'absolute', left: 240, top: 120, width: 12, height: 360, background: '#6f543c', border: `4px solid ${OL}`, zIndex: 3 }} />
      <div style={{ position: 'absolute', left: 1660, top: 120, width: 12, height: 360, background: '#6f543c', border: `4px solid ${OL}`, zIndex: 3 }} />
      {/* banner */}
      <div style={{ position: 'absolute', left: 250, top: 140, width: 1410, transformOrigin: 'left top', transform: `rotate(${sag * 7}deg)`, zIndex: 4 }}>
        <div style={{ background: '#e7d9b0', border: `6px solid ${OL}`, borderRadius: 10, padding: '14px 0', textAlign: 'center', fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: 52, color: '#b23b2e', boxShadow: '0 6px 0 rgba(0,0,0,0.12)', transform: `skewX(${-sag * 4}deg)` }}>HOME BY CHRISTMAS!</div>
      </div>
      {/* year counter */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 360, textAlign: 'center', zIndex: 6, opacity: smoothstep(4.0, 4.4, lt) }}>
        <span style={{ fontFamily: '"Bangers", cursive', fontSize: 86, color: '#fff', WebkitTextStroke: '8px ' + OL, paintOrder: 'stroke', letterSpacing: '4px' }}>{year}</span>
      </div>

      {/* trench wall */}
      <div style={{ position: 'absolute', left: 0, top: 660, width: 1920, height: 420, background: 'linear-gradient(180deg, #6f543c, #58422e)', borderTop: `7px solid ${OL}`, zIndex: 8 }} />
      {/* soldiers jammed in */}
      {soldiers.map((s, i) => {
        const x = 150 + i * 290;
        const confused = smoothstep(2.2, 3.2, lt);
        return <Bean key={i} left={x} top={560 + (1 - pop) * 60} s={0.74} body={s.col} hat={s.hat} hatColor={s.hd}
          eyes={confused > 0.4 ? 'wide' : 'happy'} mouth={confused > 0.4 ? 'wavy' : 'smile'} look={[(noise(i + lt | 0) - 0.5) * 6, 0]}
          z={20 + (i % 2)} style={{ opacity: pop }} />;
      })}
      {/* foreground trench lip */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: 1920, height: 120, background: '#4a3624', borderTop: `7px solid ${OL}`, zIndex: 25 }} />

      {/* snow */}
      {snow > 0.02 ? <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', opacity: snow, zIndex: 26 }}>
        {snowFlakes.map((f, i) => <div key={i} style={{ position: 'absolute', left: f.x, top: -20, width: f.sz, height: f.sz, borderRadius: '50%', background: '#fff', animation: `gwSnow ${f.dur}s linear ${f.delay}s infinite` }} />)}
      </div> : null}

      {/* end card */}
      {endOp > 0.02 ? <div style={{ position: 'absolute', inset: 0, background: 'rgba(20,24,30,0.82)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: endOp, zIndex: 40 }}>
        <div style={{ fontFamily: '"Baloo 2", sans-serif', fontWeight: 800, fontSize: 76, color: '#fff', WebkitTextStroke: '8px ' + OL, paintOrder: 'stroke' }}>To be continued&hellip;</div>
        <div style={{ marginTop: 10, fontFamily: '"Patrick Hand", cursive', fontSize: 44, color: '#ffd83b', WebkitTextStroke: '4px ' + OL, paintOrder: 'stroke' }}>(for four years)</div>
      </div> : null}
    </div>
  );
}

// ── VO captions / SFX ───────────────────────────────────────────────
const CAPS = [
  { s: 0.4, e: 2.6, text: 'By 1914, Europe was one big friend group\u2026' },
  { s: 2.7, e: 4.8, text: '\u2026where everyone promised to fight for everyone else.' },
  { s: 5.3, e: 8.3, text: 'Then the Archduke of Austria-Hungary got shot\u2014' },
  { s: 8.5, e: 11.7, text: '\u2014his driver parked next to the one guy who wanted him dead.' },
  { s: 12.3, e: 14.6, text: 'Austria blamed Serbia. Russia defended Serbia.' },
  { s: 14.8, e: 17.3, text: 'Germany backed Austria. France sided with Russia.' },
  { s: 17.5, e: 20.3, text: 'And Britain showed up because somebody touched Belgium.' },
  { s: 20.5, e: 21.9, text: 'So everyone declared war on everyone.' },
  { s: 22.4, e: 25.2, text: 'Everyone agreed it would be over by Christmas.' },
  { s: 25.7, e: 28.3, text: 'They did not specify WHICH Christmas.' },
];
const SFX = [
  { s: 8.9, e: 9.9, text: 'BANG!', x: 1430, y: 560, rot: -8, size: 120 },
  { s: 9.4, e: 10.3, text: 'plop.', x: 1500, y: 820, rot: 4, size: 56 },
];
function Captions({ t }) {
  const items = [];
  CAPS.forEach((c, i) => { const op = smoothstep(c.s, c.s + 0.25, t) * (1 - smoothstep(c.e - 0.25, c.e, t)); if (op > 0.02) items.push(<div key={'c' + i} style={{ position: 'absolute', left: 80, right: 80, bottom: 70, textAlign: 'center', opacity: op }}><span style={{ fontFamily: '"Baloo 2", sans-serif', fontWeight: 700, fontSize: 46, color: '#fff', WebkitTextStroke: '7px ' + OL, paintOrder: 'stroke' }}>{c.text}</span></div>); });
  SFX.forEach((c, i) => { const op = smoothstep(c.s, c.s + 0.12, t) * (1 - smoothstep(c.e - 0.25, c.e, t)); if (op > 0.02) items.push(<div key={'s' + i} style={{ position: 'absolute', left: c.x, top: c.y, opacity: op, transform: `rotate(${c.rot}deg) scale(${0.8 + op * 0.25})`, zIndex: 35 }}><span style={{ fontFamily: '"Bangers", cursive', fontSize: c.size, color: '#ffd83b', WebkitTextStroke: '8px ' + OL, paintOrder: 'stroke', textShadow: '6px 6px 0 rgba(0,0,0,0.22)' }}>{c.text}</span></div>); });
  return <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 34 }}>{items}</div>;
}

// ── compositor ──────────────────────────────────────────────────────
const BOUNDS = [0, 5, 12, 22, 30];
function Show() {
  const t = useTime();
  let scene = 0; for (let i = 0; i < BOUNDS.length - 1; i++) { if (t >= BOUNDS[i] && t < BOUNDS[i + 1]) { scene = i; break; } }
  if (t >= 30) scene = 3;
  const lt = t - BOUNDS[scene];
  // quick white cut flash at each boundary
  const cutFlash = (scene > 0 && lt < 0.14) ? (1 - lt / 0.14) * 0.9 : 0;
  const startFade = t < 0.4 ? 1 - smoothstep(0, 0.4, t) : 0;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0e1116', overflow: 'hidden' }}>
      {scene === 0 ? <SceneMap lt={lt} /> : null}
      {scene === 1 ? <SceneCar lt={lt} /> : null}
      {scene === 2 ? <SceneDomino lt={lt} /> : null}
      {scene === 3 ? <SceneTrench lt={lt} /> : null}
      <Captions t={t} />
      {cutFlash > 0 ? <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: cutFlash, pointerEvents: 'none', zIndex: 50 }} /> : null}
      {startFade > 0 ? <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: startFade, pointerEvents: 'none', zIndex: 51 }} /> : null}
    </div>
  );
}

function GreatWar() {
  const label = useRef(null);
  return (
    <div ref={label} data-screen-label="Scene 1" style={{ position: 'absolute', inset: 0 }}>
      <StageLite width={1920} height={1080} duration={30}>
        <SceneLabeler targetRef={label} />
        <Show />
      </StageLite>
    </div>
  );
}
function SceneLabeler({ targetRef }) {
  const t = useTime();
  let scene = 0; for (let i = 0; i < BOUNDS.length - 1; i++) { if (t >= BOUNDS[i] && t < BOUNDS[i + 1]) { scene = i; break; } }
  useEffect(() => { if (targetRef.current) targetRef.current.setAttribute('data-screen-label', 'Scene ' + (scene + 1)); }, [scene]);
  return null;
}

if (typeof document !== 'undefined' && !document.getElementById('gw-kf')) {
  const s = document.createElement('style'); s.id = 'gw-kf';
  s.textContent = '@keyframes gwSnow{from{transform:translateY(-30px) translateX(0)}to{transform:translateY(1150px) translateX(40px)}}';
  document.head.appendChild(s);
}

if (typeof window !== 'undefined') window.GreatWar = GreatWar;
if (typeof module !== 'undefined') module.exports = { GreatWar };
