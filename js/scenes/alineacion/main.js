import * as M from './model.js';
import { AlignScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const FOOT = ['Delantera · operador (DO)', 'Delantera · opuesta (DP)', 'Trasera · operador (TO)', 'Trasera · opuesta (TP)'];
const al = new M.Alignment();
const view = new AlignScene($('viewport'));
let rpm = 1800, reading = null, readCount = 0, selFoot = null, meas = null;   // meas = animación de medición
// acepta "+0.25", "-0,3", etc. (los input number rechazan el signo +)
const num = (id) => { const x = parseFloat(String($(id).value).trim().replace(',', '.').replace(/^\+/, '')); return Number.isFinite(x) ? x : null; };
const mm = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;

// ------------------------------------------------------------------ UI
function refresh() {
  view.setShims(al.shims);
  $('feetTable').innerHTML = '<tr><th>Pata</th><th>Calzas</th><th>Holgura (galgas)</th></tr>' + FOOT.map((f, i) => {
    const g = al.measured[i];
    return `<tr data-foot="${i}" style="cursor:pointer" title="Medir esta pata"><td>${f}</td><td>${al.shims[i].toFixed(2)} mm</td><td style="color:${g == null ? '#8597a8' : g > 0.05 ? '#ff8a65' : '#81e6a5'}">${g == null ? 'sin medir' : g.toFixed(2) + ' mm'}</td></tr>`;
  }).join('');
  $('feetTable').querySelectorAll('tr[data-foot]').forEach((tr) => (tr.onclick = () => view.onFoot(+tr.dataset.foot)));
  if (selFoot == null) $('softBox').innerHTML = '';
  else $('softBox').innerHTML = `<div class="row"><span><b>${FOOT[selFoot]}</b>: calza extra</span><input type="text" inputmode="decimal" id="softMm" value="${(al.measured[selFoot] || 0).toFixed(2)}"></div>
    <button class="btn sm primary" id="btnSoft">Agregar calza en esta pata</button> <span id="softMsg" class="note"></span>`;
  if ($('btnSoft')) $('btnSoft').onclick = () => {
    const r = al.fixSoft(selFoot, num('softMm') || 0);
    al.measured[selFoot] = selFoot === al.soft.foot ? (al.soft.fixed ? 0.01 : al.soft.gap) : al.measured[selFoot];
    refresh();
    $('softMsg').textContent = { ok: '✔ La pata asienta correctamente.', short: 'Aún queda holgura.', over: 'Te pasaste: la pata quedó alta.', wrong: 'Esa pata no tenía holgura: ahora quedó alta.' }[r];
  };
  const t = M.TOL[rpm];
  $('tolBox').innerHTML = `<table class="runs"><tr><th>${rpm} RPM</th><th>Offset</th><th>Angularidad</th></tr>
    <tr><td style="color:#2ecc71">Excelente</td><td>≤ ${t.exc.off} mm</td><td>≤ ${t.exc.ang} mm/100</td></tr>
    <tr><td style="color:#c6d63a">Aceptable</td><td>≤ ${t.ok.off} mm</td><td>≤ ${t.ok.ang} mm/100</td></tr></table>`;
  renderReading(); drawPlanes();
}
function renderReading() {
  if (!reading) { $('calc').innerHTML = 'Mide primero con el láser.'; return; }
  const gV = M.grade(rpm, reading.v), gH = M.grade(rpm, reading.h);
  $('readout').innerHTML = `<table><tr><th></th><th>Offset</th><th>Angularidad</th><th>Estado</th></tr>
    <tr><td><small>Vertical</small></td><td>${mm(reading.v.off)} <small>mm</small></td><td>${mm(reading.v.ang)} <small>mm/100</small></td><td style="color:${gV.c};font-size:12px">${gV.g}</td></tr>
    <tr><td><small>Horizontal</small></td><td>${mm(reading.h.off)} <small>mm</small></td><td>${mm(reading.h.ang)} <small>mm/100</small></td><td style="color:${gH.c};font-size:12px">${gH.g}</td></tr></table>
    <p class="note">Medición n.º ${readCount}${al.soft.fixed ? '' : ' · ⚠ lecturas inestables: ¿hay pata coja?'}</p>`;
  const c = M.corrections(reading);
  $('calc').innerHTML = $('showCalc').checked
    ? `<b>Vertical</b> (calzas): delantera <b style="color:#ffd54f">${mm(c.vF)} mm</b> · trasera <b style="color:#ffd54f">${mm(c.vR)} mm</b><br><b>Horizontal</b>: delantera <b style="color:#ffd54f">${mm(c.hF)} mm</b> · trasera <b style="color:#ffd54f">${mm(c.hR)} mm</b>`
    : 'Cálculo oculto: aplica la fórmula de abajo con d = 200 mm (delantera) y d = 600 mm (trasera).';
}
function drawPlanes() {
  const r = reading;
  for (const [cv, pl, title] of [['cvV', 'v', 'Plano vertical (vista lateral)'], ['cvH', 'h', 'Plano horizontal (vista superior)']]) {
    const ds = [0, 100, 200, 300, 400, 500, 600, 650];
    const series = [{ x: [-150, 650], y: [0, 0], color: '#ef5350', label: 'eje bomba', width: 2 }];
    const pts = [];
    if (r) {
      const p = r[pl]; series.push({ x: ds, y: ds.map((d) => p.off + (p.ang * d) / 100), color: '#4fc3f7', label: 'eje motor (medido)', width: 2 });
      for (const d of [200, 600]) { const e = p.off + (p.ang * d) / 100; pts.push({ x: d, y: e, color: '#ffd54f', label: `${mm(e)} mm` }); }
    }
    const m = r ? Math.max(0.2, ...[200, 600, 0].map((d) => Math.abs(r[pl].off + (r[pl].ang * d) / 100))) * 1.3 : 1;
    drawLines($(cv), { series, xRange: [-150, 650], yRange: [-m, m], xLabel: `${title} · distancia desde el acople (mm)`, yLabel: 'mm', points: pts,
      markers: [{ x: 0, label: 'acople', color: '#90a4ae' }, { x: 200, label: 'pata del.', color: '#90a4ae' }, { x: 600, label: 'pata tras.', color: '#90a4ae' }], legend: true });
  }
}

view.onFoot = (i) => { if (meas) return; selFoot = i; al.feeler(i); refresh(); };
$('btnMeasure').onclick = () => { if (!meas) meas = { t: 0 }; };
$('btnV').onclick = () => {
  const f = num('vF'), r = num('vR');
  if (f == null || r == null) { $('calc').innerHTML = '<div class="alert bad">Valor no válido en las calzas. Escribe un número, por ejemplo +0.25 o -0.30.</div>'; return; }
  if (!al.addShims(f, r)) { $('calc').innerHTML = '<div class="alert bad">No hay suficientes calzas para retirar en esa pata. Sube primero la otra pata o agrega calzas en ambas.</div>'; return; }
  $('vF').value = 0; $('vR').value = 0; refresh();
};
$('btnH').onclick = () => {
  const f = num('hF'), r = num('hR');
  if (f == null || r == null) { $('calc').innerHTML = '<div class="alert bad">Valor no válido en el movimiento horizontal. Escribe un número, por ejemplo +0.40.</div>'; return; }
  al.move('h', f, r); $('hF').value = 0; $('hR').value = 0; refresh();
};
$('rpm').onchange = (e) => { rpm = +e.target.value; refresh(); };
$('showCalc').onchange = renderReading;
$('btnNew').onclick = () => { al.randomize(); reading = null; readCount = 0; selFoot = null; $('readout').innerHTML = '<p class="note">Pulsa <b>Medir</b>.</p>'; refresh(); };
document.querySelectorAll('.viewBtns button').forEach((b) => (b.onclick = () => view.setView(b.dataset.v)));

// ------------------------------------------------------------------ bucle
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let rot = 0;
  if (meas) {
    meas.t += dt; rot = -Math.PI / 2 + Math.min(1, meas.t / 2.4) * Math.PI;   // 9 → 12 → 3
    $('vpInfo').textContent = `Midiendo… posición ${meas.t < 0.8 ? '9' : meas.t < 1.6 ? '12' : '3'}`;
    if (meas.t > 2.6) { meas = null; reading = al.laser(); readCount++; refresh(); }
  } else $('vpInfo').textContent = selFoot != null ? `Galgas en pata ${['DO', 'DP', 'TO', 'TP'][selFoot]}` : 'Motor listo';
  view.update({ v: al.v, h: al.h, rot, measuring: !!meas, feelerFoot: selFoot, softFoot: al.measured[al.soft.foot] != null && !al.soft.fixed ? al.soft.foot : -1 });
  $('hdrInfo').textContent = `${rpm} RPM · lecturas: ${readCount}`;
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  al, reading: () => reading, readCount: () => readCount, corr: () => (reading ? M.corrections(reading) : { vF: 0, vR: 0, hF: 0, hR: 0 }),
  measuredCount: () => al.measured.filter((x) => x != null).length,
  inTol: () => reading && readCount > 0 && M.grade(rpm, reading.v).g !== 'Fuera de tolerancia' && M.grade(rpm, reading.h).g !== 'Fuera de tolerancia'
    && M.grade(rpm, al.v).g !== 'Fuera de tolerancia' && M.grade(rpm, al.h).g !== 'Fuera de tolerancia',
  startLesson(L) {
    if (L.id === 'softfoot') { al.randomize(); reading = null; readCount = 0; selFoot = null; }
    else { al.soft.fixed = true; reading = null; readCount = 0; selFoot = null; if (L.id === 'vertical') { al.randomize(); al.soft.fixed = true; } }
    $('showCalc').checked = L.calc !== false; $('readout').innerHTML = '<p class="note">Pulsa <b>Medir</b>.</p>'; refresh();
  },
};
const guide = new Guide(app, LESSONS, { scene: 'alineacion', container: $('viewport'), title: 'Lecciones · alineación de ejes', intro: 'Pata coja, medición láser, calzas y movimientos por triángulos semejantes, y tolerancias.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('alineacion');
refresh();
requestAnimationFrame(loop);
guide.autoStart();
