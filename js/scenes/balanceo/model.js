// Balanceo en un plano por el método de coeficientes de influencia
// Convención: ángulos en grados medidos desde la marca de referencia (0°) en el sentido de giro.

export const ROTOR = { M: 60, rpm: 1500, r: 150, holes: 12, G: 6.3 };   // kg, RPM, mm (radio de agujeros)
export const DEG = Math.PI / 180;

// números complejos mínimos
export const C = {
  polar: (m, deg) => ({ re: m * Math.cos(deg * DEG), im: m * Math.sin(deg * DEG) }),
  add: (a, b) => ({ re: a.re + b.re, im: a.im + b.im }),
  sub: (a, b) => ({ re: a.re - b.re, im: a.im - b.im }),
  mul: (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
  div: (a, b) => { const d = b.re * b.re + b.im * b.im; return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d }; },
  neg: (a) => ({ re: -a.re, im: -a.im }),
  abs: (a) => Math.hypot(a.re, a.im),
  arg: (a) => { let d = Math.atan2(a.im, a.re) / DEG; if (d < 0) d += 360; return d; },
};

/** Tolerancia de desbalance residual ISO 21940-11: U_per [g·mm] = 9549·G·M / n */
export const Uper = () => (9549 * ROTOR.G * ROTOR.M) / ROTOR.rpm;

/** Masa de prueba sugerida: fuerza centrífuga ≈ 10 % del peso del rotor */
export function trialMassSuggestion() {
  const w = (2 * Math.PI * ROTOR.rpm) / 60;
  return (0.1 * ROTOR.M * 9.81) / ((ROTOR.r / 1000) * w * w) * 1000; // g
}

export class Rotor {
  constructor() { this.randomize(); this.noise = false; }
  randomize() {
    const U = 5500 + Math.random() * 6500;           // g·mm
    this.U0 = C.polar(U, Math.random() * 360);
    const s = (0.00075 + Math.random() * 0.0003);    // mm/s por g·mm
    this.alpha = C.polar(s, -(35 + Math.random() * 110)); // retraso de fase del sistema
  }
  /** desbalance total con las masas colocadas: weights = [{deg, g}] */
  totalU(weights) {
    let U = { ...this.U0 };
    for (const w of weights) U = C.add(U, C.polar(w.g * ROTOR.r, w.deg));
    return U;
  }
  /** vibración 1X medida (mm/s pico, fase en grados) */
  measure(weights) {
    let V = C.mul(this.alpha, this.totalU(weights));
    if (this.noise) V = C.polar(C.abs(V) * (1 + (Math.random() - 0.5) * 0.04) + Math.random() * 0.05, C.arg(V) + (Math.random() - 0.5) * 4);
    return { amp: C.abs(V), phase: C.arg(V), vec: V };
  }
  residualOK(weights) { return C.abs(this.totalU(weights)) <= Uper(); }
}

/** suma vectorial de masas (g·mm) */
export function weightsVec(ws) { return ws.reduce((s, w) => C.add(s, C.polar(w.g * ROTOR.r, w.deg)), { re: 0, im: 0 }); }

/**
 * Cálculo de corrección a partir de la corrida original O y la corrida de prueba (O+T, masas de prueba).
 * Devuelve α, la corrección retirando la masa de prueba y la corrección dejándola.
 */
export function solve(O, OT, trialWeights) {
  const W = weightsVec(trialWeights);
  if (C.abs(W) < 1e-9) return null;
  const T = C.sub(OT.vec, O.vec);
  const alpha = C.div(T, W);
  const Uc = C.div(C.neg(O.vec), alpha);           // retirando la masa de prueba
  const UcKeep = C.div(C.neg(OT.vec), alpha);      // dejando la masa de prueba
  const toMass = (u) => ({ g: C.abs(u) / ROTOR.r, deg: C.arg(u) });
  return { T, alpha, remove: toMass(Uc), keep: toMass(UcKeep), effect: C.abs(T) / Math.max(O.amp, 1e-9) };
}

/** Divide una masa en los dos agujeros adyacentes */
export function split(m) {
  const step = 360 / ROTOR.holes, a1 = Math.floor(m.deg / step) * step, a2 = (a1 + step) % 360;
  const d = (m.deg - a1) * DEG, s = Math.sin(step * DEG);
  return [{ deg: a1, g: (m.g * Math.sin(step * DEG - d)) / s }, { deg: a2, g: (m.g * Math.sin(d)) / s }];
}
