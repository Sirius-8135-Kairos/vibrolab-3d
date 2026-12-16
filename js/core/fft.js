// FFT radix-2 in-place y utilidades de procesamiento de señal
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

export function ifft(re, im) {
  const n = re.length;
  for (let i = 0; i < n; i++) im[i] = -im[i];
  fft(re, im);
  for (let i = 0; i < n; i++) { re[i] /= n; im[i] = -im[i] / n; }
}

/** Espectro de amplitud RMS con ventana Hanning. Devuelve Float64Array de n/2 bins. */
export function rmsSpectrum(x) {
  const n = x.length, re = new Float64Array(n), im = new Float64Array(n);
  let mean = 0; for (let i = 0; i < n; i++) mean += x[i]; mean /= n;
  let sw = 0;
  for (let i = 0; i < n; i++) {
    const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
    re[i] = (x[i] - mean) * w; sw += w;
  }
  fft(re, im);
  const out = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) out[k] = 2 * Math.hypot(re[k], im[k]) / sw / Math.SQRT2;
  return out;
}

/** Filtro pasa-banda ideal por FFT (devuelve señal real). */
export function bandpass(x, fs, lo, hi) {
  const n = x.length, re = Float64Array.from(x), im = new Float64Array(n);
  fft(re, im);
  for (let k = 0; k < n; k++) {
    const f = (k <= n / 2 ? k : n - k) * fs / n;
    if (f < lo || f > hi) { re[k] = 0; im[k] = 0; }
  }
  ifft(re, im);
  return re;
}

/** Envolvente por transformada de Hilbert sobre la banda [lo, hi]. */
export function envelope(x, fs, lo, hi) {
  const n = x.length, re = Float64Array.from(x), im = new Float64Array(n);
  fft(re, im);
  for (let k = 0; k < n; k++) {
    const f = k * fs / n;
    if (k > 0 && k < n / 2 && f >= lo && f <= hi) { re[k] *= 2; im[k] *= 2; }
    else { re[k] = 0; im[k] = 0; }
  }
  ifft(re, im);
  const env = new Float64Array(n);
  for (let i = 0; i < n; i++) env[i] = Math.hypot(re[i], im[i]);
  return env;
}
