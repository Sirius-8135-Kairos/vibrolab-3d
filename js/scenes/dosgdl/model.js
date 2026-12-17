// Sistema de 2 GDL en el plano: masa m con rigideces kx (horizontal, H) y ky (vertical, V)
// y un acoplamiento kxy (resorte diagonal). Ecuación: M·ẍ + C·ẋ + K·x = F(t)
//   K = [[kx, kxy], [kxy, ky]],  C = diag(2ζ√(kx·m), 2ζ√(ky·m)),  M = m·I
export const ME = 0.02;   // desbalance m_e·e [kg·m]
export const F0 = 4;      // amplitud del shaker [N]

// ---------- complejos mínimos ----------
const c = (re, im = 0) => ({ re, im });
const add = (a, b) => c(a.re + b.re, a.im + b.im);
const sub = (a, b) => c(a.re - b.re, a.im - b.im);
const mul = (a, b) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
export const cabs = (a) => Math.hypot(a.re, a.im);
export const carg = (a) => Math.atan2(a.im, a.re);

export const damp = (p) => ({ cx: 2 * p.z * Math.sqrt(p.kx * p.m), cy: 2 * p.z * Math.sqrt(p.ky * p.m) });

/** Frecuencias naturales (Hz) y direcciones de los modos (ángulo respecto a H, en grados) */
export function modes(p) {
  const a = p.kx, b = p.ky, k = p.kxy, s = Math.sqrt((a - b) ** 2 + 4 * k * k);
  const l1 = (a + b - s) / 2 / p.m, l2 = (a + b + s) / 2 / p.m;
  // vector propio del modo 1: (K − λ1·m)·v = 0 → v = (k, λ1·m − a) o (λ1·m − b, k)
  const ang = (l) => { const vx = Math.abs(k) > 1e-9 ? k : (Math.abs(a - l * p.m) < 1e-6 ? 1 : 0), vy = Math.abs(k) > 1e-9 ? l * p.m - a : (Math.abs(a - l * p.m) < 1e-6 ? 0 : 1); let d = (Math.atan2(vy, vx) * 180) / Math.PI; if (d > 90) d -= 180; if (d <= -90) d += 180; return d; };
  return [{ f: Math.sqrt(l1) / (2 * Math.PI), ang: ang(l1) }, { f: Math.sqrt(l2) / (2 * Math.PI), ang: ang(l2) }];
}

/** Vector de fuerza complejo (amplitudes) para cada tipo de excitación a la frecuencia angular w.
 *  Convención: señal real = Re{X·e^{iωt}}. Desbalance en sentido antihorario: Fx = F·cos ωt, Fy = F·sin ωt. */
export function force(p, w) {
  if (p.mode === 'unb') { const F = ME * w * w; return [c(F), c(0, -F)]; }
  if (p.mode === 'h') return [c(F0), c(0)];
  if (p.mode === 'v') return [c(0), c(F0)];
  return [c(0), c(0)];
}

/** Respuesta estacionaria (desplazamiento complejo [m]) a la frecuencia f [Hz] */
export function steady(p, f) {
  const w = 2 * Math.PI * f, { cx, cy } = damp(p), [Fx, Fy] = force(p, w);
  const d11 = c(p.kx - p.m * w * w, w * cx), d22 = c(p.ky - p.m * w * w, w * cy), d12 = c(p.kxy);
  const det = sub(mul(d11, d22), mul(d12, d12));
  const X = div(sub(mul(d22, Fx), mul(d12, Fy)), det), Y = div(sub(mul(d11, Fy), mul(d12, Fx)), det);
  return { X, Y, w };
}

/** Magnitudes derivadas: velocidad = iω·x, aceleración = −ω²·x */
export function derived(z, w, q) {
  if (q === 'vel') return mul(z, c(0, w));
  if (q === 'acc') return mul(z, c(-w * w));
  return z;
}

/** Sentido de precesión de la órbita X, Y (complejos): 'directa' = mismo sentido que el desbalance (antihorario) */
export function precession(X, Y) {
  const s = X.re * Y.im - X.im * Y.re;   // Im(conj(X)·Y)
  if (Math.abs(s) < 1e-12 * (cabs(X) * cabs(Y) + 1e-30)) return 'lineal';
  return s < 0 ? 'directa' : 'inversa';
}

/** Semiejes de la elipse de la órbita (mismas unidades que X, Y) y ángulo del eje mayor */
export function ellipse(X, Y) {
  let amax = 0, amin = Infinity, angMax = 0;
  for (let i = 0; i < 180; i++) {
    const t = (i / 180) * Math.PI, x = X.re * Math.cos(t) - X.im * Math.sin(t), y = Y.re * Math.cos(t) - Y.im * Math.sin(t), r = Math.hypot(x, y);
    if (r > amax) { amax = r; angMax = (Math.atan2(y, x) * 180) / Math.PI; }
    amin = Math.min(amin, r);
  }
  return { a: amax, b: amin, ang: angMax };
}

/** Simulador numérico en tiempo real */
export class Plane2DOF {
  constructor() { this.reset(); }
  reset() { this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.ax = 0; this.ay = 0; this.th = 0; this.w = 0; this.t = 0; }
  forceNow(p) {
    const w = this.w; if (w < 1e-3) return [0, 0];
    if (p.mode === 'unb') { const F = ME * w * w; return [F * Math.cos(this.th), F * Math.sin(this.th)]; }
    if (p.mode === 'h') return [F0 * Math.cos(this.th), 0];
    if (p.mode === 'v') return [0, F0 * Math.cos(this.th)];
    return [0, 0];
  }
  step(p, wTarget, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.0004)), h = dt / n, { cx, cy } = damp(p), acc = 12;
    for (let i = 0; i < n; i++) {
      const dw = wTarget - this.w; this.w += Math.sign(dw) * Math.min(Math.abs(dw), acc * h);
      this.th += this.w * h;
      const [Fx, Fy] = this.forceNow(p);
      this.ax = (Fx - cx * this.vx - p.kx * this.x - p.kxy * this.y) / p.m;
      this.ay = (Fy - cy * this.vy - p.ky * this.y - p.kxy * this.x) / p.m;
      this.vx += this.ax * h; this.vy += this.ay * h; this.x += this.vx * h; this.y += this.vy * h; this.t += h;
    }
  }
}
