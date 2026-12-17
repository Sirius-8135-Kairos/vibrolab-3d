import * as M from './model.js';
import { ResonanceScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines } from '../../core/charts.js';
import { envelope } from '../../core/fft.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { m: 10, k: 2000, z: 0.05, mode: 'unb', f: 1, fTarget: 1, gain: 1 };
const osc = new M.Oscillator();
const view = new ResonanceScene($('viewport'));

// historial para el gráfico temporal y para medir amplitud
const HIST = 10;                    // segundos guardados
let hist = [];                      // [t, x, F, v, a]
let lastChange = 0;                 // instante del último cambio de parámetros
let decay = null, decayRec = null;  // registro de vibración libre
let hits = 0;
let calmAt = -1, fAt = 0;           // instantes de 'Detener movimiento' y del último cambio de frecuencia
let ready = false;                  // evita dibujar antes de terminar la inicialización

// ------------------------------------------------------------------ controles
function bindRange(id, key, fmt, onChange) {
  const el = $(id), out = $(id + 'Out');
  const upd = () => { p[key] = +el.value; if (out) out.textContent = fmt(p[key]); onChange?.(); lastChange = osc.t; };
  el.addEventListener('input', upd); upd();
}
bindRange('m', 'm', (v) => `${v.toFixed(1)} kg`, refreshStatic);
bindRange('k', 'k', (v) => `${v.toFixed(0)} N/m`, refreshStatic);
bindRange('z', 'z', (v) => v.toFixed(3), refreshStatic);
bindRange('f', 'fTarget', (v) => `${v.toFixed(2)} Hz · ${(v * 60).toFixed(0)} RPM`, () => { fAt = osc.t; refreshStatic(); });
const gEl = $('gain'); gEl.oninput = () => { p.gain = +gEl.value; $('gOut').textContent = `×${p.gain.toFixed(1)}`; }; gEl.oninput();
document.querySelectorAll('#modeSeg button').forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
function setMode(m) {
  p.mode = m; lastChange = osc.t;
  document.querySelectorAll('#modeSeg button').forEach((x) => x.classList.toggle('on', x.dataset.m === m));
  $('modeNote').innerHTML = m === 'unb'
    ? `Masas excéntricas contrarrotantes: F = m<sub>e</sub>·e·ω² con m<sub>e</sub>·e = ${M.ME * 1000} kg·mm. La fuerza crece con la velocidad, como en un rotor desbalanceado.`
    : `Actuador (shaker) de amplitud constante F₀ = ${M.F0} N a cualquier frecuencia.`;
  refreshStatic();
}
setMode('unb');
function setF(v) { $('f').value = v; $('f').dispatchEvent(new Event('input')); }
$('btnStop').onclick = () => setF(0);
$('btnFn').onclick = () => setF(Math.min(6, +M.fn(p).toFixed(2)));
$('btnHit').onclick = () => {
  osc.v += 0.25; hits++;
  decayRec = { t0: osc.t, ts: [], xs: [], dur: Math.min(12, Math.max(4, 5 / (p.z * M.wn(p)))) };
  decay = null; view.clearTrace();
};
$('btnCalm').onclick = () => { osc.x = 0; osc.v = 0; hist = []; view.clearTrace(); calmAt = osc.t; };
$('showTR').onchange = drawBode; $('logF').onchange = drawBode; $('bodeQty').onchange = drawBode;
['qty', 'env', 'showF'].forEach((id) => ($(id).onchange = drawTime));

function refreshStatic() {
  if (!ready) return;
  $('cOut').textContent = `${M.cdamp(p).toFixed(1)} N·s/m`;
  $('fnF').textContent = `${M.fn(p).toFixed(2)} Hz`;
  drawBode();
}

// ------------------------------------------------------------------ lecturas
const r = () => osc.w / M.wn(p);
const rT = () => (2 * Math.PI * p.fTarget) / M.wn(p);
/** amplitud medida (pico) de una magnitud en las últimas ~3 oscilaciones */
function ampOf(k) {
  const Q = QTY[k], win = Math.max(1.2, osc.w > 0.1 ? (3 * 2 * Math.PI) / osc.w : 2);
  let mx = -Infinity, mn = Infinity;
  for (let i = hist.length - 1; i >= 0 && osc.t - hist[i][0] < win; i--) { mx = Math.max(mx, hist[i][Q.i]); mn = Math.min(mn, hist[i][Q.i]); }
  return mx > mn ? ((mx - mn) / 2) * Q.k : 0;
}
function ampMeas() {
  const win = Math.max(1.2, osc.w > 0.1 ? (3 * 2 * Math.PI) / osc.w : 2);
  let mx = -Infinity, mn = Infinity;
  for (let i = hist.length - 1; i >= 0 && osc.t - hist[i][0] < win; i--) { mx = Math.max(mx, hist[i][1]); mn = Math.min(mn, hist[i][1]); }
  return mx > mn ? (mx - mn) / 2 : 0;
}
const phaseDeg = () => (M.frf(r(), p.z).phi * 180) / Math.PI;
// tiempo para que el transitorio decaiga a ≈ 8 % (e^−2.5), con un máximo de 6 s
const settleTime = () => Math.min(6, 2.5 / (p.z * M.wn(p)));
let waitInfo = null;   // última razón por la que settled() fue falso (para informar al estudiante)
function settledNow() {
  const ramp = Math.abs(osc.w - 2 * Math.PI * p.fTarget) >= 0.01, remaining = settleTime() - (osc.t - lastChange);
  waitInfo = { at: performance.now(), ramp, remaining };
  return !ramp && remaining <= 0;
}

function updateReadouts() {
  const fnv = M.fn(p), f = osc.w / (2 * Math.PI), rr = r();
  const H = M.frf(rr, p.z).H, TR = M.transmissibility(rr, p.z);
  const xt = M.steadyAmp(p, f), xm = ampMeas();
  $('tFn').innerHTML = `${fnv.toFixed(2)} <small>Hz · ${(fnv * 60).toFixed(0)} CPM</small>`;
  $('tF').innerHTML = `${f.toFixed(2)} <small>Hz · ${(f * 60).toFixed(0)} RPM</small>`;
  $('tR').innerHTML = rr.toFixed(2);
  $('tQ').innerHTML = `${(p.mode === 'unb' ? rr * rr * H : H).toFixed(2)} <small>×</small>`;
  $('tX').innerHTML = `${(xm * 1000).toFixed(2)} <small>mm</small>`;
  $('tXt').innerHTML = `${(xt * 1000).toFixed(2)} <small>mm</small>`;
  $('tPh').innerHTML = `${phaseDeg().toFixed(0)}<small>°</small>`;
  $('tTR').innerHTML = TR.toFixed(2);
  const z = $('zone');
  if (osc.w < 0.05) { z.className = 'alert info'; z.innerHTML = 'Sin excitación. Pulsa <b>Golpe</b> para ver la vibración libre a la frecuencia natural.'; }
  else if (rr < 0.75) { z.className = 'alert ok'; z.innerHTML = '<b>Zona controlada por rigidez</b> (r &lt; 0.75): x en fase con F.'; }
  else if (rr < 1.3) { z.className = 'alert bad'; z.innerHTML = '<b>⚠ Zona de resonancia</b> (0.75 &lt; r &lt; 1.3): gran amplificación, fase ≈ 90°. Evita operar aquí.'; }
  else { z.className = 'alert ok'; z.innerHTML = `<b>Zona controlada por masa</b> (r &gt; 1.3): x en contrafase con F.${rr > Math.SQRT2 ? ' Aislamiento efectivo (TR &lt; 1).' : ''}`; }
  $('hdrInfo').textContent = `fn = ${fnv.toFixed(2)} Hz · f = ${f.toFixed(2)} Hz · r = ${rr.toFixed(2)}`;
  $('vpInfo').innerHTML = `x = ${(osc.x * 1000).toFixed(1)} mm · F = ${osc.force(p).toFixed(1)} N`;
  const w = osc.w, on = w > 0.05, ph = phaseDeg();
  const wrapD = (d) => ((d + 180) % 360 + 360) % 360 - 180;
  $('dvaTable').innerHTML = '<tr><th></th><th>Teórica</th><th>Medida</th><th>Fase vs F</th></tr>' + ['disp', 'vel', 'acc'].map((k, i) => {
    const Q = QTY[k], th = xt * Math.pow(w, i) * Q.k, meas = ampOf(k);
    return `<tr><td style="color:${Q.col}">${Q.name}</td><td>${on ? th.toFixed(k === 'acc' ? 3 : 2) : '—'} <small>${Q.unit}</small></td><td>${meas.toFixed(k === 'acc' ? 3 : 2)} <small>${Q.unit}</small></td><td>${on ? wrapD(-ph + 90 * i).toFixed(0) + '°' : '—'}</td></tr>`;
  }).join('');
}

// ------------------------------------------------------------------ gráficos
const QTY = {
  disp: { name: 'Desplazamiento', short: 'x', unit: 'mm', k: 1000, col: '#05c3dd', i: 1 },
  vel: { name: 'Velocidad', short: 'v', unit: 'mm/s', k: 1000, col: '#81e6a5', i: 3 },
  acc: { name: 'Aceleración', short: 'a', unit: 'm/s²', k: 1, col: '#ffb74d', i: 4 },
};
/** envolvente (Hilbert) de los últimos 8 s re-muestreados a 128 Hz */
function envOf(ts, y) {
  if (ts.length < 30) return null;
  const n = 1024, fs = 128, t0 = -n / fs, out = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = t0 + i / fs; while (j < ts.length - 2 && ts[j + 1] < t) j++;
    const ta = ts[j], tb = ts[j + 1] ?? ta;
    out[i] = t <= ta ? y[j] : t >= tb ? (y[j + 1] ?? y[j]) : y[j] + ((y[j + 1] - y[j]) * (t - ta)) / (tb - ta);
  }
  const e = envelope(out, fs, 0.1, 40), tt = [], ee = [];
  for (let i = 24; i < n - 24; i++) { if (t0 + i / fs < ts[0]) continue; tt.push(t0 + i / fs); ee.push(e[i]); }   // sin bordes ni zona sin datos
  return { t: tt, e: ee };
}
function drawTime() {
  const q = $('qty').value, env = $('env').checked, T = env ? 8 : 4;
  const rows = hist.filter((r) => osc.t - r[0] <= T), ts = rows.map((r) => r[0] - osc.t);
  const series = [];
  const norm = (arr) => { const m = Math.max(1e-12, ...arr.map(Math.abs)); return arr.map((v) => v / m); };
  if (q === 'all') {
    for (const k of ['disp', 'vel', 'acc']) { const Q = QTY[k]; series.push({ x: ts, y: norm(rows.map((r) => r[Q.i])), color: Q.col, label: `${Q.short} / ${Q.short}máx`, width: 1.8 }); }
  } else {
    const Q = QTY[q], ys = rows.map((r) => r[Q.i] * Q.k);
    if ($('showF').checked) { const fs = rows.map((r) => r[2]), kf = Math.max(1e-12, ...ys.map(Math.abs)) / Math.max(1e-12, ...fs.map(Math.abs)); series.push({ x: ts, y: fs.map((v) => v * kf), color: '#ef5350', label: 'Fuerza F (escalada)', width: 1.2 }); }
    series.push({ x: ts, y: ys, color: Q.col, label: `${Q.name} ${Q.short} [${Q.unit}]`, width: 2 });
    if (env) { const e = envOf(ts, ys); if (e) { series.push({ x: e.t, y: e.e, color: '#ffd54f', label: 'envolvente', dash: [5, 4], width: 2 }); series.push({ x: e.t, y: e.e.map((v) => -v), color: '#ffd54f', dash: [5, 4], width: 2 }); } }
  }
  drawLines($('cvTime'), { series, xRange: [-T, 0], symmetric: true, minSpan: q === 'all' ? 1 : q === 'acc' ? 0.02 : 0.5, xLabel: 'Tiempo (s)', yLabel: q === 'all' ? 'normalizada' : QTY[q].unit });
}

function drawBode() {
  if (!$('cvBodeA')) return;
  const logF = $('logF').checked, fmax = 6, n = 300, fnv = M.fn(p);
  const fx = [], amp = [], ph = [], tr = [];
  for (let i = 0; i <= n; i++) {
    const f = logF ? Math.pow(10, Math.log10(0.1) + (i / n) * (Math.log10(fmax) - Math.log10(0.1))) : (i / n) * fmax;
    const rr = (2 * Math.PI * f) / M.wn(p), { H, phi } = M.frf(rr, p.z);
    const bq = $('bodeQty').value, w = 2 * Math.PI * f, X = M.steadyAmp(p, f);
    fx.push(f); ph.push((phi * 180) / Math.PI); tr.push(M.transmissibility(rr, p.z));
    amp.push(bq === 'amp' ? (p.mode === 'unb' ? rr * rr * H : H) : bq === 'disp' ? X * 1000 : bq === 'vel' ? w * X * 1000 : w * w * X);
  }
  const f = osc.w / (2 * Math.PI), rr = r(), H = M.frf(rr, p.z).H;
  const bq = $('bodeQty').value, BQ = { amp: { l: p.mode === 'unb' ? 'X·m / (mₑ·e)' : 'X·k / F₀', u: 'Amplificación', c: '#05c3dd' }, disp: { l: 'x [mm]', u: 'mm', c: QTY.disp.col }, vel: { l: 'v [mm/s]', u: 'mm/s', c: QTY.vel.col }, acc: { l: 'a [m/s²]', u: 'm/s²', c: QTY.acc.col } }[bq];
  const series = [{ x: fx, y: amp, color: BQ.c, label: BQ.l, width: 2 }];
  let ip = 0; amp.forEach((v, i) => { if (v > amp[ip]) ip = i; });
  if ($('showTR').checked) series.push({ x: fx, y: tr, color: '#81e6a5', label: 'Transmisibilidad TR', width: 1.6 });
  const ymax = bq === 'amp' ? Math.min(30, Math.max(3, ...amp.filter(Number.isFinite)) * 1.1) : Math.max(...amp.filter(Number.isFinite)) * 1.1 || 1;
  const markers = [{ x: fnv, label: 'fn', color: '#ffd54f' }];
  if (bq !== 'amp' && ip > 0 && ip < n) markers.push({ x: fx[ip], label: `pico ${fx[ip].toFixed(2)} Hz`, color: BQ.c });
  const hl = $('showTR').checked ? [{ y: 1, color: '#81e6a5', label: 'TR = 1' }] : [];
  if ($('showTR').checked) markers.push({ x: fnv * Math.SQRT2, label: '√2·fn', color: '#81e6a5' });
  const xr = logF ? [0.1, fmax] : [0, fmax];
  drawLines($('cvBodeA'), {
    series, xRange: xr, yRange: [0, ymax], logX: logF, yLabel: BQ.u, markers, hlines: bq === 'amp' ? hl : [], top: 10,
    points: osc.w > 0.05 ? [{ x: Math.max(f, 0.1), y: Math.min(ymax, bq === 'amp' ? (p.mode === 'unb' ? rr * rr * H : H) : bq === 'disp' ? M.steadyAmp(p, f) * 1000 : bq === 'vel' ? osc.w * M.steadyAmp(p, f) * 1000 : osc.w * osc.w * M.steadyAmp(p, f)), color: '#fff', label: bq === 'amp' ? 'operación' : '' }] : [],
    xFmt: (v) => v.toFixed(v < 1 ? 1 : 0),
  });
  drawLines($('cvBodeP'), {
    series: [{ x: fx, y: ph, color: '#ce93d8', label: 'Fase φ', width: 2 }], xRange: xr, yRange: [0, 180], yTicks: [0, 45, 90, 135, 180],
    logX: logF, xLabel: 'Frecuencia (Hz)', yLabel: 'φ [°]', markers: [{ x: fnv, label: '', color: '#ffd54f' }], top: 6,
    points: osc.w > 0.05 ? [{ x: Math.max(f, 0.1), y: phaseDeg(), color: '#fff' }] : [], xFmt: (v) => v.toFixed(v < 1 ? 1 : 0),
  });
}

function drawDecay() {
  if (!decayRec && !decay) {
    drawLines($('cvDecay'), { series: [], xRange: [0, 5], yRange: [-1, 1], xLabel: 'Tiempo desde el golpe (s)', yLabel: 'x [mm]' });
    $('decNote').textContent = 'Pulsa "Golpe"'; return;
  }
  const rec = decayRec || decay.rec;
  const xs = rec.xs.map((v) => v * 1000), ts = rec.ts;
  const series = [{ x: ts, y: xs, color: '#05c3dd', label: 'x(t)', width: 1.6 }];
  if (decay) {
    const X0 = xs[decay.peaks[0]], t0 = ts[decay.peaks[0]], a = decay.zeta * 2 * Math.PI * decay.fd / Math.sqrt(1 - decay.zeta ** 2);
    const ex = ts.map((t) => X0 * Math.exp(-a * (t - t0)));
    series.push({ x: ts, y: ex, color: '#ffd54f', label: 'envolvente e^(−ζωₙt)', dash: [5, 4], width: 1.2 });
    series.push({ x: ts, y: ex.map((v) => -v), color: '#ffd54f', dash: [5, 4], width: 1.2 });
    $('decNote').innerHTML = `f<sub>d</sub> = ${decay.fd.toFixed(2)} Hz · δ = ${decay.delta.toFixed(3)} · ζ medido = ${decay.zeta.toFixed(3)}`;
  } else $('decNote').textContent = 'registrando…';
  drawLines($('cvDecay'), {
    series, xRange: [0, rec.dur], symmetric: true, xLabel: 'Tiempo desde el golpe (s)', yLabel: 'x [mm]',
    points: decay ? decay.peaks.map((i) => ({ x: ts[i], y: xs[i], color: '#ff8a65', r: 3.5 })) : [],
  });
}

// ------------------------------------------------------------------ bucle
let last = performance.now(), chartT = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  osc.step(p, 2 * Math.PI * p.fTarget, dt);
  p.f = osc.w / (2 * Math.PI);
  const Fn = osc.force(p);
  hist.push([osc.t, osc.x, Fn, osc.v, (Fn - M.cdamp(p) * osc.v - p.k * osc.x) / p.m]);
  while (hist.length && osc.t - hist[0][0] > HIST) hist.shift();
  if (decayRec) {
    decayRec.ts.push(osc.t - decayRec.t0); decayRec.xs.push(osc.x);
    if (osc.t - decayRec.t0 >= decayRec.dur) { const d = M.analyzeDecay(decayRec.ts, decayRec.xs); decay = d ? { ...d, rec: decayRec } : null; decayRec = null; }
  }
  const Fref = p.mode === 'unb' ? M.ME * (2 * Math.PI * 3) ** 2 : M.F0;   // la flecha crece con ω² en modo desbalance
  view.update({ y: osc.x * 10 * p.gain, theta: osc.theta, mode: p.mode, Fn: Math.max(-1.6, Math.min(1.6, osc.force(p) / Fref)), t: osc.t });
  if (now - chartT > 60) { drawTime(); updateReadouts(); chartT = now; }
  requestAnimationFrame(loop);
}
ready = true; refreshStatic();
setInterval(drawBode, 200);
setInterval(drawDecay, 150);
requestAnimationFrame(loop);

// ------------------------------------------------------------------ lecciones
const app = {
  p, fn: () => M.fn(p), r, ampMeas, phaseDeg, get hits() { return hits; },
  get decay() { return decay; }, decayDone: () => !!decay && !decayRec,
  Q: () => (p.mode === 'unb' ? r() ** 2 : 1) * M.frf(r(), p.z).H,
  TR: () => M.transmissibility(r(), p.z),
  hitsAfterF: () => calmAt >= fAt && calmAt >= 0,
  qty: () => $('qty').value, envOn: () => $('env').checked, bodeQty: () => $('bodeQty').value, ampOf,
  vPhaseVsF: () => ((90 - phaseDeg()) + 360) % 360 > 180 ? ((90 - phaseDeg()) + 360) % 360 - 360 : ((90 - phaseDeg()) + 360) % 360,
  settled: settledNow,
  stepStatus: () => {
    if (!waitInfo || performance.now() - waitInfo.at > 700) return null;
    if (waitInfo.ramp) return '⏳ El excitador está cambiando de velocidad…';
    if (waitInfo.remaining > 0) return `⏳ Frecuencia correcta. Esperando a que la respuesta se estabilice: ${waitInfo.remaining.toFixed(1)} s (no muevas los controles).`;
    return null;
  },
  startLesson(L) {
    const s = L.setup || { m: 10, k: 2000, z: 0.05, mode: 'unb', f: 1 };
    for (const [id, v] of [['m', s.m], ['k', s.k], ['z', s.z]]) { $(id).value = v; $(id).dispatchEvent(new Event('input')); }
    setMode(s.mode); setF(s.f); $('showTR').checked = false;
    $('qty').value = s.qty || 'disp'; $('env').checked = false; $('showF').checked = true; $('bodeQty').value = 'amp'; drawBode();
    if (s.calm) { osc.x = 0; osc.v = 0; hist = []; view.clearTrace(); }
    decay = null; decayRec = null; hits = 0;
  },
  exitGuide() {},
};
const guide = new Guide(app, LESSONS, {
  scene: 'resonancia', container: $('viewport'), title: 'Lecciones · masa-resorte-amortiguador',
  intro: 'Seis lecciones sobre el sistema de un grado de libertad: resonancia, fase, amortiguamiento, aislamiento, desplazamiento/velocidad/aceleración y envolvente.',
});
$('btnGuide').onclick = () => guide.openMenu();
markVisited('resonancia');
guide.autoStart();
