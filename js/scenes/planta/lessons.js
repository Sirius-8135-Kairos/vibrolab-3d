// Lecciones: planta y ruta predictiva
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;

export const LESSONS = [
  {
    id: 'route', title: '1 · La ruta mensual y las tendencias', seed: 12,
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Entender cómo funciona un programa de monitoreo por rutas y por qué se decide con tendencias.</div>
      <p>Eres el analista de una planta con <b>6 máquinas</b>. Cada mes recorres la ruta y mides en cada una la <b>velocidad global</b> (ISO 20816) y la <b>envolvente</b> (gE) para rodamientos.</p>`,
    steps: [
      S.when((a) => a.plant.month >= 3, (a) => `👉 Pulsa <b>▶ Ejecutar ruta del mes</b> tres veces (mes actual: ${tv(a.plant.month)}). Cada ruta cuesta tiempo de técnico (${tv('$400')}).`, '#btnRoute'),
      S.info('El anillo de cada máquina en la escena y la tabla de la izquierda muestran la <b>zona ISO</b> de la última medición: verde A, amarillo B, naranja C (alarma), rojo D (peligro).', '#mlist'),
      S.when((a) => a.sel !== 0, '👉 Selecciona otra máquina (clic en su fila o sobre ella en la escena) y mira sus <b>tendencias</b>.', '#mlist'),
      S.info('Las tendencias muestran la evolución mes a mes con las líneas de alarma. Un valor aislado dice poco; una <b>pendiente creciente</b> anticipa un problema aunque todavía esté en zona A o B.', '#cvVel'),
      S.quiz('Dos máquinas marcan 2.5 mm/s (zona B). La primera lleva 2 años estable en 2.5; la segunda pasó de 1.0 a 2.5 en 3 meses. ¿Cuál priorizas?', ['La primera', 'La segunda: su tendencia indica un defecto en desarrollo', 'Ninguna, ambas están en zona B'], 1,
        'Correcto. La velocidad de cambio importa tanto como el nivel. Muchas plantas alarman también por incremento relativo (p. ej. +50 % respecto a la línea base).'),
    ],
    conclusion: { title: '✅ Rutas y tendencias', rows: [['Ruta', 'Mismos puntos, mismas condiciones, periodicidad fija'], ['Alarmas', 'Absolutas (ISO) y por tendencia/incremento'], ['Decisión', 'Con la tendencia, no con una sola medición']] },
  },
  {
    id: 'pf', title: '2 · Curva P-F: detectar a tiempo', seed: 7,
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver por qué la envolvente detecta los rodamientos meses antes que la velocidad, y actuar dentro del intervalo P-F.</div>`,
    steps: [
      S.info('La <b>curva P-F</b> (centro) muestra cómo se degrada un equipo: el defecto se vuelve <b>detectable</b> en P (primero por envolvente/ultrasonido), luego por velocidad, ruido y temperatura, hasta la <b>falla funcional</b> F.', '#cvPF'),
      S.when((a) => !!a.early(), '👉 Ejecuta la ruta mes a mes hasta que alguna máquina muestre <b>envolvente en alarma (&gt; 1 gE)</b> con la velocidad todavía en zona A o B. Vigila la columna gE.', '#btnRoute'),
      S.when((a) => a.plant.machines[a.sel] === a.early(), (a) => `👉 Selecciona esa máquina: ${tv(a.early()?.name || '')}.`, '#mlist'),
      S.info('Mira sus tendencias: la <b>envolvente</b> ya subió, pero la <b>velocidad</b> sigue normal. Si solo midiéramos velocidad, no veríamos nada todavía. El componente dominante (panel "Última medición") apunta a un rodamiento.', '#cvGE'),
      S.quiz('¿Qué haces?', ['Nada hasta que la velocidad llegue a zona D', 'Planificar el cambio del rodamiento en la próxima parada y seguir midiendo', 'Parar la planta de inmediato'], 1,
        'Correcto. Estamos al principio del intervalo P-F: hay tiempo para planificar repuestos y mano de obra, a una fracción del costo de una falla.'),
      S.when((a) => a.plant.machines[a.sel].plannedAt != null, '👉 Pulsa <b>🛠 Planificar intervención</b>.', '#btnPlan'),
      S.when((a) => a.plant.machines[a.sel].repaired, '👉 Ejecuta la ruta del mes siguiente: la intervención se realiza en la parada.', '#btnRoute'),
      S.info((a) => `Reparado a tiempo. Comparación: intervención planificada ${tv('$4 000')} frente a falla no planificada ${tv('$45 000 + $15 000')} de producción perdida.`, '#costBox'),
    ],
    conclusion: { title: '✅ P-F', rows: [['P', 'Primera evidencia detectable (envolvente, ultrasonido)'], ['F', 'Falla funcional'], ['Frecuencia de ruta', '≤ la mitad del intervalo P-F'], ['Valor', 'Intervenir planificado cuesta una fracción de la falla']] },
  },
  {
    id: 'manage', title: '3 · Desafío: gestiona la planta 24 meses', seed: undefined,
    intro: `<div class="gsym">🏆 <b>Desafío</b><br>Nueva planta con fallas ocultas. Ejecuta las 24 rutas mensuales y decide cuándo intervenir. Minimiza el costo total: evita fallas, pero también intervenciones innecesarias.</div>`,
    steps: [
      S.when((a) => a.plant.month >= 24, (a) => `Mes ${tv(a.plant.month + ' / 24')} · costo ${tv('$' + a.plant.total().toLocaleString('es'))} · fallas ${tv(a.plant.failures)}. Analiza tendencias y componentes dominantes antes de planificar.`, '#btnRoute'),
      S.info((a) => `Resultado: costo total ${tv('$' + a.plant.total().toLocaleString('es'))}, ${tv(a.plant.failures + ' falla(s)')}, ${tv(a.plant.wasted + ' intervención(es) innecesaria(s)')}. Una buena gestión ronda $20 000–25 000 sin fallas. La tabla ahora revela la falla real de cada máquina.`, '#endBox'),
      S.quiz('¿Por qué no conviene intervenir todas las máquinas "por si acaso"?', ['Porque cuesta dinero y cada intervención puede introducir defectos (montaje, alineación…)', 'Porque las normas lo prohíben', 'No hay razón'], 0,
        'Correcto. El mantenimiento innecesario cuesta y además genera fallas inducidas (mortalidad infantil). El predictivo interviene solo cuando la condición lo justifica.'),
    ],
    conclusion: { title: '🏆 Planta gestionada', rows: [['Predictivo', 'Medir → tendencia → diagnosticar → planificar'], ['Indicadores', 'Velocidad (ISO) + envolvente (rodamientos)'], ['Resultado', 'Menos fallas y menos intervenciones innecesarias']] },
  },
];
