// Bomba centrífuga y ventilador centrífugo: curvas de operación, punto de operación, NPSH y vibración hidráulica/aerodinámica.
// Unidades: bomba Q en m³/h y H en m; ventilador Q en m³/s y presión en Pa. Vibración en mm/s RMS (velocidad) y g RMS (aceleración).
import { rmsSpectrum, ifft } from '../../core/fft.js';

export const FS = 12800, N = 32768;   // Δf = 0.39 Hz, hasta 5 kHz
export const KINDS = {
  pump: { name: 'Bomba centrífuga', n0: 1780, Qb: 200, H0: 60, Hb: 48, Hs: 20, qU: 'm³/h', hU: 'm', hName: 'Altura H', zDef: 6, zMin: 3, zMax: 9 },
  fan: { name: 'Ventilador centrífugo', n0: 1180, Qb: 12, H0: 2000, Hb: 1760, Hs: 0, qU: 'm³/s', hU: 'Pa', hName: 'Presión Δp', zDef: 12, zMin: 6, zMax: 16 },
};
const ETA_MAX = { pump: 0.8, fan: 0.78 };
export const HATM = 10.33;            // m de agua al nivel del mar
/** presión de vapor del agua en m de columna, según temperatura (°C) */
export const hVap = (T) => (0.6108 * Math.exp((17.27 * T) / (T + 237.3)) * 1000) / (998 * 9.81);

/** curva adimensional ψ(x) con x = Q/(r·Qb): bomba estable; ventilador con zona de pendiente positiva (pérdida) */
const psi = (kind, x) => (kind === 'pump' ? 1 - (1 - 48 / 60) * x * x : 0.8 + 0.7 * x - 0.62 * x * x);
export function head(p, Q) { const K = KINDS[p.kind], r = p.rpm / K.n0; return Math.max(0, r * r * K.H0 * psi(p.kind, Q / (r * K.Qb))); }
export function sysHead(p, Q) {
  const K = KINDS[p.kind], v = Math.max(0.05, p.valve / 100);
  // coeficiente con válvula 100 %: el punto cae al 125 % del BEP a velocidad nominal
  const x0 = 1.25, k0 = (K.H0 * psi(p.kind, x0) - K.Hs) / (x0 * K.Qb) ** 2;
  return K.Hs + (k0 / (v * v)) * Q * Q;
}
export function efficiency(p, Q) { const K = KINDS[p.kind], x = Q / ((p.rpm / K.n0) * K.Qb); return Math.max(0, ETA_MAX[p.kind] * (2 * x - x * x)); }
export function npshr(p, Q) { const K = KINDS.pump, r = p.rpm / K.n0, x = Q / (r * K.Qb); return r * r * (1.6 + 4.4 * x * x); }
export function npsha(p, Q) { return HATM + p.level - hVap(p.temp) - 2.5e-5 * p.filter * Q * Q; }

/** punto de operación por bisección entre la curva de la máquina y la del sistema */
export function operating(p) {
  const K = KINDS[p.kind], r = p.rpm / K.n0;
  let lo = 0, hi = 2.2 * r * K.Qb;
  if (head(p, 0) <= sysHead(p, 0)) return { Q: 0, H: head(p, 0) };
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (head(p, m) > sysHead(p, m)) lo = m; else hi = m; }
  return { Q: lo, H: head(p, lo) };
}

/** Estado completo: punto de operación, indicadores hidráulicos y severidades de cada fenómeno */
export function state(p) {
  const K = KINDS[p.kind], r = p.rpm / K.n0, op = operating(p);
  const x = op.Q / (r * K.Qb), fr = p.rpm / 60;
  const s = { ...op, x, r, fr, bpf: p.Z * fr, eta: efficiency(p, op.Q) };
  if (p.kind === 'pump') {
    s.npshr = npshr(p, op.Q); s.npsha = npsha(p, op.Q); s.sigma = s.npsha / s.npshr;
    s.cav = Math.min(1, Math.max(0, (1.12 - s.sigma) / 0.5));
  } else s.cav = 0;
  s.rec = p.kind === 'pump' ? Math.min(1, Math.max(0, (0.55 - x) / 0.35)) : 0;     // recirculación (succión/descarga) a bajo caudal
  s.stall = p.kind === 'fan' ? Math.min(1, Math.max(0, (0.62 - x) / 0.25)) : 0;     // pérdida rotativa / bombeo en la zona inestable
  s.turb = Math.min(1, Math.max(0, (x - 1.25) / 0.35));                               // turbulencia y "run-out" a caudal alto
  s.gapF = Math.pow(8 / p.gap, 1.3);                                                  // holgura álabe–lengüeta (cutwater), % del diámetro
  s.zone = x < 0.7 ? 'bajo' : x > 1.2 ? 'alto' : 'POR';
  // cavitación fuerte: la altura cae (la curva "se desploma")
  if (s.cav > 0.6) s.H *= 1 - 0.25 * (s.cav - 0.6);
  return s;
}

/** componentes discretos de vibración (mm/s RMS) */
export function vibLines(p, s) {
  const r2 = s.r * s.r, fr = s.fr, off = (s.x - 1) ** 2;
  const L = [{ f: fr, a: r2 * (0.9 + (p.unb ? 3.2 : 0)), tag: '1X' }, { f: 2 * fr, a: r2 * 0.3, tag: '2X' }];
  const bpf = r2 * (0.45 + 2.4 * off) * s.gapF * (1 + 0.6 * s.rec + 0.5 * s.cav);
  L.push({ f: s.bpf, a: bpf, tag: 'BPF' }, { f: 2 * s.bpf, a: bpf * 0.35, tag: '2·BPF' }, { f: s.bpf - fr, a: bpf * 0.12 * (1 + 2 * s.cav), tag: 'BPF−1X' }, { f: s.bpf + fr, a: bpf * 0.12 * (1 + 2 * s.cav), tag: 'BPF+1X' });
  if (s.stall > 0) L.push({ f: 0.42 * fr, a: 3.2 * s.stall * r2, tag: 'pérdida rotativa' }, { f: 0.84 * fr, a: 0.8 * s.stall * r2, tag: '' });
  return L;
}

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * Sintetiza la velocidad (mm/s) y la aceleración (g) en el alojamiento.
 * Ruido de banda ancha por síntesis espectral: recirculación (baja frecuencia), turbulencia, cavitación (alta frecuencia, impulsiva).
 */
export function acquire(p, s, seed = 1) {
  const r = rng(seed), lines = vibLines(p, s);
  // espectros de ruido (densidad RMS por banda) en velocidad
  const reV = new Float64Array(N), imV = new Float64Array(N), reA = new Float64Array(N), imA = new Float64Array(N);
  const df = FS / N;
  const band = (f, f1, f2) => (f >= f1 && f <= f2 ? 1 : 0);
  for (let k = 1; k < N / 2; k++) {
    const f = k * df;
    let v = 0.012 * Math.min(1, 150 / f);                                // piso (cae en alta frecuencia)
    v += s.rec * 0.55 * band(f, 0.1 * s.fr, 0.9 * s.fr);                  // recirculación: pulsaciones aleatorias subsíncronas
    v += s.turb * 0.3 * band(f, 0.05 * s.fr, 1.5 * s.fr);
    v += s.stall * 0.25 * band(f, 0.1 * s.fr, 1 * s.fr);
    v += s.rec * 0.05 * Math.exp(-(((f - s.bpf) / (0.3 * s.fr)) ** 2));  // BPF "inestable"
    // cavitación: joroba de alta frecuencia (1–4.5 kHz) en aceleración → en velocidad v = a/(2πf)
    const acav = s.cav * 0.045 * Math.exp(-(((f - 2600) / 1300) ** 2));   // g por bin (aprox.)
    const ph1 = r() * 2 * Math.PI, ph2 = r() * 2 * Math.PI, ra = 0.5 + r();
    const vAmp = v * ra, aAmp = (2 * Math.PI * f * vAmp) / 1000 / 9.81 + acav * ra * (0.8 + 0.4 * r()) + 0.00008;
    const vFromA = (acav * ra * 9.81 * 1000) / (2 * Math.PI * f);
    const V = vAmp + vFromA;
    // densidad → amplitud de bin: escala para que el espectro RMS muestre aprox. "v" en cada bin
    const sc = (N / 2) * Math.SQRT2 * 0.5;
    reV[k] = V * sc * Math.cos(ph1); imV[k] = V * sc * Math.sin(ph1);
    reA[k] = aAmp * sc * Math.cos(ph2); imA[k] = aAmp * sc * Math.sin(ph2);
    reV[N - k] = reV[k]; imV[N - k] = -imV[k]; reA[N - k] = reA[k]; imA[N - k] = -imA[k];
  }
  ifft(reV, imV); ifft(reA, imA);
  const v = reV, a = reA;
  // impulsos de colapso de burbujas (aceleración)
  if (s.cav > 0) {
    const nImp = Math.round(s.cav * 60);
    for (let i = 0; i < nImp; i++) {
      const t0 = Math.floor(r() * (N - 60)), A = s.cav * (0.4 + 1.4 * r());
      for (let j = 0; j < 50; j++) a[t0 + j] += A * Math.exp(-j / 6) * Math.sin(2 * Math.PI * (2200 + 1500 * r()) * j / FS);
    }
  }
  for (const l of lines) {
    if (l.a <= 0) continue;
    const ph = r() * 2 * Math.PI, w = (2 * Math.PI * l.f) / FS, Av = l.a * Math.SQRT2, Aa = (Av * 2 * Math.PI * l.f) / 1000 / 9.81;
    for (let i = 0; i < N; i++) { const sn = Math.sin(w * i + ph); v[i] += Av * sn; a[i] += Aa * Math.cos(w * i + ph); }
  }
  const rms = (x) => { let e = 0; for (const y of x) e += y * y; return Math.sqrt(e / x.length); };
  return { v, a, vSpec: rmsSpectrum(v), aSpec: rmsSpectrum(a), vRms: rms(v), aRms: rms(a), lines };
}
