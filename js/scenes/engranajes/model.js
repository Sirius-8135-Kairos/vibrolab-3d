// Reductor de un par de engranes y transmisión por correa (señales didácticas)
export const FS = 8192, N = 8192;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

export function gearFreqs(p) {
  const f1 = p.rpm / 60, f2 = (f1 * p.z1) / p.z2, gmf = p.z1 * f1, na = gcd(p.z1, p.z2);
  return { f1, f2, gmf, htf: (gmf * na) / (p.z1 * p.z2), na };
}
export function beltFreqs(p) {
  const f1 = p.rpm / 60, f2 = (f1 * p.d1) / p.d2, fb = (Math.PI * p.d1 * f1) / p.L;   // d en mm, L en mm
  return { f1, f2, fb };
}

let seed = 3;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };

/** Aceleración del alojamiento del reductor [g] */
export function gearSignal(p, t0) {
  const F = gearFreqs(p), x = new Float64Array(N), s = p.sev;
  const add = (f, a, ph = 0) => { const w = 2 * Math.PI * f; for (let i = 0; i < N; i++) x[i] += a * Math.sin(w * (t0 + i / FS) + ph); };
  add(F.f1, 0.02); add(F.f2, 0.015);
  // portadora de engrane con modulación según la falla
  const A = [0.3, 0.12, 0.05];
  const wear = p.fault === 'wear' ? s : 0, ecc = p.fault === 'ecc' ? s : 0, tooth = p.fault === 'tooth' ? s : 0, mis = p.fault === 'mis' ? s : 0;
  const amps = [A[0] * (1 + 0.8 * wear), A[1] * (1 + 4 * wear + 5 * mis), A[2] * (1 + 6 * wear + 2 * mis)];
  const toothW = 1 / (p.z1 * F.f1);   // duración de un diente del piñón
  for (let i = 0; i < N; i++) {
    const t = t0 + i / FS;
    let m = 1 + 0.6 * ecc * Math.sin(2 * Math.PI * F.f2 * t) + 0.08 * mis * Math.sin(4 * Math.PI * F.f1 * t);
    if (tooth > 0) { const ph = (t * F.f1) % 1, d = Math.min(ph, 1 - ph) / F.f1; m += 2.2 * tooth * Math.exp(-((d / (toothW * 0.6)) ** 2)); }
    for (let h = 0; h < 3; h++) x[i] += amps[h] * m * Math.sin(2 * Math.PI * (h + 1) * F.gmf * t + h);
    x[i] += 0.01 * gauss() + (wear ? 0.05 * wear * gauss() : 0);
  }
  if (ecc) add(F.f2, 0.08 * ecc);
  if (tooth) {   // impacto que excita una resonancia de la carcasa
    const fr = 2400, tau = 0.0008, L = Math.ceil(tau * 8 * FS);
    for (let k = Math.floor(t0 * F.f1); k <= Math.ceil((t0 + N / FS) * F.f1); k++) {
      const i0 = Math.round((k / F.f1 - t0) * FS);
      for (let i = Math.max(0, i0); i < Math.min(N, i0 + L); i++) { const tt = (i - i0) / FS; x[i] += 1.2 * tooth * Math.exp(-tt / tau) * Math.sin(2 * Math.PI * fr * tt); }
    }
  }
  return x;
}

/** Velocidad radial en el cojinete de la polea conducida [mm/s] */
export function beltSignal(p, t0) {
  const F = beltFreqs(p), x = new Float64Array(N), s = p.sev, fs = FS / 8;   // 1024 Hz para baja frecuencia
  const add = (f, a, ph = 0) => { const w = 2 * Math.PI * f; for (let i = 0; i < N; i++) x[i] += Math.SQRT2 * a * Math.sin(w * (t0 + i / fs) + ph); };
  add(F.f1, 0.4); add(F.f2, 0.6); add(2 * F.f2, 0.1);
  if (p.bfault === 'worn') { add(F.fb, 0.6 * s); add(2 * F.fb, 1.6 * s, 1); add(3 * F.fb, 0.5 * s, 2); add(4 * F.fb, 0.3 * s, 3); }
  if (p.bfault === 'ecc') { add(F.f2, 4 * s); add(2 * F.f2, 0.4 * s); }
  if (p.bfault === 'mis') { add(F.f1, 1.5 * s); add(F.f2, 1.5 * s, 2); }
  for (let i = 0; i < N; i++) x[i] += 0.04 * gauss();
  return { x, fs };
}
