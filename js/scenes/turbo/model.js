// Rotor Jeffcott en cojinetes hidrodinámicos (modelo didáctico)
export const NC = 3000;         // primera velocidad crítica [RPM]
export const CLR = 125;         // holgura radial del cojinete [µm]
export const RPM_MAX = 9000;

/** Respuesta 1X al desbalance: amplitud pico-pico [µm] y retraso de fase [°] */
export function resp1X(p, rpm) {
  const r = rpm / NC, z = p.zeta;
  const H = (r * r) / Math.hypot(1 - r * r, 2 * z * r);
  const amp = p.unb * 26 * H + 2;                         // + runout eléctrico/mecánico pequeño
  return { amp, phase: (Math.atan2(2 * z * r, 1 - r * r) * 180) / Math.PI + 35 };   // 35° = posición del punto pesado
}

/** Componente subsíncrona por inestabilidad de película (whirl → whip) */
export function whirl(p, rpm) {
  const th = p.thr * NC;                       // velocidad umbral de inestabilidad
  if (rpm < th) return null;
  const f1 = rpm / 60, fc = NC / 60;
  const fw = 0.45 * f1;
  const k = Math.min(1, (rpm - th) / 600);     // crecimiento progresivo
  if (fw < fc * 0.97) return { f: fw, amp: 18 + 22 * k, type: 'whirl' };
  return { f: fc, amp: 60 + 70 * k, type: 'whip' };   // bloqueo en la crítica
}

/** Línea central del eje: excentricidad ε y ángulo de posición (attitude) en función de la velocidad */
export function centerline(rpm) {
  const s = rpm / RPM_MAX;
  const eps = 0.95 - 0.62 * (1 - Math.exp(-4 * s));
  const att = 8 + 55 * (1 - Math.exp(-3.5 * s));       // grados desde la vertical inferior, en sentido de giro
  const a = ((-90 + att) * Math.PI) / 180;
  return { x: eps * CLR * Math.cos(a), y: eps * CLR * Math.sin(a), eps, att };
}

/** Desplazamientos H/V [µm] en t (con la línea central como DC) */
export function displacement(p, rpm, t) {
  const f1 = rpm / 60, w = 2 * Math.PI * f1, r1 = resp1X(p, rpm), ph = (r1.phase * Math.PI) / 180;
  const A = r1.amp / 2;
  let x = A * Math.cos(w * t - ph), y = 0.75 * A * Math.sin(w * t - ph);           // órbita elíptica, precesión directa
  x += 0.06 * A * Math.cos(2 * w * t); y += 0.06 * A * Math.sin(2 * w * t + 0.5);
  const wh = whirl(p, rpm);
  if (wh) { const ww = 2 * Math.PI * wh.f; x += (wh.amp / 2) * Math.cos(ww * t); y += (wh.amp / 2) * Math.sin(ww * t); }
  return { x, y };
}

/** Espectro analítico (pico-pico) para la cascada: lista de {f, amp} */
export function lines(p, rpm) {
  const f1 = rpm / 60, r1 = resp1X(p, rpm), out = [{ f: f1, amp: r1.amp }, { f: 2 * f1, amp: r1.amp * 0.06 }];
  const wh = whirl(p, rpm); if (wh) out.push({ f: wh.f, amp: wh.amp });
  return out;
}
