// =====================================================================
//  Motor genérico de lecciones guiadas (reutilizable por cada escena)
//
//  Lección: { id, title, intro?: html, steps: [Step], conclusion?: {title, rows:[[k, html]], note} }
//  Step: { text: html | (app)=>html, target?, check?: (app)=>bool, quiz?: {options, correct, explain},
//          hint?: (app)=>html }
//  Hooks opcionales de la escena (app):
//    startLesson(L), conclude(L), exitGuide(), resolveTarget(t) -> [el], menuSub(L, done) -> html
// =====================================================================
import { markLesson, lessonsDone, resetLessons } from './progress.js';
import './sliders.js';   // botones − / + en todos los sliders de la escena

const val = (id) => document.getElementById(id)?.value;
const chk = (id) => document.getElementById(id)?.checked;

/** Fábrica de pasos frecuentes */
export const Steps = {
  info: (text, target) => ({ text, target }),
  quiz: (text, options, correct, explain, target) => ({ text, target, quiz: { options, correct, explain } }),
  select: (id, value, text, hint) => ({ text, target: '#' + id, check: () => val(id) === String(value), hint: hint ? () => hint : undefined }),
  checkbox: (id, on, text) => ({ text, target: '#' + id, check: () => chk(id) === on }),
  when: (cond, text, target, hint) => ({ text, target, check: cond, hint: hint ? (typeof hint === 'function' ? hint : () => hint) : undefined }),
};

export class Guide {
  /**
   * @param app     objeto de la escena (estado + hooks)
   * @param lessons lista de lecciones
   * @param opts    { scene: id de escena, container: elemento donde va la tarjeta, title, intro }
   */
  constructor(app, lessons, opts) {
    this.app = app; this.lessons = lessons; this.opts = opts;
    this.lesson = null; this.idx = 0; this.passed = false;
    this.buildDOM();
    setInterval(() => this.tick(), 400);
  }

  get done() { return lessonsDone(this.opts.scene); }

  buildDOM() {
    const card = (this.card = document.createElement('div'));
    card.id = 'guide'; card.className = 'hidden';
    card.innerHTML = `
      <div class="gh"><span class="gtitle"></span>
        <span class="gbtns"><button class="gmin" title="Minimizar">–</button><button class="gmenu" title="Menú de lecciones">☰</button><button class="gclose" title="Salir del modo guiado">✕</button></span></div>
      <div class="gbody">
        <div class="gprog"><div></div></div>
        <div class="gstep"></div>
        <div class="gtext"></div>
        <div class="gquiz"></div>
        <div class="gfeed"></div>
        <div class="gnav"><button class="btn gprev">◀ Anterior</button><button class="btn ghint ghost">💡 Pista</button><button class="btn gnext">Siguiente ▶</button></div>
      </div>`;
    (this.opts.container || document.body).appendChild(card);
    card.querySelector('.gprev').onclick = () => this.go(this.idx - 1);
    card.querySelector('.gnext').onclick = () => this.next();
    card.querySelector('.ghint').onclick = () => this.showHint();
    card.querySelector('.gmenu').onclick = () => this.openMenu();
    card.querySelector('.gclose').onclick = () => this.exit();
    card.querySelector('.gmin').onclick = () => card.classList.toggle('min');
    const gh = card.querySelector('.gh');
    gh.addEventListener('pointerdown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      const r = card.getBoundingClientRect(), pr = card.parentElement.getBoundingClientRect();
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (ev) => { card.style.left = `${ev.clientX - pr.left - ox}px`; card.style.top = `${ev.clientY - pr.top - oy}px`; };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    const menu = (this.menu = document.createElement('div'));
    menu.id = 'guideMenu'; menu.className = 'hidden';
    document.body.appendChild(menu);
  }

  /** Abre directamente la primera lección no completada (o la primera si ya se hicieron todas).
   *  Se omite con ?libre en la URL. */
  autoStart() {
    if (/[?&]libre/.test(location.search)) return;
    const done = this.done;
    let i = this.lessons.findIndex((L) => !done[L.id]);
    if (i < 0) i = 0;
    const m = location.search.match(/[?&]leccion=(\d+)/);
    if (m) i = Math.min(this.lessons.length - 1, +m[1]);
    this.start(i);
  }

  openMenu() {
    const done = this.done;
    const items = this.lessons.map((L, i) => {
      const d = !!done[L.id];
      const sub = this.app.menuSub ? this.app.menuSub(L, d) : (L.sub || '');
      return `<div class="gcase ${d ? 'done' : ''}" data-i="${i}"><div class="gnum">${d ? '✔' : i + 1}</div>
        <div><div class="gct">${L.title}</div><div class="gcs">${sub}</div></div></div>`;
    }).join('');
    this.menu.innerHTML = `<div class="gm-box"><div class="gm-h"><b>📘 ${this.opts.title || 'Lecciones guiadas'}</b><button class="btn sm gm-x">✕</button></div>
      <p class="hint">${this.opts.intro || 'Sigue los pasos e interactúa con la escena. Cuando un paso pide una acción, al realizarla verás ✔ ¡Bien hecho! y podrás pulsar Siguiente.'}</p>
      <div class="gm-list">${items}</div>
      <div class="gm-f"><span class="hint">${Object.keys(done).length} / ${this.lessons.length} completadas</span><button class="btn sm gm-reset">Reiniciar progreso</button></div></div>`;
    this.menu.classList.remove('hidden');
    this.menu.querySelectorAll('.gcase').forEach((el) => (el.onclick = () => { this.menu.classList.add('hidden'); this.start(+el.dataset.i); }));
    this.menu.querySelector('.gm-x').onclick = () => { this.menu.classList.add('hidden'); if (!this.lesson) this.app.exitGuide?.(); };
    this.menu.querySelector('.gm-reset').onclick = () => { resetLessons(this.opts.scene); this.openMenu(); };
    this.menu.onclick = (e) => { if (e.target === this.menu) this.menu.querySelector('.gm-x').click(); };
  }

  start(i) {
    const L = (this.lesson = this.lessons[i]); this.li = i;
    this.app.startLesson?.(L);
    this.card.classList.remove('hidden', 'min');
    this.steps = [];
    if (L.intro) this.steps.push({ text: L.intro, enter: L.introEnter });
    this.steps.push(...L.steps);
    this.steps.push({ conclusion: true });
    this.go(0);
  }

  go(i) {
    if (!this.lesson) return;
    this.idx = Math.max(0, Math.min(this.steps.length - 1, i));
    const st = this.steps[this.idx];
    this.passed = !st.check && !st.quiz;
    this.answered = false;
    (st.enter || (st.conclusion ? this.lesson.conclusionEnter : null))?.(this.app);   // acción al entrar (p. ej. una etapa de animación)
    const c = this.card;
    c.querySelector('.gtitle').textContent = this.lesson.title;
    c.querySelector('.gprog div').style.width = `${((this.idx + 1) / this.steps.length) * 100}%`;
    c.querySelector('.gstep').textContent = `Paso ${this.idx + 1} de ${this.steps.length}`;
    c.querySelector('.gfeed').innerHTML = ''; c.querySelector('.gfeed').className = 'gfeed';
    c.querySelector('.gquiz').innerHTML = '';
    c.querySelector('.ghint').classList.toggle('hidden', !st.hint);
    c.querySelector('.gprev').disabled = this.idx === 0;
    if (st.conclusion) this.renderConclusion();
    else { this.renderText(); if (st.quiz) this.renderQuiz(st.quiz); }
    this.updateNext();
    this.highlight();
    c.querySelector('.gbody').scrollTop = 0;
  }

  renderText() {
    const st = this.steps[this.idx];
    let t;
    // si el texto depende de datos que el estudiante acaba de borrar (p. ej. "Nuevo rotor"), se conserva el anterior
    try { t = typeof st.text === 'function' ? st.text(this.app) : st.text; } catch { return; }
    const el = this.card.querySelector('.gtext');
    if (el.innerHTML !== t) el.innerHTML = t;
  }

  renderQuiz(q) {
    const box = this.card.querySelector('.gquiz');
    box.innerHTML = q.options.map((o, i) => `<button class="gopt" data-i="${i}">${String.fromCharCode(65 + i)}) ${o}</button>`).join('');
    box.querySelectorAll('.gopt').forEach((b) => (b.onclick = () => {
      if (this.answered) return;
      const i = +b.dataset.i, fb = this.card.querySelector('.gfeed');
      const correct = typeof q.correct === 'function' ? q.correct(this.app) : q.correct;   // la respuesta puede depender del escenario
      if (i === correct) {
        b.classList.add('ok'); this.answered = true; this.passed = true;
        fb.className = 'gfeed ok'; fb.innerHTML = '✔ ' + (typeof q.explain === 'function' ? q.explain(this.app) : q.explain);
        box.querySelectorAll('.gopt').forEach((x) => (x.disabled = true));
      } else {
        b.classList.add('bad'); b.disabled = true;
        fb.className = 'gfeed bad'; fb.innerHTML = '✘ No es correcto. Vuelve a observar la escena y los gráficos e inténtalo de nuevo.';
      }
      this.updateNext();
    }));
  }

  renderConclusion() {
    const L = this.lesson, C = L.conclusion || {};
    this.app.conclude?.(L);
    markLesson(this.opts.scene, L.id);
    const rows = (C.rows || []).map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
    this.card.querySelector('.gtext').innerHTML = `
      <div class="greveal">${C.title || '✅ Lección completada'}</div>
      ${rows ? `<table class="gsum">${rows}</table>` : ''}
      ${C.note ? `<p class="hint">${C.note}</p>` : ''}`;
    const nextL = this.lessons[this.li + 1];
    this.card.querySelector('.gquiz').innerHTML = nextL
      ? `<button class="btn gnextcase">Siguiente: ${nextL.title} ▶</button>` : '<p>🎓 ¡Has completado todas las lecciones de esta escena!</p>';
    const nb = this.card.querySelector('.gnextcase');
    if (nb) nb.onclick = () => this.start(this.li + 1);
  }

  next() {
    if (!this.passed) return;
    if (this.idx < this.steps.length - 1) this.go(this.idx + 1);
    else this.openMenu();
  }

  updateNext() {
    const b = this.card.querySelector('.gnext'), st = this.steps[this.idx];
    b.disabled = !this.passed;
    b.textContent = this.idx === this.steps.length - 1 ? 'Menú de lecciones ☰' : 'Siguiente ▶';
    b.classList.toggle('waiting', !this.passed);
    if (!this.passed && st.check) b.textContent = 'Realiza la acción…';
  }

  showHint() {
    const st = this.steps[this.idx];
    if (!st.hint) return;
    const fb = this.card.querySelector('.gfeed');
    fb.className = 'gfeed hint'; fb.innerHTML = '💡 ' + st.hint(this.app);
  }

  targets() {
    const st = this.steps[this.idx]; if (!st || !st.target) return [];
    const custom = this.app.resolveTarget?.(st.target);
    if (custom) return custom;
    const els = [...document.querySelectorAll(st.target)];
    return els.map((el) => (el.tagName === 'CANVAS' || el.type === 'checkbox' ? el.parentElement : el));
  }

  highlight() {
    document.querySelectorAll('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
    if (this.passed && this.steps[this.idx]?.check) { this.card.querySelector('.gnext').classList.add('tut-hl'); return; }   // acción hecha: resaltar Siguiente
    for (const el of this.targets()) if (el) el.classList.add('tut-hl');
  }

  tick() {
    if (!this.lesson || this.card.classList.contains('hidden')) return;
    const st = this.steps[this.idx];
    if (!st.conclusion) this.renderText();
    if (st.check && !this.passed) {
      const fb = this.card.querySelector('.gfeed');
      if (st.check(this.app)) {
        this.passed = true;
        fb.className = 'gfeed ok'; fb.innerHTML = '✔ ¡Bien hecho! Pulsa <b>Siguiente</b> para continuar.'; delete fb.dataset.auto;
        this.updateNext();   // no se avanza automáticamente: el estudiante decide cuándo seguir
      } else {
        // la escena puede explicar por qué aún no se cumple (p. ej. "estabilizando… 3 s")
        const msg = this.app.stepStatus?.();
        if (msg) { fb.className = 'gfeed hint'; fb.innerHTML = msg; fb.dataset.auto = '1'; }
        else if (fb.dataset.auto) { fb.className = 'gfeed'; fb.innerHTML = ''; delete fb.dataset.auto; }
      }
    }
    this.highlight();
  }

  exit() {
    this.lesson = null;
    this.card.classList.add('hidden');
    document.querySelectorAll('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
    this.app.exitGuide?.();
  }
}
