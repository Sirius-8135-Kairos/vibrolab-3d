import * as M from './model.js';
import { TwoDofScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines, prep } from '../../core/charts.js';
import { envelope } from '../../core/fft.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { m: 10, kx: 1500, ky: 3000, kxy: 0, z: 0.04, mode: 'unb', fTarget: 1, gain: 1.5 };
const sim = new M.Plane2DOF();
const view = new TwoDofScene($('viewport'));
const QTY = {
  disp: { name: 'Desplazamiento', unit: 'mm', k: 1000 },
  vel: { name: 'Velocidad', unit: 'mm/s', k: 1000 },
  acc: { name: 'Aceleración', unit: 'm/s²', k: 1 },
};
let hist = [], lastChange = 0, ready = false;
const TWIN = 8;   // ventana de tiempo mostrada [s] (varios periodos de batido)
const hits = { h: 0, v: 0 };
const cH = '#05c3dd', cV = '#81e6a5';

// ------------------------------------------------------------------ controles
function bind(id, key, fmt) {
  const el = $(id), out = $(id + 'Out');
  const u = () => { p[key] = +el.value; out.textContent = fmt(p[key]); lastChange = sim.t; if (ready) refreshStatic(); };
  el.addEventListener('input', u); u();
}
bind('m', 'm', (v) => `${v.toFixed(1)} kg`);
bind('kx', 'kx', (v) => `${v.toFixed(0)} N/m`);
bind('ky', 'ky', (v) => `${v.toFixed(0)} N/m`);
bind('kxy', 'kxy', (v) => `${v.toFixed(0)} N/m`);
bind('z', 'z', (v) => v.toFixed(3));
bind('f', 'fTarget', (v) => `${v.toFixed(2)} Hz · ${(v * 60).toFixed(0)} RPM`);
bind('gain', 'gain', (v) => `×${v.toFixed(1)}`);
const setF = (v) => { $('f').value = v.toFixed(2); $('f').dispatchEvent(new Event('input')); };
const setRange = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input')); };
$('btnF1').onclick = () => setF(M.modes(p)[0].f);
$('btnF2').onclick = () => setF(M.modes(p)[1].f);
$('btnMid').onclick = () => { const [a, b] = M.modes(p); setF(Math.sqrt(a.f * b.f)); };
$('hitH').onclick = () => { sim.vx += 0.25; hits.h++; view.clearTrail(); };
$('hitV').onclick = () => { sim.vy += 0.25; hits.v++; view.clearTrail(); };
$('btnCalm').onclick = () => { sim.x = sim.y = sim.vx = sim.vy = 0; hist = []; view.clearTrail(); };
document.querySelectorAll('#modeSeg button').forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
function setMode(m) {
  p.mode = m; lastChange = sim.t;
  document.querySelectorAll('#modeSeg button').forEach((x) => x.classList.toggle('on', x.dataset.m === m));
  $('modeNote').innerHTML = {
    unb: `Masa excéntrica que gira <b>antihoraria</b>: fuerza rotatoria F = m<sub>e</sub>·e·ω² (m<sub>e</sub>·e = ${M.ME * 1000} kg·mm) en H y V a la vez, desfasadas 90°.`,
    h: `Shaker horizontal de ${M.F0} N: la fuerza actúa solo en H.`,
    v: `Shaker vertical de ${M.F0} N: la fuerza actúa solo en V.`,
    none: 'Sin excitación: usa los golpes para ver la vibración libre.',
  }[m];
  if (ready) refreshStatic();
}
setMode('unb');
['qty', 'env'].forEach((id) => ($(id).onchange = () => { refreshStatic(); }));

// ------------------------------------------------------------------ cálculos estacionarios
const deg = (r) => (r * 180) / Math.PI;
const wrap = (d) => { let x = ((d + 180) % 360 + 360) % 360 - 180; if (x === -180) x = 180; return x; };
const qty = () => $('qty').value;
function cur() {
  const f = sim.w / (2 * Math.PI), s = M.steady(p, Math.max(f, 1e-3));
  return { f, ...s };
}
function refreshStatic() {
  const [m1, m2] = M.modes(p);
  const dirTxt = (a) => (Math.abs(a) < 3 ? 'H' : Math.abs(Math.abs(a) - 90) < 3 ? 'V' : `${a.toFixed(0)}°`);
  $('tM1').innerHTML = `${m1.f.toFixed(2)} <small>Hz · dir. ${dirTxt(m1.ang)}</small>`;
  $('tM2').innerHTML = `${m2.f.toFixed(2)} <small>Hz · dir. ${dirTxt(m2.ang)}</small>`;
  drawBode();
}
function updateTable() {
  const c = cur(), on = p.mode !== 'none' && sim.w > 0.05;
  const rows = ['disp', 'vel', 'acc'].map((q) => {
    const Q = QTY[q], X = M.derived(c.X, c.w, q), Y = M.derived(c.Y, c.w, q);
    const cell = (z) => `${(M.cabs(z) * Q.k).toFixed(q === 'acc' ? 3 : 2)} <small>${Q.unit}</small> ∠${wrap(deg(M.carg(z))).toFixed(0)}°`;
    return `<tr class="${q === qty() ? 'sel' : ''}"><td>${Q.name}</td><td class="h">${on ? cell(X) : '—'}</td><td class="v">${on ? cell(Y) : '—'}</td></tr>`;
  });
  $('qtyTable').innerHTML = '<tr><th></th><th>H (amplitud ∠fase)</th><th>V (amplitud ∠fase)</th></tr>' + rows.join('');
  if (on) {
    const d = wrap(deg(M.carg(c.Y) - M.carg(c.X))), pr = M.precession(c.X, c.Y), e = M.ellipse(c.X, c.Y);
    $('tDphi').innerHTML = `${d.toFixed(0)}<small>° ${d < -5 && d > -175 ? '(V atrasada)' : d > 5 && d < 175 ? '(V adelantada)' : '(en línea)'}</small>`;
    $('tPrec').innerHTML = `<span style="color:${pr === 'inversa' ? '#ff8a65' : '#81e6a5'}">${pr === 'directa' ? '↺ directa' : pr === 'inversa' ? '↻ inversa' : '— lineal'}</span>`;
    $('tEll').innerHTML = `${(e.a * 1000).toFixed(2)} × ${(e.b * 1000).toFixed(2)} <small>mm (semiejes) · eje mayor a ${(((e.ang % 180) + 180) % 180).toFixed(0)}°</small>`;
  } else { $('tDphi').textContent = '—'; $('tPrec').textContent = '—'; $('tEll').textContent = '—'; }
}

// ------------------------------------------------------------------ gráficos
function series(q) {
  const ts = [], h = [], v = [], Q = QTY[q], T = TWIN;
  for (const r of hist) { if (sim.t - r[0] > T) continue; ts.push(r[0] - sim.t); h.push(r[q === 'disp' ? 1 : q === 'vel' ? 3 : 5] * Q.k); v.push(r[q === 'disp' ? 2 : q === 'vel' ? 4 : 6] * Q.k); }
  return { ts, h, v };
}
/** envolvente: re-muestrea los últimos 8 s a 128 Hz (1024 puntos) y aplica Hilbert */
function envOf(ts, y) {
  if (ts.length < 20) return null;
  const n = 1024, fs = 128, out = new Float64Array(n), t0 = -n / fs;   // 8 s
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = t0 + i / fs; while (j < ts.length - 2 && ts[j + 1] < t) j++;
    const a = ts[j], b = ts[j + 1] ?? a; out[i] = t <= a ? y[j] : t >= b ? y[j + 1] ?? y[j] : y[j] + ((y[j + 1] - y[j]) * (t - a)) / (b - a);
  }
  const e = envelope(out, fs, 0.15, 40);
  return { t: Array.from({ length: n }, (_, i) => t0 + i / fs), e: Array.from(e) };
}
function drawTime() {
  const q = qty(), { ts, h, v } = series(q), Q = QTY[q];
  const s = [{ x: ts, y: h, color: cH, label: `H [${Q.unit}]`, width: 1.6 }, { x: ts, y: v, color: cV, label: `V [${Q.unit}]`, width: 1.6 }];
  if ($('env').checked) {
    const eh = envOf(ts, h), ev = envOf(ts, v);
    if (eh) s.push({ x: eh.t.slice(16, -16), y: eh.e.slice(16, -16), color: cH, label: 'envolvente H', dash: [5, 4], width: 2.2 });
    if (ev) s.push({ x: ev.t.slice(16, -16), y: ev.e.slice(16, -16), color: cV, label: 'envolvente V', dash: [5, 4], width: 2.2 });
  }
  drawLines($('cvTime'), { series: s, xRange: [-TWIN, 0], symmetric: true, minSpan: q === 'acc' ? 0.05 : 0.5, xLabel: 'Tiempo (s)', yLabel: Q.unit });
}
function drawOrbitChart() {
  const q = qty(), { ctx, w, h } = prep($('cvOrb')), Q = QTY[q], { ts, h: xs, v: ys } = series(q);
  const n = ts.length, T = sim.w > 0.3 ? Math.min(4, 2.5 * (2 * Math.PI) / sim.w) : 2.5;
  const S = Math.min(w - 16, h - 40), cx = w / 2, cy = 8 + S / 2;
  let mx = q === 'acc' ? 0.05 : 0.5;
  for (let i = 0; i < n; i++) if (-ts[i] <= T) mx = Math.max(mx, Math.abs(xs[i]), Math.abs(ys[i]));
  const k = (S / 2 / mx) * 0.9;
  ctx.fillStyle = '#0f151c'; ctx.fillRect(cx - S / 2, cy - S / 2, S, S);
  ctx.strokeStyle = '#1f2a36'; ctx.beginPath(); ctx.moveTo(cx - S / 2, cy); ctx.lineTo(cx + S / 2, cy); ctx.moveTo(cx, cy - S / 2); ctx.lineTo(cx, cy + S / 2); ctx.stroke();
  ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 1.6; ctx.beginPath(); let st = false;
  for (let i = 0; i < n; i++) { if (-ts[i] > T) continue; const x = cx + xs[i] * k, y = cy - ys[i] * k; st ? ctx.lineTo(x, y) : ctx.moveTo(x, y); st = true; }
  ctx.stroke(); ctx.lineWidth = 1;
  if (n > 2) { // punto actual y dirección de giro
    const x = cx + xs[n - 1] * k, y = cy - ys[n - 1] * k, xp = cx + xs[n - 3] * k, yp = cy - ys[n - 3] * k, a = Math.atan2(y - yp, x - xp);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 8 * Math.cos(a), y + 8 * Math.sin(a)); ctx.lineTo(x + 7 * Math.cos(a + 2.5), y + 7 * Math.sin(a + 2.5)); ctx.lineTo(x + 7 * Math.cos(a - 2.5), y + 7 * Math.sin(a - 2.5)); ctx.fill();
  }
  ctx.fillStyle = '#8fa3b5'; ctx.textAlign = 'left'; ctx.font = '11px Segoe UI, system-ui';
  ctx.fillText(`H →  ·  V ↑  · ±${mx.toFixed(q === 'acc' ? 2 : 1)} ${Q.unit}`, cx - S / 2, cy + S / 2 + 14);
  $('orbTitle').textContent = `Órbita (${Q.name.toLowerCase()})`;
}
function drawBode() {
  const q = qty(), Q = QTY[q], fx = [], aH = [], aV = [], dp = [], N = 300, [m1, m2] = M.modes(p);
  const pp = p.mode === 'none' ? { ...p, mode: 'h' } : p;   // sin excitación: se muestra la FRF para una fuerza en H
  for (let i = 1; i <= N; i++) {
    const f = (i / N) * 5, s = M.steady(pp, f), X = M.derived(s.X, s.w, q), Y = M.derived(s.Y, s.w, q);
    fx.push(f); aH.push(M.cabs(X) * Q.k); aV.push(M.cabs(Y) * Q.k);
    dp.push(wrap(deg(M.carg(s.Y) - M.carg(s.X))));
  }
  const fNow = sim.w / (2 * Math.PI), on = p.mode !== 'none' && sim.w > 0.05, c = cur();
  const mk = [{ x: m1.f, label: 'fn1', color: '#ffd54f' }, { x: m2.f, label: 'fn2', color: '#ffb74d' }];
  const ymax = Math.max(...aH, ...aV) * 1.1 || 1;
  drawLines($('cvBodeA'), {
    series: [{ x: fx, y: aH, color: cH, label: `H ${Q.unit}`, width: 1.8 }, { x: fx, y: aV, color: cV, label: `V ${Q.unit}`, width: 1.8 }], xRange: [0, 5], yRange: [0, Math.min(ymax, 1e6)],
    yLabel: Q.unit, markers: mk, top: 8, points: on ? [{ x: fNow, y: M.cabs(M.derived(c.X, c.w, q)) * Q.k, color: cH, r: 4 }, { x: fNow, y: M.cabs(M.derived(c.Y, c.w, q)) * Q.k, color: cV, r: 4 }] : [],
  });
  drawLines($('cvBodeP'), {
    series: [{ x: fx, y: dp, color: '#ce93d8', label: 'desfase V − H [°]', width: 1.8 }], xRange: [0, 5], yRange: [-180, 180], yTicks: [-180, -90, 0, 90, 180],
    hlines: [{ y: -90, color: '#81e6a5', label: 'circular directa' }, { y: 90, color: '#ff8a65', label: 'circular inversa' }], xLabel: 'Frecuencia (Hz)', yLabel: '°', markers: mk, top: 6,
    points: on ? [{ x: fNow, y: wrap(deg(M.carg(c.Y) - M.carg(c.X))), color: '#fff', r: 4 }] : [],
  });
  $('bodeNote').textContent = `${Q.name} · ${p.mode === 'unb' ? 'desbalance' : p.mode === 'h' ? 'fuerza en H' : p.mode === 'v' ? 'fuerza en V' : 'FRF de referencia: fuerza de 4 N en H'}`;
}

// ------------------------------------------------------------------ bucle
let last = performance.now(), tChart = 0, tSlow = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  sim.step(p, p.mode === 'none' ? 0 : 2 * Math.PI * p.fTarget, dt);
  hist.push([sim.t, sim.x, sim.y, sim.vx, sim.vy, sim.ax, sim.ay]);
  while (hist.length && sim.t - hist[0][0] > TWIN + 1) hist.shift();
  const F = sim.forceNow(p), Fref = p.mode === 'unb' ? M.ME * (2 * Math.PI * 3) ** 2 : M.F0;
  view.update({ x: sim.x * 20 * p.gain, y: sim.y * 20 * p.gain, theta: sim.th, mode: p.mode, F: [F[0] / Fref, F[1] / Fref], coupling: Math.abs(p.kxy) > 1, trail: $('trail').checked });
  if (now - tChart > 60) { drawTime(); drawOrbitChart(); tChart = now; }
  if (now - tSlow > 250) {
    updateTable(); drawBode(); tSlow = now;
    $('vpInfo').textContent = `f = ${(sim.w / (2 * Math.PI)).toFixed(2)} Hz · H ${(sim.x * 1000).toFixed(1)} mm · V ${(sim.y * 1000).toFixed(1)} mm`;
    const [m1, m2] = M.modes(p); $('hdrInfo').textContent = `fn1 = ${m1.f.toFixed(2)} Hz · fn2 = ${m2.f.toFixed(2)} Hz`;
  }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const settleTime = () => Math.min(6, 2.5 / (p.z * 2 * Math.PI * M.modes(p)[0].f));
let waitInfo = null;
function settledNow() {
  if (p.mode === 'none') return false;
  const ramp = Math.abs(sim.w - 2 * Math.PI * p.fTarget) >= 0.01, remaining = settleTime() - (sim.t - lastChange);
  waitInfo = { at: performance.now(), ramp, remaining };
  return !ramp && remaining <= 0;
}
const app = {
  p, sim, hits, qty, modes: () => M.modes(p),
  f: () => sim.w / (2 * Math.PI),
  settled: settledNow,
  stepStatus: () => {
    if (!waitInfo || performance.now() - waitInfo.at > 700) return null;
    if (waitInfo.ramp) return '⏳ El excitador está cambiando de velocidad…';
    if (waitInfo.remaining > 0) return `⏳ Esperando a que la respuesta se estabilice: ${waitInfo.remaining.toFixed(1)} s (no muevas los controles).`;
    return null;
  },
  prec: () => { const c = cur(); return M.precession(c.X, c.Y); },
  dphi: () => { const c = cur(); return wrap(deg(M.carg(c.Y) - M.carg(c.X))); },
  amp: (dir, q = 'disp') => { const c = cur(); return M.cabs(M.derived(dir === 'h' ? c.X : c.Y, c.w, q)) * QTY[q].k; },
  envOn: () => $('env').checked,
  startLesson(L) {
    const s = { m: 10, kx: 1500, ky: 3000, kxy: 0, z: 0.04, mode: 'unb', f: 1, qty: 'disp', ...(L.setup || {}) };
    for (const k of ['m', 'kx', 'ky', 'kxy', 'z']) setRange(k, s[k]);
    setMode(s.mode); setF(s.f); $('qty').value = s.qty; $('env').checked = false;
    sim.reset(); hist = []; hits.h = hits.v = 0; view.clearTrail(); refreshStatic();
  },
};
const guide = new Guide(app, LESSONS, { scene: 'dosgdl', container: $('viewport'), title: 'Lecciones · sistema de 2 GDL', intro: 'Dos direcciones de vibración: frecuencias naturales, órbitas, fase entre H y V, desplazamiento/velocidad/aceleración y envolvente.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('dosgdl');
ready = true; refreshStatic();
requestAnimationFrame(loop);
guide.autoStart();
