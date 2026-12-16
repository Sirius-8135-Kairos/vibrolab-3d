// Prueba de impacto sobre un pedestal (columna en voladizo con una máquina arriba)
// 3 modos: 1ª flexión X, 1ª flexión Z, 2ª flexión X.
export const MODES = [
  { fn: 28, zeta: 0.02, dir: 'x', name: '1ª flexión en X', shape: (s) => 1 - Math.cos((Math.PI * s) / 2) },
  { fn: 41, zeta: 0.025, dir: 'z', name: '1ª flexión en Z', shape: (s) => 1 - Math.cos((Math.PI * s) / 2) },
  { fn: 112, zeta: 0.03, dir: 'x', name: '2ª flexión en X', shape: (s) => Math.sin(Math.PI * 1.5 * s) * 1.3 * s - 0.0 },
];
// puntos de golpe: altura relativa s (0 base, 1 arriba) y dirección
export const POINTS = {
  A: { s: 1.0, dir: 'x', name: 'A · arriba, dirección X' },
  B: { s: 0.55, dir: 'x', name: 'B · media altura, X' },
  C: { s: 1.0, dir: 'z', name: 'C · arriba, dirección Z' },
  D: { s: 0.12, dir: 'x', name: 'D · cerca de la base, X' },
};
export const TIPS = {
  rubber: { name: 'Goma (blanda)', Tc: 0.008, color: '#d32f2f' },
  plastic: { name: 'Plástico (media)', Tc: 0.0025, color: '#fbc02d' },
  steel: { name: 'Acero (dura)', Tc: 0.0004, color: '#b0bec5' },
};
export const RUN_HZ = 1780 / 60;
export const FMAX = 200, NF = 800;
export const freqAxis = Array.from({ length: NF }, (_, i) => ((i + 1) / NF) * FMAX);

const phi = (m, p) => (m.dir === p.dir ? m.shape(p.s) : 0);

/** espectro (módulo) de un pulso semiseno de duración Tc y pico F0, con doble golpe opcional */
export function forceSpec(tip, f, dbl) {
  const Tc = TIPS[tip].Tc, F0 = 500, w = 2 * Math.PI * f;
  // transformada del semiseno: (2·F0·Tc/π)·|cos(ωTc/2)| / |1 − (ωTc/π)²|
  const x = (w * Tc) / Math.PI;
  let mag = ((2 * F0 * Tc) / Math.PI) * Math.abs(Math.cos((w * Tc) / 2) / (Math.abs(1 - x * x) < 1e-6 ? 1e-6 : 1 - x * x));
  if (Math.abs(1 - x * x) < 1e-6) mag = (F0 * Tc) / 2;
  if (dbl) mag *= Math.abs(2 * Math.cos(w * 0.006));   // segundo golpe 12 ms después → muescas
  return mag;
}

/** FRF verdadera (acelerancia, m/s²/N) entre el punto de golpe e y el de respuesta r */
export function frfTrue(e, r, f) {
  let re = 0, im = 0; const w = 2 * Math.PI * f;
  for (const m of MODES) {
    const wn = 2 * Math.PI * m.fn, k = phi(m, POINTS[e]) * phi(m, POINTS[r]) / 120;   // masa modal 120 kg
    const dr = wn * wn - w * w, di = 2 * m.zeta * wn * w, d = dr * dr + di * di;
    // acelerancia = −ω²·receptancia
    re += (-w * w * k * dr) / d; im += (-w * w * k * -di) / d;
  }
  return { re, im };
}

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };

/** Acumulador de promedios H1 = Sxf/Sff y coherencia γ² = |Sxf|²/(Sff·Sxx) */
export class FrfAverager {
  constructor() { this.reset(); }
  reset() { this.n = 0; this.Sff = new Float64Array(NF); this.Sxx = new Float64Array(NF); this.Sxr = new Float64Array(NF); this.Sxi = new Float64Array(NF); }
  add(e, r, tip, dbl) {
    this.n++;
    for (let i = 0; i < NF; i++) {
      const f = freqAxis[i], F = forceSpec(tip, f, dbl) * (0.9 + 0.2 * rnd()), H = frfTrue(e, r, f);
      const nf = 0.002, nx = 0.0007;                         // ruido de medición en fuerza y respuesta
      const Fr = F + nf * gauss(), Fi = nf * gauss();
      const Xr = H.re * F - H.im * 0 + nx * gauss(), Xi = H.im * F + nx * gauss();
      this.Sff[i] += Fr * Fr + Fi * Fi; this.Sxx[i] += Xr * Xr + Xi * Xi;
      this.Sxr[i] += Xr * Fr + Xi * Fi; this.Sxi[i] += Xi * Fr - Xr * Fi;
    }
  }
  result() {
    const mag = new Float64Array(NF), ph = new Float64Array(NF), coh = new Float64Array(NF);
    for (let i = 0; i < NF; i++) {
      const sff = this.Sff[i] || 1e-30, hr = this.Sxr[i] / sff, hi = this.Sxi[i] / sff;
      mag[i] = Math.hypot(hr, hi); ph[i] = (Math.atan2(hi, hr) * 180) / Math.PI;
      coh[i] = this.n ? Math.min(1, (this.Sxr[i] ** 2 + this.Sxi[i] ** 2) / (sff * (this.Sxx[i] || 1e-30))) : 0;
    }
    return { mag, ph, coh };
  }
}

/** señales temporales de un golpe: fuerza [N] y aceleración [m/s²] */
export function timeSignals(e, r, tip, dbl, fs = 2000, T = 0.6) {
  const n = Math.round(fs * T), t0 = 0.02, Tc = TIPS[tip].Tc, F = new Float64Array(n), X = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / fs - t0;
    if (t >= 0 && t <= Tc) F[i] = 500 * Math.sin((Math.PI * t) / Tc);
    if (dbl && t - 0.012 >= 0 && t - 0.012 <= Tc) F[i] += 300 * Math.sin((Math.PI * (t - 0.012)) / Tc);
    if (t > 0) for (const m of MODES) {
      const k = phi(m, POINTS[e]) * phi(m, POINTS[r]) / 120, wn = 2 * Math.PI * m.fn, wd = wn * Math.sqrt(1 - m.zeta ** 2);
      const Fm = forceSpec(tip, m.fn, dbl);
      X[i] += k * Fm * wn * wn * Math.exp(-m.zeta * wn * t) * Math.sin(wd * t) * 0.5;
    }
    X[i] += 0.02 * gauss();
  }
  return { F, X, fs };
}
