// =====================================================================
//  Modelo de vibraciones: motor eléctrico + acople + bomba centrífuga
//  4 cojinetes (rodamientos SKF 6205) · direcciones H, V, A
//  Las señales se generan en VELOCIDAD (mm/s).
// =====================================================================
import { fft, ifft } from '../../core/fft.js';

export const FS = 2560;          // Hz de muestreo  -> Fmax útil 1000 Hz
export const N = 4096;           // muestras        -> resolución 0.625 Hz, 1.6 s
export const DF = FS / N;

export const BEARINGS = [
  { code: '1', name: 'Motor · lado libre', short: 'M-LL', machine: 0 },
  { code: '2', name: 'Motor · lado acople', short: 'M-LA', machine: 0 },
  { code: '3', name: 'Bomba · lado acople', short: 'B-LA', machine: 1 },
  { code: '4', name: 'Bomba · lado impulsor', short: 'B-LI', machine: 1 },
];
export const DIRS = [
  { k: 'H', name: 'Horizontal' },
  { k: 'V', name: 'Vertical' },
  { k: 'A', name: 'Axial' },
];

export const ISO = [
  { lim: 1.4, z: 'A', color: '#2ecc71', txt: 'Zona A · Máquina nueva / excelente' },
  { lim: 2.8, z: 'B', color: '#c6d63a', txt: 'Zona B · Aceptable para operación continua' },
  { lim: 4.5, z: 'C', color: '#f39c12', txt: 'Zona C · Insatisfactoria: planificar intervención' },
  { lim: Infinity, z: 'D', color: '#e74c3c', txt: 'Zona D · Inaceptable: riesgo de daño' },
];
export const isoZone = (v) => ISO.find((z) => v < z.lim);

// Rodamiento de bolas 6205: 9 bolas, d = 7.94 mm, Dp = 39.04 mm, α = 0°
export const BRG_GEOM = { model: 'SKF 6205', n: 9, d: 7.94, D: 39.04, alpha: 0 };
export function bearingFreqs(f1) {
  const { n, d, D, alpha } = BRG_GEOM;
  const r = (d / D) * Math.cos(alpha);
  return {
    FTF: (f1 / 2) * (1 - r),
    BPFO: ((n * f1) / 2) * (1 - r),
    BPFI: ((n * f1) / 2) * (1 + r),
    BSF: (D / (2 * d)) * f1 * (1 - r * r),
  };
}

// Resonancia del pedestal de la bomba (dirección horizontal)
export const RES_FN = 28.0;   // Hz (1680 CPM)
const RES_Z0 = 0.30;          // amortiguamiento "sano"
const frf = (f, z, fn) => {
  const r = f / fn;
  return { m: 1 / Math.hypot(1 - r * r, 2 * z * r), p: -Math.atan2(2 * z * r, 1 - r * r) };
};
export function resonanceFactor(st, f) {
  const s = st.faults.resonance || 0;
  const z = RES_Z0 * (1 - s) + 0.025 * s;
  const a = frf(f, z, RES_FN), b = frf(f, RES_Z0, RES_FN);
  return { m: a.m / b.m, p: s * a.p };   // sin falla no altera la fase; con falla: atraso hasta ~180° al cruzar fn
}

export function motorPoles(st) {
  const P = Math.max(2, 2 * Math.round((120 * st.lineHz) / st.rpm / 2));
  const Ns = (120 * st.lineHz) / P;
  const Fp = Math.max(0, ((Ns - st.rpm) / 60) * P);
  return { P, Ns, Fp };
}

const hashPh = (k) => { const s = Math.sin(k * 12.9898) * 43758.5453; return (s - Math.floor(s)) * 360; };

/**
 * Componentes discretas (senoidales) de la vibración en el cojinete b, dirección d.
 * Cada componente: { f [Hz], a [mm/s RMS], p [rad], tag }
 */
export function components(st, b, d) {
  const f1 = st.rpm / 60, LF = st.lineHz, F = st.faults;
  const sp = st.rpm / 1780, sp2 = sp * sp;
  const out = [];
  const R = d < 2, H = d === 0, V = d === 1, A = d === 2;
  const motor = b < 2;
  const vph = V ? -90 : 0;              // V atrasada 90° respecto a H (giro directo)
  const add = (f, a, ph, tag) => { if (a > 1e-5 && f > 0.1 && f < FS / 2) out.push({ f, a, p: (ph * Math.PI) / 180, tag }); };
  const bf = bearingFreqs(f1);
  let s;

  // ---------- Línea base (máquina sana) ----------
  add(f1, (R ? [0.55, 0.6, 0.7, 0.75][b] * (V ? 0.8 : 1) : 0.25) * sp2, 40 + b * 8 + vph, '1X');
  add(2 * f1, R ? 0.12 : 0.08, 110 + b * 15, '2X');
  add(3 * f1, R ? 0.05 : 0.03, 200 + b * 20, '3X');
  add(6 * f1, (R ? [0.04, 0.06, 0.18, 0.3][b] : 0.07) * sp2, 75 + b * 30, 'VP');
  if (st.power) add(2 * LF, motor && R ? 0.08 : 0.02, 15, '2LF');

  // ---------- Desbalance (impulsor en voladizo) ----------
  if ((s = F.unbalance) > 0) {
    const a = 7 * s * sp2 * [0.35, 0.5, 0.85, 1][b];
    if (R) add(f1, a * (V ? 0.75 : 1), 60 + vph, '1X');
    else add(f1, a * (motor ? 0.08 : 0.35), 60, '1X');   // voladizo -> 1X axial en fase
  }

  // ---------- Desalineación angular ----------
  if ((s = F.misAngular) > 0) {
    const a = 6 * s * sp * [0.55, 1, 1, 0.6][b], ph = motor ? 0 : 180;
    if (A) { add(f1, a, 30 + ph, '1X'); add(2 * f1, a * 0.35, 80 + ph, '2X'); add(3 * f1, a * 0.15, 120 + ph, '3X'); }
    else { add(f1, a * 0.3 * (V ? 0.8 : 1), 100 + ph, '1X'); add(2 * f1, a * 0.1, 160 + ph, '2X'); }
  }

  // ---------- Desalineación paralela ----------
  if ((s = F.misParallel) > 0) {
    const a = 5 * s * sp * [0.5, 1, 1, 0.55][b], ph = motor ? 0 : 180;
    if (R) {
      const dv = V ? 0.85 : 1;            // H y V en fase o a 180° (vibración direccional)
      add(2 * f1, a * dv, 140 + ph, '2X'); add(f1, a * 0.55 * dv, 20 + ph, '1X');
      add(3 * f1, a * 0.28 * dv, 210 + ph, '3X'); add(4 * f1, a * 0.12 * dv, 300 + ph, '4X');
    } else { add(f1, a * 0.3, ph, '1X'); add(2 * f1, a * 0.25, ph + 60, '2X'); }
  }

  // ---------- Eje doblado (bomba) ----------
  if ((s = F.bentShaft) > 0) {
    const a = 5 * s * sp * [0.15, 0.2, 1, 1][b];
    if (A) { add(f1, a, b === 3 ? 190 : 10, '1X'); add(2 * f1, a * 0.3, b === 3 ? 250 : 70, '2X'); }
    else add(f1, a * 0.45 * (V ? 0.8 : 1), 30 + vph, '1X');
  }

  // ---------- Holgura mecánica rotativa (cojinete 4) ----------
  if ((s = F.looseness) > 0) {
    const a = 2.2 * s * sp * [0.08, 0.12, 0.45, 1][b] * (V ? 1 : H ? 0.7 : 0.25);
    for (let k = 1; k <= 10; k++) add(k * f1, a * (k === 1 ? 1 : 0.75 * Math.pow(0.82, k - 2)), hashPh(k * 7 + b), k + 'X');
    for (let j = 0; j < 5; j++) add((j + 0.5) * f1, a * 0.35 * Math.pow(0.8, j), hashPh(j * 3 + 11), (j + 0.5) + 'X');
  }

  // ---------- Pata coja (motor) ----------
  if ((s = F.softFoot) > 0) {
    const w = [1, 0.85, 0.15, 0.1][b], a = 3.5 * s * sp * w;
    if (V) add(f1, a, 120, '1X'); else if (H) add(f1, a * 0.35, 210, '1X'); else add(f1, a * 0.15, 120, '1X');
    if (R) add(2 * f1, a * 0.3, 40, '2X');
    if (st.power && R) add(2 * LF, 1.3 * s * w * (V ? 1 : 0.7), 15, '2LF');
  }

  // ---------- Falla eléctrica: excentricidad estator / rotor ----------
  if ((s = F.electrical) > 0 && st.power) {
    const w = [1, 1, 0.12, 0.08][b], a = 3 * s * w;
    if (R) {
      add(2 * LF, a * (V ? 0.8 : 1), 45, '2LF'); add(4 * LF, a * 0.15, 80, '4LF');
      const { Fp } = motorPoles(st);
      add(f1, a * 0.3, 70 + vph, '1X');
      if (Fp > 0.3) { add(f1 - Fp, a * 0.14, 10, 'Fp'); add(f1 + Fp, a * 0.14, 190, 'Fp'); }
    } else add(2 * LF, a * 0.2, 45, '2LF');
  }

  // ---------- Rodamientos ----------
  const db = st.defBrg;
  const wB = b === db ? 1 : BEARINGS[b].machine === BEARINGS[db].machine ? 0.25 : 0.04;
  const g = wB * (V ? 1 : H ? 0.8 : 0.35) * Math.max(sp, 0.3);
  if ((s = F.bpfo) > 0) {
    for (let k = 1; k <= 5; k++) add(k * bf.BPFO, 1.1 * s * g * Math.pow(0.72, k - 1), hashPh(k + 40), k + '×BPFO');
  }
  if ((s = F.bpfi) > 0) {
    for (let k = 1; k <= 4; k++) {
      const fk = k * bf.BPFI, a = 0.9 * s * g * Math.pow(0.75, k - 1);
      add(fk, a, hashPh(k + 50), k + '×BPFI');
      add(fk - f1, a * 0.45, hashPh(k + 51), 'SB 1X'); add(fk + f1, a * 0.45, hashPh(k + 52), 'SB 1X');
      add(fk - 2 * f1, a * 0.18, hashPh(k + 53), 'SB 2X'); add(fk + 2 * f1, a * 0.18, hashPh(k + 54), 'SB 2X');
    }
  }
  if ((s = F.bsf) > 0) {
    [0.45, 0.7, 0.3].forEach((m, i) => {
      const fk = (i + 1) * bf.BSF, a = s * g * m;
      add(fk, a, hashPh(i + 60), (i + 1) + '×BSF');
      add(fk - bf.FTF, a * 0.4, hashPh(i + 61), 'SB FTF'); add(fk + bf.FTF, a * 0.4, hashPh(i + 62), 'SB FTF');
    });
  }
  if ((s = F.ftf) > 0) {
    add(bf.FTF, 0.9 * s * g, 30, 'FTF'); add(2 * bf.FTF, 0.45 * s * g, 70, '2×FTF'); add(3 * bf.FTF, 0.2 * s * g, 140, '3×FTF');
    add(f1 - bf.FTF, 0.3 * s * g, 200, 'SB FTF'); add(f1 + bf.FTF, 0.3 * s * g, 250, 'SB FTF');
  }

  // ---------- Remolino de aceite ----------
  if ((s = F.oilWhirl) > 0) {
    const a = 4 * s * sp * [0.6, 0.7, 1, 0.9][b];
    if (R) add(0.44 * f1, a * (V ? 0.9 : 1), 15 + vph, '0.44X'); else add(0.44 * f1, a * 0.12, 15, '0.44X');
  }

  // ---------- Cavitación: aumento de paso de álabes (además de ruido de banda ancha) ----------
  if ((s = F.cavitation) > 0) {
    const w = [0.04, 0.08, 0.55, 1][b] * (A ? 0.5 : 1);
    add(6 * f1, 1.4 * s * w * sp2, 95, 'VP'); add(12 * f1, 0.5 * s * w * sp2, 160, '2×VP');
  }

  // ---------- Resonancia: amplificación dinámica del pedestal de la bomba en H ----------
  if (b >= 2 && H) {
    for (const c of out) { const r = resonanceFactor(st, c.f); c.a *= r.m; c.p += r.p; }
  }
  return out;
}

/** Fuentes impulsivas (impactos): rodamientos y holgura. */
export function impulses(st, b, d) {
  const f1 = st.rpm / 60, F = st.faults, bf = bearingFreqs(f1), out = [];
  const db = st.defBrg, V = d === 1, H = d === 0;
  const wB = b === db ? 1 : BEARINGS[b].machine === BEARINGS[db].machine ? 0.25 : 0.04;
  const g = wB * (V ? 1 : H ? 0.8 : 0.35) * Math.max(st.rpm / 1780, 0.3);
  const fr = 880, tau = 0.0012;
  if (F.bpfo > 0) out.push({ rate: bf.BPFO, amp: 4 * F.bpfo * g, fr, tau, modF: 0, depth: 0 });
  if (F.bpfi > 0) out.push({ rate: bf.BPFI, amp: 3.5 * F.bpfi * g, fr, tau, modF: f1, depth: 0.85 });
  if (F.bsf > 0) out.push({ rate: 2 * bf.BSF, amp: 2.6 * F.bsf * g, fr, tau, modF: bf.FTF, depth: 0.9 });
  if (F.ftf > 0) out.push({ rate: bf.FTF, amp: 1.5 * F.ftf * g, fr, tau, modF: 0, depth: 0 });
  if (F.looseness > 0) {
    const a = 3 * F.looseness * [0.05, 0.08, 0.4, 1][b] * (V ? 1 : H ? 0.7 : 0.3);
    out.push({ rate: f1, amp: a, fr: 620, tau: 0.002, modF: 0, depth: 0 });
  }
  return out;
}

/** Ruido: blanco base + banda ancha por cavitación (RMS mm/s). */
export function noiseSpec(st, b, d) {
  const s = st.faults.cavitation || 0;
  return { white: 0.03, cav: 1.1 * s * [0.05, 0.1, 0.6, 1][b] * (d === 2 ? 0.5 : 1) };
}

/** Valor global RMS (analítico) para la tabla de todos los puntos. */
export function overallRMS(st, b, d) {
  let e = 0.1 * 0.1; // piso de ruido de baja frecuencia
  for (const c of components(st, b, d)) if (c.f >= 2 && c.f <= 1000) e += c.a * c.a;
  for (const im of impulses(st, b, d)) e += im.rate * im.amp * im.amp * im.tau / 4 * Math.pow(1 - im.depth / 2, 2);
  const n = noiseSpec(st, b, d); e += n.white * n.white + n.cav * n.cav;
  return Math.sqrt(e);
}

/** Amplitud y fase de 1X (suma vectorial de las componentes a 1X). */
export function phase1X(st, b, d) {
  const f1 = st.rpm / 60; let re = 0, im = 0;
  for (const c of components(st, b, d)) if (Math.abs(c.f - f1) < 1e-6) { re += c.a * Math.cos(c.p); im += c.a * Math.sin(c.p); }
  let ph = (Math.atan2(im, re) * 180) / Math.PI; if (ph < 0) ph += 360;
  return { amp: Math.hypot(re, im), phase: ph };
}

function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/** Síntesis temporal de la señal de velocidad (mm/s) y aceleración (g) en el punto (b, d). */
export function synth(st, b, d, t0) {
  const x = new Float64Array(N), acc = new Float64Array(N);
  const G = 9806.65; // mm/s² por g
  const addSine = (f, a, p) => {
    const A = a * Math.SQRT2, w = 2 * Math.PI * f, dphi = w / FS, Aa = (A * w) / G;
    // recurrencia de rotación para eficiencia; aceleración = derivada analítica
    let s = Math.sin(w * t0 + p), c = Math.cos(w * t0 + p);
    const cd = Math.cos(dphi), sd = Math.sin(dphi);
    for (let i = 0; i < N; i++) { x[i] += A * s; acc[i] += Aa * c; const ns = s * cd + c * sd; c = c * cd - s * sd; s = ns; }
  };
  // modo realista: las amplitudes fluctúan ±12 % entre adquisiciones y llega vibración de una máquina vecina
  const R = !!st.realistic;
  for (const c of components(st, b, d)) addSine(c.f, R ? c.a * (0.88 + 0.24 * Math.random()) : c.a, c.p);
  if (R) { addSine(24.55, 0.35, Math.random() * 6.28); addSine(49.1, 0.08, Math.random() * 6.28); }

  // piso de ruido de baja frecuencia (excita la resonancia si existe)
  const resH = b >= 2 && d === 0 && st.faults.resonance > 0;
  for (let f = 2; f < 300; f += DF * 2) {
    let a = 0.0065 * (0.4 + Math.random()), p = Math.random() * 2 * Math.PI;
    if (resH) { const r = resonanceFactor(st, f); a *= r.m; p += r.p; }
    addSine(f, a, p);
  }

  // impactos
  for (const im of impulses(st, b, d)) {
    const T = 1 / im.rate, L = Math.ceil(im.tau * 8 * FS);
    const k0 = Math.floor((t0 - im.tau * 8) / T), k1 = Math.ceil((t0 + N / FS) / T);
    for (let k = k0; k <= k1; k++) {
      const tk = k * T + (Math.random() - 0.5) * 0.02 * T;         // deslizamiento ±1 %
      const m = im.depth ? 1 - im.depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * im.modF * tk)) : 1;
      const amp = im.amp * m * (0.85 + 0.3 * Math.random());
      const i0 = Math.ceil((tk - t0) * FS);
      for (let i = Math.max(0, i0); i < Math.min(N, i0 + L); i++) {
        const tt = t0 + i / FS - tk, wr = 2 * Math.PI * im.fr, e = amp * Math.exp(-tt / im.tau);
        x[i] += e * Math.sin(wr * tt);
        acc[i] += (e * (wr * Math.cos(wr * tt) - Math.sin(wr * tt) / im.tau)) / G;
      }
    }
  }

  // ruido blanco y cavitación (banda ancha 150–1100 Hz)
  const nz = noiseSpec(st, b, d);
  const wv = R ? nz.white * 3.5 : nz.white, wa = R ? 0.012 : 0.004;
  for (let i = 0; i < N; i++) { x[i] += wv * gauss(); acc[i] += wa * gauss(); }
  if (nz.cav > 0) {
    // ruido gaussiano filtrado 150–1100 Hz; aceleración = jω·V en el dominio de la frecuencia
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = gauss();
    fft(re, im);
    const ar = new Float64Array(N), ai = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      const kk = k <= N / 2 ? k : k - N, f = (Math.abs(kk) * FS) / N, w = (2 * Math.PI * kk * FS) / N;
      if (f < 150 || f > 1100) { re[k] = 0; im[k] = 0; }
      ar[k] = -w * im[k]; ai[k] = w * re[k];
    }
    ifft(re, im); ifft(ar, ai);
    let e = 0; for (let i = 0; i < N; i++) e += re[i] * re[i];
    const k = nz.cav / Math.sqrt(e / N);
    for (let i = 0; i < N; i++) { const m = k * (0.7 + 0.6 * Math.random()); x[i] += re[i] * m; acc[i] += (ar[i] * m) / G; }
  }
  return { vel: x, acc };
}

/** Desplazamiento (µm pico) en un instante, a partir de componentes de baja frecuencia. */
export function dispAt(comps, t, fmax) {
  let s = 0;
  for (const c of comps) {
    if (c.f > fmax || c.f < 1) continue;
    const D = (c.a * Math.SQRT2 / (2 * Math.PI * c.f)) * 1000;
    s += D * Math.sin(2 * Math.PI * c.f * t + c.p - Math.PI / 2);
  }
  return s;
}

/** Órbita H-V en el cojinete b (µm), con marcas de keyphasor. */
export function orbit(st, b, t0, revs = 4, n = 700) {
  const f1 = st.rpm / 60, cH = components(st, b, 0), cV = components(st, b, 1);
  const fmax = 12 * f1, T = revs / f1;
  const xs = new Float64Array(n), ys = new Float64Array(n), kp = [];
  let lastRev = Math.floor(f1 * t0);
  for (let i = 0; i < n; i++) {
    const t = t0 + (i / (n - 1)) * T;
    xs[i] = dispAt(cH, t, fmax); ys[i] = dispAt(cV, t, fmax);
    const rv = Math.floor(f1 * t); if (rv !== lastRev) { kp.push(i); lastRev = rv; }
  }
  return { xs, ys, kp };
}
