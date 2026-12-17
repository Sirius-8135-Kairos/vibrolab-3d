// Sonificación: reproduce por los altavoces la señal de vibración que se está analizando.
// El volumen depende de la amplitud real (una máquina que vibra más "suena" más fuerte) y se puede
// transponer (reproducir más rápido) para oír componentes de baja frecuencia como 1X o un oil whip.
//
//   const snd = new Sonifier({ getSignal: () => ({ x, fs }), ref: 10, label: 'aceleración' });
//   attachSoundUI(parentEl, snd, { transpose: [1, 4, 16] });
//   snd.refresh();   // llamar cuando la señal cambie (p. ej. tras recalcular)

export class Sonifier {
  /** opts: { getSignal, ref (amplitud que corresponde a volumen pleno), transpose (inicial) } */
  constructor(opts) {
    this.opts = opts; this.on = false; this.volume = 0.6; this.transpose = opts.transpose || 1;
    this.ctx = null; this.src = null; this.gain = null; this.last = 0;
  }
  ensureCtx() {
    if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  start() { this.ensureCtx(); this.on = true; this.master.gain.value = this.volume; this.refresh(true); }
  stop() {
    this.on = false;
    if (this.src) { const g = this.gain, s = this.src, t = this.ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.03); s.stop(t + 0.2); this.src = null; }
  }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }
  setTranspose(k) { this.transpose = k; if (this.on) this.refresh(true); }
  /** reconstruye el búfer con la señal actual (como máximo cada 0.8 s, salvo force) */
  refresh(force = false) {
    if (!this.on) return;
    const now = performance.now(); if (!force && now - this.last < 800) return; this.last = now;
    const s = this.opts.getSignal(); if (!s || !s.x?.length) return;
    const ctx = this.ctx, sr = ctx.sampleRate, k = this.transpose;
    // re-muestreo lineal: la señal se reproduce k veces más rápido (frecuencias × k)
    const dur = s.x.length / s.fs / k, n = Math.max(64, Math.floor(dur * sr)), buf = ctx.createBuffer(1, n, sr), out = buf.getChannelData(0);
    const ref = this.opts.ref || 1, step = (s.fs * k) / sr;
    let mean = 0; for (const v of s.x) mean += v; mean /= s.x.length;
    for (let i = 0; i < n; i++) {
      const p = i * step, j = Math.floor(p), f = p - j, a = s.x[j % s.x.length], b = s.x[(j + 1) % s.x.length];
      out[i] = Math.tanh(((a + (b - a) * f - mean) / ref) * 0.9);   // saturación suave
    }
    const fade = Math.min(Math.floor(0.01 * sr), n >> 3);           // evita chasquidos al repetir el bucle
    for (let i = 0; i < fade; i++) { const w = i / fade; out[i] *= w; out[n - 1 - i] *= w; }
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    src.buffer = buf; src.loop = true; src.connect(g); g.connect(this.master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.06);
    src.start(t);
    if (this.src) { const og = this.gain, os = this.src; og.gain.setValueAtTime(og.gain.value, t); og.gain.linearRampToValueAtTime(0, t + 0.06); os.stop(t + 0.1); }
    this.src = src; this.gain = g;
  }
}

/** Crea los controles de sonido dentro de parent. opts: { title, transpose: [1, 4, 16], hint } */
export function attachSoundUI(parent, snd, opts = {}) {
  const sec = document.createElement('section'); sec.className = 'soundBox';
  const tr = opts.transpose || [1];
  sec.innerHTML = `<h3>${opts.title || 'Escuchar la vibración'}</h3>
    <div class="btnrow"><button type="button" class="btn primary sndBtn">🔊 Escuchar</button>
      ${tr.length > 1 ? `<label style="margin:0">Transponer <select class="sndTr">${tr.map((k) => `<option value="${k}" ${k === snd.transpose ? 'selected' : ''}>×${k}</option>`).join('')}</select></label>` : ''}</div>
    <div class="ctl"><div class="row"><span>Volumen</span><output class="sndVolOut">60 %</output></div><input type="range" class="sndVol" min="0" max="1" step="0.05" value="0.6" /></div>
    <p class="note">${opts.hint || 'Se oye la señal del punto que estás midiendo. Cuanto más vibra la máquina, más fuerte suena. Usa auriculares y un volumen moderado.'}</p>`;
  parent.appendChild(sec);
  const btn = sec.querySelector('.sndBtn'), vol = sec.querySelector('.sndVol');
  btn.onclick = () => { if (snd.on) { snd.stop(); btn.textContent = '🔊 Escuchar'; btn.classList.add('primary'); } else { snd.start(); btn.textContent = '⏹ Silenciar'; btn.classList.remove('primary'); } };
  vol.oninput = () => { snd.setVolume(+vol.value); sec.querySelector('.sndVolOut').textContent = `${Math.round(vol.value * 100)} %`; };
  sec.querySelector('.sndTr')?.addEventListener('change', (e) => snd.setTranspose(+e.target.value));
  // al salir de la página o cambiar de pestaña, silenciar
  document.addEventListener('visibilitychange', () => { if (document.hidden && snd.on) btn.click(); });
  return sec;
}
