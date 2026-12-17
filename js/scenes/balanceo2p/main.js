import * as B from './model.js';
import { Balance2PScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { derive, sections } from './explain.js';
import { drawPolar } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const { C, ROTOR } = B;
const rotor = new B.Rotor2P();
const view = new Balance2PScene($('viewport'));
let weights = [], runs = [], sel = null, reading = null;
const sim = { mode: 'idle', t: 0, speed: 0, angle: 0 };
const TRIAL = B.trialMass();
const PL = ['Plano 1', 'Plano 2'];
const fmtV = (m) => `${m.amp.toFixed(2)} ∠ ${m.phase.toFixed(0)}°`;
const fmtW = (ws) => (ws.length ? ws.map((w) => `${w.g.toFixed(1)} g @ P${w.plane + 1} ${w.deg}°`).join(' + ') : 'sin masas');
const wrap = (d) => ((d + 180) % 360 + 360) % 360 - 180;

$('tM').innerHTML = `${ROTOR.M} <small>kg</small>`; $('tN').innerHTML = `${ROTOR.rpm} <small>RPM</small>`; $('tR').innerHTML = `${ROTOR.r} <small>mm</small>`;
$('fUper').textContent = `${B.Uper().toFixed(0)} g·mm`; $('fUperP').textContent = `${B.UperPlane().toFixed(0)} g·mm ≈ ${(B.UperPlane() / ROTOR.r).toFixed(1)} g`;
$('fTrial').textContent = `≈ ${TRIAL.toFixed(1)} g`;

// ------------------------------------------------------------------ clasificación de corridas
const O = () => runs.find((r) => r.weights.length === 0) || null;
const onlyPlane = (r, pl) => r.weights.length > 0 && r.weights.every((w) => w.plane === pl);
const R1 = () => { const o = O(); return o ? runs.find((r) => r.n > o.n && onlyPlane(r, 0)) || null : null; };
const R2 = () => { const o = O(); return o ? runs.find((r) => r.n > o.n && onlyPlane(r, 1)) || null : null; };
const kindOf = (r) => (r === O() ? 'Original (O)' : r === R1() ? 'Prueba plano 1' : r === R2() ? 'Prueba plano 2' : 'Verificación');
function calc() {
  const o = O(), r1 = R1(), r2 = R2(); if (!o || !r1 || !r2) return null;
  const s = B.solve2(o.V, r1.V, B.weightsVec(r1.weights, 0), r2.V, B.weightsVec(r2.weights, 1)); if (!s) return null;
  return { ...s, split: s.W.map((w) => B.split(w)) };
}
function calc1() {   // un solo plano (plano 1, cojinete A) cuando solo existe la prueba en el plano 1
  const o = O(), r1 = R1(); if (!o || !r1) return null;
  const w = B.solve1(o.V, r1.V, B.weightsVec(r1.weights, 0), 0); return { w, split: B.split(w) };
}
function predicted() {   // vibración prevista con las masas actuales según la matriz estimada
  const c = calc(), o = O(); if (!c) return null;
  return [0, 1].map((b) => { let V = o.V[b].vec; for (const pl of [0, 1]) V = C.add(V, C.mul(c.a[b][pl], B.weightsVec(weights, pl))); return { amp: C.abs(V), phase: C.arg(V) }; });
}
const gVec = (u) => ({ re: u.re / ROTOR.r, im: u.im / ROTOR.r });   // g·mm → g (vector)
function deriv() {
  const o = O(), r1 = R1(), r2 = R2(); if (!o || !r1 || !r2) return null;
  return derive(o, r1, r2, gVec(B.weightsVec(r1.weights, 0)), gVec(B.weightsVec(r2.weights, 1)));
}
const derivSec = (id) => { const x = deriv(); return x ? sections(x).find((s) => s.id === id).html : ''; };
let derivOpened = false;
const dlg = document.createElement('div'); dlg.id = 'derivDlg'; dlg.className = 'dlg hidden'; document.body.appendChild(dlg);
function openDeriv() {
  const x = deriv(); if (!x) return;
  derivOpened = true;
  dlg.innerHTML = `<div class="dlg-box"><div class="dlg-h"><b>📐 Desarrollo paso a paso: de las tres corridas a las masas de corrección</b><button class="btn sm" id="dlgX">✕</button></div>
    <div class="dlg-body">${sections(x).map((s) => `<div class="dsec"><div class="dk">${s.title}</div>${s.html}</div>`).join('')}</div></div>`;
  dlg.classList.remove('hidden');
  $('dlgX').onclick = () => dlg.classList.add('hidden');
  dlg.onclick = (e) => { if (e.target === dlg) dlg.classList.add('hidden'); };
}
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') dlg.classList.add('hidden'); });
const tolVib = (b) => { const c = calc(); return c ? C.abs(c.a[b][b]) * B.UperPlane() : null; };

// ------------------------------------------------------------------ UI
function refresh() {
  view.setWeights(weights, sel);
  $('wlist').innerHTML = weights.length ? weights.map((w) => `<div><span>${PL[w.plane]} · ${w.deg}°</span><b>${w.g.toFixed(1)} g</b></div>`).join('') : '<span class="note">No hay masas colocadas.</span>';
  const idle = sim.mode === 'idle';
  $('btnRun').disabled = !idle; $('btnClearW').disabled = !idle || !weights.length;
  if (!sel) $('holeBox').innerHTML = 'Ningún agujero seleccionado.';
  else {
    const cur = weights.find((w) => w.plane === sel.plane && w.deg === sel.deg), c = calc();
    let sugg = cur ? cur.g : TRIAL;
    if (!cur && c && $('showCalc').checked) { const sp = c.split[sel.plane].find((x) => x.deg === sel.deg); if (sp && sp.g > 0.05) sugg = sp.g; }
    else if (!cur && !c && calc1() && sel.plane === 0 && $('showCalc').checked) { const sp = calc1().split.find((x) => x.deg === sel.deg); if (sp && sp.g > 0.05) sugg = sp.g; }
    $('holeBox').innerHTML = `<b>${PL[sel.plane]} · agujero ${sel.deg}°</b> ${cur ? `· tiene ${cur.g.toFixed(1)} g` : ''}<br>
      Masa: <input type="number" id="massIn" min="0.5" max="300" step="0.1" value="${sugg.toFixed(1)}"> g
      <button class="btn sm primary" id="btnPut">${cur ? 'Actualizar' : 'Colocar'}</button> ${cur ? '<button class="btn sm" id="btnDel">Quitar</button>' : ''}`;
    $('btnPut').onclick = () => { const g = parseFloat($('massIn').value); if (!(g > 0)) return; weights = weights.filter((w) => !(w.plane === sel.plane && w.deg === sel.deg)).concat([{ plane: sel.plane, deg: sel.deg, g }]); refresh(); };
    if (cur) $('btnDel').onclick = () => { weights = weights.filter((w) => w !== cur); refresh(); };
  }
  $('runs').innerHTML = '<tr><th>#</th><th>Tipo</th><th>Masas</th><th>A (mm/s ∠°)</th><th>B (mm/s ∠°)</th></tr>' + runs.map((r) =>
    `<tr><td>${r.n}</td><td>${kindOf(r)}</td><td>${fmtW(r.weights)}</td><td class="a">${fmtV(r.V[0])}</td><td class="b">${fmtV(r.V[1])}</td></tr>`).join('');
  const last = runs[runs.length - 1], o = O();
  if (last && o && kindOf(last) === 'Verificación') {
    const red = (b) => ((1 - last.V[b].amp / o.V[b].amp) * 100).toFixed(0);
    $('result').innerHTML = last.ok
      ? `<div class="alert ok">✔ <b>Rotor balanceado</b> en ambos planos (G 2.5) en ${runs.length} corridas. Reducción: A ${red(0)} %, B ${red(1)} %.</div>`
      : `<div class="alert bad">Aún fuera de tolerancia. Reducción: A ${red(0)} %, B ${red(1)} %.${calc() ? ' Puedes hacer una corrección de ajuste con la misma matriz.' : ''}</div>`;
  } else $('result').innerHTML = '';
  $('hdrInfo').textContent = `Corridas: ${runs.length} · masas: ${weights.reduce((s, w) => s + w.g, 0).toFixed(1)} g`;
  renderCalc(); drawPolars();
}

function renderCalc() {
  const o = O(), r1 = R1(), r2 = R2(), c = calc(), c1 = calc1(), show = $('showCalc').checked;
  let h = `<span class="k">1 · Original</span>${o ? `O<sub>A</sub> = <b>${fmtV(o.V[0])}</b> · O<sub>B</sub> = <b>${fmtV(o.V[1])}</b><br>desfase B − A = <b>${wrap(o.V[1].phase - o.V[0].phase).toFixed(0)}°</b>` : '<span class="note">Mide la corrida original sin masas.</span>'}`;
  h += `<span class="k">2 · Prueba en plano 1</span>${r1 ? `${fmtW(r1.weights)} → A ${fmtV(r1.V[0])} · B ${fmtV(r1.V[1])}` : '<span class="note">Pendiente.</span>'}`;
  h += `<span class="k">3 · Prueba en plano 2</span>${r2 ? `${fmtW(r2.weights)} → A ${fmtV(r2.V[0])} · B ${fmtV(r2.V[1])}` : '<span class="note">Pendiente.</span>'}`;
  if (c && show) {
    const cell = (z) => `${(C.abs(z) * ROTOR.r).toFixed(3)}∠${C.arg(z).toFixed(0)}°`;
    h += `<span class="k">4 · Matriz de influencia (mm/s por g)</span><table class="runs"><tr><th></th><th>plano 1</th><th>plano 2</th></tr>
      <tr><td>A</td><td><b>${cell(c.a[0][0])}</b></td><td>${cell(c.a[0][1])}</td></tr><tr><td>B</td><td>${cell(c.a[1][0])}</td><td><b>${cell(c.a[1][1])}</b></td></tr></table>`;
    if (Math.min(...c.effect) < 0.25) h += '<div class="alert bad">⚠ Alguna masa de prueba cambió poco la vibración de su cojinete (&lt; 25 %): el cálculo será sensible al ruido.</div>';
    h += `<span class="k">5 · Correcciones W = −α⁻¹·O</span>Plano 1: <b>${c.W[0].g.toFixed(1)} g ∠ ${c.W[0].deg.toFixed(0)}°</b> → ${c.split[0].map((s) => `${s.g.toFixed(1)} g @ ${s.deg}°`).join(' + ')}<br>
      Plano 2: <b>${c.W[1].g.toFixed(1)} g ∠ ${c.W[1].deg.toFixed(0)}°</b> → ${c.split[1].map((s) => `${s.g.toFixed(1)} g @ ${s.deg}°`).join(' + ')}
      <div class="btnrow"><button class="btn sm primary" id="btnDeriv">📐 Desarrollo paso a paso</button></div>`;
    const p = predicted();
    h += `<span class="k">Previsto con las masas actuales</span>A <b>${p[0].amp.toFixed(2)}</b> · B <b>${p[1].amp.toFixed(2)}</b> mm/s (tolerancia ≈ ${tolVib(0).toFixed(2)} / ${tolVib(1).toFixed(2)})`;
  } else if (c1 && !r2 && show) {
    h += `<span class="k">Si balanceara solo en el plano 1 (con A)</span>m = <b>${c1.w.g.toFixed(1)} g ∠ ${c1.w.deg.toFixed(0)}°</b> → ${c1.split.map((s) => `${s.g.toFixed(1)} g @ ${s.deg}°`).join(' + ')}`;
  } else if (c && !show) h += '<span class="k">Tu cálculo</span><div class="formula">α<sub>b,p</sub> = (R<sub>p,b</sub> − O<sub>b</sub>) / m<sub>p</sub><br>[W₁, W₂] = −α⁻¹ · [O<sub>A</sub>, O<sub>B</sub>]</div><span class="note">Activa "mostrar" para comprobar tu resultado.</span>';
  $('calc').innerHTML = h;
  if ($('btnDeriv')) $('btnDeriv').onclick = openDeriv;
}

function drawPolars() {
  const o = O(), r1 = R1(), r2 = R2(), c = calc(), p = c && weights.length && $('showCalc').checked ? predicted() : null;
  [0, 1].forEach((b) => {
    const vecs = [], all = runs.map((r) => r.V[b].amp);
    if (o) vecs.push({ amp: o.V[b].amp, deg: o.V[b].phase, color: '#05c3dd', label: 'O' });
    if (r1) vecs.push({ amp: r1.V[b].amp, deg: r1.V[b].phase, color: '#ffb74d', label: 'P1' });
    if (r2) vecs.push({ amp: r2.V[b].amp, deg: r2.V[b].phase, color: '#ce93d8', label: 'P2' });
    runs.filter((r) => kindOf(r) === 'Verificación').forEach((r, i) => vecs.push({ amp: r.V[b].amp, deg: r.V[b].phase, color: r.ok ? '#2ecc71' : '#ef5350', label: `V${i + 1}` }));
    if (p) vecs.push({ amp: p[b].amp, deg: p[b].phase, color: '#9e9e9e', label: 'previsto', dash: [3, 3], width: 1.5 });
    drawPolar($(b ? 'cvPolB' : 'cvPolA'), { max: Math.max(1, ...all) * 1.2, unit: 'mm/s', vectors: vecs, rings: tolVib(b) ? [{ r: tolVib(b), color: '#2ecc71', label: 'tol.' }] : [] });
  });
}

// ------------------------------------------------------------------ interacción
view.onHole = (plane, deg) => { if (sim.mode !== 'idle') return; sel = { plane, deg }; refresh(); };
$('btnRun').onclick = () => { if (sim.mode === 'idle') { sim.mode = 'spin'; sim.t = 0; sel = null; refresh(); } };
$('btnClearW').onclick = () => { weights = []; refresh(); };
const resetAll = () => { weights = []; runs = []; reading = null; sel = null; $('tA').textContent = '—'; $('tB').textContent = '—'; $('tDph').textContent = '—'; refresh(); };
$('btnClearRuns').onclick = () => { runs = []; reading = null; refresh(); };
$('btnNew').onclick = () => { rotor.randomize($('kind').value); resetAll(); };
$('noise').onchange = (e) => (rotor.noise = e.target.checked);
$('showCalc').onchange = refresh;

// ------------------------------------------------------------------ bucle
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; sim.t += dt;
  const target = sim.mode === 'spin' || sim.mode === 'measure' ? 1 : 0;
  sim.speed += Math.sign(target - sim.speed) * Math.min(Math.abs(target - sim.speed), dt / 1.2);
  sim.angle += sim.speed * 2.2 * 2 * Math.PI * dt;
  if (sim.mode === 'spin' && sim.t > 1.4) { sim.mode = 'measure'; sim.t = 0; }
  if (sim.mode === 'measure' && sim.t > 1.3) {
    const V = rotor.measure(weights); reading = V;
    runs.push({ n: runs.length + 1, weights: weights.map((w) => ({ ...w })), V, ok: rotor.residualOK(weights) });
    $('tA').innerHTML = `${V[0].amp.toFixed(2)} <small>mm/s ∠ ${V[0].phase.toFixed(0)}°</small>`;
    $('tB').innerHTML = `${V[1].amp.toFixed(2)} <small>mm/s ∠ ${V[1].phase.toFixed(0)}°</small>`;
    const d = wrap(V[1].phase - V[0].phase);
    $('tDph').innerHTML = `${d.toFixed(0)}° <small>${Math.abs(d) < 30 ? '(en fase: predomina el desbalance estático)' : Math.abs(d) > 150 ? '(en contrafase: predomina el desbalance de par)' : '(desbalance dinámico)'}</small>`;
    sim.mode = 'coast'; sim.t = 0; refresh();
  }
  if (sim.mode === 'coast' && sim.speed <= 0.001) { sim.mode = 'idle'; sim.angle = 0; refresh(); }
  const live = rotor.measure(weights);
  $('vpState').innerHTML = sim.mode === 'idle' ? '⏹ Rotor detenido · haz clic en un agujero para colocar masas' : sim.mode === 'spin' ? `⏩ Arrancando… ${(sim.speed * ROTOR.rpm).toFixed(0)} RPM` : sim.mode === 'measure' ? `📡 Midiendo a ${ROTOR.rpm} RPM…` : '⏬ Deteniendo…';
  view.update({ angle: sim.angle % (2 * Math.PI), running: sim.speed > 0.02, shake: live.map((v) => Math.min(0.09, v.amp * 0.008) * sim.speed * sim.speed), phase: live.map((v) => v.phase) });
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  get runs() { return runs; }, get weights() { return weights; }, get mode() { return sim.mode; }, rotor, O, R1, R2, calc, calc1, kindOf, TRIAL,
  lastRun: () => runs[runs.length - 1] || null,
  dph: (r) => wrap(r.V[1].phase - r.V[0].phase),
  success: () => { const l = runs[runs.length - 1]; return !!l && l.ok && kindOf(l) === 'Verificación'; },
  derivSec, get derivOpened() { return derivOpened; },
  /** genera de inmediato las tres corridas (original y una prueba por plano) para centrarse en el cálculo */
  prerun() {
    const h = () => Math.floor(Math.random() * ROTOR.holes) * (360 / ROTOR.holes), m = Math.round(TRIAL * 10) / 10;
    for (const ws of [[], [{ plane: 0, deg: h(), g: m }], [{ plane: 1, deg: h(), g: m }]])
      runs.push({ n: runs.length + 1, weights: ws, V: rotor.measure(ws), ok: rotor.residualOK(ws) });
    const V = runs[0].V;
    $('tA').innerHTML = `${V[0].amp.toFixed(2)} <small>mm/s ∠ ${V[0].phase.toFixed(0)}°</small>`;
    $('tB').innerHTML = `${V[1].amp.toFixed(2)} <small>mm/s ∠ ${V[1].phase.toFixed(0)}°</small>`;
    refresh();
  },
  newRotor: (kind) => { rotor.randomize(kind); $('kind').value = kind; resetAll(); },
  startLesson(L) {
    const s = { kind: 'dynamic', noise: false, calc: true, ...(L.setup || {}) };
    rotor.randomize(s.kind); $('kind').value = s.kind; rotor.noise = s.noise; $('noise').checked = s.noise; $('showCalc').checked = s.calc; resetAll();
    derivOpened = false; dlg.classList.add('hidden');
    if (s.prerun) app.prerun();
  },
};
const guide = new Guide(app, LESSONS, { scene: 'balanceo2p', container: $('viewport'), title: 'Lecciones · balanceo en dos planos', intro: 'Desbalance estático, de par y dinámico; matriz de coeficientes de influencia y corrección en dos planos.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('balanceo2p');
refresh();
requestAnimationFrame(loop);
guide.autoStart();
