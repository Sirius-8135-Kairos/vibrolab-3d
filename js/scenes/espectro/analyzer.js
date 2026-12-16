// Analizador FFT didáctico: muestreo, anti-aliasing, ventanas, promedios y unidades
import { fft } from '../../core/fft.js';

export const COLORS = ['#4fc3f7', '#ce93d8', '#81e6a5', '#ffb74d', '#ef9a9a'];

const FT = [0.21557895, 0.41663158, 0.277263158, 0.083578947, 0.006947368];
export function windowFn(type, n) {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = (2 * Math.PI * i) / (n - 1);
    w[i] = type === 'rect' ? 1
      : type === 'hann' ? 0.5 - 0.5 * Math.cos(x)
      : FT[0] - FT[1] * Math.cos(x) + FT[2] * Math.cos(2 * x) - FT[3] * Math.cos(3 * x) + FT[4] * Math.cos(4 * x);
  }
  return w;
}

export function params(a) {
  const Fs = 2.56 * a.fmax, N = Math.round(2.56 * a.lines);
  return { Fs, N, df: Fs / N, T: N / Fs, nyq: Fs / 2 };
}

/** Ganancia del filtro anti-aliasing: plano hasta Fmax, cae 80 dB hasta Fs/2 */
export function aaGain(a, f) {
  if (!a.aa) return 1;
  const { nyq } = params(a);
  if (f <= a.fmax) return 1;
  if (f >= nyq) return 0;
  return Math.pow(10, (-80 / 20) * ((f - a.fmax) / (nyq - a.fmax)));
}

let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function gauss() { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }

/** Señal continua "real" (sin filtro) en t */
export function trueSignal(sig, t) {
  let y = 0;
  for (const c of sig.comps) if (c.on) y += c.a * Math.sin(2 * Math.PI * c.f * t + (c.ph * Math.PI) / 180);
  if (sig.imp.on) y += impulseAt(sig, t);
  return y;
}
function impulseAt(sig, t) {
  const T = 1 / sig.imp.rate, tk = t - Math.floor(t / T) * T, fr = 700, tau = 0.004;
  return 3 * Math.exp(-tk / tau) * Math.sin(2 * Math.PI * fr * tk);
}

/** Adquiere un bloque muestreado (con el filtro AA aplicado a las componentes senoidales) */
export function acquire(sig, a, t0) {
  const { Fs, N } = params(a), x = new Float64Array(N);
  for (const c of sig.comps) {
    if (!c.on) continue;
    const g = aaGain(a, c.f); if (g < 1e-6) continue;
    const w = 2 * Math.PI * c.f, ph = (c.ph * Math.PI) / 180;
    for (let i = 0; i < N; i++) x[i] += g * c.a * Math.sin(w * (t0 + i / Fs) + ph);
  }
  if (sig.imp.on) {
    // el impacto tiene contenido en ~700 Hz: con AA activo, se atenúa si 700 Hz queda fuera de banda
    const g = aaGain(a, 700);
    for (let i = 0; i < N; i++) x[i] += g * impulseAt(sig, t0 + i / Fs);
  }
  if (sig.noise > 0) {
    // ruido blanco limitado a la banda (con AA) o de banda ancha (sin AA)
    for (let i = 0; i < N; i++) x[i] += sig.noise * gauss();
  }
  return x;
}

/** Espectro de amplitud (pico) promediado en potencia; devuelve líneas 0..lines */
export function spectrum(sig, a, t0) {
  const { N, T } = params(a), w = windowFn(a.win, N);
  let sw = 0; for (let i = 0; i < N; i++) sw += w[i];
  const acc = new Float64Array(N / 2);
  let last = null;
  for (let k = 0; k < a.avg; k++) {
    const x = acquire(sig, a, t0 + k * T); last = x;
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = x[i] * w[i];
    fft(re, im);
    for (let j = 0; j < N / 2; j++) { const m = (2 * Math.hypot(re[j], im[j])) / sw; acc[j] += m * m; }
  }
  const amp = new Float64Array(a.lines + 1);
  for (let j = 0; j <= a.lines && j < N / 2; j++) amp[j] = Math.sqrt(acc[j] / a.avg);
  amp[0] /= 2;
  return { amp, block: last, w, tLast: t0 + (a.avg - 1) * T };
}

export const unitFactor = (u) => (u === 'pp' ? 2 : u === 'rms' ? Math.SQRT1_2 : 1);
export const unitName = (u) => (u === 'pp' ? 'pico-pico' : u === 'rms' ? 'RMS' : 'pico');

/** Frecuencia aparente (alias) de f muestreada a Fs */
export function aliasOf(f, Fs) { const r = f % Fs; return r > Fs / 2 ? Fs - r : r; }
