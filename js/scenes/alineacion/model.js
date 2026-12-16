// Alineación de ejes motor (móvil) – bomba (fija). Unidades: mm y mm/100 mm.
export const GEOM = { F: 200, Lf: 400 };          // coupling → pata delantera; pata delantera → pata trasera [mm]
export const TOL = {                               // tolerancias típicas (acoples cortos)
  1800: { exc: { off: 0.05, ang: 0.05 }, ok: { off: 0.10, ang: 0.07 } },
  3600: { exc: { off: 0.03, ang: 0.03 }, ok: { off: 0.05, ang: 0.05 } },
};
const rnd = (a, b) => a + Math.random() * (b - a);
const sgn = () => (Math.random() < 0.5 ? -1 : 1);

export class Alignment {
  constructor() { this.randomize(); }
  randomize() {
    // error de posición en las patas (mm): positivo = motor alto / hacia el operador
    this.v = { off: sgn() * rnd(0.2, 0.6), ang: sgn() * rnd(0.05, 0.25) };
    this.h = { off: sgn() * rnd(0.2, 0.5), ang: sgn() * rnd(0.05, 0.2) };
    this.shims = [1.0, 1.0, 1.0, 1.0];             // calzas iniciales en cada pata [mm]: 0 DF, 1 DT (operador), 2 TF, 3 TT
    this.soft = { foot: Math.floor(Math.random() * 4), gap: rnd(0.12, 0.3), fixed: false };
    this.measured = [null, null, null, null];
  }
  /** error en la pata a distancia d del acople */
  footErr(plane, d) { const p = this[plane]; return p.off + (p.ang * d) / 100; }
  feet() { const { F, Lf } = GEOM; return { vF: this.footErr('v', F), vR: this.footErr('v', F + Lf), hF: this.footErr('h', F), hR: this.footErr('h', F + Lf) }; }
  /** aplica cambios en las patas delantera y trasera (mm) en un plano y recalcula offset y angularidad */
  move(plane, dF, dR) {
    const { F, Lf } = GEOM, eF = this.footErr(plane, F) + dF, eR = this.footErr(plane, F + Lf) + dR;
    const ang = ((eR - eF) / Lf) * 100; this[plane] = { ang, off: eF - (ang * F) / 100 };
  }
  addShims(front, rear) {   // calzas: + agrega (sube), − retira
    if (this.shims[0] + front < -1e-9 || this.shims[2] + rear < -1e-9) return false;
    this.shims[0] += front; this.shims[1] += front; this.shims[2] += rear; this.shims[3] += rear;
    this.move('v', front, rear); return true;
  }
  /** galga en una pata: holgura al aflojar el perno (mm) */
  feeler(i) { const g = i === this.soft.foot && !this.soft.fixed ? this.soft.gap : Math.random() * 0.015; this.measured[i] = g; return g; }
  fixSoft(i, mm) {
    if (i !== this.soft.foot) { this.shims[i] += mm; return 'wrong'; }
    const rest = this.soft.gap - mm;
    if (Math.abs(rest) <= 0.03) { this.soft.fixed = true; this.shims[i] += mm; return 'ok'; }
    this.soft.gap = Math.max(0, rest); this.shims[i] += mm; return rest > 0 ? 'short' : 'over';
  }
  /** lectura del sistema láser (con ruido; más ruido si hay pata coja) */
  laser() {
    const n = this.soft.fixed ? 0.008 : 0.05;
    const r = (x) => x + (Math.random() - 0.5) * 2 * n;
    return { v: { off: r(this.v.off), ang: r(this.v.ang) }, h: { off: r(this.h.off), ang: r(this.h.ang) } };
  }
}

export function grade(rpm, x) {
  const t = TOL[rpm], o = Math.abs(x.off), a = Math.abs(x.ang);
  if (o <= t.exc.off && a <= t.exc.ang) return { g: 'Excelente', c: '#2ecc71' };
  if (o <= t.ok.off && a <= t.ok.ang) return { g: 'Aceptable', c: '#c6d63a' };
  return { g: 'Fuera de tolerancia', c: '#e74c3c' };
}

/** correcciones calculadas desde una lectura (triángulos semejantes) */
export function corrections(read) {
  const { F, Lf } = GEOM, c = (p, d) => -(p.off + (p.ang * d) / 100);
  return { vF: c(read.v, F), vR: c(read.v, F + Lf), hF: c(read.h, F), hR: c(read.h, F + Lf) };
}
