import * as M from './model.js';
import { FanScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines, drawSpectrum } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { maq: 'estructura', rpm: M.RPM_OP, e: 0.010, brace: 'no', mass: false, dir: 'H', gain: 1 };
const view = new FanScene($('viewport'));
let trace = [];                    // puntos medidos: { rpm, H, V, pH, pV }
let seen = {};                     // direcciones medidas a la velocidad actual (para las lecciones)
let ramp = null, runs = 0, balances = 0, hover = null;

// ------------------------------------------------------------------ medición
const now = (d = p.dir) => M.oneX(p, d);
const ratio = () => { const h = now('H').v, v = now('V').v; return Math.max(h, v) / Math.max(1e-6, Math.min(h, v)); };
function record() {
  const h = now('H'), v = now('V'), i = trace.findIndex((t) => Math.abs(t.rpm - p.rpm) < 8);
  const ok = (d, x) => (ramp || seen[d] ? x : NaN);   // solo se dibuja lo que se midió (en el arranque hay dos sensores)
  const q = { rpm: p.rpm, H: ok('H', h.v), V: ok('V', v.v), pH: ok('H', h.lag), pV: ok('V', v.lag) };
  if (i >= 0 && ramp) return;              // en el arranque basta un punto cada 8 RPM
  if (i >= 0) trace[i] = q; else trace.push(q);
  trace.sort((a, b) => a.rpm - b.rpm);
}
/** cambia algo de la máquina: las mediciones anteriores ya no valen */
function changed(reset = true) { if (reset) trace = []; seen = { [p.dir]: true }; record(); view.config(p); draw(); }

// ------------------------------------------------------------------ controles
function setRpm(v) { p.rpm = Math.round(v); $('rpm').value = p.rpm; $('rpmOut').textContent = `${p.rpm} RPM · ${(p.rpm / 60).toFixed(1)} Hz`; }
$('rpm').oninput = (e) => { ramp = null; setRpm(+e.target.value); changed(false); };
$('maq').onchange = (e) => { p.maq = e.target.value; setE(M.MACHINES[p.maq].e0); $('brace').value = p.brace = 'no'; $('mass').checked = p.mass = false; stopRamp(); changed(); };
function setE(v) { p.e = v; $('e').value = Math.round(v * 1000); $('eOut').textContent = `${Math.round(v * 1000)} g·mm/kg`; }
$('e').oninput = (e) => { setE(+e.target.value / 1000); changed(); };
$('btnBal').onclick = () => { setE(Math.max(0.002, p.e * 0.35)); balances++; changed(); };
$('brace').onchange = (e) => { p.brace = e.target.value; changed(); };
$('mass').onchange = (e) => { p.mass = e.target.checked; changed(); };
function setDir(d) { p.dir = d; seen[d] = true; document.querySelectorAll('#dirSeg button').forEach((b) => b.classList.toggle('on', b.dataset.d === d)); record(); view.config(p); draw(); }
document.querySelectorAll('#dirSeg button').forEach((b) => (b.onclick = () => setDir(b.dataset.d)));
$('gain').oninput = (e) => { p.gain = +e.target.value; $('gOut').textContent = `×${p.gain.toFixed(1)}`; };
$('curve').onchange = draw; $('log').onchange = draw;
$('btnClear').onclick = () => { trace = []; record(); draw(); };
$('btnRun').onclick = () => { trace = []; ramp = { t: 0, from: M.RPM_MIN, to: M.RPM_MAX, back: p.rpm }; runs++; };
function stopRamp() { if (ramp) { setRpm(ramp.back); ramp = null; } }
$('cvSpec').onmousemove = (e) => { hover = e.offsetX; drawSpec(); };
$('cvSpec').onmouseleave = () => { hover = null; drawSpec(); };

// ------------------------------------------------------------------ gráficos
const CH = '#05c3dd', CV = '#81e6a5', WARN = '#ffb74d';
const wrap = (d) => ((d % 360) + 360) % 360;
function drawSweep() {
  const x = trace.map((t) => t.rpm), F = M.fns(p), xr = [M.RPM_MIN, M.RPM_MAX], show = $('curve').checked;
  const mk = [{ x: p.rpm, label: `giro ${p.rpm}`, color: '#ef9a9a' }];
  if (show) for (const d of ['H', 'V']) if (F[d] * 60 < M.RPM_MAX) mk.push({ x: F[d] * 60, label: `fn ${d}`, color: WARN });
  const xs = []; if (show) for (let r = M.RPM_MIN; r <= M.RPM_MAX; r += 10) xs.push(r);
  const curve = (d, k) => ({ x: xs, y: xs.map((r) => M.oneX(p, d, r)[k]), color: d === 'H' ? CH : CV, dash: [5, 4], width: 1.2 });
  const cur = now(), top = Math.max(2, ...trace.flatMap((t) => [t.H || 0, t.V || 0]), ...(show ? [...curve('H', 'v').y, ...curve('V', 'v').y] : [])) * 1.15;
  const pts = (k, col) => trace.filter((t) => t[k] >= 0).map((t) => ({ x: t.rpm, y: t[k], color: col, r: ramp || trace.length > 25 ? 2 : 4 }));
  drawLines($('cvAmp'), { series: [{ x, y: trace.map((t) => t.H), color: CH, label: '1X horizontal' }, { x, y: trace.map((t) => t.V), color: CV, label: '1X vertical' }, ...(show ? [curve('H', 'v'), curve('V', 'v')] : [])],
    xRange: xr, yRange: [0, top], yLabel: 'mm/s RMS', markers: mk.map((m) => ({ ...m, label: '' })), top: 8, xFmt: (v) => v.toFixed(0),
    points: [...pts('H', CH), ...pts('V', CV), { x: p.rpm, y: cur.v, color: '#fff', r: 5, label: `${cur.v.toFixed(1)}` }] });
  drawLines($('cvPha'), { series: [{ x, y: trace.map((t) => t.pH), color: CH }, { x, y: trace.map((t) => t.pV), color: CV }, ...(show ? [curve('H', 'lag'), curve('V', 'lag')] : [])],
    xRange: xr, yRange: [0, 270], yTicks: [0, 90, 180, 270], yLabel: 'fase (°)', xLabel: 'Velocidad de giro (RPM)', markers: mk, top: 8, xFmt: (v) => v.toFixed(0),
    points: [{ x: p.rpm, y: cur.lag, color: '#fff', r: 4, label: `${cur.lag.toFixed(0)}°` }] });
}
function drawSpec() {
  const s = M.spectrum(p, p.dir), f1 = p.rpm / 60;
  drawSpectrum($('cvSpec'), { ...s, f1, xUnit: 'Hz', unit: 'mm/s RMS', unitShort: 'mm/s', log: $('log').checked, hoverX: hover, minY: 0.5,
    markers: [{ f: f1, label: '1X', color: '#ef5350' }, { f: 2 * f1, label: '2X', color: '#ef9a9a' }, ...($('curve').checked ? [{ f: M.fns(p)[p.dir], label: 'fn', color: WARN }] : [])],
    minPeak: 0.3, peakFmt: (f, a) => `${a.toFixed(1)}` });
}
function drawTable() {
  const h = now('H'), v = now('V'), L = M.MACHINES[p.maq], cell = (d, q) => (seen[d] ? q : '—');
  const row = (d, q, n) => `<tr><td style="color:${d === 'H' ? CH : CV}">${n}</td><td>${cell(d, q.v.toFixed(2))}</td><td>${cell(d, wrap(q.lag).toFixed(0) + '°')}</td></tr>`;
  $('meas').innerHTML = '<tr><th>Dirección</th><th>1X [mm/s]</th><th>Fase</th></tr>' + row('H', h, 'Horizontal') + row('V', v, 'Vertical');
  const both = seen.H && seen.V;
  $('tRatio').innerHTML = both ? `${(h.v / v.v).toFixed(1)} <small>: 1</small>` : '—';
  const ov = M.spectrum(p, p.dir).overall, z = M.zone(ov, L.lim);
  $('tOv').innerHTML = `${ov.toFixed(2)} <small>mm/s · zona ${z}</small>`;
  const m = M.margin(p), known = $('curve').checked;
  $('tFn').innerHTML = known ? `${m.fn.toFixed(1)} <small>Hz · ${(m.fn * 60).toFixed(0)} CPM (${m.dir})</small>` : '¿? <small>mide o muestra la curva</small>';
  $('tMar').innerHTML = known ? `${Math.abs(m.pct).toFixed(0)} <small>% ${m.pct > 0 ? 'por encima' : 'por debajo'} de 1X</small>` : '—';
  const a = $('advice');
  if (!known) { a.className = 'alert info'; a.innerHTML = 'Mide H y V, cambia un poco la velocidad y compara amplitud y fase.'; }
  else if (Math.abs(m.pct) < 20) { a.className = 'alert bad'; a.innerHTML = `<b>⚠ Margen menor del 20 %</b>: la frecuencia natural ${m.dir} amplifica el 1X.`; }
  else { a.className = 'alert ok'; a.innerHTML = '<b>Margen suficiente</b> (≥ 20 %) a esta velocidad. Revisa el resto del rango del variador.'; }
}
function draw() { drawSweep(); drawSpec(); drawTable(); $('hdrInfo').textContent = `${M.MACHINES[p.maq].name} · ${p.rpm} RPM · ${p.dir} = ${now().v.toFixed(2)} mm/s`; }

// ------------------------------------------------------------------ animación
let last = performance.now();
function loop(t) {
  const real = (t - last) / 1000, dt = Math.min(0.05, real); last = t;
  if (ramp) {
    ramp.t += Math.min(0.4, real);          // dura 9 s también en equipos lentos
    const k = Math.min(1, ramp.t / 9);
    setRpm(ramp.from + (ramp.to - ramp.from) * k); record(); draw();
    if (k === 1) { const b = ramp.back; ramp = null; setRpm(b); seen = { H: true, V: true }; record(); draw(); }
  }
  const h = now('H'), v = now('V'), c = now();
  view.update({ rpm: p.rpm, H: h, V: v, gain: p.gain, tag: `<b>${p.dir}</b> ${c.v.toFixed(1)} mm/s ∠${wrap(c.lag).toFixed(0)}°` }, dt);
  $('vpInfo').innerHTML = `${M.MACHINES[p.maq].name} · ${M.MACHINES[p.maq].base}${ramp ? ' · <b>arranque en curso</b>' : ''}`;
  requestAnimationFrame(loop);
}
new ResizeObserver(draw).observe($('charts'));

// ------------------------------------------------------------------ lecciones
const app = {
  p, seen: (d) => !!seen[d], now, ratio, fn: () => M.fns(p), margin: (rpm) => M.margin(p, rpm), at: (rpm, d = 'H') => M.oneX(p, d, rpm),
  runs: () => runs, running: () => !!ramp, balances: () => balances, curve: () => $('curve').checked, log: () => $('log').checked,
  peak: () => trace.reduce((m, t) => (t.H > (m?.H ?? 0) ? t : m), null),
  startLesson(L) {
    const s = L.setup || {}; ramp = null; runs = 0; balances = 0;
    p.maq = $('maq').value = s.maq || 'estructura'; setE(s.e ?? M.MACHINES[p.maq].e0);
    p.brace = $('brace').value = s.brace || 'no'; p.mass = $('mass').checked = false;
    $('curve').checked = !!s.curve; $('log').checked = false; setRpm(s.rpm || M.RPM_OP);
    trace = []; seen = {}; setDir(s.dir || 'H'); record(); draw();
  },
};
const guide = new Guide(app, LESSONS, { scene: 'resmaquina', container: $('viewport'), title: 'Lecciones · resonancia en una máquina', intro: 'Las dos primeras bastan para reconocerla en la ruta (nivel CAT I). Las dos últimas la confirman y la corrigen (nivel CAT II).' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('resmaquina');
setE(p.e); setRpm(p.rpm); seen = { H: true }; record(); view.config(p); draw();
requestAnimationFrame(loop);
guide.autoStart();
