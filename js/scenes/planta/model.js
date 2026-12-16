// Planta con 6 máquinas: degradación, ruta mensual, tendencias y costos (modelo didáctico)
export const MONTHS = 24;
export const ISO = { A: 1.4, B: 2.8, C: 4.5 };          // límites de zona (mm/s RMS), grupo 2 base rígida
export const GE_ALARM = 1.0, GE_DANGER = 3.0;           // alarmas de envolvente (gE)
export const COST = { route: 400, planned: { bearing: 4000, unbalance: 1800, misalign: 1500, loose: 1200, none: 2500 }, failure: 45000, downtime: 15000 };
export const FAULT_NAME = { bearing: 'Rodamiento (pista exterior)', unbalance: 'Desbalance progresivo', misalign: 'Desalineación tras mantenimiento', loose: 'Holgura de pernos', none: 'Sin falla' };

const MACHINES = [
  { name: 'Bomba P-101', icon: 'bomba' }, { name: 'Bomba P-102', icon: 'bomba' }, { name: 'Ventilador V-201', icon: 'vent' },
  { name: 'Compresor C-301', icon: 'comp' }, { name: 'Bomba P-103', icon: 'bomba' }, { name: 'Ventilador V-202', icon: 'vent' },
];

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export class Plant {
  constructor(seed) { this.reset(seed); }
  reset(seed = Math.floor(Math.random() * 1e6) + 1) {
    const r = rng(seed); this.r = r;
    const faults = ['bearing', 'bearing', 'unbalance', 'misalign', 'loose', 'none'].sort(() => r() - 0.5);
    this.machines = MACHINES.map((m, i) => ({
      ...m, id: i, fault: faults[i],
      onset: faults[i] === 'misalign' ? 2 + Math.floor(r() * 8) : 1 + Math.floor(r() * 12),
      dur: faults[i] === 'bearing' ? 7 + Math.floor(r() * 5) : 9 + Math.floor(r() * 8),
      base: 0.7 + r() * 0.5, history: [], failed: false, plannedAt: null, actions: [], repaired: false,
    }));
    this.month = 0; this.cost = { route: 0, planned: 0, failure: 0, downtime: 0 }; this.failures = 0; this.wasted = 0; this.log = [];
  }
  /** condición 0 (sano) … 1 (falla funcional) */
  cond(m, month = this.month) {
    if (m.fault === 'none' || m.repaired) return 0;
    const x = (month - m.onset) / m.dur;
    return x <= 0 ? 0 : Math.pow(x, m.fault === 'bearing' ? 1.8 : 1.2);
  }
  /** indicadores medibles */
  indicators(m, month = this.month) {
    const c = this.cond(m, month), n = () => 1 + (this.r() - 0.5) * 0.12;
    let vel = m.base, gE = 0.15 + 0.05 * this.r(), dom = '1X bajo';
    if (m.fault === 'bearing' && c > 0) { gE += 6 * Math.min(c, 1.2) ** 1.2; vel += 4.5 * Math.max(0, c - 0.35) ** 1.5; dom = c < 0.15 ? '—' : c < 0.45 ? 'BPFO en envolvente' : c < 0.8 ? 'BPFO y armónicos, piso de ruido' : 'Ruido de banda ancha, 1X'; }
    if (m.fault === 'unbalance' && c > 0) { vel += 5.5 * c; dom = c > 0.1 ? '1X radial dominante' : dom; }
    if (m.fault === 'misalign' && c > 0) { vel += 1.6 + 3.2 * c; gE += 0.2 * c; dom = '2X radial, 1X axial'; }
    if (m.fault === 'loose' && c > 0) { vel += 4.5 * c; gE += 0.8 * c; dom = c > 0.1 ? 'Armónicos 1X…10X y 0.5X' : dom; }
    return { vel: vel * n(), gE: gE * n(), c, dom };
  }
  zone(v) { return v < ISO.A ? 'A' : v < ISO.B ? 'B' : v < ISO.C ? 'C' : 'D'; }

  /** avanza un mes: ejecuta intervenciones planificadas, evalúa fallas y mide la ruta */
  advance() {
    if (this.month >= MONTHS) return;
    this.month++;
    this.cost.route += COST.route;
    for (const m of this.machines) {
      if (m.plannedAt != null && !m.failed) {
        const c = this.cond(m);
        const wasted = m.fault === 'none' || c < 0.05 || m.repaired;
        const kind = wasted ? 'none' : m.fault;
        this.cost.planned += COST.planned[kind];
        if (wasted) this.wasted++;
        m.actions.push({ month: this.month, txt: wasted ? 'Intervención sin hallazgos (innecesaria)' : `Reparada: ${FAULT_NAME[m.fault]}` });
        if (!wasted) m.repaired = true;
        m.plannedAt = null;
      }
      if (!m.failed && this.cond(m) >= 1) {
        m.failed = true; this.failures++; this.cost.failure += COST.failure; this.cost.downtime += COST.downtime;
        m.actions.push({ month: this.month, txt: '💥 FALLA FUNCIONAL: parada no planificada' });
        this.log.push(`Mes ${this.month}: falla de ${m.name}`);
      }
      if (m.failed) { m.history.push({ month: this.month, vel: null, gE: null, dom: 'fuera de servicio' }); continue; }
      const ind = this.indicators(m); m.history.push({ month: this.month, ...ind });
    }
  }
  plan(m) { if (!m.failed && m.plannedAt == null) { m.plannedAt = this.month; m.actions.push({ month: this.month, txt: 'Intervención planificada para la próxima parada' }); } }
  unplan(m) { if (m.plannedAt != null) { m.plannedAt = null; m.actions.push({ month: this.month, txt: 'Intervención cancelada' }); } }
  total() { return this.cost.route + this.cost.planned + this.cost.failure + this.cost.downtime; }
  last(m) { return m.history[m.history.length - 1] || null; }
}
