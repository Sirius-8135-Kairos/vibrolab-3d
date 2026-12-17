import { MachineScene } from './scene.js';
import * as S from './sim.js';
import { rmsSpectrum, envelope } from '../../core/fft.js';
import { drawSpectrum, drawWave, drawOrbit } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';
import { SpectrumReference } from '../../core/reference.js';
import { Sonifier, attachSoundUI } from '../../core/sound.js';
import { FAULTS, GENERAL_INFO } from './faults.js';
import { LESSONS } from './lessons.js';

// ------------------------------------------------------------------ estado
const state = { rpm: 1780, lineHz: 60, power: true, defBrg: 3, faults: {}, sel: { b: 3, d: 1 } };
FAULTS.forEach((f) => (state.faults[f.key] = 0));
const ui = { gain: 1.5, viz: 0.6, frozen: false, hoverX: null, quiz: null, lastFault: null, guided: false };
// comparación antes/después (espectro de referencia) y sonificación de la señal del punto medido
const faultsTxt = () => { const on = FAULTS.filter((f) => state.faults[f.key] > 0); return ui.quiz || ui.guided ? 'condición oculta' : on.length ? on.map((f) => f.name.split(' (')[0]).join(' + ') : 'sana'; };
const refSpec = new SpectrumReference(document.getElementById('specMode').parentElement, {
  getSnapshot: () => (spec ? { key: document.getElementById('specMode').value, amp: spec.amp, df: S.DF, label: `${S.BEARINGS[state.sel.b].code}${S.DIRS[state.sel.d].k} · ${state.rpm} RPM · ${faultsTxt()}` } : null),
  onChange: () => drawCharts(),
});
const snd = new Sonifier({ getSignal: () => (sig ? { x: document.getElementById('waveMode').value === 'vel' ? sig.vel : sig.acc, fs: S.FS } : null), ref: 1, transpose: 1 });
snd.opts.getSignal = ((g) => () => { const r = g(); if (r) snd.opts.ref = document.getElementById('waveMode').value === 'vel' ? 12 : 1.2; return r; })(snd.opts.getSignal);
const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ escena
const scene3d = new MachineScene($('viewport'));

// ------------------------------------------------------------------ UI: fallas
function buildFaultList() {
  const box = $('faultList'); box.innerHTML = '';
  let grp = '';
  for (const f of FAULTS) {
    if (f.group !== grp) { grp = f.group; box.insertAdjacentHTML('beforeend', `<div class="fgroup">${grp}</div>`); }
    const el = document.createElement('div'); el.className = 'fault'; el.id = 'f_' + f.key;
    el.innerHTML = `<div class="fh"><span class="fname">${f.name}</span>
      <span><span class="fval">0 %</span><button class="ib" title="Teoría">ⓘ</button></span></div>
      <input type="range" min="0" max="100" step="1" value="0" />`;
    const inp = el.querySelector('input'), val = el.querySelector('.fval');
    inp.addEventListener('input', () => {
      state.faults[f.key] = inp.value / 100;
      val.textContent = inp.value + ' %';
      el.classList.toggle('on', inp.value > 0);
      if (inp.value > 0 && !ui.quiz) showInfo(f);
      changed();
    });
    el.querySelector('.ib').addEventListener('click', () => showInfo(f));
    box.appendChild(el);
  }
}
function setFaultSliders() {
  for (const f of FAULTS) {
    const hidden = ui.quiz || ui.guided;   // en ejercicios no se revela la falla
    const el = $('f_' + f.key), v = hidden ? 0 : Math.round(state.faults[f.key] * 100);
    el.querySelector('input').value = v; el.querySelector('.fval').textContent = v + ' %';
    el.classList.toggle('on', v > 0);
  }
}

function showInfo(f) {
  ui.lastFault = f;
  const bf = S.bearingFreqs(state.rpm / 60), f1 = state.rpm / 60;
  let extra = '';
  if (f.group === 'Rodamientos') {
    extra = `<span class="k">Frecuencias a ${state.rpm} RPM (${S.BRG_GEOM.model})</span>
      <p>FTF ${bf.FTF.toFixed(2)} Hz (${(bf.FTF / f1).toFixed(3)}X) · BSF ${bf.BSF.toFixed(2)} Hz (${(bf.BSF / f1).toFixed(3)}X)<br>
      BPFO ${bf.BPFO.toFixed(2)} Hz (${(bf.BPFO / f1).toFixed(3)}X) · BPFI ${bf.BPFI.toFixed(2)} Hz (${(bf.BPFI / f1).toFixed(3)}X)</p>
      <p class="hint">Consejo: cambia el espectro a <b>Envolvente</b> y activa los marcadores de rodamiento.</p>`;
  }
  if (f.key === 'electrical') {
    const mp = S.motorPoles(state);
    extra = `<span class="k">Datos del motor</span><p>${mp.P} polos · sincronismo ${mp.Ns.toFixed(0)} RPM · deslizamiento ${(mp.Ns - state.rpm).toFixed(0)} RPM · Fp = ${mp.Fp.toFixed(2)} Hz · 2×LF = ${2 * state.lineHz} Hz (${((2 * state.lineHz) / f1).toFixed(2)}X)</p>`;
  }
  $('info').innerHTML = `<h4>${f.name}</h4>
    <span class="k">Causa</span><p>${f.causa}</p>
    <span class="k">Firma espectral</span><p>${f.firma}</p>
    <span class="k">Fase / órbita</span><p>${f.fase}</p>
    <span class="k">Dirección dominante</span><p>${f.dir}</p>
    <span class="k">Acción correctiva</span><p>${f.accion}</p>${extra}
    <p><a href="#" id="backGen" style="color:#05c3dd">← Guía general</a></p>`;
  $('backGen').onclick = (e) => { e.preventDefault(); ui.lastFault = null; $('info').innerHTML = GENERAL_INFO; };
}

// ------------------------------------------------------------------ UI: puntos de medición
function buildPointGrid() {
  const g = $('pointGrid');
  g.innerHTML = '<span></span>' + S.DIRS.map((d) => `<span class="hd">${d.name}</span>`).join('');
  S.BEARINGS.forEach((b, bi) => {
    g.insertAdjacentHTML('beforeend', `<span class="bl">${b.code} · ${b.name}</span>`);
    S.DIRS.forEach((d, di) => {
      const btn = document.createElement('button');
      btn.textContent = b.code + d.k; btn.dataset.b = bi; btn.dataset.d = di;
      btn.onclick = () => selectPoint(bi, di);
      g.appendChild(btn);
    });
  });
}
function selectPoint(b, d) {
  state.sel = { b, d };
  document.querySelectorAll('#pointGrid button').forEach((x) => x.classList.toggle('sel', +x.dataset.b === b && +x.dataset.d === d));
  scene3d.placeSensor(b, d);
  changed();
}

// ------------------------------------------------------------------ recalculo
let comps = [];        // componentes por cojinete y dirección (para la animación)
let overall = [];      // [b][d]
function recompute() {
  const f1 = state.rpm / 60;
  comps = S.BEARINGS.map((_, b) => S.DIRS.map((_, d) => S.components(state, b, d)));
  overall = S.BEARINGS.map((_, b) => S.DIRS.map((_, d) => S.overallRMS(state, b, d)));

  // tabla
  let html = '<tr><th></th>' + S.DIRS.map((d) => `<th>${d.k}</th>`).join('') + '</tr>';
  S.BEARINGS.forEach((bb, b) => {
    html += `<tr><td class="rh">${bb.code} ${bb.short}</td>`;
    S.DIRS.forEach((_, d) => {
      const v = overall[b][d], z = S.isoZone(v), p = S.phase1X(state, b, d);
      const sel = state.sel.b === b && state.sel.d === d ? ' sel' : '';
      html += `<td class="${sel}" data-b="${b}" data-d="${d}" style="background:${z.color}22">
        <span class="g" style="color:${z.color}">${v.toFixed(2)}</span><span class="p">${p.amp.toFixed(2)}∠${p.phase.toFixed(0)}°</span></td>`;
    });
    html += '</tr>';
  });
  $('phaseTable').innerHTML = html;
  $('phaseTable').querySelectorAll('td[data-b]').forEach((td) => (td.onclick = () => selectPoint(+td.dataset.b, +td.dataset.d)));

  // zonas en 3D: peor dirección de cada cojinete
  scene3d.setZones(overall.map((row) => {
    let d = 0; row.forEach((v, i) => { if (v > row[d]) d = i; });
    return { val: row[d], color: S.isoZone(row[d]).color, dir: S.DIRS[d].k };
  }));

  // cabecera
  $('hdrRpm').textContent = `${state.rpm} RPM`;
  $('hdrF1').textContent = `1X = ${f1.toFixed(2)} Hz · ${state.lineHz} Hz red`;
  const active = FAULTS.filter((f) => state.faults[f.key] > 0);
  const st = $('hdrState');
  if (ui.guided) { st.textContent = 'Caso en análisis…'; st.className = 'pill quiz'; }
  else if (ui.quiz) { st.textContent = 'Modo diagnóstico'; st.className = 'pill quiz'; }
  else if (!active.length) { st.textContent = 'Máquina sana'; st.className = 'pill'; }
  else { st.textContent = active.map((f) => f.name.split(' (')[0]).join(' + '); st.className = 'pill warn'; }

  const bf = S.bearingFreqs(f1);
  $('brgFreqs').innerHTML = `${S.BRG_GEOM.model}: FTF <b>${(bf.FTF / f1).toFixed(2)}X</b> · BSF <b>${(bf.BSF / f1).toFixed(2)}X</b> · BPFO <b>${(bf.BPFO / f1).toFixed(2)}X</b> · BPFI <b>${(bf.BPFI / f1).toFixed(2)}X</b>`;
  if (ui.lastFault && !ui.quiz && !ui.guided) showInfo(ui.lastFault);
}
let dirty = true;
function changed() { dirty = true; }

// ------------------------------------------------------------------ gráficos
let sig = null, spec = null;
function computeSignals() {
  if (dirty || !overall.length) { recompute(); dirty = false; }   // p. ej. al iniciar la lección antes del primer cuadro
  const { b, d } = state.sel, f1 = state.rpm / 60, t0 = performance.now() / 1000;
  // modo realista: la velocidad real deriva ±0.4 % entre adquisiciones
  const st = state.realistic ? { ...state, rpm: state.rpm * (1 + (Math.random() - 0.5) * 0.008) } : state;
  sig = S.synth(st, b, d, t0);
  snd.refresh();
  const mode = $('specMode').value;
  if (mode === 'vel') spec = { amp: rmsSpectrum(sig.vel), unit: 'Velocidad (mm/s RMS)', unitShort: 'mm/s', minY: 0.2 };
  else if (mode === 'acc') spec = { amp: rmsSpectrum(sig.acc), unit: 'Aceleración (g RMS)', unitShort: 'g', minY: 0.02 };
  else {
    const env = envelope(sig.acc, S.FS, 500, 1200);
    spec = { amp: rmsSpectrum(env), unit: 'Envolvente (gE RMS)', unitShort: 'gE', minY: 0.01 };
  }
  ui.orbit = S.orbit(state, b, t0);
  $('specTitle').textContent = `Espectro FFT · punto ${S.BEARINGS[b].code}${S.DIRS[d].k} · ${S.N / 2 / 1.25 | 0} líneas útiles · Δf = ${S.DF.toFixed(3)} Hz`;
  $('orbitTitle').textContent = `Órbita · cojinete ${S.BEARINGS[b].code}`;

  // valor global
  const ov = overall[b][d], z = S.isoZone(ov);
  $('ovVal').textContent = ov.toFixed(2); $('ovVal').style.color = z.color;
  $('isoMark').style.left = `calc(${Math.min(100, (ov / 7) * 100)}% - 1px)`;
  $('ovZone').textContent = z.txt; $('ovZone').style.color = z.color;
}

function markers() {
  const f1 = state.rpm / 60, out = [];
  if ($('mkH').checked) for (let k = 1; k <= 12; k++) out.push({ f: k * f1, label: k + 'X', color: '#7f8c9a' });
  if ($('mkB').checked) {
    const bf = S.bearingFreqs(f1);
    [['FTF', '#ba68c8'], ['BSF', '#4db6ac'], ['BPFO', '#ff8a65'], ['BPFI', '#fff176']].forEach(([k, c]) => {
      for (let h = 1; h <= 3; h++) out.push({ f: bf[k] * h, label: (h > 1 ? h : '') + k, color: c });
    });
  }
  if ($('mkE').checked) { out.push({ f: 2 * state.lineHz, label: '2×LF', color: '#ef5350' }); out.push({ f: state.lineHz, label: 'LF', color: '#ef5350' }); }
  return out;
}

function drawCharts() {
  if (!sig) return;
  const f1 = state.rpm / 60;
  let fmax = +$('fmax').value;
  drawSpectrum($('cvSpec'), {
    amp: spec.amp, df: S.DF, fmax, f1, xUnit: $('xUnit').value, unit: spec.unit, unitShort: spec.unitShort,
    markers: markers(), hoverX: ui.hoverX, log: $('logY').checked, minY: spec.minY, minPeak: spec.minY * 0.15,
    ref: refSpec.get($('specMode').value),
  });
  const wm = $('waveMode').value;
  const st = drawWave($('cvWave'), {
    y: wm === 'vel' ? sig.vel : sig.acc, fs: S.FS, unit: wm === 'vel' ? 'mm/s' : 'g', f1, revs: Math.max(4, Math.min(10, f1 / 4)),
  });
  $('ovStats').innerHTML = `Forma de onda: pico ${st.peak.toFixed(2)} ${wm === 'vel' ? 'mm/s' : 'g'} · RMS ${st.rms.toFixed(2)} · <b style="color:${st.crest > 4.5 ? '#ff8a65' : '#c8d3dd'}">factor de cresta ${st.crest.toFixed(1)}</b>`;
  drawOrbit($('cvOrbit'), ui.orbit);
}

// ------------------------------------------------------------------ controles
function bindControls() {
  $('rpm').oninput = (e) => { state.rpm = +e.target.value; $('rpmOut').textContent = state.rpm; changed(); };
  $('realistic').onchange = (e) => { state.realistic = e.target.checked; changed(); };
  $('lineHz').onchange = (e) => { state.lineHz = +e.target.value; changed(); };
  $('power').onchange = (e) => { state.power = e.target.checked; changed(); };
  $('defBrg').onchange = (e) => { state.defBrg = +e.target.value; changed(); };
  $('gain').oninput = (e) => (ui.gain = +e.target.value);
  $('viz').oninput = (e) => (ui.viz = +e.target.value);
  $('xray').onchange = (e) => scene3d.setXray(e.target.checked);
  $('labels').onchange = (e) => scene3d.setLabels(e.target.checked);
  ['specMode', 'fmax', 'xUnit', 'mkH', 'mkB', 'mkE', 'logY', 'waveMode'].forEach((id) => ($(id).onchange = () => {
    if (id === 'specMode') { computeSignals(); if ($('specMode').value === 'env') { $('mkB').checked = true; if (+$('fmax').value > 400) $('fmax').value = '400'; } }
    drawCharts();
  }));
  $('btnFreeze').onclick = () => { ui.frozen = !ui.frozen; $('btnFreeze').textContent = ui.frozen ? '▶ Continuar' : '⏸ Congelar'; };
  $('btnReset').onclick = () => { FAULTS.forEach((f) => (state.faults[f.key] = 0)); setFaultSliders(); ui.lastFault = null; $('info').innerHTML = GENERAL_INFO; changed(); };
  const cv = $('cvSpec');
  cv.addEventListener('mousemove', (e) => { ui.hoverX = e.clientX - cv.getBoundingClientRect().left; drawCharts(); });
  cv.addEventListener('mouseleave', () => { ui.hoverX = null; drawCharts(); });

  // modo diagnóstico
  $('quizGuess').innerHTML = '<option value="">— ¿Cuál es la falla? —</option>' + FAULTS.map((f) => `<option value="${f.key}">${f.name}</option>`).join('');
  $('quizGuess2').innerHTML = '<option value="">— ¿Y la segunda falla? —</option>' + FAULTS.map((f) => `<option value="${f.key}">${f.name}</option>`).join('');
  $('btnQuiz').onclick = () => startQuiz(1);
  $('btnQuiz2').onclick = () => startQuiz(2);
  $('btnCheck').onclick = () => {
    if (!ui.quiz) return;
    const want = ui.quiz.map((f) => f.key).sort(), got = [$('quizGuess').value, $('quizGuess2').value].slice(0, want.length).filter(Boolean).sort();
    const hits = got.filter((g) => want.includes(g)).length, ok = hits === want.length && got.length === want.length;
    $('quizMsg').className = ok ? 'ok' : 'bad';
    $('quizMsg').innerHTML = ok ? `✔ ¡Correcto! ${ui.quiz.map((f) => f.name).join(' + ')}. Revisa la teoría a la derecha.`
      : want.length > 1 && hits === 1 ? '◐ Acertaste una de las dos fallas. Busca qué síntomas no explica tu diagnóstico.'
      : '✘ No es correcto. Revisa de nuevo el espectro, la fase y la dirección dominante.';
    if (ok) endQuiz();
  };
  $('btnReveal').onclick = () => { if (!ui.quiz) return; $('quizMsg').className = 'bad'; $('quizMsg').innerHTML = `${ui.quiz.length > 1 ? 'Las fallas eran' : 'La falla era'}: <b>${ui.quiz.map((f) => f.name).join(' + ')}</b>`; endQuiz(); };
}
/** n = 1 o 2 fallas ocultas (de grupos distintos, para que ambas sean identificables) */
function startQuiz(n) {
  if (ui.guided) return;
  const pool = [...FAULTS].sort(() => Math.random() - 0.5), pick = [];
  for (const f of pool) { if (pick.length === n) break; if (!pick.some((p) => p.group === f.group)) pick.push(f); }
  FAULTS.forEach((x) => (state.faults[x.key] = 0));
  for (const f of pick) {
    state.faults[f.key] = (n > 1 ? 0.55 : 0.5) + Math.random() * 0.4;
    if (f.group === 'Rodamientos') { state.defBrg = Math.floor(Math.random() * 4); $('defBrg').value = state.defBrg; }
  }
  ui.quiz = pick; ui.lastFault = null;
  $('left').classList.add('locked'); setFaultSliders();
  $('quizBox').classList.remove('hidden'); $('quizMsg').textContent = ''; $('quizMsg').className = '';
  $('quizGuess').value = ''; $('quizGuess2').value = ''; $('quizGuess2').classList.toggle('hidden', n < 2);
  $('quizGuess').options[0].text = n > 1 ? '— Primera falla —' : '— ¿Cuál es la falla? —';
  $('info').innerHTML = GENERAL_INFO;
  changed();
}
function endQuiz() {
  const fs = ui.quiz; ui.quiz = null;
  $('left').classList.remove('locked'); setFaultSliders(); showInfo(fs[0]); changed();
}

// ------------------------------------------------------------------ bucle
let tau = 0, lastT = performance.now(), lastSig = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (dirty) { recompute(); dirty = false; lastSig = 0; }
  const f1 = state.rpm / 60;
  tau += (dt * ui.viz) / f1;          // tiempo "físico" en cámara lenta: viz revoluciones por segundo real
  const angle = 2 * Math.PI * f1 * tau;

  // desplazamiento de cada cojinete (µm) -> unidades de escena
  const k = ui.gain * 0.0022, fmaxViz = 15 * f1;
  const disp = comps.map((cd) => ({
    h: S.dispAt(cd[0], tau, fmaxViz) * k, v: S.dispAt(cd[1], tau, fmaxViz) * k, a: S.dispAt(cd[2], tau, fmaxViz) * k,
  }));
  // pulso visual de impactos de rodamiento (a la frecuencia de falla, en cámara lenta)
  const bf = S.bearingFreqs(f1), F = state.faults;
  let rate = 0, sev = 0;
  if (F.bpfo > sev) { sev = F.bpfo; rate = bf.BPFO; }
  if (F.bpfi > sev) { sev = F.bpfi; rate = bf.BPFI; }
  if (F.bsf > sev) { sev = F.bsf; rate = 2 * bf.BSF; }
  if (F.ftf > sev) { sev = F.ftf; rate = bf.FTF; }
  const pulse = [0, 0, 0, 0];
  if (sev > 0) { const ph = (tau * rate) % 1; pulse[state.defBrg] = sev * Math.exp(-ph * 7); }
  if (F.looseness > 0) pulse[3] = Math.max(pulse[3], F.looseness * Math.exp(-((tau * f1) % 1) * 7) * 0.8);

  scene3d.update({ disp, angle, f1, ftf: bf.FTF, faults: F, defBrg: state.defBrg, tau, pulse, power: state.power, lf2: 2 * state.lineHz });

  if (!ui.frozen && now - lastSig > 450) { computeSignals(); drawCharts(); lastSig = now; }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ API para el modo guiado
const phaseOf = (b, d) => S.phase1X(state, b, d).phase;
function ampAtF(b, d, f) {
  let re = 0, im = 0;
  for (const c of comps[b][d]) if (Math.abs(c.f - f) < 1e-3) { re += c.a * Math.cos(c.p); im += c.a * Math.sin(c.p); }
  return Math.hypot(re, im);
}
function setCtl(id, v) {
  const el = $(id);
  if (el.type === 'checkbox') el.checked = v; else el.value = v;
  el.dispatchEvent(new Event(el.type === 'range' ? 'input' : 'change'));
}
const app = {
  state,
  f1: () => state.rpm / 60,
  bf: () => S.bearingFreqs(state.rpm / 60),
  Fp: () => S.motorPoles(state).Fp,
  amp: (b, d, k) => { if (dirty) { recompute(); dirty = false; } return ampAtF(b, d, (k * state.rpm) / 60); },
  ampF: (b, d, f) => { if (dirty) { recompute(); dirty = false; } return ampAtF(b, d, f); },
  phase: phaseOf,
  overall: (b, d) => S.overallRMS(state, b, d),
  worst: () => {
    let w = { b: 0, d: 0, v: -1 };
    for (let b = 0; b < 4; b++) for (let d = 0; d < 3; d++) { const v = S.overallRMS(state, b, d); if (v > w.v) w = { b, d, v }; }
    return w;
  },
  faultName: (k) => FAULTS.find((f) => f.key === k).name,
  showInfo: (k) => showInfo(FAULTS.find((f) => f.key === k)),
  labelEl: (b) => scene3d.housings[b].div,
  setCues: (on) => (scene3d.hideCues = !on),
  setGuided(on) {
    if (on && ui.quiz) { ui.quiz = null; $('quizBox').classList.add('hidden'); }
    ui.guided = on;
    $('left').classList.toggle('locked', on);
    document.querySelector('section.quiz').classList.toggle('hidden', on);
    $('defBrg').disabled = on;
    if (!on) { ui.lastFault = null; $('info').innerHTML = GENERAL_INFO; }
    setFaultSliders(); changed();
  },
  loadScenario({ faults = {}, rpm = 1780, defBrg = 3 }) {
    FAULTS.forEach((f) => (state.faults[f.key] = faults[f.key] || 0));
    state.rpm = rpm; $('rpm').value = rpm; $('rpmOut').textContent = rpm;
    state.defBrg = defBrg; $('defBrg').value = defBrg;
    state.power = true; $('power').checked = true;
    ui.lastFault = null; $('info').innerHTML = GENERAL_INFO;
    setFaultSliders(); selectPoint(0, 0);
  },
  resetViews() {
    setCtl('specMode', 'vel'); setCtl('fmax', '400'); setCtl('xUnit', 'Hz'); setCtl('waveMode', 'vel');
    setCtl('mkH', true); setCtl('mkB', false); setCtl('mkE', false); setCtl('logY', false); setCtl('xray', false);
    if (ui.frozen) $('btnFreeze').click();
  },
};

// ------------------------------------------------------------------ inicio
buildFaultList();
buildPointGrid();
bindControls();
attachSoundUI(document.getElementById('left'), snd, {
  transpose: [1, 2, 4, 8],
  hint: 'Se oye la señal del punto seleccionado, en la magnitud elegida para la forma de onda (velocidad o aceleración). La aceleración realza rodamientos y cavitación; con velocidad y "Transponer ×4" se oye el zumbido de 1X y 2X. Cuanto más vibra, más fuerte suena.',
});
$('info').innerHTML = GENERAL_INFO;
selectPoint(3, 1);
window.addEventListener('resize', drawCharts);
scene3d.onPick = (b) => selectPoint(b, state.sel.d);
// hooks del motor de lecciones
app.startLesson = (L) => {
  app.setGuided(true);
  app.loadScenario({ faults: L.setup, rpm: L.rpm || 1780, defBrg: L.defBrg ?? 3 });
  $('realistic').checked = !!L.realistic; state.realistic = !!L.realistic; changed();
  app.resetViews();
  app.setCues(false);
};
app.conclude = (L) => { app.setCues(true); if (L.fault) app.showInfo(L.fault); };
app.exitGuide = () => { $('realistic').checked = false; state.realistic = false; app.setCues(true); app.setGuided(false); app.loadScenario({ faults: {}, rpm: 1780, defBrg: 3 }); };
app.menuSub = (L, done) => L.fault ? (done ? `Falla: <b>${(L.faults || [L.fault]).map(app.faultName).join(' + ')}</b>` : 'Falla: <i>por descubrir…</i>') : 'Conceptos básicos';
app.resolveTarget = (t) => {
  if (t.startsWith('pt:')) {
    const b = +t[3], d = +t[4];
    return [document.querySelector(`#pointGrid button[data-b="${b}"][data-d="${d}"]`),
      document.querySelector(`#phaseTable td[data-b="${b}"][data-d="${d}"]`), app.labelEl(b)];
  }
  if (t.startsWith('brg:')) return [app.labelEl(+t.slice(4))];
  return null;
};
const tutorial = new Guide(app, LESSONS, {
  scene: 'diagnostico', container: $('viewport'), title: 'Modo guiado · casos de estudio',
  intro: 'Cada caso empieza con un <b>síntoma</b> reportado en planta. Sigue los pasos, interactúa con la máquina y descubre la falla. Al final verás un resumen de su firma en <b>espectro, fase y forma de onda</b>. Recomendación: empieza por el recorrido básico.',
});
markVisited('diagnostico');
$('btnGuide').onclick = () => tutorial.openMenu();
tutorial.autoStart();
requestAnimationFrame(loop);
