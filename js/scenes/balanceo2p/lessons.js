// Lecciones: balanceo en dos planos
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const vv = (m) => `${m.amp.toFixed(2)} mm/s ∠ ${m.phase.toFixed(0)}°`;

export const LESSONS = [
  {
    id: 'types', title: '1 · ¿Por qué dos planos? Estático, de par y dinámico', setup: { kind: 'static' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Distinguir el desbalance <b>estático</b> del de <b>par</b> con la fase de los dos cojinetes, y ver por qué un rotor largo no se puede balancear en un solo plano.</div>
      <p>El rotor tiene dos discos de corrección (<b>plano 1</b> y <b>plano 2</b>) y un sensor en cada cojinete (<b>A</b> y <b>B</b>).</p>`,
    steps: [
      S.when((a) => a.O(), '👉 Pulsa <b>▶ Arrancar y medir</b> sin masas.', '#btnRun'),
      S.info((a) => { const o = a.O(); return `A = ${tv(vv(o.V[0]))}, B = ${tv(vv(o.V[1]))}. Desfase B − A = ${tv(a.dph(o).toFixed(0) + '°')}: los dos cojinetes vibran <b>en fase</b>. Es un desbalance <b>estático</b>: el punto pesado está igual en ambos extremos, el rotor "se traslada".`; }, '#tDph'),
      S.when((a) => a.rotor.kind === 'couple' && a.O(), '👉 En <b>Tipo de desbalance</b> elige <b>De par</b>, pulsa <b>🎲 Nuevo rotor</b> y vuelve a medir.', '#kind'),
      S.info((a) => { const o = a.O(); return `Ahora el desfase es ${tv(a.dph(o).toFixed(0) + '°')}: los cojinetes vibran en <b>contrafase</b>. Es un desbalance <b>de par</b>: dos masas iguales y opuestas en cada extremo. El rotor "cabecea" alrededor de su centro (mira la escena) y el centro de gravedad sigue en el eje: estáticamente está equilibrado.`; }, '#viewport'),
      S.when((a) => a.R1(), (a) => `👉 Intentemos corregirlo en un solo plano. Coloca la masa de prueba (≈ ${a.TRIAL.toFixed(1)} g) en un agujero del <b>plano 1</b> y mide.`, '#holeBox'),
      S.when((a) => { const l = a.lastRun(); return l && a.kindOf(l) === 'Verificación' && l.weights.every((w) => w.plane === 0); },
        '👉 Quita la masa de prueba y coloca en el plano 1 la corrección de <b>un solo plano</b> que muestra el panel "Cálculo" (calculada con el cojinete A). Luego mide.', '#calc'),
      S.info((a) => { const o = a.O(), l = a.lastRun(); return `Resultado: A pasó de ${tv(o.V[0].amp.toFixed(2))} a ${tv(l.V[0].amp.toFixed(2))} mm/s, pero B pasó de ${tv(o.V[1].amp.toFixed(2))} a ${tv(l.V[1].amp.toFixed(2))} mm/s. Corregimos un extremo… y empeoramos el otro.`; }, '#runs'),
      S.quiz('¿Por qué no funciona la corrección en un solo plano con un desbalance de par?', ['Porque la masa de prueba era pequeña', 'Porque un par solo se compensa con otro par: hacen falta masas en dos planos separados', 'Porque el sensor B está mal'], 1,
        'Correcto. Una masa en un solo plano corrige una fuerza, no un momento. Con un par (o un desbalance dinámico, que combina fuerza y par) se necesitan dos planos de corrección.'),
    ],
    conclusion: { title: '✅ Tipos de desbalance', rows: [['Estático', 'A y B en fase (≈ 0°); se corrige en un plano'], ['De par', 'A y B en contrafase (≈ 180°); requiere dos planos'], ['Dinámico', 'Combinación (desfase intermedio): el caso real; dos planos'], ['Regla', 'Rotores largos (L/D &gt; 0.5) o a alta velocidad: balanceo en dos planos']] },
  },
  {
    id: 'procedure', title: '2 · Procedimiento en dos planos', setup: { kind: 'dynamic' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Balancear un rotor con desbalance dinámico usando la <b>matriz de coeficientes de influencia</b>: original + una prueba por plano + verificación.</div>`,
    steps: [
      S.when((a) => a.O(), '👉 <b>Corrida original:</b> mide sin masas.', '#btnRun'),
      S.when((a) => a.R1(), (a) => `👉 <b>Prueba en el plano 1:</b> coloca ≈ ${a.TRIAL.toFixed(1)} g en cualquier agujero del plano 1 y mide.`, '#holeBox'),
      S.info((a) => { const o = a.O(), r = a.R1(); return `La masa del plano 1 cambió <b>ambos</b> cojinetes: A de ${tv(o.V[0].amp.toFixed(2))} a ${tv(r.V[0].amp.toFixed(2))} y B de ${tv(o.V[1].amp.toFixed(2))} a ${tv(r.V[1].amp.toFixed(2))} mm/s. Esos dos cambios forman la <b>primera columna</b> de la matriz: cuánto afecta el plano 1 a A y a B.`; }, '#runs'),
      S.when((a) => a.weights.length === 0, '👉 Retira la masa de prueba del plano 1 (<b>Quitar todas las masas</b>).', '#btnClearW'),
      S.when((a) => a.R2(), (a) => `👉 <b>Prueba en el plano 2:</b> coloca ≈ ${a.TRIAL.toFixed(1)} g en un agujero del plano 2 y mide.`, '#holeBox'),
      S.when((a) => a.weights.length === 0, '👉 Retira también la masa de prueba del plano 2.', '#btnClearW'),
      S.info((a) => { const c = a.calc(); return `Con las tres corridas se obtiene la <b>matriz de influencia</b> 2×2 (panel "Cálculo"). Los términos de la diagonal (plano 1 → A, plano 2 → B) son los mayores; los cruzados indican cuánto "contamina" cada plano al cojinete lejano (aquí ${tv((c.cross[0] * 100).toFixed(0) + ' %')} y ${tv((c.cross[1] * 100).toFixed(0) + ' %')}).<br><br>Resolviendo <b>W = −α⁻¹·O</b> se obtienen dos masas que anulan <b>a la vez</b> la vibración de A y de B: plano 1 ${tv(c.W[0].g.toFixed(1) + ' g ∠ ' + c.W[0].deg.toFixed(0) + '°')}, plano 2 ${tv(c.W[1].g.toFixed(1) + ' g ∠ ' + c.W[1].deg.toFixed(0) + '°')}.`; }, '#calc'),
      S.when((a) => { const c = a.calc(); if (!c) return false; return [0, 1].every((pl) => c.split[pl].every((s) => s.g < 0.3 || a.weights.some((w) => w.plane === pl && w.deg === s.deg && Math.abs(w.g - s.g) < 0.6))); },
        '👉 Coloca las <b>cuatro</b> masas de corrección (dos agujeros por plano) que indica el panel. Al hacer clic en esos agujeros el valor ya viene sugerido.', '#calc',
        'Mira la línea "Dividida…" de cada plano: por ejemplo "10.2 g @ 60° + 3.1 g @ 90°" significa dos masas en los agujeros de 60° y 90° de ese plano.'),
      S.when((a) => a.success(), '👉 <b>Verificación:</b> arranca y mide.', '#btnRun'),
      S.info((a) => `¡Rotor balanceado en ${tv(a.runs.length + ' corridas')}! En los dos diagramas polares la verificación (verde) queda dentro del círculo de tolerancia.`, '#cvPolA'),
    ],
    conclusion: { title: '✅ Balanceo en dos planos', rows: [['Corridas', 'Original, prueba en plano 1, prueba en plano 2, verificación'], ['Matriz', 'α (2×2): cada prueba da una columna'], ['Corrección', 'W = −α⁻¹·O: una masa por plano'], ['Efecto cruzado', 'Cada plano afecta a ambos cojinetes: por eso se resuelven juntos']] },
  },
  {
    id: 'challenge', title: '3 · Desafío: dos planos con ruido y sin asistente', setup: { kind: 'dynamic', noise: true, calc: false },
    intro: `<div class="gsym">🏆 <b>Desafío</b><br>Nuevo rotor con desbalance dinámico y ruido de medición. El cálculo está oculto: usa la tabla de corridas, los polares y las fórmulas. Objetivo: ≤ 4 corridas.</div>`,
    steps: [
      S.when((a) => a.success(), (a) => `Corridas: ${tv(a.runs.length)}. Recuerda: original → prueba en plano 1 → prueba en plano 2 → corrección. Si quedas fuera de tolerancia, haz un ajuste con la misma matriz. Puedes activar "mostrar" para comprobar tu cálculo.`, '#runPanel'),
      S.info((a) => `${a.runs.length <= 4 ? '🥇 ¡Excelente!' : a.runs.length <= 6 ? '🥈 ¡Bien hecho!' : '🥉 Lo lograste.'} Balanceaste el rotor en ${tv(a.runs.length + ' corridas')}.`),
    ],
    conclusion: { title: '🏆 Desafío superado', rows: [['En campo', 'Repetir lecturas, masas de prueba que cambien ≥ 25 % la vibración, registrar todo']] },
  },
];
