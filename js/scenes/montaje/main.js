import * as M from './model.js';
import { MountScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { mount: 'stud', point: 'brgH', dirty: false, hidden: false };
const view = new MountScene($('viewport'));
let acq = null, dirty = true, lastFr = M.MOUNTS.stud.fr;
const changed = () => (dirty = true);

// ------------------------------------------------------------------ UI
$('mountList').innerHTML = Object.entries(M.MOUNTS).map(([k, m]) => `<button class="btn" data-m="${k}">${m.name}</button>`).join('');
$('pointList').innerHTML = Object.entries(M.POINTS).map(([k, P]) => `<button class="btn" data-p="${k}"><b>${P.short}</b> · ${P.name}</button>`).join('');
$('mountList').querySelectorAll('button').forEach((b) => (b.onclick = () => setMount(b.dataset.m)));
$('pointList').querySelectorAll('button').forEach((b) => (b.onclick = () => setPoint(b.dataset.p)));
view.onPoint = (k) => setPoint(k);
$('dirty').onchange = (e) => { p.dirty = e.target.checked; changed(); };
['fmax', 'showTrue', 'logY'].forEach((id) => ($(id).onchange = draw));
function setMount(k) {
  p.mount = k;
  $('mountList').querySelectorAll('button').forEach((b) => { b.classList.toggle('on', !p.hidden && b.dataset.m === k); b.disabled = p.hidden; });
  $('mountNote').textContent = p.hidden ? 'Método oculto: dedúcelo a partir de las gráficas.' : M.MOUNTS[k].note;
  changed();
}
function setPoint(k) { p.point = k; $('pointList').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.p === k)); changed(); }

// ------------------------------------------------------------------ cálculo
const df = M.FS / M.N;
const at = (spec, f) => { const k = Math.round(f / df); let m = 0; for (let j = k - 2; j <= k + 2; j++) m = Math.max(m, spec[j] || 0); return m; };
function compare() {
  if (!acq) return [];
  const T = acq.truthSpec, S = acq.measSpec, st = M.stats(acq.truth), sm = M.stats(acq.meas);
  return [
    ['1X (29.7 Hz)', at(T, M.F1), at(S, M.F1), 'g'],
    ['Banda 3.5–5.5 kHz (rodamiento)', M.bandRms(T, 3500, 5500), M.bandRms(S, 3500, 5500), 'g'],
    ['Banda 7.5–10.5 kHz (rodamiento)', M.bandRms(T, 7500, 10500), M.bandRms(S, 7500, 10500), 'g'],
    ['Global 10 Hz–20 kHz', st.rms, sm.rms, 'g RMS'],
    ['Factor de cresta', st.cf, sm.cf, ''],
  ];
}
const errPct = (r, m) => ((m - r) / r) * 100;
function compute() {
  acq = M.acquire(p, performance.now() / 1000); lastFr = acq.fr;
  const fr = acq.fr, use = fr / 3;
  $('tFr').innerHTML = p.hidden ? '?' : `${fr >= 1000 ? (fr / 1000).toFixed(1) + ' <small>kHz</small>' : fr.toFixed(0) + ' <small>Hz</small>'}`;
  $('tUse').innerHTML = p.hidden ? '?' : `0 – ${use >= 1000 ? (use / 1000).toFixed(1) + ' <small>kHz</small>' : use.toFixed(0) + ' <small>Hz</small>'}`;
  $('cmpTable').innerHTML = '<tr><th></th><th>Real</th><th>Medido</th><th>Error</th></tr>' + compare().map(([n, r, m, u]) => {
    const e = errPct(r, m), col = Math.abs(e) < 15 ? '#81e6a5' : Math.abs(e) < 40 ? '#ffd54f' : '#ff8a65';
    return `<tr><td>${n}</td><td>${r.toFixed(u ? 3 : 2)}</td><td>${m.toFixed(u ? 3 : 2)}</td><td class="err" style="color:${col}">${e >= 0 ? '+' : ''}${e.toFixed(0)} %</td></tr>`;
  }).join('');
  $('hdrInfo').textContent = `${p.hidden ? 'Montaje oculto' : M.MOUNTS[p.mount].short} · ${M.POINTS[p.point].name}`;
  $('vpInfo').textContent = `Sensor en ${M.POINTS[p.point].short}`;
  draw();
}

// ------------------------------------------------------------------ gráficos
function decim(spec, fmax, n = 1400) {
  const kmax = Math.min(spec.length - 1, Math.floor(fmax / df)), step = Math.max(1, Math.floor(kmax / n)), xs = [], ys = [];
  for (let k = 1; k <= kmax; k += step) { let m = 0; for (let j = k; j < k + step && j <= kmax; j++) m = Math.max(m, spec[j]); xs.push(k * df); ys.push(Math.max(m, 1e-5)); }
  return { xs, ys };
}
function draw() {
  if (!acq) return;
  const fmax = +$('fmax').value, log = $('logY').checked, fr = acq.fr;
  // respuesta del montaje y del camino
  const fx = [], hm = [], hp = [], ht = [], m = M.MOUNTS[p.mount], P = M.POINTS[p.point];
  for (let i = 0; i <= 260; i++) {
    const f = 10 * Math.pow(2500, i / 260), a = M.mountH(m, f, fr), b = M.pathH(P, f);
    const am = Math.hypot(a.re, a.im), bm = Math.hypot(b.re, b.im);
    fx.push(f); hm.push(am); hp.push(bm); ht.push(am * bm);
  }
  const series = p.hidden ? [] : [{ x: fx, y: ht, color: '#4fc3f7', label: 'total (sensor)', width: 2.2 }];
  if (!p.hidden) series.push({ x: fx, y: hm, color: '#ce93d8', label: 'montaje', dash: [5, 4], width: 1.4 });
  if (P.path && !p.hidden) series.push({ x: fx, y: hp, color: '#ffb74d', label: 'camino de transmisión', dash: [3, 3], width: 1.4 });
  drawLines($('cvMount'), { series, xRange: [10, 25000], logX: true, logY: true, yRange: [0.02, 30], hlines: [{ y: 1, color: '#81e6a5', label: 'fiel (×1)' }],
    markers: p.hidden ? [] : [{ x: fr, label: 'fr', color: '#ffd54f' }, { x: fr / 3, label: 'fr/3', color: '#81e6a5' }], xLabel: p.hidden ? 'Oculto en el desafío: deduce el montaje del espectro' : 'Frecuencia (Hz)', yLabel: '|H|',
    xFmt: (v) => (v >= 1000 ? `${v / 1000}k` : `${v}`), yFmt: (v) => (v < 1 ? v.toFixed(2) : v.toFixed(0)), legend: true });
  // espectro
  const sm = decim(acq.measSpec, fmax), st = decim(acq.truthSpec, fmax), ss = [];
  if ($('showTrue').checked) ss.push({ x: st.xs, y: st.ys, color: '#5d6f80', label: 'real (1H, perno ideal)', width: 1 });
  ss.push({ x: sm.xs, y: sm.ys, color: '#4fc3f7', label: 'medido', width: 1.3 });
  const mk = [{ x: 4500, label: '≈4.5 kHz', color: '#81e6a5' }, { x: 9000, label: '≈9 kHz', color: '#81e6a5' }];
  if (fmax <= 1000) mk.splice(0, 2, { x: M.F1, label: '1X', color: '#90a4ae' }, { x: M.BPFO, label: 'BPFO', color: '#ff8a65' });
  if (!p.hidden && fr < fmax) mk.push({ x: fr, label: 'fr montaje', color: '#ffd54f' });
  drawLines($('cvSpec'), { series: ss, xRange: [0, fmax], logY: log, yRange: log ? [1e-4, 1] : undefined, zeroBase: !log, markers: mk, xLabel: 'Frecuencia (Hz)', yLabel: 'g RMS',
    xFmt: (v) => (v >= 1000 ? `${v / 1000}k` : `${v}`), yFmt: (v) => (v < 0.01 ? v.toExponential(0) : v.toFixed(2)), legend: true });
  // forma de onda: 40 ms
  const n = Math.round(0.04 * M.FS), ts = Array.from({ length: n }, (_, i) => (i / M.FS) * 1000), ws = [];
  if ($('showTrue').checked) ws.push({ x: ts, y: Array.from(acq.truth.subarray(0, n)), color: '#5d6f80', label: 'real', width: 1 });
  ws.push({ x: ts, y: Array.from(acq.meas.subarray(0, n)), color: '#81e6a5', label: 'medido', width: 1.2 });
  drawLines($('cvWave'), { series: ws, xRange: [0, ts[n - 1]], symmetric: true, xLabel: 'Tiempo (ms)', yLabel: 'g', legend: true });
}

// ------------------------------------------------------------------ bucle
let lastCalc = 0;
function loop(now) {
  view.update({ point: p.point, mount: p.mount, hidden: p.hidden, t: now / 1000, labels: Object.fromEntries(Object.entries(M.POINTS).map(([k, P]) => [k, P.short])) });
  if (dirty || now - lastCalc > 1200) { compute(); lastCalc = now; dirty = false; }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  p, fr: () => lastFr, meas: (i) => compare()[i]?.[2] ?? 0,
  err: (i) => { const c = compare()[i]; return c ? errPct(c[1], c[2]) : 0; },
  fmax: () => +$('fmax').value,
  startLesson(L) {
    const s = { mount: 'stud', point: 'brgH', dirty: false, fmax: '20000', hidden: false, ...(L.setup || {}) };
    p.hidden = s.hidden; p.dirty = s.dirty; $('dirty').checked = s.dirty; $('fmax').value = s.fmax;
    setMount(s.mount); setPoint(s.point);
  },
  conclude() { if (p.hidden) { p.hidden = false; setMount(p.mount); } },
  exitGuide() { if (p.hidden) { p.hidden = false; setMount(p.mount); } },
};
const guide = new Guide(app, LESSONS, { scene: 'montaje', container: $('viewport'), title: 'Lecciones · montaje y ubicación del sensor', intro: 'Cómo el método de fijación y el punto de medición cambian lo que "ve" el analizador.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('montaje');
setMount('stud'); setPoint('brgH');
requestAnimationFrame(loop);
guide.autoStart();
