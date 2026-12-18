// Reloj virtual: cada fotograma es función pura del tiempo
(() => {
  let T = 0; const t0 = 1700000000000;
  let rafQ = [], rafId = 1;
  const timers = new Map(); let tid = 1;
  performance.now = () => T;
  Date.now = () => t0 + T;
  window.requestAnimationFrame = (cb) => { const id = rafId++; rafQ.push([id, cb]); return id; };
  window.cancelAnimationFrame = (id) => { rafQ = rafQ.filter((q) => q[0] !== id); };
  window.setTimeout = (cb, ms = 0, ...a) => { const id = tid++; timers.set(id, { at: T + ms, cb, a, rep: 0 }); return id; };
  window.setInterval = (cb, ms = 0, ...a) => { const id = tid++; timers.set(id, { at: T + Math.max(ms, 1), cb, a, rep: Math.max(ms, 1) }); return id; };
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  const runTimers = () => {
    for (let guard = 0; guard < 1000; guard++) {
      let best = null;
      for (const [id, t] of timers) if (t.at <= T && (!best || t.at < best[1].at)) best = [id, t];
      if (!best) break;
      const [id, t] = best;
      if (t.rep) t.at += t.rep; else timers.delete(id);
      try { typeof t.cb === 'function' ? t.cb(...t.a) : eval(t.cb); } catch (e) { console.error(e); }
    }
  };
  window.__step = (ms) => {
    const sub = 1;
    for (let i = 0; i < sub; i++) {
      T += ms / sub; runTimers();
      const q = rafQ; rafQ = [];
      for (const [, cb] of q) { try { cb(T); } catch (e) { console.error(e); } }
    }
    return T;
  };
  window.__T = () => T;
})();
