// Balanceo en dos planos por coeficientes de influencia (matriz 2×2 compleja).
// Planos de corrección 1 y 2 (discos), sensores en los cojinetes A (lado plano 1) y B (lado plano 2).
import { C, DEG } from '../balanceo/model.js';
export { C, DEG };

export const ROTOR = { M: 120, rpm: 1500, r: 150, holes: 12, G: 2.5 };
/** Tolerancia ISO 21940-11 total y por plano (planos simétricos: mitad cada uno) [g·mm] */
export const Uper = () => (9549 * ROTOR.G * ROTOR.M) / ROTOR.rpm;
export const UperPlane = () => Uper() / 2;
/** masa de prueba sugerida por plano: fuerza centrífuga ≈ 10 % del peso que soporta cada cojinete */
export function trialMass() { const w = (2 * Math.PI * ROTOR.rpm) / 60; return ((0.1 * (ROTOR.M / 2) * 9.81) / ((ROTOR.r / 1000) * w * w)) * 1000; }

const rnd = (a, b) => a + Math.random() * (b - a);
const ZERO = { re: 0, im: 0 };

export class Rotor2P {
  constructor() { this.noise = false; this.randomize('dynamic'); }
  /** kind: 'static' (U1 = U2), 'couple' (U1 = −U2) o 'dynamic' (general) */
  randomize(kind = 'dynamic') {
    const a = rnd(0, 360);
    if (kind === 'static') { const u = C.polar(rnd(3500, 5000), a); this.U = [u, u]; }
    else if (kind === 'couple') { const u = C.polar(rnd(3500, 5000), a); this.U = [u, C.neg(u)]; }
    else this.U = [C.polar(rnd(3500, 8500), a), C.polar(rnd(3500, 8500), a + rnd(70, 290))];
    // coeficientes de influencia [mm/s por g·mm]: directos fuertes, cruzados débiles, retrasos distintos
    const d = () => rnd(0.00075, 0.001), x = () => rnd(0.3, 0.5);
    let dA = d(), dB = d(), xA = x(), xB = x(), lA = rnd(50, 120), lB = rnd(50, 120), cA = rnd(80, 170), cB = rnd(80, 170);
    if (kind !== 'dynamic') {   // rotor simétrico: ambos cojinetes responden igual (estático en fase, par en contrafase)
      dB = dA * rnd(0.97, 1.03); xB = xA; lB = lA + rnd(-4, 4); cB = cA + rnd(-4, 4);
    }
    this.alpha = [
      [C.polar(dA, -lA), C.polar(dA * xA, -cA)],   // cojinete A ← planos 1, 2
      [C.polar(dB * xB, -cB), C.polar(dB, -lB)],   // cojinete B ← planos 1, 2
    ];
    this.kind = kind;
  }
  /** desbalance total en cada plano con las masas colocadas: weights = [{plane:0|1, deg, g}] */
  totalU(weights) {
    const U = [{ ...this.U[0] }, { ...this.U[1] }];
    for (const w of weights) U[w.plane] = C.add(U[w.plane], C.polar(w.g * ROTOR.r, w.deg));
    return U;
  }
  vib(U) { return [0, 1].map((b) => C.add(C.mul(this.alpha[b][0], U[0]), C.mul(this.alpha[b][1], U[1]))); }
  measure(weights) {
    return this.vib(this.totalU(weights)).map((V) => {
      if (this.noise) V = C.polar(C.abs(V) * (1 + (Math.random() - 0.5) * 0.04) + Math.random() * 0.05, C.arg(V) + (Math.random() - 0.5) * 4);
      return { amp: C.abs(V), phase: C.arg(V), vec: V };
    });
  }
  residualOK(weights) { return this.totalU(weights).every((u) => C.abs(u) <= UperPlane()); }
}

export const weightsVec = (ws, plane) => ws.filter((w) => w.plane === plane).reduce((s, w) => C.add(s, C.polar(w.g * ROTOR.r, w.deg)), ZERO);

/** Corrección en 2 planos: O (original), R1 (prueba en plano 1), R2 (prueba en plano 2); cada uno = [A, B] */
export function solve2(O, R1, W1, R2, W2) {
  if (C.abs(W1) < 1e-9 || C.abs(W2) < 1e-9) return null;
  const a = [[C.div(C.sub(R1[0].vec, O[0].vec), W1), C.div(C.sub(R2[0].vec, O[0].vec), W2)],
    [C.div(C.sub(R1[1].vec, O[1].vec), W1), C.div(C.sub(R2[1].vec, O[1].vec), W2)]];
  const det = C.sub(C.mul(a[0][0], a[1][1]), C.mul(a[0][1], a[1][0]));
  if (C.abs(det) < 1e-12) return null;
  // W = −α⁻¹·O,   α⁻¹ = [[a11, −a01], [−a10, a00]] / det
  const oA = C.neg(O[0].vec), oB = C.neg(O[1].vec);
  const w1 = C.div(C.sub(C.mul(a[1][1], oA), C.mul(a[0][1], oB)), det);
  const w2 = C.div(C.sub(C.mul(a[0][0], oB), C.mul(a[1][0], oA)), det);
  const m = (u) => ({ g: C.abs(u) / ROTOR.r, deg: C.arg(u) });
  // efecto relativo de cada prueba y "cruce" (cuánto afecta cada plano al cojinete lejano)
  return { a, det, W: [m(w1), m(w2)], effect: [C.abs(C.sub(R1[0].vec, O[0].vec)) / Math.max(O[0].amp, 1e-9), C.abs(C.sub(R2[1].vec, O[1].vec)) / Math.max(O[1].amp, 1e-9)],
    cross: [C.abs(a[1][0]) / C.abs(a[0][0]), C.abs(a[0][1]) / C.abs(a[1][1])] };
}

/** Corrección en un solo plano (para comparar): usa solo el cojinete y el plano indicados */
export function solve1(O, R, W, bearing) {
  const al = C.div(C.sub(R[bearing].vec, O[bearing].vec), W), u = C.div(C.neg(O[bearing].vec), al);
  return { g: C.abs(u) / ROTOR.r, deg: C.arg(u) };
}

export function split(m) {
  const step = 360 / ROTOR.holes, a1 = Math.floor(m.deg / step) * step, a2 = (a1 + step) % 360;
  const d = (m.deg - a1) * DEG, s = Math.sin(step * DEG);
  return [{ deg: a1, g: (m.g * Math.sin(step * DEG - d)) / s }, { deg: a2, g: (m.g * Math.sin(d)) / s }];
}
