// Rodamiento de bolas: cinemática, señal de aceleración por etapa de degradación y demodulación
export const FS = 12800, N = 8192;

/** Frecuencias de defecto (Hz) para la geometría g = { n, d, D, alpha (°) } y velocidad f1 (Hz) */
export function freqs(g, f1) {
  const r = (g.d / g.D) * Math.cos((g.alpha * Math.PI) / 180);
  return {
    FTF: (f1 / 2) * (1 - r),
    BPFO: ((g.n * f1) / 2) * (1 - r),
    BPFI: ((g.n * f1) / 2) * (1 + r),
    BSF: (g.D / (2 * g.d)) * f1 * (1 - r * r),
  };
}

// parámetros por etapa: amplitud de impacto [g], resonancia excitada [Hz], τ [s], ruido [g], 1X [g], picos discretos
export const STAGES = [
  null,
  { imp: 0.12, fr: 5200, tau: 0.00025, noise: 0.012, x1: 0.02, disc: 0, jit: 0.02, name: 'Etapa 1 · Ultrasonido', desc: 'Microdefecto subsuperficial. Solo detectable con técnicas de muy alta frecuencia (ultrasonido, emisión acústica, HFD). Espectro de velocidad normal.' },
  { imp: 0.9, fr: 2600, tau: 0.0006, noise: 0.02, x1: 0.02, disc: 0, jit: 0.02, name: 'Etapa 2 · Resonancia de componentes', desc: 'Los impactos excitan las frecuencias naturales del rodamiento y del alojamiento (1–5 kHz). El espectro de envolvente muestra claramente la frecuencia de defecto.' },
  { imp: 2.2, fr: 2600, tau: 0.0007, noise: 0.05, x1: 0.04, disc: 1, jit: 0.03, name: 'Etapa 3 · Frecuencias de defecto visibles', desc: 'Aparecen picos en las frecuencias de defecto y sus armónicos (con bandas laterales) en el espectro normal. Planificar el cambio.' },
  { imp: 2.6, fr: 2600, tau: 0.0008, noise: 0.35, x1: 0.15, disc: 0.5, jit: 0.25, name: 'Etapa 4 · Falla avanzada', desc: 'El daño se extiende: piso de ruido aleatorio alto ("pajar"), 1X crece por holguras, las frecuencias discretas se diluyen. Riesgo de falla inminente.' },
];

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };

/** Señal de aceleración (g). p = { g, rpm, defect: 'none'|'outer'|'inner'|'ball'|'cage', stage } */
export function synth(p, t0) {
  const f1 = p.rpm / 60, F = freqs(p.g, f1), S = STAGES[p.stage], x = new Float64Array(N);
  const sine = (f, a, ph = 0) => { const w = 2 * Math.PI * f; for (let i = 0; i < N; i++) x[i] += a * Math.sin(w * (t0 + i / FS) + ph); };
  sine(f1, S.x1 * (p.defect === 'none' ? 0.6 : 1));
  sine(2 * f1, 0.008);
  for (let i = 0; i < N; i++) x[i] += 0.006 * gauss();
  if (p.defect === 'none') return x;
  for (let i = 0; i < N; i++) x[i] += S.noise * gauss() * (p.stage === 4 ? 0.8 + 0.4 * Math.abs(Math.sin(2 * Math.PI * f1 * (t0 + i / FS))) : 1);

  // tren de impactos
  let rate, modF = 0, depth = 0, amp = S.imp;
  if (p.defect === 'outer') rate = F.BPFO;
  if (p.defect === 'inner') { rate = F.BPFI; modF = f1; depth = 0.85; }
  if (p.defect === 'ball') { rate = 2 * F.BSF; modF = F.FTF; depth = 0.9; amp *= 0.8; }
  if (p.defect === 'cage') { rate = F.FTF; amp *= 0.5; }
  const T = 1 / rate, L = Math.ceil(S.tau * 10 * FS);
  for (let k = Math.floor((t0 - S.tau * 10) / T); k <= Math.ceil((t0 + N / FS) / T); k++) {
    const tk = k * T + (rnd() - 0.5) * S.jit * T;
    const m = depth ? 1 - depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * modF * tk)) : 1;
    const a = amp * m * (0.8 + 0.4 * rnd()), i0 = Math.ceil((tk - t0) * FS);
    for (let i = Math.max(0, i0); i < Math.min(N, i0 + L); i++) {
      const tt = t0 + i / FS - tk; x[i] += a * Math.exp(-tt / S.tau) * Math.sin(2 * Math.PI * S.fr * tt);
    }
  }
  // etapa 3–4: componentes discretas a la frecuencia de defecto (en aceleración)
  if (S.disc > 0) {
    const d = S.disc * 0.06;
    if (p.defect === 'outer') for (let h = 1; h <= 4; h++) sine(h * F.BPFO, d / h, h);
    if (p.defect === 'inner') for (let h = 1; h <= 3; h++) { sine(h * F.BPFI, d / h); sine(h * F.BPFI - f1, d / (2 * h)); sine(h * F.BPFI + f1, d / (2 * h)); }
    if (p.defect === 'ball') for (let h = 1; h <= 3; h++) { sine(h * F.BSF, d / h); sine(h * F.BSF - F.FTF, d / (2 * h)); sine(h * F.BSF + F.FTF, d / (2 * h)); }
    if (p.defect === 'cage') { sine(F.FTF, d); sine(2 * F.FTF, d / 2); sine(f1 - F.FTF, d / 2); sine(f1 + F.FTF, d / 2); }
  }
  return x;
}
