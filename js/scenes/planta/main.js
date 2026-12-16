import * as M from './model.js';
import { PlantScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines } from '../../core/charts.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const plant = new M.Plant();
const view = new PlantScene($('viewport'), plant.machines);
let sel = 0;
const money = (v) => `$${v.toLocaleString('es')}`;
const zcls = (z) => `z${z}`;

function refresh() {
  const P = plant, done = P.month >= M.MONTHS;
  $('tMonth').innerHTML = `${P.month} <small>/ ${M.MONTHS}</small>`;
  $('tCost').innerHTML = money(P.total());
  $('tFail').innerHTML = `<span style="color:${P.failures ? '#ef5350' : '#81e6a5'}">${P.failures}</span>`;
  $('tWaste').textContent = P.wasted;
  $('btnRoute').disabled = done;
  $('costBox').innerHTML = `Rutas: ${money(P.cost.route)}<br>Intervenciones planificadas: ${money(P.cost.planned)}<br>Fallas (reparación): ${money(P.cost.failure)}<br>Producción perdida: ${money(P.cost.downtime)}`;
  $('mlist').innerHTML = `<tr><th>Máquina</th><th>mm/s</th><th>gE</th>${done ? '<th>Falla real</th>' : ''}</tr>` + P.machines.map((m, i) => {
    const l = P.last(m);
    const v = m.failed ? '<span class="zD">falla</span>' : l ? `<span class="${zcls(P.zone(l.vel))}">${l.vel.toFixed(2)}</span>` : '—';
    const g = m.failed || !l ? '—' : `<span style="color:${l.gE > M.GE_DANGER ? '#e74c3c' : l.gE > M.GE_ALARM ? '#f39c12' : '#c8d3dd'}">${l.gE.toFixed(2)}</span>`;
    return `<tr data-i="${i}" class="${i === sel ? 'sel' : ''}"><td>${m.name}${m.plannedAt != null ? ' 🛠' : ''}</td><td>${v}</td><td>${g}</td>${done ? `<td style="font-size:11px">${M.FAULT_NAME[m.fault]}</td>` : ''}</tr>`;
  }).join('');
  $('mlist').querySelectorAll('tr[data-i]').forEach((tr) => (tr.onclick = () => select(+tr.dataset.i)));
  view.setStatus(P.machines.map((m, i) => { const l = P.last(m); return { label: m.name, value: l && !m.failed ? `${l.vel.toFixed(1)} mm/s · ${l.gE.toFixed(1)} gE` : m.failed ? 'FUERA DE SERVICIO' : '', zone: l && !m.failed ? P.zone(l.vel) : null, failed: m.failed, planned: m.plannedAt != null, sel: i === sel }; }));
  const m = P.machines[sel], l = P.last(m);
  $('selBox').innerHTML = `<b style="font-size:14px">${m.name}</b><br><span class="note">ISO 20816-3 grupo 2, base rígida · ruta mensual de velocidad y envolvente</span>` +
    (l && !m.failed ? `<div class="tiles" style="margin-top:6px"><div class="tile"><div class="tl">Velocidad global</div><div class="tv ${zcls(P.zone(l.vel))}">${l.vel.toFixed(2)} <small>mm/s</small></div></div><div class="tile"><div class="tl">Envolvente</div><div class="tv">${l.gE.toFixed(2)} <small>gE</small></div></div></div>` : '');
  $('btnPlan').disabled = m.failed || m.plannedAt != null || done; $('btnUnplan').disabled = m.plannedAt == null;
  $('actions').innerHTML = m.actions.length ? m.actions.map((a) => `<div>Mes ${a.month}: ${a.txt}</div>`).join('') : '<div class="note">Sin acciones registradas.</div>';
  $('lastBox').innerHTML = !l ? '<p class="note">Aún no hay mediciones. Ejecuta la ruta del mes.</p>' : m.failed ? '<div class="alert bad">Máquina fuera de servicio por falla.</div>'
    : `<table class="runs"><tr><td>Zona ISO</td><td class="${zcls(P.zone(l.vel))}"><b>${P.zone(l.vel)}</b></td></tr><tr><td>Componente dominante</td><td>${l.dom}</td></tr>
      <tr><td>Tendencia (3 meses)</td><td>${trend(m)}</td></tr></table>`;
  $('trTitle').textContent = `Tendencias · ${m.name}`;
  $('endBox').innerHTML = done ? `<div class="alert ${P.failures ? 'bad' : 'ok'}">Fin del periodo: costo total <b>${money(P.total())}</b>, ${P.failures} falla(s), ${P.wasted} intervención(es) innecesaria(s). La columna "Falla real" revela qué tenía cada máquina.</div>` : '';
  $('hdrInfo').textContent = `Mes ${P.month} · ${money(P.total())}`;
  drawTrends(); drawPF();
}
function trend(m) {
  const h = m.history.filter((x) => x.vel != null).slice(-3);
  if (h.length < 2) return '—';
  const dv = h[h.length - 1].vel - h[0].vel, dg = h[h.length - 1].gE - h[0].gE;
  const s = (d, u) => `${d > 0.05 ? '↗' : d < -0.05 ? '↘' : '→'} ${d >= 0 ? '+' : ''}${d.toFixed(2)} ${u}`;
  return `${s(dv, 'mm/s')} · ${s(dg, 'gE')}`;
}
function drawTrends() {
  const m = plant.machines[sel], h = m.history.filter((x) => x.vel != null);
  const xs = h.map((x) => x.month), mk = m.actions.map((a) => ({ x: a.month, label: a.txt.startsWith('Repar') ? '🛠' : a.txt.startsWith('💥') ? '💥' : '', color: a.txt.startsWith('💥') ? '#ef5350' : '#ffd54f' })).filter((x) => x.label);
  drawLines($('cvVel'), { series: [{ x: xs, y: h.map((x) => x.vel), color: '#4fc3f7', label: 'velocidad global [mm/s RMS]', width: 2 }], xRange: [0, M.MONTHS], yRange: [0, Math.max(6, ...h.map((x) => x.vel)) * 1.05],
    hlines: [{ y: M.ISO.A, color: '#2ecc71', label: 'A/B' }, { y: M.ISO.B, color: '#c6d63a', label: 'B/C alarma' }, { y: M.ISO.C, color: '#e74c3c', label: 'C/D peligro' }], markers: mk, yLabel: 'mm/s', top: 8,
    points: h.length ? [{ x: xs[xs.length - 1], y: h[h.length - 1].vel, color: '#fff', r: 4 }] : [] });
  drawLines($('cvGE'), { series: [{ x: xs, y: h.map((x) => x.gE), color: '#ffb74d', label: 'envolvente [gE]', width: 2 }], xRange: [0, M.MONTHS], yRange: [0, Math.max(4, ...h.map((x) => x.gE)) * 1.05],
    hlines: [{ y: M.GE_ALARM, color: '#f39c12', label: 'alarma' }, { y: M.GE_DANGER, color: '#e74c3c', label: 'peligro' }], markers: mk, xLabel: 'Mes', yLabel: 'gE', top: 8 });
}
function drawPF() {
  const xs = [], ys = [];
  for (let i = 0; i <= 100; i++) { const x = i / 100; xs.push(x); ys.push(1 - Math.pow(x, 1.8)); }
  const pts = [[0.35, 'P: envolvente / ultrasonido', '#ffb74d'], [0.62, 'velocidad global', '#4fc3f7'], [0.8, 'ruido audible', '#ce93d8'], [0.92, 'temperatura', '#ef9a9a'], [1, 'F: falla funcional', '#ef5350']]
    .map(([x, l, c]) => ({ x, y: 1 - Math.pow(x, 1.8), color: c, label: l }));
  const m = plant.machines[sel];
  if (plant.month >= M.MONTHS && m.fault !== 'none') { const c = Math.min(1, plant.cond(m)); pts.push({ x: Math.pow(c, 1 / 1.8), y: 1 - c, color: '#fff', label: `${m.name} (real)`, r: 6 }); }
  drawLines($('cvPF'), { series: [{ x: xs, y: ys, color: '#90a4ae', label: 'condición del equipo', width: 2 }], xRange: [0, 1.05], yRange: [-0.05, 1.1], xLabel: 'Tiempo desde el inicio del defecto →', yLabel: 'condición', points: pts, xFmt: () => '', yFmt: () => '' });
}
function select(i) { sel = i; refresh(); }
view.onPick = select;
$('btnRoute').onclick = () => { plant.advance(); refresh(); };
$('btnNew').onclick = () => { plant.reset(); sel = 0; refresh(); };
$('btnPlan').onclick = () => { plant.plan(plant.machines[sel]); refresh(); };
$('btnUnplan').onclick = () => { plant.unplan(plant.machines[sel]); refresh(); };

function loop(now) { view.update(now / 1000); $('vpInfo').textContent = `Mes ${plant.month} de ${M.MONTHS}`; requestAnimationFrame(loop); }

// ------------------------------------------------------------------ lecciones
const app = {
  plant, get sel() { return sel; },
  early: () => plant.machines.find((m) => { const l = plant.last(m); return l && !m.failed && l.gE > M.GE_ALARM && l.vel < M.ISO.B && m.fault === 'bearing'; }),
  startLesson(L) { plant.reset(L.seed); sel = 0; refresh(); },
};
const guide = new Guide(app, LESSONS, { scene: 'planta', container: $('viewport'), title: 'Lecciones · planta y ruta predictiva', intro: 'Rutas de medición, tendencias, curva P-F y decisiones de mantenimiento con costos.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('planta');
refresh();
requestAnimationFrame(loop);
guide.autoStart();
