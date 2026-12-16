// Añade botones − / + a cada <input type="range"> (también a los creados después por JS).
// Un clic cambia un paso; mantener pulsado repite. Se disparan los eventos 'input' y 'change'
// como si el usuario hubiera movido el control, así que las escenas no necesitan cambios.

const decimals = (x) => { const s = String(x); return s.includes('e-') ? +s.split('e-')[1] : (s.split('.')[1] || '').length; };

/** paso del botón: el del slider, o uno "redondo" (1-2-5) si el slider tiene cientos de posiciones */
function buttonStep(el) {
  const min = +el.min || 0, max = el.max === '' ? 100 : +el.max, st = +el.step || 1;
  const raw = (max - min) / 200;
  if (raw <= st) return st;
  const p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
  const nice = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  return Math.max(st, Math.round(nice / st) * st);
}

function nudge(el, dir) {
  if (el.disabled) return;
  const min = +el.min || 0, max = el.max === '' ? 100 : +el.max, st = +el.step || 1, bs = buttonStep(el);
  let v = +el.value + dir * bs;
  v = Math.min(max, Math.max(min, min + Math.round((v - min) / st) * st));
  const nv = v.toFixed(Math.max(decimals(st), decimals(bs)));
  if (nv === el.value) return;
  el.value = nv;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function makeBtn(el, dir) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'rng-btn'; b.textContent = dir > 0 ? '+' : '−';
  b.title = dir > 0 ? 'Aumentar' : 'Disminuir';
  b.setAttribute('aria-label', b.title);
  let t1 = null, t2 = null;
  const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); nudge(el, dir);
    t1 = setTimeout(() => { t2 = setInterval(() => nudge(el, dir), 70); }, 420);   // mantener pulsado = repetir
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, stop);
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nudge(el, dir); } });
  return b;
}

function enhance(el) {
  if (el.dataset.rng || el.closest('.rng')) return;
  el.dataset.rng = '1';
  const wrap = document.createElement('div'); wrap.className = 'rng';
  el.parentNode.insertBefore(wrap, el);
  wrap.append(makeBtn(el, -1), el, makeBtn(el, +1));
}

function scan(root = document) { root.querySelectorAll?.('input[type=range]').forEach(enhance); }

const style = document.createElement('style');
style.textContent = `
  .rng { display: flex; align-items: center; gap: 4px; width: 100%; }
  .rng input[type=range] { flex: 1; min-width: 40px; margin: 0; }
  .rng-btn { flex: 0 0 auto; width: 22px; height: 22px; padding: 0; line-height: 20px; text-align: center; font-size: 15px; font-weight: 700;
    color: var(--txt, #d7e1ea); background: #1f3346; border: 1px solid #2e4a63; border-radius: 5px; cursor: pointer; user-select: none; touch-action: manipulation; }
  .rng-btn:hover { background: #28445e; border-color: var(--acc, #4fc3f7); }
  .rng-btn:active { background: var(--acc, #4fc3f7); color: #04121c; }
  .locked .fault .rng-btn { pointer-events: none; opacity: .25; }
  #vpTools .rng { width: auto; } #vpTools .rng input[type=range] { width: 90px; flex: 0 0 auto; }`;
document.head.appendChild(style);

scan();
new MutationObserver((muts) => { for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.('input[type=range]')) enhance(n); else scan(n); } })
  .observe(document.body, { childList: true, subtree: true });
