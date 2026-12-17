import * as A from './analyzer.js';
import { SpectrumCube } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawSpectrum, drawLines } from '../../core/charts.js';
import { SpectrumReference } from '../../core/reference.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const blank = () => ({ on: false, f: 10, a: 0.5, ph: 0 });
const sig = { comps: [blank(), blank(), blank(), blank(), blank()], noise: 0.02, imp: { on: false, rate: 20 } };
const an = { fmax: 200, lines: 400, win: 'hann', avg: 1, units: 'pk', aa: true };

const PRESETS = {
  basic: { name: 'Suma básica', comps: [[25, 1, 0], [50, 0.5, 30], [150, 0.3, 60]], noise: 0.02, an: { fmax: 200, lines: 400, win: 'hann' }, full: true },
  lf2: { name: '4X vs 2×LF', comps: [[29.67, 1.5, 0], [118.67, 1, 0], [120, 0.8, 0]], noise: 0.02, an: { fmax: 200, lines: 200, win: 'hann' }, full: true },
  leak: { name: 'Fuga espectral', comps: [[101.25, 1, 0]], noise: 0, an: { fmax: 200, lines: 400, win: 'hann' }, full: true },
  alias: { name: 'Aliasing', comps: [[30, 1, 0], [230, 0.8, 0]], noise: 0.01, an: { fmax: 100, lines: 400, win: 'hann', aa: true }, full: false },
  noise: { name: 'Ruido', comps: [[50, 1, 0]], noise: 0.6, an: { fmax: 200, lines: 400, win: 'hann', avg: 1 }, full: true },
  beat: { name: 'Batido 50/51 Hz', comps: [[50, 1, 0], [51, 1, 0]], noise: 0.01, an: { fmax: 100, lines: 800, win: 'hann' }, full: true },
  impacts: { name: 'Impactos', comps: [[29.67, 0.5, 0]], noise: 0.02, imp: 20, an: { fmax: 1000, lines: 1600, win: 'hann' }, full: false },
};

const cube = new SpectrumCube($('viewport'));

// ------------------------------------------------------------------ UI: componentes
function buildComps() {
  const t = $('comps');
  t.innerHTML = '<tr><th></th><th></th><th>f [Hz]</th><th>A [pk]</th><th>φ [°]</th></tr>' + sig.comps.map((c, i) => `
    <tr data-i="${i}"><td><i style="background:${A.COLORS[i]}"></i></td><td><input type="checkbox" class="on" ${c.on ? 'checked' : ''}></td>
    <td><input type="number" class="f" step="0.01" min="0.1" max="3000" value="${c.f}"></td>
    <td><input type="number" class="a" step="0.05" min="0" max="5" value="${c.a}"></td>
    <td><input type="number" class="ph" step="15" min="-360" max="360" value="${c.ph}"></td></tr>`).join('');
  t.querySelectorAll('tr[data-i]').forEach((tr) => {
    const c = sig.comps[+tr.dataset.i];
    tr.querySelector('.on').onchange = (e) => { c.on = e.target.checked; changed(); };
    for (const k of ['f', 'a', 'ph']) tr.querySelector('.' + k).oninput = (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) { c[k] = v; if (k !== 'ph') c.on = true; tr.querySelector('.on').checked = c.on; changed(); } };
  });
}
function loadPreset(key) {
  const P = PRESETS[key];
  sig.comps = [0, 1, 2, 3, 4].map((i) => (P.comps[i] ? { on: true, f: P.comps[i][0], a: P.comps[i][1], ph: P.comps[i][2] } : blank()));
  sig.noise = P.noise; sig.imp.on = !!P.imp; if (P.imp) sig.imp.rate = P.imp;
  Object.assign(an, { fmax: 200, lines: 400, win: 'hann', avg: 1, units: 'pk', aa: true }, P.an);
  $('showWin').checked = P.full;
  syncInputs(); buildComps(); changed();
}
function syncInputs() {
  for (const k of ['fmax', 'lines', 'win', 'avg', 'units']) $(k).value = String(an[k]);
  $('aa').checked = an.aa;
  $('noise').value = sig.noise; $('noiseOut').textContent = sig.noise.toFixed(2);
  $('impOn').checked = sig.imp.on; $('impRate').value = sig.imp.rate; $('impOut').textContent = `${sig.imp.rate} Hz`;
}
$('presets').innerHTML = Object.entries(PRESETS).map(([k, P]) => `<button class="btn" data-p="${k}">${P.name}</button>`).join('');
$('presets').querySelectorAll('button').forEach((b) => (b.onclick = () => loadPreset(b.dataset.p)));
for (const k of ['fmax', 'lines', 'avg']) $(k).onchange = (e) => { an[k] = +e.target.value; changed(); };
for (const k of ['win', 'units']) $(k).onchange = (e) => { an[k] = e.target.value; changed(); };
$('aa').onchange = (e) => { an.aa = e.target.checked; changed(); };
$('noise').oninput = (e) => { sig.noise = +e.target.value; $('noiseOut').textContent = sig.noise.toFixed(2); changed(); };
$('impOn').onchange = (e) => { sig.imp.on = e.target.checked; changed(); };
$('impRate').oninput = (e) => { sig.imp.rate = +e.target.value; $('impOut').textContent = `${sig.imp.rate} Hz`; changed(); };
for (const id of ['showWin', 'showTrue', 'showTrueF', 'logY']) $(id).onchange = draw;
document.querySelectorAll('.viewBtns button[data-v]').forEach((b) => (b.onclick = () => cube.setView(b.dataset.v)));

// ---------------------------------------------------------------- etapas de la lección "Descomposición de Fourier"
const decompOrder = () => sig.comps.map((c, i) => ({ c, i })).filter(({ c }) => c.on && c.a > 0 && c.f > 0).sort((a, b) => a.c.f - b.c.f).map(({ i }) => i);
const STAGES = {
  signal: [() => ({ show: 0, ext: 0, bar: 0 }), 'time'],                                       // solo la señal compleja
  overlay: [(k) => ({ show: 1, ext: 0, bar: 0, delay: k * 0.6 }), 'time'],                       // aparecen las senoides sobre ella
  extract: (n) => [(k) => (k < n ? { show: 1, ext: 1, bar: 1, dur: 2.2 } : { show: 1, ext: 0, bar: 0 }), 'iso'],   // se separan las n primeras
  spectrum: [() => ({ show: 1, ext: 1, bar: 1 }), 'freq'],                                       // vista de frecuencia
  recompose: [(k) => ({ show: 1, ext: 0, bar: 0, delay: k * 1.6, dur: 2.2 }), 'iso'],            // vuelven una a una al tiempo
  time: [() => ({ show: 0, ext: 0, bar: 0, dur: 1.4 }), 'time'],                                 // queda solo la señal reconstruida
};
function stage(name, n) {
  if (!cube.dec) cube.beginDecomp(decompOrder());
  const [targets, view] = name === 'extract' ? STAGES.extract(n) : STAGES[name];
  cube.setStage(targets, view);
}

// ------------------------------------------------------------------ cálculo
let res = null, hoverX = null, dirty = true;
function changed() { dirty = true; }
const par = () => A.params(an);
const onComps = () => sig.comps.filter((c) => c.on && c.a > 0);
const apparent = (f) => (an.aa && f > an.fmax ? null : A.aliasOf(f, par().Fs));

function readAt(f) {
  if (!res || f == null) return 0;
  const k = Math.round(f / par().df); let m = 0;
  for (let j = Math.max(0, k - 2); j <= Math.min(an.lines, k + 2); j++) m = Math.max(m, res.amp[j]);
  return m * A.unitFactor(an.units);
}

function compute() {
  res = A.spectrum(sig, an, performance.now() / 1000);
  const P = par();
  $('tFs').innerHTML = `${P.Fs.toFixed(0)} <small>Hz</small>`;
  $('tNy').innerHTML = `${P.nyq.toFixed(0)} <small>Hz</small>`;
  $('tN').innerHTML = `${P.N}`;
  $('tDf').innerHTML = `${P.df.toFixed(3)} <small>Hz</small>`;
  $('tT').innerHTML = `${P.T.toFixed(2)} <small>s</small>`;
  $('tTT').innerHTML = `${(P.T * an.avg).toFixed(2)} <small>s</small>`;
  $('hdrInfo').textContent = `Fmax ${an.fmax} Hz · ${an.lines} líneas · Δf ${P.df.toFixed(3)} Hz · ${{ rect: 'rectangular', hann: 'Hanning', flattop: 'flat-top' }[an.win]}`;
  const uf = A.unitFactor(an.units);
  $('peakTable').innerHTML = '<tr><th></th><th>f real</th><th>A real</th><th>f aparente</th><th>A leída</th></tr>' + sig.comps.map((c, i) => {
    if (!c.on) return '';
    const fa = apparent(c.f), rd = readAt(fa);
    const fTxt = fa == null ? '<span style="color:#8597a8">filtrada</span>' : Math.abs(fa - c.f) > 0.01 ? `<b style="color:#ff8a65">${fa.toFixed(2)} ⚠</b>` : fa.toFixed(2);
    return `<tr><td><i style="display:inline-block;width:9px;height:9px;background:${A.COLORS[i]}"></i></td><td>${c.f.toFixed(2)}</td><td>${(c.a * uf).toFixed(3)}</td><td>${fTxt}</td><td>${fa == null ? '—' : rd.toFixed(3)}</td></tr>`;
  }).join('');
  $('specTitle').textContent = `Espectro · ${an.lines} líneas · amplitud ${A.unitName(an.units)}${an.avg > 1 ? ` · ${an.avg} promedios` : ''}`;
  draw();
}

function draw() {
  if (!res) return;
  const P = par(), uf = A.unitFactor(an.units);
  const amp = res.amp.map((v) => v * uf);
  const markers = $('showTrueF').checked ? sig.comps.map((c, i) => (c.on && c.f <= an.fmax ? { f: c.f, label: `${c.f}`, color: A.COLORS[i] } : null)).filter(Boolean) : [];
  drawSpectrum($('cvSpec'), {
    ref: refSpec.get('s'),
    amp, df: P.df, fmax: an.fmax, f1: 0, xUnit: 'Hz', unit: `Amplitud (mm/s ${A.unitName(an.units)})`, unitShort: 'mm/s',
    markers, hoverX, log: $('logY').checked, minY: 0.05, minPeak: 0.02, stems: true, peakFmt: (f) => `${f.toFixed(f < 100 ? 2 : 1)} Hz`,
  });
  // forma de onda
  const x = res.block, N = P.N, full = $('showWin').checked;
  const fOn = onComps().map((c) => c.f).filter((f) => f > 0);
  const fmin = fOn.length ? Math.min(...fOn) : 10;
  const D = full ? P.T : Math.min(P.T, Math.max(4 / fmin, 24 / P.Fs));
  const n = Math.min(N, Math.max(2, Math.round(D * P.Fs)));
  const ts = [], ys = [];
  for (let i = 0; i < n; i++) { ts.push((i / P.Fs) * 1000); ys.push(full ? x[i] * res.w[i] : x[i]); }
  const series = [];
  if (!full && $('showTrue').checked) {
    const tt = [], yt = [], M = 1200;
    for (let k = 0; k <= M; k++) { const t = (k / M) * D; tt.push(t * 1000); yt.push(A.trueSignal(sig, res.tLast + t)); }
    series.push({ x: tt, y: yt, color: '#5d6f80', label: 'señal real (continua)', width: 1 });
  }
  series.push({ x: ts, y: ys, color: '#81e6a5', label: full ? 'bloque × ventana' : 'muestras unidas', width: 1.4 });
  if (full) {
    let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(x[i]));
    series.push({ x: ts, y: Array.from(res.w.subarray(0, n), (v) => v * mx), color: '#ffd54f', label: 'ventana', dash: [5, 4], width: 1 });
  }
  drawLines($('cvWave'), {
    series, xRange: [0, D * 1000], symmetric: true, minSpan: 0.1, xLabel: `Tiempo (ms) · ${full ? 'bloque completo' : `primeros ${n} de ${N} puntos`}`, yLabel: 'mm/s',
    points: !full && n <= 160 ? ts.map((t, i) => ({ x: t, y: ys[i], color: '#81e6a5', r: 2.6 })) : [],
  });
  $('waveTitle').textContent = full ? 'Bloque adquirido × ventana' : 'Muestras (zoom al inicio del bloque)';
}

const WINN = { rect: 'rectangular', hann: 'Hanning', flattop: 'flat-top' };
const refSpec = new SpectrumReference($('showTrueF').parentElement.parentElement, {
  getSnapshot: () => (res ? { key: 's', amp: res.amp.map((x) => x * A.unitFactor(an.units)), df: par().df, label: `${an.lines} líneas · ${WINN[an.win]} · ${an.avg} prom.` } : null),
  onChange: () => draw(),
  title: 'Guarda el espectro actual para compararlo después de cambiar la configuración del analizador (ventana, líneas, promedios…)',
});
const cv = $('cvSpec');
cv.addEventListener('mousemove', (e) => { hoverX = e.clientX - cv.getBoundingClientRect().left; draw(); });
cv.addEventListener('mouseleave', () => { hoverX = null; draw(); });

// ------------------------------------------------------------------ bucle
let tau = 0, last = performance.now(), lastCalc = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const fOn = onComps().map((c) => c.f);
  const fmin = fOn.length ? Math.max(0.5, Math.min(...fOn)) : 10;
  const fmaxC = fOn.length ? Math.max(...fOn) : 100;
  const Tview = Math.min(0.5, 3 / fmin);
  tau += dt * Tview * 0.12;
  const ampSum = onComps().reduce((s, c) => s + c.a, 0) || 1;
  const fScale = Math.max(50, Math.ceil((fmaxC * 1.15) / 50) * 50);
  cube.update(sig, fScale, Tview, tau, ampSum);
  if (dirty || now - lastCalc > 700) { compute(); lastCalc = now; dirty = false; }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  get view() { return cube.view; }, stage, decompComp: (k) => sig.comps[decompOrder()[k]], decompN: () => decompOrder().length, get comps() { return sig.comps; }, an, par, onComps,
  peakRead: () => { const c = onComps()[0]; return c ? readAt(apparent(c.f)) : 0; },
  unitName: () => A.unitName(an.units), alias: (f) => A.aliasOf(f, par().Fs),
  startLesson(L) {
    cube.endDecomp(); loadPreset(L.preset);
    if (L.decomp) cube.beginDecomp(decompOrder()); else cube.setView('iso');
  },
  exitGuide() { cube.endDecomp(); cube.setView('iso'); },
};
const guide = new Guide(app, LESSONS, {
  scene: 'espectro', container: $('viewport'), title: 'Lecciones · de la señal al espectro',
  intro: 'Seis lecciones: tiempo y frecuencia, la descomposición de Fourier animada, y cómo un analizador convierte la señal en espectro y cómo configurarlo correctamente.',
});
$('btnGuide').onclick = () => guide.openMenu();
$('btnDecomp').onclick = () => guide.start(LESSONS.findIndex((L) => L.id === 'fourier'));   // abre la lección animada de Fourier
markVisited('espectro');

loadPreset('basic');
requestAnimationFrame(loop);
guide.autoStart();
