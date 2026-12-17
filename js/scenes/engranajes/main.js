import * as M from './model.js';
import { TransmissionScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawSpectrum, drawLines } from '../../core/charts.js';
import { rmsSpectrum } from '../../core/fft.js';
import { SpectrumReference } from '../../core/reference.js';
import { Sonifier, attachSoundUI } from '../../core/sound.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { mode: 'gear', rpm: 1500, z1: 20, z2: 53, fault: 'none', d1: 150, d2: 300, L: 1900, bfault: 'none', sev: 0.7, viz: 0.12 };
const v = { zoom: 'full' };
const view = new TransmissionScene($('viewport'));
const G = () => M.gearFreqs(p), B = () => M.beltFreqs(p);
let gearDirty = true, beltDirty = true, sig = null, dirty = true, hoverX = null;
const changed = () => (dirty = true);

function bind(id, fmt, after) { const el = $(id); const u = () => { p[id] = +el.value; $(id + 'Out').textContent = fmt(p[id]); after?.(); changed(); }; el.oninput = u; u(); }
bind('rpm', (x) => `${x} RPM`);
bind('z1', (x) => x, () => (gearDirty = true)); bind('z2', (x) => x, () => (gearDirty = true));
bind('d1', (x) => `${x} mm`, () => (beltDirty = true)); bind('d2', (x) => `${x} mm`, () => (beltDirty = true)); bind('L', (x) => `${x} mm`);
bind('sev', (x) => `${Math.round(x * 100)} %`); bind('viz', (x) => x.toFixed(2));
function seg(id, key, val) { p[key] = val; document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle('on', (b.dataset.f || b.dataset.m) === val)); changed(); }
document.querySelectorAll('#gfSeg button').forEach((b) => (b.onclick = () => seg('gfSeg', 'fault', b.dataset.f)));
document.querySelectorAll('#bfSeg button').forEach((b) => (b.onclick = () => seg('bfSeg', 'bfault', b.dataset.f)));
document.querySelectorAll('#machSeg button').forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
function setMode(m) {
  seg('machSeg', 'mode', m); view.setMode(m);
  $('gearBox').classList.toggle('hidden', m !== 'gear'); $('beltBox').classList.toggle('hidden', m !== 'belt');
  $('zoom').innerHTML = m === 'gear' ? '<option value="full">Completo 0–2000 Hz</option><option value="gmf">Zoom alrededor de GMF</option><option value="low">0–100 Hz</option>' : '<option value="full">0–100 Hz</option><option value="low">0–40 Hz</option>';
  v.zoom = 'full'; $('zoom').value = 'full';
  view.stage.flyTo(m === 'gear' ? [0.6, 2.9, 6.6] : [0.3, 2.4, 5.6], [0.3, 1.5, 0]);
  $('info').innerHTML = m === 'gear'
    ? '<p>En un par de engranes, cada contacto de diente produce un pulso: <b>GMF = z₁·f₁</b>. Los problemas de los engranes <b>modulan</b> la GMF:</p><ul><li><b>Excentricidad / eje doblado</b>: bandas laterales a ±f del engrane afectado.</li><li><b>Desgaste</b>: crecen 2×GMF, 3×GMF y el ruido.</li><li><b>Diente roto</b>: impacto por vuelta y muchas bandas.</li><li><b>Desalineación</b>: 2×GMF alto con bandas a 2f.</li></ul><p>Las bandas laterales se ven bien con alta resolución (zoom).</p>'
    : '<p>En transmisiones por correa: <b>f<sub>b</sub> = π·d₁·f₁ / L</b> (paso de correa), siempre menor que la velocidad de las poleas.</p><ul><li><b>Correa gastada / floja</b>: f<sub>b</sub> y armónicos (2f<sub>b</sub> domina).</li><li><b>Polea excéntrica</b>: 1X de la polea en la dirección de las correas.</li><li><b>Desalineación</b>: 1X axial alto.</li><li><b>Resonancia de la correa</b>: el tramo libre vibra como una cuerda; se cambia con la tensión.</li></ul>';
  changed();
}
$('zoom').onchange = (e) => { v.zoom = e.target.value; draw(); };
$('mk').onchange = draw; $('logY').onchange = draw;

// ------------------------------------------------------------------ señal y gráficos
function compute() {
  const t0 = performance.now() / 1000;
  if (p.mode === 'gear') { const x = M.gearSignal({ ...p, fault: p.fault, sev: p.sev }, t0); sig = { x, fs: M.FS, spec: rmsSpectrum(x), unit: 'g' }; }
  else { const r = M.beltSignal({ ...p }, t0); sig = { x: r.x, fs: r.fs, spec: rmsSpectrum(r.x), unit: 'mm/s' }; }
  const g = G(), b = B(), t = (l, val, u) => `<div class="tile"><div class="tl">${l}</div><div class="tv">${val} <small>${u}</small></div></div>`;
  if (p.mode === 'gear') {
    $('ftiles').innerHTML = t('f₁ piñón', g.f1.toFixed(2), 'Hz') + t('f₂ rueda', g.f2.toFixed(2), 'Hz') + t('GMF', g.gmf.toFixed(1), 'Hz') + t('Diente cazador', g.htf.toFixed(3), 'Hz');
    $('formula').innerHTML = `GMF = z₁·f₁ = ${p.z1}·${g.f1.toFixed(2)}<br>Relación = z₂/z₁ = ${(p.z2 / p.z1).toFixed(3)}<br>f<sub>HT</sub> = GMF·N<sub>a</sub>/(z₁·z₂), N<sub>a</sub> = ${g.na}`;
  } else {
    $('ftiles').innerHTML = t('f₁ motriz', b.f1.toFixed(2), 'Hz') + t('f₂ conducida', b.f2.toFixed(2), 'Hz') + t('Paso de correa f<sub>b</sub>', b.fb.toFixed(2), 'Hz') + t('2·f<sub>b</sub>', (2 * b.fb).toFixed(2), 'Hz');
    $('formula').innerHTML = `f<sub>b</sub> = π·d₁·f₁ / L = π·${p.d1}·${b.f1.toFixed(2)} / ${p.L}<br>f₂ = f₁·d₁/d₂`;
  }
  $('hdrInfo').textContent = p.mode === 'gear' ? `Reductor ${p.z1}/${p.z2} · ${p.rpm} RPM` : `Correa d₁=${p.d1} d₂=${p.d2} L=${p.L} mm`;
  snd.refresh();
  draw();
}
function draw() {
  if (!sig) return;
  const g = G(), b = B(), mk = [];
  let fmax, fmin = 0;
  if (p.mode === 'gear') {
    if ($('mk').checked) {
      for (let h = 1; h <= 3; h++) mk.push({ f: h * g.gmf, label: h > 1 ? `${h}GMF` : 'GMF', color: '#ffd54f' });
      if (v.zoom === 'gmf') for (let k = -3; k <= 3; k++) if (k) { mk.push({ f: g.gmf + k * g.f1, label: k === 1 ? '+f₁' : '', color: '#4fc3f7' }); mk.push({ f: g.gmf + k * g.f2, label: k === 1 ? '+f₂' : '', color: '#ce93d8' }); }
      if (v.zoom === 'low') { mk.push({ f: g.f1, label: 'f₁', color: '#4fc3f7' }); mk.push({ f: g.f2, label: 'f₂', color: '#ce93d8' }); }
    }
    fmax = v.zoom === 'full' ? 2000 : v.zoom === 'low' ? 100 : g.gmf * 1.25;
    fmin = v.zoom === 'gmf' ? g.gmf * 0.75 : 0;
  } else {
    if ($('mk').checked) { for (let h = 1; h <= 4; h++) mk.push({ f: h * b.fb, label: `${h > 1 ? h : ''}fb`, color: '#81e6a5' }); mk.push({ f: b.f1, label: 'f₁', color: '#4fc3f7' }); mk.push({ f: b.f2, label: 'f₂', color: '#ce93d8' }); }
    fmax = v.zoom === 'low' ? 40 : 100;
  }
  const df = sig.fs / sig.x.length;
  drawSpectrum($('cvSpec'), {
    ref: refSpec.get(p.mode),
    amp: sig.spec, df, fmin, fmax, f1: 0, xUnit: 'Hz', unit: sig.unit === 'g' ? 'Aceleración (g RMS)' : 'Velocidad (mm/s RMS)', unitShort: sig.unit,
    markers: mk, hoverX, log: $('logY').checked, minY: sig.unit === 'g' ? 0.02 : 0.2, peakFmt: (f) => `${f.toFixed(f < 100 ? 2 : 1)}`,
  });
  $('sTitle').textContent = v.zoom === 'gmf' ? `Espectro · zoom ${fmin.toFixed(0)}–${fmax.toFixed(0)} Hz` : 'Espectro';
  const n = Math.min(sig.x.length, Math.round(sig.fs * (p.mode === 'gear' ? 3 / g.f1 : 4 / b.fb)));
  const ts = Array.from({ length: n }, (_, i) => (i / sig.fs) * 1000);
  drawLines($('cvWave'), { series: [{ x: ts, y: Array.from(sig.x.subarray(0, n)), color: '#81e6a5', width: 1 }], xRange: [0, ts[n - 1]], symmetric: true, minSpan: 0.05, xLabel: 'Tiempo (ms)', yLabel: sig.unit });
  $('wTitle').textContent = p.mode === 'gear' ? 'Forma de onda (aceleración, 3 vueltas del piñón)' : 'Forma de onda (velocidad)';
}
const GF = { none: 'sano', wear: 'desgaste', ecc: 'rueda excéntrica', tooth: 'diente roto', mis: 'desalineado' }, BF = { none: 'sana', worn: 'correa gastada', ecc: 'polea excéntrica', mis: 'poleas desalineadas' };
const refSpec = new SpectrumReference($('zoom').parentElement, {
  getSnapshot: () => (sig ? { key: p.mode, amp: sig.spec, df: sig.fs / sig.x.length, label: p.mode === 'gear' ? `${p.z1}/${p.z2} · ${GF[p.fault]}` : BF[p.bfault] } : null),
  onChange: () => draw(),
});
const snd = new Sonifier({ getSignal: () => (sig ? { x: sig.x, fs: sig.fs } : null), ref: 1 });
snd.opts.getSignal = ((g) => () => { snd.opts.ref = p.mode === 'gear' ? 1 : 8; return g(); })(snd.opts.getSignal);
attachSoundUI($('left'), snd, { transpose: [1, 4, 8], hint: 'Engranajes: se oye el "silbido" de la frecuencia de engrane y cómo cambia con el desgaste o un diente roto (golpe por vuelta). Correas: la señal es de baja frecuencia; usa "Transponer ×4" u ×8 para oír los batidos.' });
const cv = $('cvSpec');
cv.addEventListener('mousemove', (e) => { hoverX = e.clientX - cv.getBoundingClientRect().left; draw(); });
cv.addEventListener('mouseleave', () => { hoverX = null; draw(); });

// ------------------------------------------------------------------ bucle
let th = 0, last = performance.now(), lastCalc = 0, beltU = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (gearDirty) { view.buildGears(p.z1, p.z2); gearDirty = false; view.setMode(p.mode); }
  if (beltDirty) { view.buildBelt(p.d1, p.d2); beltDirty = false; view.setMode(p.mode); }
  th += dt * p.viz * 2 * Math.PI;
  beltU += dt * p.viz * (B().fb / B().f1);
  view.update({ mode: p.mode, th1: th, fault: p.fault, sev: p.sev, bfault: p.bfault, beltU });
  $('vpInfo').textContent = p.mode === 'gear' ? `relación ${(p.z2 / p.z1).toFixed(2)} : 1` : `relación ${(p.d2 / p.d1).toFixed(2)} : 1`;
  if (dirty || now - lastCalc > 700) { compute(); lastCalc = now; dirty = false; }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  p, v, G, B,
  startLesson(L) {
    const s = L.setup || {};
    $('z1').value = 20; $('z1').dispatchEvent(new Event('input')); $('z2').value = 53; $('z2').dispatchEvent(new Event('input'));
    $('sev').value = 0.7; $('sev').dispatchEvent(new Event('input'));
    setMode(s.mode || 'gear'); seg('gfSeg', 'fault', s.fault || 'none'); seg('bfSeg', 'bfault', s.bfault || 'none');
    v.zoom = s.zoom || 'full'; $('zoom').value = v.zoom; changed();
  },
};
const guide = new Guide(app, LESSONS, { scene: 'engranajes', container: $('viewport'), title: 'Lecciones · engranajes y correas', intro: 'Frecuencia de engrane, bandas laterales, diente roto y transmisiones por correa.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('engranajes');
setMode('gear');
requestAnimationFrame(loop);
guide.autoStart();
