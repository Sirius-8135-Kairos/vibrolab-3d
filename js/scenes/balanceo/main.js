import * as B from './model.js';
import { BalanceScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawPolar } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const { C, ROTOR } = B;
const rotor = new B.Rotor();
const view = new BalanceScene($('viewport'));
let weights = [];            // [{deg, g}]
let runs = [];               // [{n, weights, amp, phase, vec, ok}]
let selected = null;
let reading = null;          // última medición
const sim = { mode: 'idle', t: 0, speed: 0, angle: 0 };
const fmtV = (m) => `${m.amp.toFixed(2)} mm/s ∠ ${m.phase.toFixed(0)}°`;
const fmtW = (ws) => (ws.length ? ws.map((w) => `${w.g.toFixed(1)} g @ ${w.deg}°`).join(' + ') : 'sin masas');
const trialSugg = B.trialMassSuggestion();

// ------------------------------------------------------------------ datos fijos
$('tM').innerHTML = `${ROTOR.M} <small>kg</small>`;
$('tN').innerHTML = `${ROTOR.rpm} <small>RPM</small>`;
$('tR').innerHTML = `${ROTOR.r} <small>mm</small>`;
$('fUper').textContent = `${B.Uper().toFixed(0)} g·mm`;
$('fUperG').textContent = `${(B.Uper() / ROTOR.r).toFixed(1)} g`;
$('fTrial').textContent = `${trialSugg.toFixed(1)} g`;

// ------------------------------------------------------------------ análisis de corridas
const O = () => runs.find((r) => r.weights.length === 0) || null;
const trialRun = () => { const o = O(); if (!o) return null; return runs.find((r) => r.n > o.n && r.weights.length > 0) || null; };
function calc() {
  const o = O(), t = trialRun();
  if (!o || !t) return null;
  const s = B.solve(o, t, t.weights);
  if (!s) return null;
  return { ...s, O: o, OT: t, splitRemove: B.split(s.remove), splitKeep: B.split(s.keep) };
}
/** vibración prevista con las masas actuales según el α estimado */
function predicted() {
  const c = calc(); if (!c) return null;
  const V = C.add(c.O.vec, C.mul(c.alpha, B.weightsVec(weights)));
  return { amp: C.abs(V), phase: C.arg(V), vec: V };
}
const tolVib = () => { const c = calc(); return c ? C.abs(c.alpha) * B.Uper() : null; };

// ------------------------------------------------------------------ UI
function refresh() {
  view.setWeights(weights, selected);
  $('wlist').innerHTML = weights.length ? weights.map((w) => `<div><span>Agujero ${w.deg}°</span><b>${w.g.toFixed(1)} g</b></div>`).join('') : '<span class="note">No hay masas colocadas.</span>';
  const idle = sim.mode === 'idle';
  $('btnRun').disabled = !idle; $('btnClearW').disabled = !idle || !weights.length;
  // agujero seleccionado
  if (selected == null) $('holeBox').innerHTML = 'Ningún agujero seleccionado.';
  else {
    const cur = weights.find((w) => w.deg === selected);
    const c = calc();
    let sugg = cur ? cur.g : trialSugg;
    if (!cur && c && $('showCalc').checked) { const sp = c.splitRemove.find((x) => x.deg === selected); if (sp && sp.g > 0.05) sugg = sp.g; }
    $('holeBox').innerHTML = `<b>Agujero ${selected}°</b> ${cur ? `· tiene ${cur.g.toFixed(1)} g` : ''}<br>
      Masa: <input type="number" id="massIn" min="0.5" max="200" step="0.1" value="${sugg.toFixed(1)}"> g
      <button class="btn sm primary" id="btnPut">${cur ? 'Actualizar' : 'Colocar'}</button> ${cur ? '<button class="btn sm" id="btnDel">Quitar</button>' : ''}`;
    $('btnPut').onclick = () => {
      const g = parseFloat($('massIn').value); if (!(g > 0)) return;
      weights = weights.filter((w) => w.deg !== selected).concat([{ deg: selected, g }]).sort((a, b) => a.deg - b.deg);
      refresh();
    };
    if (cur) $('btnDel').onclick = () => { weights = weights.filter((w) => w.deg !== selected); refresh(); };
  }
  // tabla de corridas
  const o = O(), t = trialRun();
  $('runs').innerHTML = '<tr><th>#</th><th>Tipo</th><th>Masas instaladas</th><th>Amplitud</th><th>Fase</th></tr>' + runs.map((r) => {
    const type = r === o ? 'Original (O)' : r === t ? 'Prueba (O+T)' : 'Verificación';
    return `<tr><td>${r.n}</td><td>${type}</td><td>${fmtW(r.weights)}</td><td><b>${r.amp.toFixed(2)}</b> mm/s</td><td>${r.phase.toFixed(0)}°</td></tr>`;
  }).join('');
  const last = runs[runs.length - 1];
  if (last && o && last !== o && last !== t) {
    const red = (1 - last.amp / o.amp) * 100;
    $('result').innerHTML = last.ok
      ? `<div class="alert ok success">✔ <b>Rotor balanceado</b> dentro de la tolerancia G 6.3 en ${runs.length} corridas. Reducción de la vibración: <b>${red.toFixed(0)} %</b> (${o.amp.toFixed(2)} → ${last.amp.toFixed(2)} mm/s).</div>`
      : `<div class="alert bad">Vibración residual ${last.amp.toFixed(2)} mm/s (reducción ${red.toFixed(0)} %). Todavía fuera de tolerancia${tolVib() ? ` (objetivo ≲ ${tolVib().toFixed(2)} mm/s)` : ''}. Puedes hacer una corrección de ajuste ("trim") con el mismo α.</div>`;
  } else $('result').innerHTML = '';
  $('hdrInfo').textContent = `Corridas: ${runs.length} · masas instaladas: ${weights.reduce((s, w) => s + w.g, 0).toFixed(1)} g`;
  renderCalc(); drawPolarChart();
}

function renderCalc() {
  const o = O(), t = trialRun(), c = calc(), show = $('showCalc').checked;
  let h = '';
  h += `<span class="k">1 · Original</span>${o ? `O = <b>${fmtV(o)}</b>` : '<span class="note">Mide la corrida original sin masas.</span>'}`;
  h += `<span class="k">2 · Con masa de prueba</span>${t ? `O+T = <b>${fmtV(t)}</b><br>masa de prueba: ${fmtW(t.weights)}` : '<span class="note">Coloca una masa de prueba y mide.</span>'}`;
  if (c) {
    if (show) {
      const ag = C.mul(c.alpha, { re: ROTOR.r, im: 0 });
      h += `<span class="k">3 · Efecto y coeficiente</span>T = (O+T) − O = <b>${C.abs(c.T).toFixed(2)} mm/s ∠ ${C.arg(c.T).toFixed(0)}°</b> (${(c.effect * 100).toFixed(0)} % de O)`;
      if (c.effect < 0.25) h += '<div class="alert bad">⚠ El efecto de la masa de prueba es pequeño (&lt; 25 %): el cálculo será poco fiable con ruido. Usa una masa mayor.</div>';
      h += `<br>α = T / m<sub>p</sub> = <b>${C.abs(ag).toFixed(3)} mm/s por g ∠ ${C.arg(ag).toFixed(0)}°</b>`;
      h += `<span class="k">4 · Corrección (retirando la prueba)</span>m<sub>c</sub> = −O / α = <b>${c.remove.g.toFixed(1)} g ∠ ${c.remove.deg.toFixed(0)}°</b>`;
      h += `<br>Dividida en agujeros: <b>${c.splitRemove.map((s) => `${s.g.toFixed(1)} g @ ${s.deg}°`).join(' + ')}</b>`;
      h += `<span class="k">Alternativa (dejando la prueba)</span>${c.keep.g.toFixed(1)} g ∠ ${c.keep.deg.toFixed(0)}° → ${c.splitKeep.map((s) => `${s.g.toFixed(1)} g @ ${s.deg}°`).join(' + ')}`;
      const p = predicted();
      h += `<span class="k">Previsto con las masas actuales</span><b>${p.amp.toFixed(2)} mm/s</b> (tolerancia ≈ ${tolVib().toFixed(2)} mm/s)`;
    } else {
      h += `<span class="k">3 · Tu cálculo</span><div class="formula">T = (O+T) − O<br>α = T / m<sub>p</sub>   (como vectores)<br>m<sub>c</sub> = −O / α  → |m<sub>c</sub>| = |O|/|α|, ∠m<sub>c</sub> = ∠O + 180° − ∠α</div>
        <span class="note">Usa el diagrama polar para obtener T gráficamente. Activa "mostrar" para comprobar tu resultado.</span>`;
    }
  }
  $('calc').innerHTML = h;
}

function drawPolarChart() {
  const o = O(), t = trialRun(), c = calc(), vecs = [];
  const all = runs.map((r) => r.amp); if (reading) all.push(reading.amp);
  const max = Math.max(1, ...all) * 1.2;
  if (o) vecs.push({ amp: o.amp, deg: o.phase, color: '#4fc3f7', label: 'O' });
  if (t) {
    vecs.push({ amp: t.amp, deg: t.phase, color: '#ffb74d', label: 'O+T' });
    vecs.push({ amp: C.abs(c.T), deg: C.arg(c.T), color: '#81e6a5', label: 'T', from: { amp: o.amp, deg: o.phase }, dash: [5, 4] });
  }
  runs.filter((r) => r !== o && r !== t).forEach((r, i) => vecs.push({ amp: r.amp, deg: r.phase, color: r.ok ? '#2ecc71' : '#ef5350', label: `V${i + 1}` }));
  if (c && $('showCalc').checked && weights.length) { const p = predicted(); vecs.push({ amp: p.amp, deg: p.phase, color: '#9e9e9e', label: 'previsto', dash: [3, 3], width: 1.5 }); }
  drawPolar($('cvPolar'), { max, unit: 'mm/s', vectors: vecs, rings: tolVib() ? [{ r: tolVib(), color: '#2ecc71', label: 'tolerancia' }] : [] });
}

// ------------------------------------------------------------------ interacción
view.onHole = (deg) => { if (sim.mode !== 'idle') return; selected = deg; refresh(); };
$('btnRun').onclick = () => { if (sim.mode === 'idle') { sim.mode = 'spin'; sim.t = 0; selected = null; refresh(); } };
$('btnClearW').onclick = () => { weights = []; refresh(); };
$('btnClearRuns').onclick = () => { runs = []; reading = null; $('tAmp').textContent = '—'; $('tPh').textContent = '—'; refresh(); };
$('btnNew').onclick = () => { rotor.randomize(); weights = []; runs = []; reading = null; selected = null; $('tAmp').textContent = '—'; $('tPh').textContent = '—'; refresh(); };
$('noise').onchange = (e) => (rotor.noise = e.target.checked);
$('showCalc').onchange = refresh;

// ------------------------------------------------------------------ bucle (arranque → medición → parada)
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  sim.t += dt;
  const target = sim.mode === 'spin' || sim.mode === 'measure' ? 1 : 0;
  sim.speed += Math.sign(target - sim.speed) * Math.min(Math.abs(target - sim.speed), dt / 1.2);
  sim.angle += sim.speed * 2.2 * 2 * Math.PI * dt;             // ~2.2 rev/s visuales a plena velocidad
  if (sim.mode === 'spin' && sim.t > 1.4) { sim.mode = 'measure'; sim.t = 0; }
  if (sim.mode === 'measure' && sim.t > 1.3) {
    const m = rotor.measure(weights);
    reading = m;
    runs.push({ n: runs.length + 1, weights: weights.map((w) => ({ ...w })), amp: m.amp, phase: m.phase, vec: m.vec, ok: rotor.residualOK(weights) });
    $('tAmp').innerHTML = `${m.amp.toFixed(2)} <small>mm/s</small>`; $('tPh').innerHTML = `${m.phase.toFixed(0)}<small>°</small>`;
    sim.mode = 'coast'; sim.t = 0; refresh();
  }
  if (sim.mode === 'coast' && sim.speed <= 0.001) { sim.mode = 'idle'; sim.angle = 0; refresh(); }
  const live = rotor.measure(weights);
  $('vpState').innerHTML = sim.mode === 'idle' ? '⏹ Rotor detenido · haz clic en un agujero para colocar masas'
    : sim.mode === 'spin' ? `⏩ Arrancando… ${(sim.speed * ROTOR.rpm).toFixed(0)} RPM`
    : sim.mode === 'measure' ? `📡 Midiendo a ${ROTOR.rpm} RPM…` : '⏬ Deteniendo…';
  view.update({ angle: sim.angle % (2 * Math.PI), running: sim.speed > 0.02, shake: Math.min(0.09, live.amp * 0.008) * sim.speed * sim.speed, phase: live.phase });
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  get runs() { return runs; }, get weights() { return weights; }, get mode() { return sim.mode; },
  O, trialRun, calc, predicted, trialSugg,
  totalMass: () => weights.reduce((s, w) => s + w.g, 0),
  success: () => runs.length > 0 && runs[runs.length - 1].ok && runs[runs.length - 1] !== O(),
  startLesson(L) {
    rotor.randomize(); rotor.noise = !!L.noise; $('noise').checked = rotor.noise;
    $('showCalc').checked = L.calc !== false;
    weights = []; runs = []; reading = null; selected = null; $('tAmp').textContent = '—'; $('tPh').textContent = '—';
    refresh();
  },
};
const guide = new Guide(app, LESSONS, {
  scene: 'balanceo', container: $('viewport'), title: 'Lecciones · balanceo en sitio',
  intro: 'Aprende el método de los coeficientes de influencia paso a paso y luego ponte a prueba sin asistente.',
});
$('btnGuide').onclick = () => guide.openMenu();
markVisited('balanceo');
refresh();
requestAnimationFrame(loop);
if (/guia/.test(location.search)) guide.openMenu();
