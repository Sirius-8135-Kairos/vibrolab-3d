// Menú de inicio del laboratorio
import { MODULES, SCENES } from './scenes.js';
import { sceneProgress } from './core/progress.js';

const url = (s) => `scenes/${s.id}.html`;

// ruta de aprendizaje sugerida
const route = SCENES.filter((s) => s.status === 'ok').sort((a, b) => a.order - b.order);
document.getElementById('path').innerHTML = '<span class="plabel">Ruta sugerida:</span>' + route.map((s, i) => {
  const p = sceneProgress(s.id), done = p.done >= (s.lessons || 1);
  return `${i ? '<span class="arrow">→</span>' : ''}<a class="pstep ${done ? 'done' : p.visited ? 'seen' : ''}" href="${url(s)}">
    <b>${i + 1}</b> ${s.icon} ${s.title}</a>`;
}).join('');

// tarjetas por módulo
const box = document.getElementById('modules');
box.innerHTML = MODULES.map((m) => {
  const list = SCENES.filter((s) => s.module === m.id);
  if (!list.length) return '';
  return `<section class="module"><h2>${m.name}</h2><p class="mdesc">${m.desc}</p><div class="cards">${list.map(card).join('')}</div></section>`;
}).join('');

function card(s) {
  const chips = s.concepts.map((c) => `<span class="chip">${c}</span>`).join('');
  if (s.status !== 'ok') {
    return `<div class="card soon"><div class="cicon">${s.icon}</div><div class="cbody"><div class="ctitle">${s.title}</div>
      <div class="chips">${chips}</div><div class="cfoot"><span class="badge">Próximamente</span></div></div></div>`;
  }
  const p = sceneProgress(s.id), pct = Math.min(100, Math.round((p.done / s.lessons) * 100));
  return `<a class="card" href="${url(s)}"><div class="cicon">${s.icon}</div><div class="cbody">
    <div class="ctitle">${s.title}</div><div class="cdesc">${s.desc}</div><div class="chips">${chips}</div>
    <div class="cfoot"><span>⏱ ~${s.minutes} min · 📘 ${s.lessons} lecciones</span>
      <span class="prog"><i style="width:${pct}%"></i></span><span class="pct">${p.done}/${s.lessons}</span></div>
    <span class="go">Entrar ▶</span></div></a>`;
}

// onda decorativa del encabezado: suma de armónicos que "respira"
const cv = document.getElementById('heroWave'), ctx = cv.getContext('2d');
function draw(t) {
  const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const comps = [[1, 1, '#4fc3f7'], [2, 0.45, '#ce93d8'], [6, 0.18, '#81e6a5']];
  const T = t / 1000;
  comps.forEach(([k, a, c], j) => {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const y = h * (0.25 + j * 0.25) + Math.sin((x / w) * Math.PI * 2 * k * 2 - T * k * 1.5) * a * h * 0.07;
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = c; ctx.globalAlpha = 0.25; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    let y = 0; for (const [k, a] of comps) y += Math.sin((x / w) * Math.PI * 2 * k * 2 - T * k * 1.5) * a;
    const yy = h * 0.55 + y * h * 0.12;
    x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
  }
  ctx.strokeStyle = '#ffd54f'; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
