// Motor de inducción jaula de ardilla: deslizamiento, fallas eléctricas y análisis de corriente (MCSA).
// Señales sintetizadas en el tiempo (corriente de una fase en A, vibración radial en mm/s) y analizadas con FFT + Hanning,
// para que la resolución Δf y la carga influyan en lo que se ve, igual que en un analizador real.
import { rmsSpectrum } from '../../core/fft.js';

export const FS = 2560;
export const BARS = 28;          // barras del rotor (= ranuras del rotor R)
export const S_RATED = 0.025;    // deslizamiento a plena carga
/** resoluciones del analizador: T (s) → N = FS·T */
export const ACQ = { '1.6': 4096, '6.4': 16384, '25.6': 65536 };

export const FAULTS = {
  none: { name: 'Sano' },
  bars: { name: 'Barras rotas del rotor' },
  ecc_s: { name: 'Excentricidad estática' },
  ecc_d: { name: 'Excentricidad dinámica' },
  stator: { name: 'Estator: espiras en corto / desbalance de fase' },
  unb: { name: 'Desbalance mecánico' },
};

/** Clasificación de barras rotas por diferencia fundamental − banda lateral inferior (dB), criterio usual de MCSA */
export const BAR_SEVERITY = [
  { db: 60, txt: 'Excelente', color: '#2ecc71' },
  { db: 54, txt: 'Bueno', color: '#8bc34a' },
  { db: 48, txt: 'Moderado: vigilar tendencia', color: '#c6d63a' },
  { db: 42, txt: 'Barra fisurada o uniones de alta resistencia', color: '#f39c12' },
  { db: 36, txt: 'Probables 2 barras rotas', color: '#ff7043' },
  { db: 30, txt: 'Varias barras rotas: planificar reparación', color: '#e74c3c' },
  { db: -Infinity, txt: 'Daño severo del rotor', color: '#b71c1c' },
];
export const barSeverity = (db) => BAR_SEVERITY.find((s) => db >= s.db);

/** p: { fL, poles, load (%), fault, sev (0–1), bars (n.º barras rotas), powered } */
export function speeds(p, rpmOverride) {
  const ns = (120 * p.fL) / p.poles;                       // rpm síncronas
  const s = rpmOverride != null ? 1 - rpmOverride / ns : S_RATED * (0.08 + 0.92 * p.load / 100) * (p.fault === 'bars' ? 1 + 0.05 * p.bars : 1);
  const nr = ns * (1 - s), fr = nr / 60;
  // fp: frecuencia de paso de polos = P · (ns − nr)/60 = 2·s·fL
  return { ns, s, nr, fr, fsync: ns / 60, fslip: s * p.fL, fp: 2 * s * p.fL };
}

/** Componentes de la corriente: [{f, a (A RMS), tag}] */
export function currentLines(p, sp) {
  const I1 = 6 + 22 * (p.load / 100);                       // A RMS: magnetización + carga
  const L = [{ f: p.fL, a: I1, tag: 'fL' }];
  const s = sp.s, fL = p.fL, fr = sp.fr;
  const db = (x) => I1 * Math.pow(10, -x / 20);
  const ld = Math.max(0.05, p.load / 100);                  // las bandas de barras rotas crecen con la carga
  // rotor sano: asimetría residual muy pequeña
  let barDb = 66;
  if (p.fault === 'bars' && p.bars > 0) barDb = 58 - 14 * Math.log2(1 + p.bars);
  barDb -= 20 * Math.log10(ld);                              // a baja carga la banda cae (≈ proporcional a la corriente de carga)
  const k1 = db(barDb);
  L.push({ f: fL * (1 - 2 * s), a: k1, tag: 'fL(1−2s)' }, { f: fL * (1 + 2 * s), a: k1 * 0.75, tag: 'fL(1+2s)' });
  L.push({ f: fL * (1 - 4 * s), a: k1 * 0.18, tag: 'fL(1−4s)' }, { f: fL * (1 + 4 * s), a: k1 * 0.14, tag: 'fL(1+4s)' });
  // excentricidad (mixta: estática + dinámica) → fL ± fr ; dinámica también modula a fr
  let ecc = 68;
  if (p.fault === 'ecc_d') ecc = 52 - 18 * p.sev;
  if (p.fault === 'ecc_s') ecc = 62 - 6 * p.sev;               // la estática pura casi no crea fL ± fr
  if (p.fault === 'unb') ecc = 64 - 8 * p.sev;                 // oscilación de par/carga mecánica: pequeña
  L.push({ f: fL - fr, a: db(ecc), tag: 'fL − fr' }, { f: fL + fr, a: db(ecc + 1.5), tag: 'fL + fr' });
  L.push({ f: fL + 2 * fr, a: db(ecc + 9), tag: 'fL + 2fr' }, { f: Math.abs(fL - 2 * fr), a: db(ecc + 10), tag: '|fL − 2fr|' });
  // armónicos de ranura del rotor (PSH): fL·[R(1−s)/pp ± 1]; la excentricidad estática los refuerza
  const pp = p.poles / 2, base = fL * (BARS * (1 - s) / pp);
  const psh = p.fault === 'ecc_s' ? 50 - 16 * p.sev : 56;
  L.push({ f: base - fL, a: db(psh), tag: 'PSH−' }, { f: base + fL, a: db(psh + 2), tag: 'PSH+' });
  // armónicos del suministro; estator: 3fL y desbalance de fase
  const st = p.fault === 'stator' ? p.sev : 0;
  L.push({ f: 3 * fL, a: db(40 - 14 * st), tag: '3fL' }, { f: 5 * fL, a: db(38), tag: '5fL' }, { f: 7 * fL, a: db(45), tag: '7fL' });
  return { lines: L, I1 };
}

/** Componentes de vibración radial (velocidad, mm/s RMS) */
export function vibLines(p, sp, powered = true) {
  const fr = sp.fr, fL = p.fL, fp = sp.fp;
  const L = [{ f: fr, a: 0.7, tag: '1X' }, { f: 2 * fr, a: 0.25, tag: '2X' }, { f: 3 * fr, a: 0.08, tag: '3X' }];
  const add = (f, a, tag) => L.push({ f, a, tag });
  const el = powered ? 1 : 0;                                  // al cortar la alimentación desaparece todo lo magnético
  add(2 * fL, el * 0.22, '2fL');
  if (p.fault === 'unb') L[0].a += 5.5 * p.sev;
  if (p.fault === 'bars' && p.bars > 0) {
    const k = el * Math.min(1, 0.35 * p.bars) * Math.max(0.15, p.load / 100);
    L[0].a += k * 1.2;
    add(fr - fp, k * 1.1, '1X − fp'); add(fr + fp, k * 1.1, '1X + fp'); add(2 * fr - fp, k * 0.4, '2X − fp'); add(2 * fr + fp, k * 0.4, '2X + fp');
  }
  if (p.fault === 'ecc_s') L.find((x) => x.tag === '2fL').a += el * 5 * p.sev;   // fuerza magnética fija a 2fL
  if (p.fault === 'ecc_d') {                                                       // entrehierro que gira con el rotor
    const k = el * p.sev;
    L.find((x) => x.tag === '2fL').a += k * 2.2; L[0].a += k * 1.6;
    add(2 * fL - fp, k * 0.9, '2fL − fp'); add(2 * fL + fp, k * 0.9, '2fL + fp'); add(fr - fp, k * 0.5, '1X − fp'); add(fr + fp, k * 0.5, '1X + fp');
  }
  if (p.fault === 'stator') L.find((x) => x.tag === '2fL').a += el * 4 * p.sev;
  return L;
}

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());

/** Señal temporal a partir de las líneas (A RMS) + ruido; devuelve {x, spec, df} */
export function acquire(lines, N, noise, seed = 1) {
  const r = rng(seed), x = new Float64Array(N);
  for (const l of lines) {
    if (l.a <= 0 || l.f <= 0 || l.f >= FS / 2) continue;
    const A = l.a * Math.SQRT2, w = (2 * Math.PI * l.f) / FS, ph = r() * 2 * Math.PI;
    // recurrencia de seno para acelerar (N hasta 65536 y ~20 líneas)
    let s0 = Math.sin(ph - w), s1 = Math.sin(ph); const c = 2 * Math.cos(w);
    for (let i = 0; i < N; i++) { x[i] += A * s1; const s2 = c * s1 - s0; s0 = s1; s1 = s2; }
  }
  for (let i = 0; i < N; i++) x[i] += noise * gauss(r);
  return { x, spec: rmsSpectrum(x), df: FS / N };
}

/** Busca el máximo del espectro cerca de f (±tol Hz) */
export function peakNear(spec, df, f, tol) {
  const k0 = Math.max(1, Math.floor((f - tol) / df)), k1 = Math.min(spec.length - 2, Math.ceil((f + tol) / df));
  let best = k0; for (let k = k0; k <= k1; k++) if (spec[k] > spec[best]) best = k;
  return { f: best * df, a: spec[best] };
}
