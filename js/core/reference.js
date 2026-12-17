// Comparación "antes / después": guarda un espectro como referencia y lo superpone en el gráfico.
// Uso:
//   const ref = new SpectrumReference(toolbarEl, { onChange: redraw });
//   ref.capture(key, { amp, df }, label)    ← lo hace el botón con getSnapshot()
//   drawSpectrum(cv, { ..., ref: ref.get(key) })
// Solo se superpone si la "clave" coincide (por ejemplo, misma magnitud: velocidad vs aceleración).

export class SpectrumReference {
  /** opts: { getSnapshot: () => ({ key, amp, df, label }), onChange, title } */
  constructor(toolbar, opts) {
    this.opts = opts; this.ref = null;
    const wrap = document.createElement('span'); wrap.className = 'refctl';
    wrap.innerHTML = `<button type="button" class="btn sm" title="${opts.title || 'Guarda el espectro actual como referencia ("antes") para compararlo con los cambios'}">📌 Referencia</button>
      <button type="button" class="btn sm ghost hidden" title="Quitar la referencia">✕</button>`;
    toolbar.appendChild(wrap);
    [this.btnSet, this.btnClear] = wrap.querySelectorAll('button');
    this.btnSet.onclick = () => this.capture();
    this.btnClear.onclick = () => this.clear();
  }
  capture() {
    const s = this.opts.getSnapshot(); if (!s) return;
    this.ref = { key: s.key, amp: Float64Array.from(s.amp), df: s.df, label: s.label || '' };
    this.btnSet.textContent = '📌 Actualizar'; this.btnClear.classList.remove('hidden');
    this.opts.onChange?.();
  }
  clear() { this.ref = null; this.btnSet.textContent = '📌 Referencia'; this.btnClear.classList.add('hidden'); this.opts.onChange?.(); }
  /** referencia válida para la clave actual (o null) */
  get(key) { return this.ref && (key === undefined || this.ref.key === key) ? this.ref : null; }
  get active() { return !!this.ref; }
}

/** RMS global de un espectro RMS (con ventana Hanning) entre f1 y f2 */
export function specOverall(amp, df, f1 = 2, f2 = Infinity) {
  let e = 0; for (let k = Math.ceil(f1 / df); k < amp.length && k * df <= f2; k++) e += amp[k] * amp[k];
  return Math.sqrt(e / 1.5);
}
