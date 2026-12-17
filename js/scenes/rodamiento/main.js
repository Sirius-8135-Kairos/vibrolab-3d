import * as M from './model.js';
import { BearingScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawSpectrum, drawLines } from '../../core/charts.js';
import { rmsSpectrum, bandpass, envelope } from '../../core/fft.js';
import { SpectrumReference } from '../../core/reference.js';
import { Sonifier, attachSoundUI } from '../../core/sound.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { g: { n: 9, d: 7.94, D: 39.04, alpha: 0 }, rpm: 1800, defect: 'none', stage: 2, viz: 0.15, hidden: false };
const v = { proc: 'env', smode: 'env', sfmax: '600', lo: 1800, hi: 3600 };
const view = new BearingScene($('viewport'));
const f1 = () => p.rpm / 60;
const F = () => M.freqs(p.g, f1());
let sig = null, dirty = true, hoverX = null;

// ------------------------------------------------------------------ controles
function bind(id, obj, key, fmt, after) {
  const el = $(id);
  const u = () => { obj[key] = +el.value; $(id + 'Out').textContent = fmt(obj[key]); after?.(); changed(); };
  el.oninput = u; u();
}
let geomDirty = true;
bind('n', p.g, 'n', (x) => x, () => (geomDirty = true));
bind('d', p.g, 'd', (x) => `${x.toFixed(2)} mm`, () => (geomDirty = true));
bind('D', p.g, 'D', (x) => `${x.toFixed(2)} mm`, () => (geomDirty = true));
bind('alpha', p.g, 'alpha', (x) => `${x}°`);
bind('rpm', p, 'rpm', (x) => `${x} RPM · ${(x / 60).toFixed(1)} Hz`);
bind('stage', p, 'stage', (x) => M.STAGES[x].name.split(' · ')[0], () => ($('stageDesc').textContent = M.STAGES[p.stage].desc));
bind('viz', p, 'viz', (x) => `${x.toFixed(2)} rev/s`);
bind('lo', v, 'lo', (x) => `${x} Hz`, () => { if (v.hi < v.lo + 200) { v.hi = v.lo + 200; $('hi').value = v.hi; $('hiOut').textContent = `${v.hi} Hz`; } });
bind('hi', v, 'hi', (x) => `${x} Hz`, () => { if (v.lo > v.hi - 200) { v.lo = v.hi - 200; $('lo').value = v.lo; $('loOut').textContent = `${v.lo} Hz`; } });
const setGeom = (g) => { for (const k of ['n', 'd', 'D', 'alpha']) { $(k).value = g[k]; $(k).dispatchEvent(new Event('input')); } };
$('btn6205').onclick = () => setGeom({ n: 9, d: 7.94, D: 39.04, alpha: 0 });
$('btn7210').onclick = () => setGeom({ n: 14, d: 12.7, D: 70, alpha: 40 });
function setDefect(d) {
  p.defect = d;
  document.querySelectorAll('#defSeg button').forEach((b) => { b.classList.toggle('on', !p.hidden && b.dataset.d === d); b.disabled = p.hidden; });
  changed();
}
document.querySelectorAll('#defSeg button').forEach((b) => (b.onclick = () => setDefect(b.dataset.d)));
for (const id of ['proc', 'smode', 'sfmax']) $(id).onchange = (e) => { v[id] = e.target.value; draw(); };
$('mk').onchange = draw; $('logY').onchange = draw;

// ------------------------------------------------------------------ señal y gráficos
function changed() { dirty = true; }
function compute() {
  const x = M.synth(p, performance.now() / 1000);
  const bp = bandpass(x, M.FS, v.lo, v.hi), env = envelope(x, M.FS, v.lo, v.hi);
  let e = 0, pk = 0; for (const s of x) { e += s * s; pk = Math.max(pk, Math.abs(s)); }
  const rms = Math.sqrt(e / x.length);
  sig = { x, bp, env, accSpec: rmsSpectrum(x), envSpec: rmsSpectrum(env), rms, cf: pk / rms };
  $('tRms').innerHTML = `${rms.toFixed(3)} <small>g</small>`; $('tCf').innerHTML = sig.cf.toFixed(2);
  const fr = F(), o = (k) => `${fr[k].toFixed(2)} <small>Hz · ${(fr[k] / f1()).toFixed(3)}X</small>`;
  $('ftiles').innerHTML = ['FTF', 'BSF', 'BPFO', 'BPFI'].map((k) => `<div class="tile"><div class="tl">${k}</div><div class="tv">${o(k)}</div></div>`).join('');
  $('hdrInfo').textContent = `${p.g.n} bolas · ${p.rpm} RPM · ${p.hidden ? 'defecto oculto' : { none: 'sano', outer: 'pista exterior', inner: 'pista interior', ball: 'bola', cage: 'jaula' }[p.defect]} · ${M.STAGES[p.stage].name}`;
  snd.refresh();
  draw();
}
function draw() {
  if (!sig) return;
  const n = Math.round(M.FS * Math.min(0.25, 8 / Math.max(F().FTF, 1)));
  const ts = Array.from({ length: n }, (_, i) => (i / M.FS) * 1000);
  const series = v.proc === 'raw' ? [{ x: ts, y: Array.from(sig.x.subarray(0, n)), color: '#81e6a5', label: 'aceleración cruda', width: 1 }]
    : v.proc === 'bp' ? [{ x: ts, y: Array.from(sig.bp.subarray(0, n)), color: '#05c3dd', label: `filtrada ${v.lo}–${v.hi} Hz`, width: 1 }]
    : [{ x: ts, y: Array.from(sig.bp.subarray(0, n)), color: '#2c4f66', label: 'filtrada', width: 1 }, { x: ts, y: Array.from(sig.env.subarray(0, n)), color: '#ffd54f', label: 'envolvente', width: 1.6 }];
  drawLines($('cvTime'), { series, xRange: [0, ts[n - 1]], symmetric: true, minSpan: 0.05, xLabel: 'Tiempo (ms)', yLabel: 'g' });
  $('tTitle').textContent = { raw: 'Paso 0 · Señal cruda', bp: 'Paso 1 · Filtrada pasa-banda', env: 'Paso 2 · Envolvente' }[v.proc];
  const fr = F(), mk = [];
  if ($('mk').checked) [['FTF', '#ba68c8'], ['BSF', '#4db6ac'], ['BPFO', '#ff8a65'], ['BPFI', '#fff176']].forEach(([k, c]) => {
    for (let h = 1; h <= 3; h++) mk.push({ f: fr[k] * h, label: (h > 1 ? h : '') + k, color: c });
  });
  if ($('mk').checked) mk.push({ f: f1(), label: '1X', color: '#90a4ae' });
  const env = v.smode === 'env';
  const fmax = +v.sfmax;
  drawSpectrum($('cvSpec'), {
    ref: refSpec.get(v.smode),
    amp: env ? sig.envSpec : sig.accSpec, df: M.FS / M.N, fmax, f1: f1(), xUnit: 'Hz',
    unit: env ? 'Envolvente (gE RMS)' : 'Aceleración (g RMS)', unitShort: env ? 'gE' : 'g', markers: fmax > 1000 ? [] : mk, hoverX,
    log: $('logY').checked, minY: 0.005, minPeak: 0.002,
  });
  $('sTitle').textContent = env ? `Paso 3 · Espectro de envolvente (banda ${v.lo}–${v.hi} Hz)` : 'Espectro de aceleración';
}
const DEFN = { none: 'sano', outer: 'pista ext.', inner: 'pista int.', ball: 'bola', cage: 'jaula' };
const refSpec = new SpectrumReference($('smode').parentElement, {
  getSnapshot: () => (sig ? { key: v.smode, amp: v.smode === 'env' ? sig.envSpec : sig.accSpec, df: M.FS / M.N, label: p.hidden ? 'defecto oculto' : `${DEFN[p.defect]} · etapa ${p.stage}` } : null),
  onChange: () => draw(),
});
const snd = new Sonifier({ getSignal: () => (sig ? { x: sig.x, fs: M.FS } : null), ref: 1.5 });
attachSoundUI($('left'), snd, { hint: 'Se oye la aceleración en el alojamiento. Compara un rodamiento sano con uno dañado y recorre las etapas de degradación: del "tic-tic" metálico de los impactos al ruido áspero de la etapa 4.' });
const cv = $('cvSpec');
cv.addEventListener('mousemove', (e) => { hoverX = e.clientX - cv.getBoundingClientRect().left; draw(); });
cv.addEventListener('mouseleave', () => { hoverX = null; draw(); });

// ------------------------------------------------------------------ animación (cinemática real en cámara lenta)
let tau = 0, last = performance.now(), lastCalc = 0, prev = null;
const wrap = (x) => Math.floor(x / (2 * Math.PI));
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (geomDirty) { view.build(p.g); geomDirty = false; prev = null; }
  tau += (dt * p.viz) / f1();
  const fr = F(), thI = 2 * Math.PI * f1() * tau, thC = 2 * Math.PI * fr.FTF * tau, spin = -2 * Math.PI * fr.BSF * tau;
  const events = [];
  if (prev && !p.hidden) {
    const Rp = view.Rp, rb = view.rb;
    for (const b of view.balls) {
      const a = thC + b.a0, ap = prev.thC + b.a0;
      if (p.defect === 'outer' && wrap(a + Math.PI / 2) !== wrap(ap + Math.PI / 2)) events.push({ x: 0, y: -(Rp + rb) });
      if (p.defect === 'inner') { const r = a - (thI - Math.PI / 2), rp = ap - (prev.thI - Math.PI / 2); if (wrap(r) !== wrap(rp)) events.push({ x: Math.cos(a) * (Rp - rb), y: Math.sin(a) * (Rp - rb) }); }
    }
    if (p.defect === 'ball') {
      const b = view.balls[0], a = thC + b.a0;
      if (Math.floor(spin / Math.PI) !== Math.floor(prev.spin / Math.PI)) {
        const out = Math.cos(spin) > 0 ? 1 : -1;
        events.push({ x: Math.cos(a) * (Rp + out * rb), y: Math.sin(a) * (Rp + out * rb) });
      }
    }
  }
  prev = { thI, thC, spin };
  view.update({ thI, thC, spin, defect: p.hidden ? 'none' : p.defect, flashOn: $('flash').checked, events, dt });
  $('vpInfo').textContent = `eje ${p.viz.toFixed(2)} rev/s (cámara lenta) · jaula ${(p.viz * fr.FTF / f1()).toFixed(3)} rev/s`;
  if (dirty || now - lastCalc > 700) { compute(); lastCalc = now; dirty = false; }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  p, v, F, f1, cf: () => (sig ? sig.cf : 0), stageDesc: () => `<b>${M.STAGES[p.stage].name}.</b> ${M.STAGES[p.stage].desc}`,
  startLesson(L) {
    const s = L.setup || {};
    setGeom({ n: 9, d: 7.94, D: 39.04, alpha: 0 });
    p.hidden = !!s.hidden; setDefect(s.defect || 'none');
    $('stage').value = s.stage || 2; $('stage').dispatchEvent(new Event('input'));
    for (const k of ['proc', 'smode', 'sfmax']) { v[k] = s[k] || { proc: 'env', smode: 'env', sfmax: '600' }[k]; $(k).value = v[k]; }
    for (const k of ['lo', 'hi']) { $(k).value = s[k] || { lo: 1800, hi: 3600 }[k]; $(k).dispatchEvent(new Event('input')); }
    changed();
  },
  conclude(L) { if (L.setup?.hidden) { p.hidden = false; setDefect(p.defect); } },
  exitGuide() { if (p.hidden) { p.hidden = false; setDefect(p.defect); } },
};
const guide = new Guide(app, LESSONS, { scene: 'rodamiento', container: $('viewport'), title: 'Lecciones · rodamiento ampliado', intro: 'Cinemática, demodulación (envolvente), etapas de falla y un desafío de identificación.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('rodamiento');
setDefect('none');
requestAnimationFrame(loop);
guide.autoStart();
