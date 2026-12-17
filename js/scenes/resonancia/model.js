// Modelo de 1 GDL: m·x'' + c·x' + k·x = F(t)   (unidades SI)
export const ME = 0.02;   // desbalance m_e·e [kg·m] (p. ej. 200 g a 100 mm)
export const F0 = 4;      // amplitud de fuerza constante [N]

export const wn = (p) => Math.sqrt(p.k / p.m);
export const fn = (p) => wn(p) / (2 * Math.PI);
export const cdamp = (p) => 2 * p.z * Math.sqrt(p.k * p.m);

/** Magnificación dinámica H(r) y retraso de fase φ (rad, 0..π) */
export function frf(r, z) {
  return { H: 1 / Math.hypot(1 - r * r, 2 * z * r), phi: Math.atan2(2 * z * r, 1 - r * r) };
}

/** Amplitud de fuerza a la frecuencia angular w */
export const forceAmp = (p, w) => (p.mode === 'unb' ? ME * w * w : F0);

/** Amplitud estacionaria teórica [m] */
export function steadyAmp(p, f) {
  const w = 2 * Math.PI * f, r = w / wn(p);
  return (forceAmp(p, w) / p.k) * frf(r, p.z).H;
}

/** Transmisibilidad de fuerza a la base */
export function transmissibility(r, z) {
  return Math.hypot(1, 2 * z * r) / Math.hypot(1 - r * r, 2 * z * r);
}

/** Simulador numérico en tiempo real (integración semi-implícita con subpasos) */
export class Oscillator {
  constructor() { this.x = 0; this.v = 0; this.theta = 0; this.w = 0; this.t = 0; }
  step(p, wTarget, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.0004)), h = dt / n;
    const c = cdamp(p), acc = 12; // rampa de velocidad del excitador [rad/s²]
    for (let i = 0; i < n; i++) {
      const dw = wTarget - this.w;
      this.w += Math.sign(dw) * Math.min(Math.abs(dw), acc * h);
      this.theta += this.w * h;
      const F = this.force(p);
      const a = (F - c * this.v - p.k * this.x) / p.m;
      this.v += a * h; this.x += this.v * h; this.t += h;
    }
  }
  force(p) { return forceAmp(p, this.w) * Math.sin(this.theta) * (this.w > 1e-3 ? 1 : 0); }
}

/** Estimación de ζ y fd a partir de los picos positivos de un registro de decaimiento */
export function analyzeDecay(ts, xs) {
  const peaks = [];
  for (let i = 1; i < xs.length - 1; i++) if (xs[i] > xs[i - 1] && xs[i] >= xs[i + 1] && xs[i] > 0) peaks.push(i);
  if (peaks.length < 3) return null;
  const n = Math.min(peaks.length - 1, 6);
  const x1 = xs[peaks[0]], xn = xs[peaks[n]];
  if (xn <= 0 || x1 <= xn) return null;
  const delta = Math.log(x1 / xn) / n;
  const zeta = delta / Math.sqrt(4 * Math.PI * Math.PI + delta * delta);
  const Td = (ts[peaks[n]] - ts[peaks[0]]) / n;
  return { delta, zeta, fd: 1 / Td, peaks: peaks.slice(0, n + 1) };
}
