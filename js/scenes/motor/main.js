import * as M from './model.js';
import { MotorScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawSpectrum, drawLines } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { fL: 60, poles: 4, load: 100, fault: 'none', sev: 0.6, bars: 2, viz: 0.3, hidden: false };
const st = { powered: true, rpm: null, cutT: 0 };   // rpm != null durante la parada libre
const view = new MotorScene($('viewport'));
let cur = null, vib = null, dirty = true, seed = 1, hovC = null, hovV = null;

// ------------------------------------------------------------------ controles
$('fault').innerHTML = Object.entries(M.FAULTS).map(([k, f]) => `<option value="${k}">${f.name}</option>`).join('');
function bind(id, key, fmt) {
  const el = $(id), u = () => { p[key] = +el.value; $(id + 'Out').textContent = fmt(p[key]); dirty = true; };
  el.oninput = u; u();
}
bind('load', 'load', (x) => `${x} %`);
bind('bars', 'bars', (x) => `${x} de ${M.BARS}`);
bind('sev', 'sev', (x) => `${Math.round(x * 100)} %`);
bind('viz', 'viz', (x) => `${x.toFixed(2)} rev/s`);
for (const id of ['fL', 'poles']) $(id).onchange = (e) => { p[id] = +e.target.value; dirty = true; };
function setFault(f) {
  p.fault = f; $('fault').value = f;
  $('barsCtl').classList.toggle('hidden', f !== 'bars' || p.hidden);
  $('sevCtl').classList.toggle('hidden', f === 'none' || f === 'bars' || p.hidden);
  dirty = true;
}
$('fault').onchange = (e) => setFault(e.target.value);
for (const id of ['cRange', 'acq', 'vRange', 'mkC', 'mkV']) $(id).onchange = () => { if (id === 'acq') dirty = true; else draw(); };
function setPower(on) {
  if (on === st.powered) return;
  st.powered = on;
  if (!on) { st.rpm = M.speeds(p).nr; st.cutT = 0; } else st.rpm = null;
  $('btnPower').textContent = on ? '⚡ Cortar alimentación' : '🔌 Reconectar';
  $('btnPower').classList.toggle('warn', on); $('btnPower').classList.toggle('primary', !on);
  dirty = true;
}
$('btnPower').onclick = () => setPower(!st.powered);

// ------------------------------------------------------------------ adquisición y gráficos
const sp = () => M.speeds(p, st.rpm);
const N = () => M.ACQ[$('acq').value];
function compute() {
  const s = sp(), n = N();
  if (st.powered) {
    const { lines, I1 } = M.currentLines(p, s);
    const a = M.acquire(lines, n, 0.6, seed);
    cur = { ...a, I1, lines, s };
  } else cur = null;
  const vl = M.vibLines(p, s, st.powered);
  vib = { ...M.acquire(vl, n, 0.05, seed + 7), lines: vl, s };
  seed++;
  let e = 0; for (const l of vl) e += l.a * l.a;
  // indicadores
  $('tNs').innerHTML = `${s.ns.toFixed(0)} <small>RPM</small>`;
  $('tNr').innerHTML = `${s.nr.toFixed(0)} <small>RPM · ${s.fr.toFixed(2)} Hz</small>`;
  $('tS').innerHTML = st.powered ? `${(s.s * 100).toFixed(2)} <small>%</small>` : '—';
  $('tFp').innerHTML = st.powered ? `${s.fp.toFixed(2)} <small>Hz</small>` : '—';
  $('tI').innerHTML = cur ? `${cur.I1.toFixed(1)} <small>A</small>` : '0 <small>A</small>';
  $('tV').innerHTML = `${Math.sqrt(e).toFixed(2)} <small>mm/s RMS</small>`;
  const db = lsbDb();
  if (db == null) { $('tDb').textContent = '—'; $('sevBox').innerHTML = st.powered ? '' : 'Sin alimentación: no hay corriente que analizar.'; $('sevBox').style.borderColor = '#555'; }
  else {
    const sv = M.barSeverity(db);
    $('tDb').innerHTML = `${db.toFixed(1)} <small>dB</small>`;
    $('sevBox').innerHTML = `<b style="color:${sv.color}">${sv.txt}</b>${p.load < 50 ? '<br><span class="note">⚠ Carga baja: las bandas se acercan a f<sub>L</sub> y bajan de nivel. Mide con más del 70 % de carga.</span>' : ''}`;
    $('sevBox').style.borderColor = sv.color;
  }
  $('hdrInfo').textContent = `${p.poles} polos · ${p.fL} Hz · carga ${p.load} % · ${p.hidden ? 'condición oculta' : M.FAULTS[p.fault].name}${st.powered ? '' : ' · SIN ALIMENTACIÓN'}`;
  $('powerNote').textContent = st.powered ? 'Motor alimentado.' : `Parada libre: ${s.nr.toFixed(0)} RPM. Lo magnético desapareció al instante.`;
  draw();
}
/** diferencia en dB entre fL y la banda inferior fL(1−2s), medida en el espectro (si se resuelve) */
function lsbDb() {
  if (!cur) return null;
  const f0 = M.peakNear(cur.spec, cur.df, p.fL, 0.3), fl = p.fL * (1 - 2 * cur.s.s);
  if (p.fL - fl < 2.5 * cur.df) return null;                 // no se separa de la fundamental con esta resolución
  const sb = M.peakNear(cur.spec, cur.df, fl, Math.max(cur.df, 0.08));
  return 20 * Math.log10(f0.a / sb.a);
}
const dbOf = (a) => 20 * Math.log10(Math.max(a, 1e-9) / cur.I1);
function draw() {
  drawCur(); drawVib();
}
function drawCur() {
  const cv = $('cvCur');
  if (!cur) { drawLines(cv, { series: [], xRange: [0, 1], yRange: [-90, 0], xLabel: 'Frecuencia (Hz)', yLabel: 'dB' }); $('cHov').textContent = 'sin corriente (alimentación cortada)'; return; }
  const r = $('cRange').value, fL = p.fL;
  const [x0, x1] = r === 'zoom' ? [fL - 8, fL + 8] : [0, +r];
  const k0 = Math.max(1, Math.floor(x0 / cur.df)), k1 = Math.min(cur.spec.length - 1, Math.ceil(x1 / cur.df));
  const xs = [], ys = [];
  for (let k = k0; k <= k1; k++) { xs.push(k * cur.df); ys.push(dbOf(cur.spec[k])); }
  const s = cur.s, mk = [];
  if ($('mkC').checked) {
    const add = (f, label, color) => mk.push({ x: f, label, color });
    add(fL * (1 - 2 * s.s), 'fL(1−2s)', '#ff8a65'); add(fL * (1 + 2 * s.s), 'fL(1+2s)', '#ff8a65');
    add(fL - s.fr, 'fL−fr', '#ba68c8'); add(fL + s.fr, 'fL+fr', '#ba68c8');
    if (r !== 'zoom') { add(3 * fL, '3fL', '#fff176'); const b = fL * (M.BARS * (1 - s.s)) / (p.poles / 2); add(b - fL, 'PSH−', '#4db6ac'); add(b + fL, 'PSH+', '#4db6ac'); }
  }
  const res = drawLines(cv, { series: [{ x: xs, y: ys, color: '#4fc3f7', width: 1.2 }], xRange: [x0, x1], yRange: [-95, 5], xLabel: 'Frecuencia (Hz)', yLabel: 'dB (0 = f_L)', markers: mk, legend: false,
    hlines: [{ y: -54, color: '#2ecc7188', label: '−54 dB' }, { y: -42, color: '#f39c1288', label: '−42 dB' }] });
  if (hovC != null && hovC > res.L && hovC < res.L + res.pw) {
    const f = x0 + ((hovC - res.L) / res.pw) * (x1 - x0), pk = M.peakNear(cur.spec, cur.df, f, Math.max(2 * cur.df, (x1 - x0) / 300));
    $('cHov').textContent = `${pk.f.toFixed(2)} Hz · ${dbOf(pk.a).toFixed(1)} dB · ${pk.a.toFixed(3)} A`;
  } else $('cHov').textContent = '';
}
function drawVib() {
  const r = $('vRange').value, s = vib.s, fL = p.fL, mk = [];
  const zoom = r === 'zoom2';
  if ($('mkV').checked) {
    const add = (f, label, color) => mk.push({ f, label, color });
    add(s.fr, '1X', '#90a4ae'); add(2 * s.fr, '2X', '#90a4ae');
    if (st.powered || zoom) add(2 * fL, '2fL', '#fff176');
    if (zoom || +r <= 140) for (let h = 3; h <= 5; h++) if (h * s.fr < (zoom ? 2 * fL + 6 : +r)) add(h * s.fr, `${h}X`, '#607d8b');
  }
  drawSpectrum($('cvVib'), {
    amp: vib.spec, df: vib.df, fmax: zoom ? 2 * fL + 6 : +r, fmin: zoom ? 2 * fL - 6 : 0, f1: s.fr, xUnit: 'Hz', unit: 'Velocidad (mm/s RMS)', unitShort: 'mm/s',
    markers: mk, hoverX: hovV, minY: 0.3, minPeak: 0.05, peakFmt: (f) => `${f.toFixed(zoom ? 2 : 1)} Hz`,
  });
}
$('cvCur').addEventListener('mousemove', (e) => { hovC = e.clientX - $('cvCur').getBoundingClientRect().left; drawCur(); });
$('cvCur').addEventListener('mouseleave', () => { hovC = null; drawCur(); });
$('cvVib').addEventListener('mousemove', (e) => { hovV = e.clientX - $('cvVib').getBoundingClientRect().left; drawVib(); });
$('cvVib').addEventListener('mouseleave', () => { hovV = null; drawVib(); });

// ------------------------------------------------------------------ animación
let last = performance.now(), lastCalc = 0, fieldAng = 0, rotorAng = 0, shakeT = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!st.powered) {
    st.cutT += dt;
    const before = st.rpm; st.rpm = Math.max(0, st.rpm - dt * (40 + st.rpm * 0.12));
    if (Math.floor(before / 60) !== Math.floor(st.rpm / 60) || (st.rpm === 0 && before > 0)) dirty = true;
  }
  const s = sp(), pp = p.poles / 2;
  // cámara lenta: el campo gira a p.viz rev/s (mecánicas); el rotor, más lento según el deslizamiento (exagerable)
  const slipShow = st.powered ? Math.min(0.9, s.s * ($('slipX').checked ? 10 : 1)) : 0;
  const k = p.viz / s.fsync;
  if (st.powered) fieldAng += 2 * Math.PI * p.viz * dt;
  const rotorRev = st.powered ? p.viz * (1 - slipShow) : (k * s.nr) / 60;
  rotorAng += 2 * Math.PI * rotorRev * dt;
  shakeT += dt;
  const hide = p.hidden;
  const ecc = hide ? 'none' : p.fault === 'ecc_s' ? 'static' : p.fault === 'ecc_d' ? 'dynamic' : 'none';
  view.update({ fieldAng, rotorAng, pp, powered: st.powered, ecc, eccAmt: p.sev, broken: !hide && p.fault === 'bars' ? p.bars : 0, cut: $('cut').checked,
    coilHeat: !hide && p.fault === 'stator' ? p.sev : 0, shake: { y: 0, z: 0 } });
  $('vpInfo').innerHTML = st.powered
    ? `campo ${p.viz.toFixed(2)} rev/s · rotor ${rotorRev.toFixed(3)} rev/s (cámara lenta${$('slipX').checked ? ', deslizamiento ×10' : ''})`
    : `sin alimentación · rotor ${s.nr.toFixed(0)} RPM reales`;
  if (dirty || now - lastCalc > 900) { compute(); lastCalc = now; dirty = false; }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  p, st, sp, lsbDb, get cur() { return cur; }, get vib() { return vib; },
  peakV: (f, tol = 0.3) => (vib ? M.peakNear(vib.spec, vib.df, f, tol) : { f: 0, a: 0 }),
  peakC: (f, tol = 0.2) => (cur ? { ...M.peakNear(cur.spec, cur.df, f, tol), db: dbOf(M.peakNear(cur.spec, cur.df, f, tol).a) } : null),
  setFault, setPower,
  startLesson(L) {
    const s = { fL: 60, poles: 4, load: 100, fault: 'none', sev: 0.6, bars: 2, acq: '25.6', cRange: 'zoom', vRange: '140', ...(L.setup || {}) };
    setPower(true);
    p.hidden = !!s.hidden;
    for (const k of ['fL', 'poles']) { p[k] = s[k]; $(k).value = s[k]; }
    for (const k of ['load', 'bars', 'sev']) { $(k).value = s[k]; $(k).dispatchEvent(new Event('input')); }
    for (const k of ['acq', 'cRange', 'vRange']) $(k).value = s[k];
    $('fault').disabled = p.hidden;
    setFault(s.fault); dirty = true;
  },
  conclude(L) { if (L.setup?.hidden) { p.hidden = false; $('fault').disabled = false; setFault(p.fault); } },
  exitGuide() { if (p.hidden) { p.hidden = false; $('fault').disabled = false; setFault(p.fault); } },
};
const guide = new Guide(app, LESSONS, { scene: 'motor', container: $('viewport'), title: 'Lecciones · motor eléctrico y MCSA', intro: 'Deslizamiento, barras rotas, excentricidad, 2fL frente a 2X y un desafío de diagnóstico.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('motor');
setFault('none');
requestAnimationFrame(loop);
guide.autoStart();
