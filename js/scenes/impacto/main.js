import * as M from './model.js';
import { ImpactScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const st = { tip: 'plastic', pt: 'A', resp: 'A', dbl: false, mode: -1, hits: 0, lastHit: null, hitsAt: {} };
const avg = new M.FrfAverager();
const view = new ImpactScene($('viewport'));
let res = null, ring = null;     // ring = {t, amps:[]} para animar la respuesta en 3D

function setTip(t) {
  st.tip = t; view.setTip(t);
  document.querySelectorAll('#tipSeg button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  const bw = 1 / M.TIPS[t].Tc;
  $('tipNote').innerHTML = `${M.TIPS[t].name}: pulso de ${(M.TIPS[t].Tc * 1000).toFixed(1)} ms → excita bien hasta ≈ <b>${bw < 1000 ? bw.toFixed(0) : (bw / 1000).toFixed(1) + ' k'} Hz</b>.`;
  avg.reset(); res = null; draw();
}
document.querySelectorAll('#tipSeg button').forEach((b) => (b.onclick = () => setTip(b.dataset.t)));
document.querySelectorAll('#modeSeg button').forEach((b) => (b.onclick = () => { st.mode = +b.dataset.m; document.querySelectorAll('#modeSeg button').forEach((x) => x.classList.toggle('on', x === b)); }));
$('pt').onchange = (e) => { st.pt = e.target.value; avg.reset(); res = null; draw(); };
$('resp').onchange = (e) => { st.resp = e.target.value; avg.reset(); res = null; draw(); };
$('dbl').onchange = (e) => (st.dbl = e.target.checked);
$('btnReset').onclick = () => { avg.reset(); res = null; draw(); };
$('logY').onchange = draw;
$('btnHit').onclick = hit;
view.onPoint = (k) => { if (k !== st.pt) { st.pt = k; $('pt').value = k; avg.reset(); res = null; } hit(); };

function hit() {
  view.strike(st.pt);
  setTimeout(() => {
    avg.add(st.pt, st.resp, st.tip, st.dbl); res = avg.result();
    st.lastHit = M.timeSignals(st.pt, st.resp, st.tip, st.dbl); st.hits++; st.hitsAt[st.pt] = (st.hitsAt[st.pt] || 0) + 1;
    // amplitudes modales para la animación 3D
    ring = { t: 0, amps: M.MODES.map((m) => { const p = M.POINTS[st.pt]; return (m.dir === p.dir ? m.shape(p.s) : 0) * M.forceSpec(st.tip, m.fn, st.dbl); }) };
    draw();
  }, 250);
}

function peaks() {
  if (!res) return [];
  const out = [];
  for (let i = 2; i < M.NF - 2; i++) {
    const a = res.mag[i];
    if (!(a > res.mag[i - 1] && a >= res.mag[i + 1] && a > res.mag[i - 2] && a > 0.02 && res.coh[i] > 0.7)) continue;
    // prominencia: el pico debe superar ~1.7 veces el nivel medio de su entorno (±40 líneas)
    let sum = 0, n = 0;
    for (let j = Math.max(0, i - 40); j <= Math.min(M.NF - 1, i + 40); j++) if (Math.abs(j - i) > 4) { sum += res.mag[j]; n++; }
    if (a > 1.7 * (sum / n)) out.push({ f: M.freqAxis[i], a });
  }
  // fusiona máximos locales cercanos (rizado del ruido): se queda con el mayor dentro de ±10 %
  const acc = [];
  for (const p of out.sort((a, b) => b.a - a.a)) if (!acc.some((q) => Math.abs(q.f - p.f) < 0.1 * q.f)) acc.push(p);
  return acc.slice(0, 4).sort((a, b) => a.f - b.f);
}

function draw() {
  const f = M.freqAxis, mk = [{ x: M.RUN_HZ, label: '1X', color: '#ef5350' }, { x: 2 * M.RUN_HZ, label: '2X', color: '#ef9a9a' }];
  if (st.lastHit) {
    const { F, X, fs } = st.lastHit, ts = Array.from(F, (_, i) => (i / fs) * 1000);
    drawLines($('cvF'), { series: [{ x: ts.slice(0, 120), y: Array.from(F.subarray(0, 120)), color: '#ffb74d', label: 'fuerza [N]', width: 1.6 }], xRange: [0, ts[119]], yRange: [-50, 800], yLabel: 'N', top: 8, legend: true });
    drawLines($('cvX'), { series: [{ x: ts, y: Array.from(X), color: '#05c3dd', label: 'aceleración [m/s²]', width: 1 }], xRange: [0, ts[ts.length - 1]], symmetric: true, xLabel: 'Tiempo (ms)', yLabel: 'm/s²', top: 8 });
  } else { drawLines($('cvF'), { series: [], xRange: [0, 60], yRange: [0, 1], yLabel: 'N', top: 8 }); drawLines($('cvX'), { series: [], xRange: [0, 600], yRange: [-1, 1], xLabel: 'Tiempo (ms) — pulsa Golpear', yLabel: 'm/s²', top: 8 }); }
  const log = $('logY').checked;
  if (res) {
    const pk = peaks();
    drawLines($('cvFrf'), { series: [{ x: f, y: Array.from(res.mag, (v) => Math.max(v, 1e-4)), color: '#05c3dd', label: '|H| acelerancia', width: 1.6 }], xRange: [0, M.FMAX],
      yRange: log ? [1e-3, 3] : undefined, logY: log, zeroBase: !log, xLabel: 'Frecuencia (Hz)', yLabel: '(m/s²)/N', markers: mk,
      points: pk.map((p) => ({ x: p.f, y: p.a, color: '#ffd54f', label: `${p.f.toFixed(1)} Hz` })), yFmt: (v) => (v < 0.01 ? v.toExponential(0) : v.toFixed(2)) });
    drawLines($('cvPh'), { series: [{ x: f, y: Array.from(res.ph), color: '#ce93d8', label: 'fase [°]', width: 1.2 }], xRange: [0, M.FMAX], yRange: [-180, 180], yTicks: [-180, -90, 0, 90, 180], yLabel: '°', markers: mk, top: 8 });
    drawLines($('cvCoh'), { series: [{ x: f, y: Array.from(res.coh), color: '#81e6a5', label: 'coherencia γ²', width: 1.4 }], xRange: [0, M.FMAX], yRange: [0, 1.05], xLabel: 'Frecuencia (Hz)', yLabel: 'γ²', top: 8 });
    $('tC').textContent = (res.coh.reduce((s, v) => s + v, 0) / M.NF).toFixed(2);
    $('peaks').innerHTML = '<tr><th>Pico</th><th>f [Hz]</th><th>CPM</th><th>vs 1X</th></tr>' + pk.map((p, i) => {
      const r = p.f / M.RUN_HZ, near = Math.abs(r - 1) < 0.15 || Math.abs(r - 2) < 0.3;
      return `<tr><td>${i + 1}</td><td>${p.f.toFixed(1)}</td><td>${(p.f * 60).toFixed(0)}</td><td style="color:${near ? '#ff8a65' : '#81e6a5'}">${r.toFixed(2)}X${near ? ' ⚠' : ''}</td></tr>`;
    }).join('');
  } else {
    for (const id of ['cvFrf', 'cvPh', 'cvCoh']) drawLines($(id), { series: [], xRange: [0, M.FMAX], yRange: [0, 1], xLabel: 'Frecuencia (Hz)', markers: mk });
    $('tC').textContent = '—'; $('peaks').innerHTML = '';
  }
  $('tN').textContent = avg.n;
  $('frfTitle').textContent = `FRF ${st.pt}→${st.resp === 'A' ? 'X' : 'Z'} · ${M.TIPS[st.tip].name} · ${avg.n} promedio(s)`;
  $('hdrInfo').textContent = `Golpe en ${M.POINTS[st.pt].name} · respuesta ${st.resp === 'A' ? 'X' : 'Z'}`;
}

// ------------------------------------------------------------------ animación
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const T = now / 1000;
  let defl;
  if (st.mode >= 0) { const m = M.MODES[st.mode], a = 0.18 * Math.sin(2 * Math.PI * 0.8 * T); defl = (s) => ({ x: m.dir === 'x' ? a * m.shape(s) : 0, z: m.dir === 'z' ? a * m.shape(s) : 0 }); $('vpInfo').textContent = `Modo ${st.mode + 1}: ${m.name} · ${m.fn} Hz`; }
  else if (ring) {
    ring.t += dt * 0.08;   // cámara lenta
    const amps = M.MODES.map((m, k) => ring.amps[k] * 0.06 * Math.exp(-m.zeta * 2 * Math.PI * m.fn * ring.t) * Math.sin(2 * Math.PI * m.fn * ring.t));
    defl = (s) => { let x = 0, z = 0; M.MODES.forEach((m, k) => { if (m.dir === 'x') x += amps[k] * m.shape(s); else z += amps[k] * m.shape(s); }); return { x, z }; };
    $('vpInfo').textContent = 'Respuesta libre tras el golpe (cámara lenta ×12)';
  } else { defl = () => ({ x: 0, z: 0 }); $('vpInfo').textContent = 'Elige punta y punto, y golpea'; }
  view.update({ defl, sel: st.pt }, dt);
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  st, avg: () => avg.n, peaks, coh: () => (res ? res.coh.reduce((s, v) => s + v, 0) / M.NF : 0),
  startLesson(L) {
    const s = L.setup || {};
    setTip(s.tip || 'plastic'); st.pt = s.pt || 'A'; $('pt').value = st.pt; st.resp = s.resp || 'A'; $('resp').value = st.resp;
    st.dbl = false; $('dbl').checked = false; st.hits = 0; st.hitsAt = {}; st.lastHit = null; avg.reset(); res = null; draw();
  },
};
const guide = new Guide(app, LESSONS, { scene: 'impacto', container: $('viewport'), title: 'Lecciones · prueba de impacto', intro: 'Punta del martillo, FRF, coherencia, frecuencias naturales y formas modales.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('impacto');
setTip('plastic'); draw();
requestAnimationFrame(loop);
guide.autoStart();
