import * as M from './model.js';
import { TurboScene } from './scene3d.js';
import { LESSONS } from './lessons.js';
import { drawLines, drawOrbit, prep } from '../../core/charts.js';
import { Sonifier, attachSoundUI } from '../../core/sound.js';
import { Guide } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const p = { unb: 1, zeta: 0.08, thr: 3.2, target: 0, ramp: 500, viz: 0.3 };
const view = new TurboScene($('viewport'));
let rpm = 0, rec = [], cas = [], cline = [], lastRec = -1e9, lastCas = -1e9, recordingOn = false;

function bind(id, fmt) { const el = $(id); const u = () => { p[id] = +el.value; $(id + 'Out').textContent = fmt(p[id]); }; el.oninput = u; u(); }
bind('target', (x) => `${x} RPM`); bind('ramp', (x) => `${x} RPM/s`); bind('unb', (x) => `×${x.toFixed(2)}`);
bind('zeta', (x) => x.toFixed(3)); bind('thr', (x) => `${x.toFixed(2)} × Nc = ${(x * M.NC).toFixed(0)} RPM`); bind('viz', (x) => `${x.toFixed(2)}`);
const setTarget = (v) => { $('target').value = v; $('target').dispatchEvent(new Event('input')); };
const clear = () => { rec = []; cas = []; cline = []; lastRec = lastCas = -1e9; };
$('btnUp').onclick = () => { clear(); rpm = 0; recordingOn = true; setTarget(M.RPM_MAX); };
$('btnDown').onclick = () => { clear(); recordingOn = true; setTarget(0); };
$('btnClear').onclick = clear;
$('bodeMode').onchange = (e) => { const n = e.target.value === 'nyq'; $('cvNyq').classList.toggle('hidden', !n); $('bodeStack').classList.toggle('hidden', n); };
$('orbMode').onchange = (e) => ($('orbTitle').textContent = e.target.value === 'orbit' ? 'Órbita' : 'Línea central del eje');

// ------------------------------------------------------------------ gráficos
function drawBode() {
  const xs = rec.map((r) => r.rpm);
  const mk = [{ x: M.NC, label: 'Nc', color: '#ffd54f' }];
  drawLines($('cvBodeA'), { series: [{ x: xs, y: rec.map((r) => r.amp), color: '#4fc3f7', label: '1X µm pp', width: 2 }], xRange: [0, M.RPM_MAX], yRange: [0, Math.max(40, ...rec.map((r) => r.amp)) * 1.1], yLabel: 'µm pp', markers: mk, top: 8, xFmt: (v) => v.toFixed(0),
    points: rpm > 50 ? [{ x: rpm, y: M.resp1X(p, rpm).amp, color: '#fff' }] : [] });
  drawLines($('cvBodeP'), { series: [{ x: xs, y: rec.map((r) => r.phase), color: '#ce93d8', label: 'fase °', width: 2 }], xRange: [0, M.RPM_MAX], yRange: [0, 240], yTicks: [0, 60, 120, 180, 240], xLabel: 'RPM', yLabel: 'fase [°]', markers: [{ x: M.NC, label: '', color: '#ffd54f' }], top: 6, xFmt: (v) => v.toFixed(0) });
  // polar: puntas del vector 1X (0° arriba, retraso en sentido horario)
  const px = rec.map((r) => r.amp * Math.sin((r.phase * Math.PI) / 180)), py = rec.map((r) => r.amp * Math.cos((r.phase * Math.PI) / 180));
  const m = Math.max(30, ...rec.map((r) => r.amp)) * 1.15;
  const ci = rec.reduce((b, r, i) => (r.amp > (rec[b]?.amp || 0) ? i : b), 0);
  drawLines($('cvNyq'), { series: [{ x: px, y: py, color: '#4fc3f7', label: 'vector 1X (retraso horario)', width: 2 }], xRange: [-m, m], yRange: [-m, m], xLabel: 'µm pp', yLabel: 'µm pp',
    points: rec.length ? [{ x: px[ci], y: py[ci], color: '#ffd54f', label: `máx ${rec[ci].rpm.toFixed(0)} RPM` }] : [] });
}

function drawCascade() {
  const { ctx, w, h } = prep($('cvCas'));
  const L = 56, R = 10, T = 10, B = 28, pw = w - L - R, ph = h - T - B, FMAX = 200;
  ctx.fillStyle = '#0f151c'; ctx.fillRect(L, T, pw, ph);
  const depth = 0.55, n = cas.length, rowH = (ph * depth) / Math.max(1, M.RPM_MAX / 300);
  const X = (f) => L + (f / FMAX) * pw * 0.85, base = (r) => T + ph - (r / M.RPM_MAX) * ph * depth, xoff = (r) => (r / M.RPM_MAX) * pw * 0.15;
  const ampS = (ph * 0.45) / 140;
  // líneas de referencia: 1X, 0.5X y Nc
  ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
  for (const [ord, col, lab] of [[1, '#90a4ae', '1X'], [0.5, '#ce93d8', '0.5X']]) {
    ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(X(0) + xoff(0), base(0));
    const rr = Math.min(M.RPM_MAX, (FMAX * 60) / ord); ctx.lineTo(X((rr / 60) * ord) + xoff(rr), base(rr)); ctx.stroke();
    ctx.fillStyle = col; ctx.fillText(lab, X((rr / 60) * ord) + xoff(rr) + 3, base(rr));
  }
  ctx.strokeStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(X(M.NC / 60), base(0)); ctx.lineTo(X(M.NC / 60) + xoff(M.RPM_MAX), base(M.RPM_MAX)); ctx.stroke();
  ctx.fillStyle = '#ffd54f'; ctx.fillText('Nc (50 Hz)', X(M.NC / 60) + 3, base(0) - 4); ctx.setLineDash([]);
  // espectros de atrás hacia adelante
  const sorted = [...cas].sort((a, b) => b.rpm - a.rpm);
  for (const s of sorted) {
    const y0 = base(s.rpm), x0 = xoff(s.rpm);
    ctx.beginPath(); ctx.moveTo(X(0) + x0, y0);
    for (let f = 0; f <= FMAX; f += 0.5) {
      let a = 0.4; for (const l of s.lines) a += l.amp * Math.exp(-(((f - l.f) / 0.9) ** 2));
      ctx.lineTo(X(f) + x0, y0 - Math.min(a * ampS, ph * 0.6));
    }
    ctx.lineTo(X(FMAX) + x0, y0); ctx.closePath();
    ctx.fillStyle = '#0f151c'; ctx.fill();
    ctx.strokeStyle = s.lines.length > 2 ? (s.lines[2].f >= M.NC / 60 * 0.99 ? '#ff7043' : '#ffb74d') : '#4fc3f7'; ctx.lineWidth = 1.1; ctx.stroke();
  }
  ctx.fillStyle = '#8fa3b5'; ctx.textAlign = 'center';
  for (let f = 0; f <= FMAX; f += 50) ctx.fillText(f, X(f), T + ph + 13);
  ctx.fillText('Frecuencia (Hz)', L + pw / 2, T + ph + 25);
  ctx.textAlign = 'right';
  for (let r = 0; r <= M.RPM_MAX; r += 3000) ctx.fillText(`${r}`, L - 4, base(r) + 4);
  ctx.save(); ctx.translate(12, T + ph * 0.7); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('RPM', 0, 0); ctx.restore();
}

function drawRight(t) {
  if ($('orbMode').value === 'orbit') {
    const xs = [], ys = [], kp = [], f1 = Math.max(rpm, 60) / 60, T = 6 / f1;
    let lr = Math.floor(f1 * t);
    for (let i = 0; i < 600; i++) { const tt = t + (i / 599) * T, d = M.displacement(p, rpm, tt); xs.push(d.x); ys.push(d.y); const rv = Math.floor(f1 * tt); if (rv !== lr) { kp.push(i); lr = rv; } }
    drawOrbit($('cvOrb'), { xs, ys, kp });
  } else {
    const { ctx, w, h } = prep($('cvOrb'));
    const S = Math.min(w, h) - 40, cx = w / 2, cy = 10 + S / 2, k = S / 2 / (M.CLR * 1.1);
    ctx.fillStyle = '#0f151c'; ctx.fillRect(cx - S / 2, cy - S / 2, S, S);
    ctx.strokeStyle = '#ef5350'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(cx, cy, M.CLR * k, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#1f2a36'; ctx.beginPath(); ctx.moveTo(cx - S / 2, cy); ctx.lineTo(cx + S / 2, cy); ctx.moveTo(cx, cy - S / 2); ctx.lineTo(cx, cy + S / 2); ctx.stroke();
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2; ctx.beginPath();
    cline.forEach((c, i) => { const x = cx + c.x * k, y = cy - c.y * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.lineWidth = 1;
    const c = M.centerline(rpm);
    ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(cx + c.x * k, cy - c.y * k, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8fa3b5'; ctx.textAlign = 'left';
    ctx.fillText('holgura (125 µm)', cx - S / 2 + 4, cy - S / 2 + 12); ctx.fillText(`ε = ${c.eps.toFixed(2)} · ángulo ${c.att.toFixed(0)}°`, cx - S / 2 + 4, cy + S / 2 + 14);
  }
}

// ------------------------------------------------------------------ sonido: desplazamiento del eje en la sonda X
const snd = new Sonifier({
  getSignal: () => { const fs = 4000, n = 6000, x = new Float64Array(n), t0 = performance.now() / 1000; for (let i = 0; i < n; i++) x[i] = M.displacement(p, rpm, t0 + i / fs).x; return { x, fs }; },
  ref: 60, transpose: 2,
});
attachSoundUI($('left'), snd, { transpose: [1, 2, 4], hint: 'Se oye la señal de la sonda X. Durante el arranque el tono sube con la velocidad y el volumen crece al cruzar la crítica. Con oil whirl/whip aparece un segundo tono, más grave, que deja de subir cuando el whip se bloquea en la crítica.' });

// ------------------------------------------------------------------ bucle
let tau = 0, last = performance.now(), angle = 0, chartT = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const d = p.target - rpm; rpm += Math.sign(d) * Math.min(Math.abs(d), p.ramp * dt);
  if (Math.abs(d) < 1 && recordingOn && (p.target === 0 || p.target === M.RPM_MAX)) recordingOn = false;
  if (Math.abs(rpm - lastRec) >= 40 && rpm > 60) { const r = M.resp1X(p, rpm); rec.push({ rpm, amp: r.amp, phase: r.phase }); lastRec = rpm; rec.sort((a, b) => a.rpm - b.rpm); }
  if (Math.abs(rpm - lastCas) >= 300 && rpm > 60) { cas.push({ rpm, lines: M.lines(p, rpm) }); lastCas = rpm; }
  if (cline.length === 0 || Math.abs(cline[cline.length - 1].rpm - rpm) > 60) cline.push({ ...M.centerline(rpm), rpm });
  const f1 = rpm / 60;
  tau += dt * p.viz * (f1 > 0.5 ? 1 / f1 : 1);
  angle += dt * p.viz * 2 * Math.PI * (rpm > 1 ? 1 : 0) * Math.min(1, rpm / 300);
  const disp = M.displacement(p, rpm, tau), wh = M.whirl(p, rpm), sc = 0.0025;
  view.update({ angle, dx: disp.x * sc, dy: disp.y * sc + (M.centerline(rpm).y + M.CLR) * 0.0015 - 0.18, whip: wh?.type === 'whip' });
  snd.refresh();
  if (now - chartT > 120) {
    chartT = now; drawBode(); drawCascade(); drawRight(now / 1000);
    const r = M.resp1X(p, rpm), c = M.centerline(rpm);
    $('tRpm').innerHTML = `${rpm.toFixed(0)} <small>RPM · ${(rpm / 60).toFixed(1)} Hz</small>`;
    $('tA').innerHTML = `${r.amp.toFixed(1)} <small>µm pp</small>`; $('tP').innerHTML = `${r.phase.toFixed(0)}<small>°</small>`;
    $('tW').innerHTML = wh ? `${wh.amp.toFixed(0)} <small>µm @ ${(wh.f * 60).toFixed(0)} CPM</small>` : '—';
    $('tE').innerHTML = c.eps.toFixed(2);
    const st = $('state'), rr = rpm / M.NC;
    if (wh?.type === 'whip') { st.className = 'alert bad'; st.innerHTML = '<b>⚠ OIL WHIP</b>: subsíncrona bloqueada en la crítica. ¡Detener la máquina!'; }
    else if (wh) { st.className = 'alert bad'; st.innerHTML = `<b>Oil whirl</b> a ${(wh.f / (rpm / 60)).toFixed(2)}X.`; }
    else if (rr > 0.85 && rr < 1.15) { st.className = 'alert bad'; st.innerHTML = '<b>Cerca de la velocidad crítica</b> (±15 %): no operar aquí.'; }
    else { st.className = 'alert ok'; st.innerHTML = rpm < 60 ? 'Máquina detenida.' : rr < 1 ? 'Por debajo de la crítica (rotor rígido).' : 'Por encima de la crítica (rotor flexible).'; }
    $('vpInfo').textContent = `${rpm.toFixed(0)} RPM`;
    $('hdrInfo').textContent = `Nc = ${M.NC} RPM · umbral de inestabilidad ${(p.thr * M.NC).toFixed(0)} RPM`;
  }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ lecciones
const app = {
  p, rpm: () => rpm, recording: () => recordingOn || rec.length > 5, eps: () => M.centerline(rpm).eps,
  peakRpm: () => rec.reduce((b, r) => (r.amp > b.amp ? r : b), { amp: 0, rpm: 0 }).rpm,
  wAmp: () => M.whirl(p, rpm)?.amp || 0,
  startLesson(L) {
    const s = L.setup || {};
    for (const k of ['thr', 'unb', 'zeta']) { $(k).value = s[k]; $(k).dispatchEvent(new Event('input')); }
    setTarget(0); rpm = 0; clear(); $('bodeMode').value = 'bode'; $('bodeMode').dispatchEvent(new Event('change'));
    $('orbMode').value = 'orbit'; $('orbMode').dispatchEvent(new Event('change'));
  },
};
const guide = new Guide(app, LESSONS, { scene: 'turbo', container: $('viewport'), title: 'Lecciones · turbomáquina', intro: 'Velocidades críticas, línea central del eje e inestabilidades de la película de aceite.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('turbo');
requestAnimationFrame(loop);
guide.autoStart();
