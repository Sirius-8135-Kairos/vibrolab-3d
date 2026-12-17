// Gráficos 2D en canvas: espectro, forma de onda y órbita
const C = {
  bg: '#0f151c', grid: '#1f2a36', axis: '#5d6f80', txt: '#8fa3b5', line: '#05c3dd', fill: 'rgba(79,195,247,0.12)',
  peak: '#ffd180', hover: '#ffffff', ref: '#ff9e6d',
};

export function prep(cv) {
  const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
  const W = Math.max(10, Math.round(r.width * dpr)), H = Math.max(10, Math.round(r.height * dpr));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  ctx.font = '11px Segoe UI, system-ui, sans-serif';
  return { ctx, w: r.width, h: r.height };
}

function niceStep(range, n = 6) {
  const raw = range / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
}
// interpolación parabólica (log) del pico para estimar la frecuencia real entre bins
function interpPeak(amp, k, df) {
  const a = Math.log(amp[k - 1] + 1e-12), b = Math.log(amp[k] + 1e-12), c = Math.log(amp[k + 1] + 1e-12);
  const den = a - 2 * b + c; const d = den !== 0 ? (0.5 * (a - c)) / den : 0;
  return (k + Math.max(-0.5, Math.min(0.5, d))) * df;
}
const fmt = (v, d = 2) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(d));

function frame(ctx, L, T, pw, ph) {
  ctx.fillStyle = C.bg; ctx.fillRect(L, T, pw, ph);
  ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.strokeRect(L + 0.5, T + 0.5, pw, ph);
}

/**
 * o: { amp, df, fmax, f1, xUnit:'Hz'|'CPM'|'ord', unit, markers:[{f,label,color}], hoverX, log }
 */
export function drawSpectrum(cv, o) {
  const { ctx, w, h } = prep(cv);
  const L = 54, R = 12, T = 16, B = 30, pw = w - L - R, ph = h - T - B;
  frame(ctx, L, T, pw, ph);
  const conv = o.xUnit === 'CPM' ? (f) => f * 60 : o.xUnit === 'ord' ? (f) => f / o.f1 : (f) => f;
  const fmin = o.fmin || 0, xmin = conv(fmin), xmax = conv(o.fmax);
  const kmax = Math.min(o.amp.length - 1, Math.floor(o.fmax / o.df));
  const kmin = Math.max(Math.ceil(1.5 / o.df), Math.ceil(fmin / o.df));
  let amax = 0; for (let k = kmin; k <= kmax; k++) if (o.amp[k] > amax) amax = o.amp[k];
  const REF = o.ref && o.ref.amp ? o.ref : null;   // espectro de referencia ("antes") superpuesto
  const refAt = REF ? (f) => { const j = Math.round(f / REF.df); return j >= 0 && j < REF.amp.length ? REF.amp[j] : 0; } : null;
  if (REF) for (let k = kmin; k <= kmax; k++) amax = Math.max(amax, refAt(k * o.df));
  amax = Math.max(amax * 1.18, o.minY || 0.05);
  const X = (f) => L + ((conv(f) - xmin) / (xmax - xmin)) * pw;
  const lmax = Math.log10(amax), lmin = lmax - 3.2;
  const Y = o.log
    ? (a) => T + ph * (1 - (Math.log10(Math.max(a, Math.pow(10, lmin))) - lmin) / (lmax - lmin))
    : (a) => T + ph * (1 - a / amax);

  // rejilla
  ctx.fillStyle = C.txt; ctx.strokeStyle = C.grid; ctx.textAlign = 'center';
  const xs = niceStep(xmax - xmin, Math.max(4, Math.floor(pw / 80)));
  for (let v = Math.ceil(xmin / xs) * xs; v <= xmax + 1e-9; v += xs) {
    const x = L + ((v - xmin) / (xmax - xmin)) * pw;
    ctx.beginPath(); ctx.moveTo(x + 0.5, T); ctx.lineTo(x + 0.5, T + ph); ctx.stroke();
    ctx.fillText(o.xUnit === 'ord' ? fmt(v, 1) : fmt(v, 0), x, T + ph + 13);
  }
  ctx.fillText(o.xUnit === 'CPM' ? 'CPM' : o.xUnit === 'ord' ? 'Órdenes (X)' : 'Frecuencia (Hz)', L + pw / 2, T + ph + 26);
  ctx.textAlign = 'right';
  if (o.log) {
    for (let e = Math.ceil(lmin); e <= Math.floor(lmax); e++) {
      const y = Y(Math.pow(10, e));
      ctx.beginPath(); ctx.moveTo(L, y + 0.5); ctx.lineTo(L + pw, y + 0.5); ctx.stroke();
      ctx.fillText(String(Math.pow(10, e)), L - 4, y + 4);
    }
  } else {
    const ys = niceStep(amax, 5);
    for (let v = 0; v <= amax; v += ys) {
      const y = Y(v);
      ctx.beginPath(); ctx.moveTo(L, y + 0.5); ctx.lineTo(L + pw, y + 0.5); ctx.stroke();
      ctx.fillText(fmt(v), L - 4, y + 4);
    }
  }
  ctx.save(); ctx.translate(12, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center';
  ctx.fillText(o.unit, 0, 0); ctx.restore();

  // marcadores
  ctx.save(); ctx.setLineDash([3, 4]); ctx.textAlign = 'left';
  let lastLabelX = -1e9, row = 0;
  for (const m of (o.markers || []).sort((a, b) => a.f - b.f)) {
    if (m.f <= fmin || m.f > o.fmax) continue;
    const x = X(m.f);
    ctx.strokeStyle = m.color; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.moveTo(x + 0.5, T); ctx.lineTo(x + 0.5, T + ph); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = m.color;
    row = x - lastLabelX < 34 ? (row + 1) % 3 : 0;
    ctx.fillText(m.label, x + 2, T + 10 + row * 11);
    if (row === 0) lastLabelX = x;
  }
  ctx.restore();

  // curva de referencia (debajo de la actual)
  const k0 = Math.floor(fmin / o.df);
  if (REF) {
    ctx.save(); ctx.beginPath();
    for (let k = k0; k <= kmax; k++) { const x = X(k * o.df), y = Y(refAt(k * o.df)); k > k0 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = C.ref; ctx.lineWidth = 1.3; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(L, T + ph);
  for (let k = k0; k <= kmax; k++) ctx.lineTo(X(k * o.df), Y(o.amp[k]));
  ctx.lineTo(X(kmax * o.df), T + ph); ctx.closePath();
  ctx.fillStyle = C.fill; ctx.fill();
  ctx.beginPath();
  for (let k = k0; k <= kmax; k++) { const x = X(k * o.df), y = Y(o.amp[k]); k > k0 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.strokeStyle = C.line; ctx.lineWidth = 1.2; ctx.stroke();

  if (o.stems && kmax < 260) {
    ctx.fillStyle = '#9fdcff';
    for (let k = 1; k <= kmax; k++) { ctx.beginPath(); ctx.arc(X(k * o.df), Y(o.amp[k]), 2.2, 0, Math.PI * 2); ctx.fill(); }
  }
  // etiquetas de picos principales
  const peaks = [];
  for (let k = Math.max(kmin, 2); k < kmax; k++) {
    const a = o.amp[k];
    if (a > o.amp[k - 1] && a >= o.amp[k + 1] && a > 0.12 * (amax / 1.18) && a > (o.minPeak || 0)) peaks.push(k);
  }
  peaks.sort((a, b) => o.amp[b] - o.amp[a]);
  ctx.fillStyle = C.peak; ctx.textAlign = 'center';
  const used = [];
  for (const k of peaks.slice(0, 7)) {
    const x = X(k * o.df), y = Y(o.amp[k]);
    if (used.some((u) => Math.abs(u - x) < 40)) continue;
    used.push(x);
    const fp = interpPeak(o.amp, k, o.df);
    ctx.fillText(o.peakFmt ? o.peakFmt(fp, o.amp[k]) : `${(fp / o.f1).toFixed(2)}X`, x, Math.max(T + 30, y - 4));
  }

  // cursor
  if (o.hoverX != null && o.hoverX > L && o.hoverX < L + pw) {
    let f = xmin + ((o.hoverX - L) / pw) * (xmax - xmin);
    f = o.xUnit === 'CPM' ? f / 60 : o.xUnit === 'ord' ? f * o.f1 : f;
    let k = Math.round(f / o.df), best = k;
    for (let j = k - 3; j <= k + 3; j++) if (j > 0 && j <= kmax && o.amp[j] > o.amp[best]) best = j;
    const fb = best > 0 && best < o.amp.length - 1 ? interpPeak(o.amp, best, o.df) : best * o.df, x = X(fb), y = Y(o.amp[best]);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x + 0.5, T); ctx.lineTo(x + 0.5, T + ph); ctx.stroke();
    ctx.fillStyle = C.hover; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
    const txt = `${fb.toFixed(2)} Hz · ${(fb * 60).toFixed(0)} CPM${o.f1 ? ` · ${(fb / o.f1).toFixed(2)}X` : ''} · ${o.amp[best].toFixed(3)} ${o.unitShort}${REF ? ` (ref. ${refAt(fb).toFixed(3)})` : ''}`;
    ctx.font = '12px Segoe UI, system-ui'; const tw = ctx.measureText(txt).width + 12;
    const bx = Math.min(Math.max(x - tw / 2, L + 2), L + pw - tw - 2);
    ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fillRect(bx, T + ph - 22, tw, 18);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(txt, bx + 6, T + ph - 9);
  }
  if (REF) {
    ctx.font = '11px Segoe UI, system-ui'; ctx.textAlign = 'right';
    const t1 = 'actual', t2 = `referencia${REF.label ? ' · ' + REF.label : ''}`, x2 = L + pw - 6, w2 = ctx.measureText(t2).width, w1 = ctx.measureText(t1).width;
    ctx.fillStyle = 'rgba(10,14,20,.8)'; ctx.fillRect(x2 - w2 - w1 - 64, T + 2, w2 + w1 + 66, 16);
    ctx.fillStyle = C.ref; ctx.fillText(t2, x2, T + 14);
    ctx.save(); ctx.strokeStyle = C.ref; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x2 - w2 - 20, T + 10); ctx.lineTo(x2 - w2 - 4, T + 10); ctx.stroke(); ctx.restore();
    ctx.fillStyle = C.line; ctx.fillText(t1, x2 - w2 - 26, T + 14);
    ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x2 - w2 - w1 - 46, T + 10); ctx.lineTo(x2 - w2 - w1 - 30, T + 10); ctx.stroke();
  }
}

/** o: { y, fs, unit, f1, revs } */
export function drawWave(cv, o) {
  const { ctx, w, h } = prep(cv);
  const L = 50, R = 10, T = 16, B = 30, pw = w - L - R, ph = h - T - B;
  frame(ctx, L, T, pw, ph);
  const n = Math.min(o.y.length, Math.round((o.revs / o.f1) * o.fs));
  const off = o.y.length - n;
  let mx = 0, e = 0;
  for (let i = 0; i < o.y.length; i++) { mx = Math.max(mx, Math.abs(o.y[i])); e += o.y[i] * o.y[i]; }
  const rms = Math.sqrt(e / o.y.length), lim = Math.max(mx * 1.1, 1e-3);
  const X = (i) => L + (i / (n - 1)) * pw, Y = (v) => T + ph / 2 - (v / lim) * (ph / 2);
  const dur = (n / o.fs) * 1000;

  ctx.strokeStyle = C.grid; ctx.fillStyle = C.txt; ctx.textAlign = 'center';
  const xs = niceStep(dur, Math.max(3, Math.floor(pw / 70)));
  for (let v = 0; v <= dur; v += xs) {
    const x = L + (v / dur) * pw;
    ctx.beginPath(); ctx.moveTo(x + 0.5, T); ctx.lineTo(x + 0.5, T + ph); ctx.stroke();
    ctx.fillText(fmt(v, 0), x, T + ph + 13);
  }
  ctx.fillText('Tiempo (ms) · líneas naranjas = 1 revolución', L + pw / 2, T + ph + 26);
  ctx.textAlign = 'right';
  const ys = niceStep(lim, 2);
  for (let v = -Math.floor(lim / ys) * ys; v <= lim; v += ys) {
    const y = Y(v); ctx.beginPath(); ctx.moveTo(L, y + 0.5); ctx.lineTo(L + pw, y + 0.5); ctx.stroke();
    ctx.fillText(fmt(v), L - 4, y + 4);
  }
  // marcas de revolución
  ctx.strokeStyle = 'rgba(255,167,38,.35)';
  const spr = o.fs / o.f1;
  for (let r = 1; r * spr < n; r++) { const x = X(r * spr); ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke(); }
  ctx.beginPath();
  const step = Math.max(1, Math.floor(n / (pw * 2)));
  for (let i = 0; i < n; i += step) {
    // min/max por píxel para no perder impactos
    let a = o.y[off + i], b = a;
    for (let j = 1; j < step && i + j < n; j++) { const v = o.y[off + i + j]; if (v < a) a = v; if (v > b) b = v; }
    const x = X(i);
    i ? ctx.lineTo(x, Y(b)) : ctx.moveTo(x, Y(b)); ctx.lineTo(x, Y(a));
  }
  ctx.strokeStyle = '#81e6a5'; ctx.lineWidth = 1; ctx.stroke();
  ctx.save(); ctx.translate(12, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillStyle = C.txt;
  ctx.fillText(o.unit, 0, 0); ctx.restore();
  return { peak: mx, rms, crest: mx / Math.max(rms, 1e-9) };
}

/** o: { xs, ys, kp } en µm */
export function drawOrbit(cv, o) {
  const { ctx, w, h } = prep(cv);
  const S = Math.min(w - 20, h - 34), cx = w / 2, cy = 10 + S / 2;
  let mx = 1;
  for (let i = 0; i < o.xs.length; i++) mx = Math.max(mx, Math.abs(o.xs[i]), Math.abs(o.ys[i]));
  const lim = niceStep(mx * 1.1, 1) * Math.ceil((mx * 1.1) / niceStep(mx * 1.1, 1));
  const k = S / 2 / lim;
  ctx.fillStyle = C.bg; ctx.fillRect(cx - S / 2, cy - S / 2, S, S);
  ctx.strokeStyle = C.grid;
  ctx.beginPath(); ctx.moveTo(cx - S / 2, cy); ctx.lineTo(cx + S / 2, cy); ctx.moveTo(cx, cy - S / 2); ctx.lineTo(cx, cy + S / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, S / 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = C.axis; ctx.strokeRect(cx - S / 2 + 0.5, cy - S / 2 + 0.5, S, S);
  ctx.beginPath();
  for (let i = 0; i < o.xs.length; i++) {
    const x = cx + o.xs[i] * k, y = cy - o.ys[i] * k;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.strokeStyle = '#ce93d8'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const i of o.kp) { ctx.beginPath(); ctx.arc(cx + o.xs[i] * k, cy - o.ys[i] * k, 3, 0, Math.PI * 2); ctx.fill(); }
  let xmin = 1e9, xmx = -1e9, ymin = 1e9, ymx = -1e9;
  for (let i = 0; i < o.xs.length; i++) { xmin = Math.min(xmin, o.xs[i]); xmx = Math.max(xmx, o.xs[i]); ymin = Math.min(ymin, o.ys[i]); ymx = Math.max(ymx, o.ys[i]); }
  ctx.fillStyle = C.txt; ctx.textAlign = 'left';
  ctx.fillText(`H p-p ${(xmx - xmin).toFixed(0)} µm`, cx - S / 2, cy + S / 2 + 13);
  ctx.fillText(`V p-p ${(ymx - ymin).toFixed(0)} µm`, cx - S / 2, cy + S / 2 + 25);
  ctx.textAlign = 'right';
  ctx.fillText(`±${lim.toFixed(0)} µm`, cx + S / 2, cy + S / 2 + 13);
  ctx.fillText('● keyphasor', cx + S / 2, cy + S / 2 + 25);
}

// =====================================================================
//  Gráfico genérico de curvas XY (tiempo, Bode, decaimiento, etc.)
//  o: { series:[{x, y, color, width, dash, label}], xRange:[a,b], yRange?:[a,b], xLabel, yLabel,
//       logX, logY, markers:[{x,label,color}], points:[{x,y,color,label,r}], hlines:[{y,color,label,dash}],
//       yTicks?:[valores], symmetric?:bool, legend?:bool }
// =====================================================================
export function drawLines(cv, o) {
  const { ctx, w, h } = prep(cv);
  const L = o.left ?? 52, R = 12, T = o.top ?? 14, B = 30, pw = w - L - R, ph = h - T - B;
  frame(ctx, L, T, pw, ph);
  const [x0, x1] = o.xRange;
  let y0, y1;
  if (o.yRange) [y0, y1] = o.yRange;
  else {
    y0 = Infinity; y1 = -Infinity;
    for (const s of o.series) for (let i = 0; i < s.y.length; i++) { const v = s.y[i]; if (Number.isFinite(v)) { if (v < y0) y0 = v; if (v > y1) y1 = v; } }
    if (!Number.isFinite(y0)) { y0 = -1; y1 = 1; }
    if (o.symmetric) { const m = Math.max(Math.abs(y0), Math.abs(y1), o.minSpan || 1e-6) * 1.1; y0 = -m; y1 = m; }
    else { const pad = (y1 - y0) * 0.08 || Math.abs(y1) * 0.1 || 1; y0 -= pad; y1 += pad; if (o.zeroBase) y0 = 0; }
  }
  const lx = (v) => Math.log10(Math.max(v, 1e-12));
  const X = o.logX ? (v) => L + ((lx(v) - lx(x0)) / (lx(x1) - lx(x0))) * pw : (v) => L + ((v - x0) / (x1 - x0)) * pw;
  const Y = o.logY ? (v) => T + ph * (1 - (lx(v) - lx(y0)) / (lx(y1) - lx(y0))) : (v) => T + ph * (1 - (v - y0) / (y1 - y0));

  ctx.strokeStyle = C.grid; ctx.fillStyle = C.txt; ctx.textAlign = 'center';
  const xt = [];
  if (o.logX) {
    for (let e = Math.floor(lx(x0)); e <= Math.ceil(lx(x1)); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e); if (v >= x0 && v <= x1) xt.push(v); }
  } else { const st = niceStep(x1 - x0, Math.max(3, Math.floor(pw / 75))); for (let v = Math.ceil(x0 / st) * st; v <= x1 + 1e-9; v += st) xt.push(v); }
  for (const v of xt) {
    const x = X(v); ctx.beginPath(); ctx.moveTo(x + 0.5, T); ctx.lineTo(x + 0.5, T + ph); ctx.stroke();
    ctx.fillText(o.xFmt ? o.xFmt(v) : fmt(v, 1), x, T + ph + 13);
  }
  if (o.xLabel) ctx.fillText(o.xLabel, L + pw / 2, T + ph + 26);
  ctx.textAlign = 'right';
  let yt = o.yTicks;
  if (!yt) {
    yt = [];
    if (o.logY) { for (let e = Math.floor(lx(y0)); e <= Math.ceil(lx(y1)); e++) { const v = Math.pow(10, e); if (v >= y0 && v <= y1) yt.push(v); } }
    else { const st = niceStep(y1 - y0, Math.max(2, Math.floor(ph / 32))); for (let v = Math.ceil(y0 / st) * st; v <= y1 + 1e-9; v += st) yt.push(Math.abs(v) < st * 1e-6 ? 0 : v); }
  }
  for (const v of yt) {
    const y = Y(v); ctx.beginPath(); ctx.moveTo(L, y + 0.5); ctx.lineTo(L + pw, y + 0.5); ctx.stroke();
    ctx.fillText(o.yFmt ? o.yFmt(v) : fmt(v), L - 4, y + 4);
  }
  if (o.yLabel) { ctx.save(); ctx.translate(12, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(o.yLabel, 0, 0); ctx.restore(); }

  ctx.save(); ctx.beginPath(); ctx.rect(L, T, pw, ph); ctx.clip();
  for (const hl of o.hlines || []) {
    const y = Y(hl.y); ctx.setLineDash(hl.dash || [4, 4]); ctx.strokeStyle = hl.color; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
    ctx.setLineDash([]); if (hl.label) { ctx.fillStyle = hl.color; ctx.textAlign = 'left'; ctx.fillText(hl.label, L + 4, y - 3); }
  }
  for (const m of o.markers || []) {
    if (m.x < x0 || m.x > x1) continue;
    const x = X(m.x); ctx.setLineDash([3, 4]); ctx.strokeStyle = m.color; ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = m.color; ctx.textAlign = 'left'; ctx.fillText(m.label, x + 3, T + 11);
  }
  for (const s of o.series) {
    ctx.beginPath(); let started = false;
    for (let i = 0; i < s.y.length; i++) {
      const xv = s.x[i], yv = s.y[i];
      if (!Number.isFinite(yv) || (o.logX && xv <= 0)) { started = false; continue; }
      const x = X(xv), y = Y(yv);
      started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true;
    }
    ctx.setLineDash(s.dash || []); ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 1.5; ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  for (const p of o.points || []) {
    const x = X(p.x), y = Y(p.y);
    if (x < L - 2 || x > L + pw + 2) continue;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x, Math.min(Math.max(y, T), T + ph), p.r || 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke();
    if (p.label) { ctx.fillStyle = '#fff'; ctx.textAlign = x > L + pw * 0.7 ? 'right' : 'left'; ctx.fillText(p.label, x + (x > L + pw * 0.7 ? -9 : 9), Math.min(Math.max(y, T + 10), T + ph) - 6); }
  }
  if (o.legend !== false) {
    let lx0 = L + 8; ctx.textAlign = 'left';
    for (const s of o.series) {
      if (!s.label) continue;
      ctx.fillStyle = s.color; ctx.fillRect(lx0, T + 6, 14, 3);
      ctx.fillStyle = C.txt; ctx.fillText(s.label, lx0 + 18, T + 11);
      lx0 += ctx.measureText(s.label).width + 34;
    }
  }
  return { X, Y, L, T, pw, ph };
}

// =====================================================================
//  Diagrama polar (balanceo): 0° arriba, ángulos en sentido horario
//  o: { max, unit, vectors:[{amp, deg, color, label, from?:{amp,deg}, dash, width}], ticks:12 }
// =====================================================================
export function drawPolar(cv, o) {
  const { ctx, w, h } = prep(cv);
  const R = Math.min(w, h) / 2 - 26, cx = w / 2, cy = h / 2 + 2;
  const P = (amp, deg) => { const a = (deg * Math.PI) / 180, r = (amp / o.max) * R; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
  ctx.fillStyle = C.bg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.grid; ctx.fillStyle = C.txt; ctx.textAlign = 'center';
  for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, (R * k) / 4, 0, Math.PI * 2); ctx.stroke(); }
  const n = o.ticks || 12;
  for (let i = 0; i < n; i++) {
    const d = (360 / n) * i, [x, y] = P(o.max, d), [xl, yl] = P(o.max * 1.12, d);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillText(d + '°', xl, yl + 4);
  }
  ctx.textAlign = 'left'; ctx.fillText(`${fmt(o.max)} ${o.unit || ''}`, cx + 4, cy - R + 12);
  for (const rg of o.rings || []) {
    const rr = (rg.r / o.max) * R;
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = rg.color; ctx.fillStyle = rg.color + '22';
    ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    if (rg.label) { ctx.fillStyle = rg.color; ctx.fillText(rg.label, cx + rr * 0.72 + 3, cy + rr * 0.72 + 10); }
  }
  for (const v of o.vectors) {
    const [x0, y0] = v.from ? P(v.from.amp, v.from.deg) : [cx, cy];
    const fromXY = v.from ? [x0, y0] : [cx, cy];
    // punta = origen + vector
    const a = (v.deg * Math.PI) / 180, r = (v.amp / o.max) * R;
    const x1 = fromXY[0] + r * Math.sin(a), y1 = fromXY[1] - r * Math.cos(a);
    ctx.strokeStyle = v.color; ctx.fillStyle = v.color; ctx.lineWidth = v.width || 2; ctx.setLineDash(v.dash || []);
    ctx.beginPath(); ctx.moveTo(fromXY[0], fromXY[1]); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
    const ang = Math.atan2(y1 - fromXY[1], x1 - fromXY[0]);
    if (r > 6) {
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 9 * Math.cos(ang - 0.4), y1 - 9 * Math.sin(ang - 0.4));
      ctx.lineTo(x1 - 9 * Math.cos(ang + 0.4), y1 - 9 * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill();
    }
    if (v.label) { ctx.font = 'bold 11px Segoe UI, system-ui'; ctx.fillText(v.label, x1 + 6, y1 - 4); ctx.font = '11px Segoe UI, system-ui, sans-serif'; }
  }
  ctx.lineWidth = 1;
}
