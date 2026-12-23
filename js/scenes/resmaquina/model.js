// Resonancia en una máquina real: ventilador de 110 kW que vibra en dos direcciones independientes
// (H y V), cada una con su frecuencia natural, excitado por el desbalance residual del rotor.
//   x(r) = e · r² / √((1−r²)² + (2ζr)²)      e = desbalance específico m_e·e/M
export const RPM_MIN = 600, RPM_MAX = 1800, RPM_OP = 1500;

export const MACHINES = {
  // fronteras de severidad en mm/s RMS: ISO 10816-3:2009, grupo 2 (flexible y rígido)
  estructura: { name: 'Ventilador A', base: 'estructura metálica', fnH: 26, fnV: 34, zeta: 0.04, e0: 0.010, lim: [2.3, 4.5, 7.1] },
  concreto: { name: 'Ventilador B', base: 'bloque de concreto', fnH: 62, fnV: 75, zeta: 0.05, e0: 0.250, lim: [1.4, 2.8, 4.5] },
};
// arriostramiento: multiplica la rigidez horizontal (la vertical casi no cambia)
export const BRACES = { no: { k: 1, kv: 1, name: 'Sin arriostrar' }, parcial: { k: 1.35, kv: 1.02, name: 'Una riostra' }, completo: { k: 2.8, kv: 1.25, name: 'Arriostrado completo' } };
export const MASS_ADD = 1.4;     // placa de lastre: +40 % de masa

/** frecuencias naturales [Hz] con las modificaciones aplicadas */
export function fns(p) {
  const m = MACHINES[p.maq], b = p.maq === 'estructura' ? BRACES[p.brace] : BRACES.no, M = p.mass ? MASS_ADD : 1;
  return { H: m.fnH * Math.sqrt(b.k / M), V: m.fnV * Math.sqrt(b.kv / M) };
}
/** magnificación y retraso de fase [°] de un grado de libertad */
export function frf(r, z) {
  return { H: 1 / Math.hypot(1 - r * r, 2 * z * r), lag: (Math.atan2(2 * z * r, 1 - r * r) * 180) / Math.PI };
}
/** 1X en una dirección: amplitud en mm/s RMS y fase respecto al tacómetro [°, retraso] */
export function oneX(p, dir, rpm = p.rpm) {
  const f = rpm / 60, fn = fns(p)[dir], r = f / fn, z = MACHINES[p.maq].zeta, h = frf(r, z);
  const x = (p.e / (p.mass ? MASS_ADD : 1)) * r * r * h.H;                 // mm pico
  return { v: (2 * Math.PI * f * x) / Math.SQRT2, lag: h.lag + (dir === 'V' ? 90 : 0) };   // V: el punto pesado llega 90° después
}

const DF = 0.25, FMAX = 100;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const NOISE = Array.from({ length: FMAX / DF + 1 }, () => 0.6 + 0.8 * rnd());
/** Espectro de velocidad (mm/s RMS): 1X, un poco de 2X y 3X, y piso de ruido.
 *  El ruido también excita la frecuencia natural: de ahí la "joroba". */
export function spectrum(p, dir) {
  const f1 = p.rpm / 60, fn = fns(p)[dir], z = MACHINES[p.maq].zeta, amp = new Float64Array(FMAX / DF + 1);
  const G = (f) => Math.min(12, frf(f / fn, z).H);
  for (let k = 1; k < amp.length; k++) amp[k] = 0.006 * NOISE[k] * (0.6 + G(k * DF));
  const tones = [[f1, oneX(p, dir).v], [2 * f1, 0.10 * Math.min(3, G(2 * f1)) + 0.05], [3 * f1, 0.05]];
  for (const [f, a] of tones) for (let k = Math.floor(f / DF) - 1; k <= Math.floor(f / DF) + 2; k++) {
    const d = Math.abs(f / DF - k); if (d >= 2 || !(k in amp)) continue;     // lóbulo de una ventana Hanning
    const w = d < 1e-6 ? 1 : Math.abs(d - 1) < 1e-6 ? 0.5 : Math.sin(Math.PI * d) / (Math.PI * d * (1 - d * d));
    amp[k] = Math.hypot(amp[k], a * w);
  }
  let noise = 0; for (let k = 40; k < amp.length; k++) noise += (0.006 * NOISE[k] * (0.6 + G(k * DF))) ** 2 / 1.5;
  return { amp, df: DF, fmax: FMAX, overall: Math.sqrt(tones.reduce((s, [, a]) => s + a * a, noise)) };
}
/** margen entre la velocidad de giro y la frecuencia natural más cercana: signo + si fn queda por encima */
export function margin(p, rpm = p.rpm) {
  const f = rpm / 60, F = fns(p), m = ['H', 'V'].map((d) => ({ dir: d, fn: F[d], pct: ((F[d] - f) / f) * 100 }));
  return m.sort((a, b) => Math.abs(a.pct) - Math.abs(b.pct))[0];
}
export const zone = (v, lim) => 'ABCD'[lim.filter((l) => v > l).length];
