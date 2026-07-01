// video-export.js — renders a DOM animation stage to a downloadable video.
// Frame-accurate: steps the timeline, rasterizes each frame with html-to-image,
// and pushes it into a MediaRecorder canvas stream via requestFrame().
(function () {
  let libPromise = null;
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  }
  function ensureLib() {
    if (window.htmlToImage) return Promise.resolve();
    if (!libPromise) libPromise = loadScript('https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js');
    return libPromise.then(() => { if (!window.htmlToImage) throw new Error('html-to-image unavailable'); });
  }
  function pickMime() {
    const opts = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    if (!window.MediaRecorder) return '';
    for (const m of opts) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {} }
    return '';
  }
  const raf = () => new Promise(r => requestAnimationFrame(() => r()));

  // opts: { element, duration, fps, width, height, seek(t), onProgress(p), filename }
  window.exportStageVideo = async function (opts) {
    const { element, duration, fps = 30, width = 1920, height = 1080, seek, onProgress, filename = 'video' } = opts;
    if (!element) throw new Error('No stage element');
    await ensureLib();
    const H = window.htmlToImage;

    // pre-embed fonts once (huge speed + fidelity win vs per-frame refetch)
    let fontEmbedCSS = '';
    try { fontEmbedCSS = await H.getFontEmbedCSS(element); } catch (e) { console.warn('font embed skipped', e); }

    const mime = pickMime();
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0e1116'; ctx.fillRect(0, 0, width, height);

    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const rec = new MediaRecorder(stream, Object.assign({ videoBitsPerSecond: 16000000 }, mime ? { mimeType: mime } : {}));
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise(res => { rec.onstop = res; });
    rec.start();

    const renderOpts = { width, height, pixelRatio: 1, backgroundColor: '#0e1116', cacheBust: false, fontEmbedCSS, style: { transform: 'none', left: '0px', top: '0px', margin: '0' } };
    const total = Math.round(duration * fps);
    try {
      for (let i = 0; i <= total; i++) {
        const t = Math.min(duration, i / fps);
        seek(t);
        await raf(); await raf(); // let React commit + browser paint
        let frame = null;
        try { frame = await H.toCanvas(element, renderOpts); } catch (err) { console.warn('frame ' + i + ' failed', err); }
        if (frame) { ctx.clearRect(0, 0, width, height); ctx.fillStyle = '#0e1116'; ctx.fillRect(0, 0, width, height); ctx.drawImage(frame, 0, 0, width, height); }
        track.requestFrame();
        if (onProgress) onProgress((i + 1) / (total + 1));
        await new Promise(r => setTimeout(r, 0));
      }
    } finally {
      await new Promise(r => setTimeout(r, 250));
      rec.stop();
      await stopped;
    }

    const ext = mime.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime || 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename + '.' + ext;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
    return { ext, size: blob.size };
  };
})();
