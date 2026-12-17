// Montaje y ubicación del acelerómetro: la señal "verdadera" en la máquina pasa por dos filtros
//   1) el camino de transmisión hasta el punto de medición (ubicación / dirección)
//   2) la resonancia del montaje (sensor + base + método de fijación), un sistema de 1 GDL
import { fft, ifft, rmsSpectrum } from '../../core/fft.js';

export const FS = 51200, N = 16384;           // 0–20 kHz útiles, Δf = 3.125 Hz
export const RPM = 1780, F1 = RPM / 60;
export const BPFO = 3.585 * F1;

export const MOUNTS = {
  stud: { name: 'Perno (espárrago roscado)', short: 'Perno', fr: 30000, z: 0.03, note: 'Superficie plana mecanizada y un poco de grasa de acople. La fijación más rígida: rango útil más alto.' },
  adhesive: { name: 'Adhesivo (base pegada)', short: 'Adhesivo', fr: 24000, z: 0.04, note: 'Base pegada con cianoacrilato o epoxi. Casi tan buena como el perno; ideal para montajes permanentes sin taladrar.' },
  magnetFlat: { name: 'Imán plano', short: 'Imán plano', fr: 5500, z: 0.05, note: 'El método habitual en rutas. Bueno hasta unos pocos kHz si la superficie es plana y limpia.' },
  magnetCurved: { name: 'Imán de dos polos (superficie curva)', short: 'Imán 2 polos', fr: 2000, z: 0.08, note: 'Se adapta a superficies curvas, pero apoya en dos líneas: el montaje es blando y su resonancia baja.' },
  hand: { name: 'Punta de mano (stinger)', short: 'A mano', fr: 800, z: 0.12, note: 'Se sostiene a mano. Rápido, pero muy blando: solo sirve para baja frecuencia y la lectura varía con la presión.' },
};

// Puntos de medición: escala de cada familia de componentes y filtro del camino de transmisión
export const POINTS = {
  brgH: { name: 'Cojinete lado acople · Horizontal', short: '1H', dir: 'H', k1x: 1.0, k2x: 0.5, kbrg: 1.0, path: null },
  brgV: { name: 'Cojinete lado acople · Vertical (zona de carga)', short: '1V', dir: 'V', k1x: 0.6, k2x: 0.4, kbrg: 1.25, path: null },
  brgA: { name: 'Cojinete lado acople · Axial', short: '1A', dir: 'A', k1x: 0.3, k2x: 0.9, kbrg: 0.4, path: null },
  casing: { name: 'Centro de la carcasa del motor', short: 'Carcasa', dir: 'H', k1x: 0.8, k2x: 0.45, kbrg: 1.0, path: { fc: 1200, g: 0.55 } },
  cover: { name: 'Cubierta del ventilador (chapa delgada)', short: 'Cubierta', dir: 'H', k1x: 0.5, k2x: 0.3, kbrg: 1.0, path: { fc: 600, g: 0.25, res: 185, rz: 0.03 } },
};

let seed = 5;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };

/** Señal verdadera de aceleración [g] en el cojinete (sin filtro de camino ni de montaje), separada por familias */
function sourceParts(t0) {
  const lines = new Float64Array(N), brg = new Float64Array(N), noise = new Float64Array(N);
  const add = (arr, f, a, ph) => { const w = 2 * Math.PI * f; for (let i = 0; i < N; i++) arr[i] += a * Math.sin(w * (t0 + i / FS) + ph); };
  add(lines, F1, 0.04, 0.3);              // 1X (desbalance leve)
  // 2X y armónicos se guardan aparte para escalarlos por dirección
  const two = new Float64Array(N); add(two, 2 * F1, 0.02, 1.1); add(two, 3 * F1, 0.006, 2);
  // defecto de rodamiento en la pista exterior: impactos a BPFO que excitan dos resonancias (≈ 4.5 kHz y 9 kHz)
  const T = 1 / BPFO, res = [[4500, 0.0007, 0.35], [9000, 0.00045, 0.55]];
  for (let k = Math.floor(t0 / T) - 2; k <= Math.ceil((t0 + N / FS) / T); k++) {
    const tk = k * T + (rnd() - 0.5) * 0.04 * T, a = 0.8 + 0.4 * rnd();
    for (const [fr, tau, amp] of res) {
      const i0 = Math.ceil((tk - t0) * FS), L = Math.ceil(tau * 9 * FS);
      for (let i = Math.max(0, i0); i < Math.min(N, i0 + L); i++) { const tt = t0 + i / FS - tk; brg[i] += amp * a * Math.exp(-tt / tau) * Math.sin(2 * Math.PI * fr * tt); }
    }
  }
  for (let i = 0; i < N; i++) noise[i] = 0.004 * gauss();   // ruido de banda ancha de la máquina
  return { lines, two, brg, noise };
}

/** Función de transferencia del montaje (sistema de 1 GDL excitado por la base: transmisibilidad) */
export function mountH(m, f, frEff) {
  const r = f / frEff, z = m.z;
  const re = 1 - r * r, im = 2 * z * r, d = re * re + im * im;
  // transmisibilidad compleja (1 + j2ζr) / (1 − r² + j2ζr)
  return { re: (re + 2 * z * r * im) / d, im: (2 * z * r * re - im) / d };
}
/** Filtro del camino de transmisión desde el cojinete hasta el punto */
export function pathH(P, f) {
  if (!P.path) return { re: 1, im: 0 };
  const { fc, g, res, rz } = P.path;
  // pasa-bajos de 2.º orden (juntas, distancia) con ganancia g en alta frecuencia y unidad en baja
  const r = f / fc, lp = 1 / (1 + r * r);
  let re = g + (1 - g) * lp, im = 0;
  if (res) {   // chapa delgada: resonancia local que amplifica su propia frecuencia
    const rr = f / res, dr = 1 - rr * rr, di = 2 * rz * rr, d = dr * dr + di * di;
    const hr = 1 + (0.35 * dr) / d, hi = (0.35 * -di) / d;   // pico local superpuesto
    const nre = re * hr - im * hi, nim = re * hi + im * hr; re = nre; im = nim;
  }
  return { re, im };
}

/** frecuencia de resonancia efectiva del montaje (superficie y presión de la mano) */
export function frEff(mountKey, dirty) {
  const m = MOUNTS[mountKey];
  let fr = m.fr;
  if (dirty && mountKey !== 'hand') fr *= mountKey === 'stud' ? 0.85 : 0.55;   // pintura, óxido o curvatura reducen la rigidez
  if (mountKey === 'hand') fr *= 0.85 + 0.3 * rnd();                         // la presión de la mano cambia en cada toma
  return fr;
}

/** Adquisición: señal verdadera en el cojinete y señal medida por el sensor */
export function acquire(p, t0) {
  const P = POINTS[p.point], m = MOUNTS[p.mount], fr = frEff(p.mount, p.dirty);
  const s = sourceParts(t0), truth = new Float64Array(N), atPoint = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    truth[i] = s.lines[i] + s.two[i] + s.brg[i] + s.noise[i];                       // en 1H, sin filtros
    atPoint[i] = P.k1x * s.lines[i] + (P.k2x / 0.5) * s.two[i] + P.kbrg * s.brg[i] + s.noise[i];
  }
  // filtros en frecuencia: camino × montaje
  const re = Float64Array.from(atPoint), im = new Float64Array(N);
  fft(re, im);
  for (let k = 0; k <= N / 2; k++) {
    const f = (k * FS) / N, a = pathH(P, f), b = mountH(m, Math.max(f, 1e-6), fr);
    const hr = a.re * b.re - a.im * b.im, hi = a.re * b.im + a.im * b.re;
    for (const j of k === 0 || k === N / 2 ? [k] : [k, N - k]) {
      const sgn = j === k ? 1 : -1, xr = re[j], xi = im[j], hy = sgn * hi;
      re[j] = xr * hr - xi * hy; im[j] = xr * hy + xi * hr;
    }
  }
  ifft(re, im);
  const meas = re;
  if (p.mount === 'hand') {   // temblor de la mano: baja frecuencia aleatoria
    const a = 0.01, ph = rnd() * 6.28; for (let i = 0; i < N; i++) meas[i] += a * Math.sin(2 * Math.PI * 4.5 * (t0 + i / FS) + ph) + 0.006 * gauss();
  }
  return { truth, meas, fr, truthSpec: rmsSpectrum(truth), measSpec: rmsSpectrum(meas) };
}

export const stats = (x) => { let e = 0, pk = 0; for (const v of x) { e += v * v; pk = Math.max(pk, Math.abs(v)); } const rms = Math.sqrt(e / x.length); return { rms, pk, cf: pk / rms }; };
/** RMS de una banda [f1, f2] a partir de un espectro RMS */
export function bandRms(spec, f1, f2) { const df = FS / N; let e = 0; for (let k = Math.ceil(f1 / df); k <= Math.floor(f2 / df) && k < spec.length; k++) e += spec[k] ** 2; return Math.sqrt(e / 1.5); }
