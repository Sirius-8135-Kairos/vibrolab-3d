// Lecciones: alineación de ejes
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const mm = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)} mm`;
const FOOT = ['delantera del lado del operador (DO)', 'delantera del lado opuesto (DP)', 'trasera del lado del operador (TO)', 'trasera del lado opuesto (TP)'];

export const LESSONS = [
  {
    id: 'softfoot', title: '1 · Primero: la pata coja', calc: true,
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Detectar y corregir la pata coja antes de alinear.</div>
      <p>Una pata que no asienta plano distorsiona la carcasa del motor al apretar los pernos: las lecturas de alineación salen inestables y el motor vibra (1X y 2×LF, como en el caso 5 de diagnóstico).</p>`,
    steps: [
      S.when((a) => a.measuredCount() === 4, (a) => `👉 Haz clic en <b>cada una de las 4 patas</b> del motor (cajas azules bajo el motor). Se afloja su perno y se mide la holgura con galgas. Medidas: ${tv(a.measuredCount() + '/4')}.`, '#viewport',
        'Las patas están bajo el motor, sobre las pilas de calzas doradas. Gira la vista si no las ves.'),
      S.quiz('Mira la tabla de patas. ¿Cuál es la pata coja?', FOOT, (a) => a.al.soft.foot,
        (a) => `Correcto: la pata ${FOOT[a.al.soft.foot]} tiene ${a.al.measured[a.al.soft.foot].toFixed(2)} mm de holgura; las demás, prácticamente cero.`, '#feetTable'),
      S.when((a) => a.al.soft.fixed, (a) => `👉 Corrige la pata coja: en el recuadro del panel izquierdo, agrega una calza igual a la holgura medida (${tv(a.al.measured[a.al.soft.foot]?.toFixed(2) + ' mm')}) en esa pata.`, '#softBox'),
      S.info('¡Pata coja corregida! Ahora las lecturas del láser serán estables y repetibles. Regla de campo: holgura &lt; 0.05 mm en todas las patas.', '#feetTable'),
    ],
    conclusion: { title: '✅ Pata coja', rows: [['Cuándo', 'Siempre antes de alinear'], ['Cómo', 'Aflojar un perno a la vez y medir con galgas o con el láser'], ['Tolerancia', '&lt; 0.05 mm'], ['Tipos', 'Paralela (calza simple), angular (calza escalonada), inducida (tubería)']] },
  },
  {
    id: 'vertical', title: '2 · Alineación vertical (calzas)', calc: true,
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Medir la desalineación con láser y corregir el plano vertical con calzas.</div>`,
    steps: [
      S.when((a) => a.reading(), '👉 Pulsa <b>📡 Medir</b>: los cabezales láser giran con los ejes (posiciones 9 – 12 – 3) y calculan offset y angularidad en el acople.', '#btnMeasure'),
      S.info((a) => `Lectura vertical: offset ${tv(mm(a.reading().v.off))}, angularidad ${tv(a.reading().v.ang.toFixed(3) + ' mm/100 mm')}.<br><br>
        El gráfico de la derecha muestra la línea del eje del motor respecto a la bomba. Por <b>triángulos semejantes</b>, el error en cada pata es offset + angularidad × d/100.`, '#cvV'),
      S.info((a) => { const c = a.corr(); return `Correcciones verticales: pata delantera ${tv(mm(c.vF))}, pata trasera ${tv(mm(c.vR))} (+ agregar, − retirar calzas).`; }, '#calc'),
      S.when((a) => Math.abs(a.al.v.off) < 0.05 && Math.abs(a.al.v.ang) < 0.05, '👉 Escribe esas correcciones en <b>Corrección vertical</b> y pulsa <b>Aplicar calzas</b>.', '#btnV',
        'Usa los valores del panel "Cálculo". Si tienes que retirar más calzas de las que hay, primero sube la otra pata.'),
      S.when((a) => a.readCount() >= 2, '👉 <b>Mide de nuevo</b> para verificar.', '#btnMeasure'),
      S.quiz('¿Por qué se corrige primero el plano vertical y después el horizontal?', ['Por costumbre', 'Porque al agregar o quitar calzas y apretar pernos el motor puede moverse lateralmente; el horizontal se ajusta al final', 'Porque es más fácil'], 1,
        'Correcto. Las calzas cambian la altura y el apriete puede desplazar el motor; la corrección horizontal se hace al final con los pernos ligeramente flojos.'),
    ],
    conclusion: { title: '✅ Vertical', rows: [['Medir', 'Offset y angularidad en el acople'], ['Calcular', 'Δ = −(offset + ang·d/100) en cada pata'], ['Corregir', 'Calzas en patas delanteras y traseras'], ['Verificar', 'Siempre volver a medir']] },
  },
  {
    id: 'horizontal', title: '3 · Alineación horizontal y tolerancias', calc: false,
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Terminar la alineación en el plano horizontal y dejarla dentro de tolerancia. Esta vez sin el cálculo automático: ¡aplica la fórmula!</div>`,
    steps: [
      S.when((a) => a.reading(), '👉 Pulsa <b>📡 Medir</b>.', '#btnMeasure'),
      S.info((a) => `Lectura horizontal: offset ${tv(mm(a.reading().h.off))}, angularidad ${tv(a.reading().h.ang.toFixed(3) + ' mm/100 mm')}.<br>Pata delantera a d = 200 mm, trasera a d = 600 mm.<br>
        Calcula: Δ = −(offset + angularidad · d / 100).`, '#cvH'),
      S.when((a) => a.inTol(), '👉 Corrige vertical (si hace falta) y horizontal y vuelve a medir hasta quedar dentro de tolerancia (Excelente o Aceptable en ambos planos).', '#btnH',
        (a) => { const c = a.corr(); return `Horizontal: delantera ${mm(c.hF)}, trasera ${mm(c.hR)} · Vertical: delantera ${mm(c.vF)}, trasera ${mm(c.vR)}`; }),
      S.quiz('Si la máquina opera a 3600 RPM en vez de 1800, la tolerancia de alineación es…', ['Más amplia', 'Más estricta (las fuerzas en el acople crecen con la velocidad)', 'La misma'], 1,
        'Correcto. A mayor velocidad, menor tolerancia. Cambia la velocidad en el panel izquierdo y compara la tabla de tolerancias.'),
    ],
    conclusion: { title: '✅ Máquina alineada', rows: [['Orden', 'Pata coja → vertical → horizontal → verificar'], ['Tolerancia', 'Depende de la velocidad'], ['Extra', 'Considerar el crecimiento térmico (objetivo "en frío" ≠ 0)']] },
  },
];
