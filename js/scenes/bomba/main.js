import * as M from './model.js';
import { PumpScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawSpectrum, drawLines } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { kind: 'pump', rpm: 1780, Z: 6, gap: 8, unb: false, valve: 70, level: 1, filter: 1, temp: 25, viz: 0.4 };
const view = new PumpScene($('viewport'));
let s = M.state(p), sig = null, dirty = true, seed = 1, hoverX = null;
const K = () => M.KINDS[p.kind];
const fq = (q) => (p.kind === 'pump' ? q.toFixed(0) : q.toFixed(1));
const fh = (h) => (p.kind === 'pump' ? h.toFixed(1) : h.toFixed(0));

// ------------------------------------------------------------------ controles
function bind(id, fmt) {
  const el = $(id), u = () => { p[id] = +el.value; $(id + 'Out').textContent = fmt(p[id]); dirty = true; };
  el.oninput = u; u();
}
bind('rpm', (x) => `${x} RPM`);
bind('Z', (x) => `${x}`);
bind('gap', (x) => `${x} %`);
bind('valve', (x) => `${x} %`);
bind('level', (x) => `${x > 0 ? '+' : ''}${x.toFixed(2)} m`);
bind('filter', (x) => (x <= 1.05 ? 'limpio' : `×${x.toFixed(1)} pérdidas`));
bind('temp', (x) => `${x} °C`);
bind('viz', (x) => `${x.toFixed(2)}×`);
$('unb').onchange = (e) => { p.unb = e.target.checked; dirty = true; };
const setVal = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input')); };
function setKind(k) {
  if (p.kind === k && $('Z').max == M.KINDS[k].zMax) return;
  p.kind = k; const KK = M.KINDS[k];
  document.querySelectorAll('#kindSeg button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  $('rpm').min = k === 'pump' ? 900 : 600; $('rpm').max = k === 'pump' ? 1900 : 1300;
  $('Z').min = KK.zMin; $('Z').max = KK.zMax;
  setVal('rpm', KK.n0); setVal('Z', KK.zDef);
  document.querySelectorAll('.pumpOnly').forEach((e) => e.classList.toggle('off', k !== 'pump'));
  $('valveName').textContent = k === 'pump' ? 'Apertura de la válvula de descarga' : 'Apertura de la compuerta';
  $('curveTitle').textContent = k === 'pump' ? 'Curvas de la bomba y del sistema' : 'Curvas del ventilador y del sistema';
  $('tHname').textContent = KK.hName;
  dirty = true;
}
document.querySelectorAll('#kindSeg button').forEach((b) => (b.onclick = () => setKind(b.dataset.k)));
for (const id of ['smode', 'mk', 'showEta', 'showNpsh']) $(id).onchange = () => draw();

// ------------------------------------------------------------------ cálculo
function compute() {
  s = M.state(p); sig = M.acquire(p, s, seed++);
  const KK = K();
  $('tQ').innerHTML = `${fq(s.Q)} <small>${KK.qU}</small>`;
  $('tH').innerHTML = `${fh(s.H)} <small>${KK.hU}</small>`;
  $('tBep').innerHTML = `${(s.x * 100).toFixed(0)} <small>%</small>`;
  $('tEta').innerHTML = `${(s.eta * 100).toFixed(0)} <small>%</small>`;
  if (p.kind === 'pump') {
    $('tNa').innerHTML = `${s.npsha.toFixed(2)} <small>m</small>`; $('tNr').innerHTML = `${s.npshr.toFixed(2)} <small>m</small>`;
    const col = s.sigma < 1 ? '#ef5350' : s.sigma < 1.1 ? '#ffb74d' : s.sigma < 1.3 ? '#c6d63a' : '#81e6a5';
    $('tMar').innerHTML = `<span style="color:${col}">${s.sigma.toFixed(2)}</span> <small>${s.sigma < 1 ? 'cavitación desarrollada' : s.sigma < 1.1 ? 'cavitación incipiente' : s.sigma < 1.3 ? 'margen justo' : 'margen suficiente'}</small>`;
  }
  const vx = (f) => { let b = 0; const df = M.FS / M.N; for (let k = Math.round(f / df) - 3; k <= Math.round(f / df) + 3; k++) b = Math.max(b, sig.vSpec[k]); return b; };
  $('tV').innerHTML = `${sig.vRms.toFixed(2)} <small>mm/s RMS</small>`;
  $('tA').innerHTML = `${sig.aRms.toFixed(2)} <small>g RMS</small>`;
  $('t1x').innerHTML = `${vx(s.fr).toFixed(2)} <small>mm/s · ${s.fr.toFixed(1)} Hz</small>`;
  $('tBpf').innerHTML = `${vx(s.bpf).toFixed(2)} <small>mm/s · ${s.bpf.toFixed(0)} Hz</small>`;
  const msgs = [];
  if (s.Q <= 0.5) msgs.push(['#ef5350', p.kind === 'pump' ? 'Válvula prácticamente cerrada: la bomba opera "en vacío" (shut-off), el agua se calienta.' : 'Sin caudal.']);
  if (s.zone === 'POR' && !s.cav) msgs.push(['#81e6a5', `Dentro del rango de operación preferente (70–120 % del BEP).`]);
  if (s.rec > 0) msgs.push(['#ffb74d', `Caudal bajo (${(s.x * 100).toFixed(0)} % del BEP): <b>recirculación</b> en la succión y la descarga.`]);
  else if (s.zone === 'bajo') msgs.push(['#c6d63a', 'Por debajo del rango preferente: suben las fuerzas radiales y la BPF.']);
  if (s.stall > 0) msgs.push(['#ef5350', 'Zona de pendiente positiva de la curva: <b>pérdida rotativa / bombeo</b> (flujo inestable).']);
  if (s.turb > 0) msgs.push(['#ffb74d', 'Caudal muy alto ("run-out"): turbulencia y mayor NPSH requerido.']);
  if (s.cav > 0) msgs.push(['#ef5350', `<b>Cavitación</b>: NPSHa &lt; ${s.sigma < 1 ? 'NPSHr' : '1.1·NPSHr'}. Burbujas que colapsan en el impulsor.`]);
  if (s.gapF > 1.6) msgs.push(['#ffb74d', 'Holgura álabe–lengüeta pequeña: pulsaciones fuertes a la BPF.']);
  const worst = msgs.find((m) => m[0] === '#ef5350') || msgs.find((m) => m[0] === '#ffb74d') || msgs[0] || ['#81e6a5', ''];
  $('opBox').innerHTML = msgs.map((m) => `<div style="color:${m[0]}">• ${m[1]}</div>`).join('');
  $('opBox').style.borderColor = worst[0];
  $('hdrInfo').textContent = `${KK.name} · ${p.rpm} RPM · Z = ${p.Z} · ${fq(s.Q)} ${KK.qU} (${(s.x * 100).toFixed(0)} % BEP)`;
  draw();
}

// ------------------------------------------------------------------ gráficos
function draw() { drawCurves(); drawSpec(); }
function drawCurves() {
  const KK = K(), r = p.rpm / KK.n0, Qm = 2.0 * KK.Qb, n = 120, xs = [], Hm = [], Hs = [], E = [], NR = [], NA = [];
  const Hmax = KK.H0 * 1.25;
  for (let i = 0; i <= n; i++) {
    const Q = (i / n) * Qm; xs.push(Q);
    const h = M.head(p, Q); Hm.push(h > 0 ? h : NaN); Hs.push(M.sysHead(p, Q) <= Hmax ? M.sysHead(p, Q) : NaN);
    E.push(M.efficiency(p, Q) > 0 ? M.efficiency(p, Q) * KK.H0 : NaN);
    if (p.kind === 'pump') { NR.push(M.npshr(p, Q)); NA.push(M.npsha(p, Q)); }
  }
  const series = [{ x: xs, y: Hm, color: '#4fc3f7', width: 2, label: p.kind === 'pump' ? 'H bomba' : 'Δp ventilador' }, { x: xs, y: Hs, color: '#ff8a65', width: 1.6, label: 'sistema' }];
  if ($('showEta').checked) series.push({ x: xs, y: E, color: '#81e6a5', width: 1.2, dash: [5, 3], label: `η (100 % = ${KK.H0} ${KK.hU})` });
  if (p.kind === 'pump' && $('showNpsh').checked) series.push({ x: xs, y: NR, color: '#ce93d8', width: 1.4, label: 'NPSHr' }, { x: xs, y: NA, color: '#fff176', width: 1.4, label: 'NPSHa' });
  const bep = r * KK.Qb, mk = [{ x: bep, label: 'BEP', color: '#81e6a5' }, { x: 0.7 * bep, label: '70 %', color: '#3d6b4f' }, { x: 1.2 * bep, label: '120 %', color: '#3d6b4f' }];
  if (p.kind === 'fan') mk.push({ x: 0.62 * bep, label: 'pérdida', color: '#ef5350' });
  const pts = [{ x: s.Q, y: s.H, color: '#ffd54f', label: 'punto de operación', r: 6 }];
  if (p.kind === 'pump' && $('showNpsh').checked) pts.push({ x: s.Q, y: s.npsha, color: '#fff176', r: 4 }, { x: s.Q, y: s.npshr, color: '#ce93d8', r: 4 });
  drawLines($('cvCurve'), { series, xRange: [0, Qm], yRange: [0, Hmax], xLabel: `Caudal Q (${KK.qU})`, yLabel: `${KK.hName} (${KK.hU})`, markers: mk, points: pts });
}
function drawSpec() {
  if (!sig) return;
  const m = $('smode').value, acc = m === 'a', fmax = m === 'a' ? 5000 : m === 'vlow' ? 60 : 500, mk = [];
  if ($('mk').checked && !acc) {
    mk.push({ f: s.fr, label: '1X', color: '#90a4ae' }, { f: 2 * s.fr, label: '2X', color: '#90a4ae' }, { f: s.bpf, label: 'BPF', color: '#ffb74d' }, { f: 2 * s.bpf, label: '2BPF', color: '#ffb74d' });
    if (p.kind === 'fan') mk.push({ f: 0.42 * s.fr, label: '0.42X', color: '#ef5350' });
  }
  drawSpectrum($('cvSpec'), { amp: acc ? sig.aSpec : sig.vSpec, df: M.FS / M.N, fmax, f1: s.fr, xUnit: 'Hz', unit: acc ? 'Aceleración (g RMS)' : 'Velocidad (mm/s RMS)', unitShort: acc ? 'g' : 'mm/s',
    markers: mk, hoverX, minY: acc ? 0.01 : 0.2, minPeak: acc ? 0.002 : 0.05, peakFmt: acc ? (f) => `${f.toFixed(0)} Hz` : undefined, log: acc });
  $('specTitle').textContent = acc ? 'Espectro de aceleración (log)' : 'Espectro de vibración (velocidad)';
}
$('cvSpec').addEventListener('mousemove', (e) => { hoverX = e.clientX - $('cvSpec').getBoundingClientRect().left; drawSpec(); });
$('cvSpec').addEventListener('mouseleave', () => { hoverX = null; drawSpec(); });

// ------------------------------------------------------------------ bucle
let last = performance.now(), lastCalc = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (dirty) { compute(); dirty = false; lastCalc = now; } else if (now - lastCalc > 1200) { compute(); lastCalc = now; }
  const KK = K();
  view.update({ kind: p.kind, Z: p.Z, rpmViz: p.viz * (p.rpm / KK.n0), valve: p.valve, level: p.level, filter: p.filter, cav: s.cav, rec: s.rec, stall: s.stall,
    Q01: Math.min(1, s.Q / (1.6 * KK.Qb)), dt, transparent: $('transp').checked });
  $('vpInfo').textContent = `impulsor ${(p.viz * p.rpm / KK.n0).toFixed(2)} rev/s en cámara lenta · real ${p.rpm} RPM`;
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  p, get s() { return s; }, get sig() { return sig; }, K, fq, fh, setKind,
  peakV: (f) => { if (!sig) return 0; let b = 0; const df = M.FS / M.N; for (let k = Math.round(f / df) - 3; k <= Math.round(f / df) + 3; k++) b = Math.max(b, sig.vSpec[k]); return b; },
  startLesson(L) {
    const st = { kind: 'pump', valve: 70, level: 1, filter: 1, temp: 25, gap: 8, unb: false, smode: 'v', ...(L.setup || {}) };
    setKind(st.kind);
    for (const k of ['valve', 'level', 'filter', 'temp', 'gap']) setVal(k, st[k]);
    if (st.rpm) setVal('rpm', st.rpm); if (st.Z) setVal('Z', st.Z);
    $('unb').checked = st.unb; p.unb = st.unb; $('smode').value = st.smode;
    dirty = true;
  },
};
const guide = new Guide(app, LESSONS, { scene: 'bomba', container: $('viewport'), title: 'Lecciones · bombas y ventiladores', intro: 'Punto de operación y BEP, paso de álabes, cavitación con NPSH, recirculación y pérdida rotativa en ventiladores.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('bomba');
requestAnimationFrame(loop);
guide.autoStart();
