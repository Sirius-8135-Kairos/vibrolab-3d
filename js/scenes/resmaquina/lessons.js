// Lecciones: resonancia en una máquina (1–2: reconocerla en la ruta; 3–4: confirmarla y corregirla)
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2), f0 = (v) => v.toFixed(0);
const near = (a, rpm, tol = 15) => Math.abs(a.p.rpm - rpm) <= tol;

export const LESSONS = [
  {
    id: 'reconocer', title: '1 · Reconoce la resonancia en la ruta', setup: { maq: 'estructura', rpm: 1500, dir: 'H' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Reconocer las cuatro señales de una resonancia con lo que mide un colector de ruta.</div>
      <p>El <b>ventilador A</b> (110 kW, con variador) está sobre una <b>estructura metálica</b>. Ya lo balancearon tres veces y la vibración siempre vuelve. El punto rojo del rodete es el <b>punto pesado</b>; el movimiento se ve exagerado y en cámara lenta.</p>`,
    steps: [
      S.info((a) => `Primera lectura, <b>horizontal</b>: 1X = ${tv(f1(a.now('H').v) + ' mm/s')} a 1500 RPM. El espectro es casi solo 1X. Parece un desbalance… pero falta comprobarlo.`, '#cvSpec'),
      S.when((a) => a.seen('V'), '👉 Mide la otra dirección: pulsa <b>Vertical</b>.', '#dirSeg'),
      S.info((a) => `Vertical: solo ${tv(f1(a.now('V').v) + ' mm/s')}. La relación H/V es ${tv(f1(a.ratio()) + ' : 1')}.<br><br><b>Señal 1 · Direccional.</b> El desbalance empuja igual en todas las direcciones. Una diferencia tan grande dice que la estructura responde mucho más en una de ellas.`, '#meas'),
      S.when((a) => a.p.dir === 'H', '👉 Vuelve a <b>Horizontal</b>.', '#dirSeg'),
      S.when((a) => near(a, 1350), '👉 Con permiso de operaciones, baja la velocidad solo un 10 %: lleva el control a <b>1350 RPM</b>.', '#rpm', 'Entre 1335 y 1365 RPM.'),
      S.info((a) => `Ahora hay ${tv(f1(a.now('H').v) + ' mm/s')}: apenas el ${tv(f0((100 * a.now('H').v) / a.at(1500).v) + ' %')} de antes. Con un desbalance puro y la frecuencia natural muy por encima, quedaría cerca del <b>73 %</b> (0.9³ en velocidad).<br><br><b>Señal 2 · Muy sensible a la velocidad.</b>`, '#cvAmp'),
      S.info((a) => `Mira también la fase: pasó de ${tv(f0(a.at(1500).lag) + '°')} a ${tv(f0(a.at(1350).lag) + '°')}.<br><br><b>Señal 3 · La fase gira</b> con un cambio pequeño de velocidad. En un desbalance lejos de la resonancia casi no se mueve.`, '#cvPha'),
      S.when((a) => a.log(), '👉 Activa la escala <b>Log</b> del espectro.', '#log'),
      S.info('Aparece una <b>joroba</b> ancha en el piso de ruido, cerca de 26 Hz, que <b>no se mueve</b> cuando cambias la velocidad.<br><br><b>Señal 4 · Joroba fija.</b> El ruido de la máquina también excita la frecuencia natural.', '#cvSpec'),
      S.quiz('Eres analista de ruta (CAT I) y ves estas cuatro señales. ¿Qué haces?', ['Pido otro balanceo', 'Registro H, V, fase y velocidad, y escalo por posible resonancia', 'Subo la alarma de este punto'], 1,
        'Correcto. La confirmación (arranque y parada o prueba de impacto) es de CAT II. Tu aporte es que nadie vuelva a balancear a ciegas.'),
    ],
    conclusion: { title: '✅ Cuatro señales de resonancia', rows: [['Direccional', 'Una dirección vibra varias veces más que la otra'], ['Velocidad', 'Un cambio pequeño de RPM cambia mucho la amplitud'], ['Fase', 'Gira con ese mismo cambio de RPM'], ['Joroba', 'En escala Log, fija en frecuencia']], note: 'Ninguna basta por sí sola: busca al menos dos que coincidan y escala.' },
  },
  {
    id: 'comparar', title: '2 · ¿Desbalance o resonancia?', setup: { maq: 'concreto', rpm: 1500, dir: 'H' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Separar dos máquinas con el mismo síntoma: 1X alto.</div>
      <p>El <b>ventilador B</b> es igual al A, pero está sobre un <b>bloque de concreto</b> y tiene polvo pegado al rodete.</p>`,
    steps: [
      S.info((a) => `1X horizontal = ${tv(f1(a.now('H').v) + ' mm/s')}. En el espectro, igual que en el ventilador A, manda el 1X.`, '#cvSpec'),
      S.when((a) => a.seen('V'), '👉 Mide en <b>Vertical</b>.', '#dirSeg'),
      S.info((a) => `Vertical: ${tv(f1(a.now('V').v) + ' mm/s')}; H/V = ${tv(f1(a.ratio()) + ' : 1')}. Las dos direcciones son <b>comparables</b>.`, '#meas'),
      S.when((a) => near(a, 1350), '👉 Baja a <b>1350 RPM</b>, como hiciste con el A.', '#rpm', 'Entre 1335 y 1365 RPM.'),
      S.info((a) => `1X horizontal: ${tv(f1(a.now('H').v) + ' mm/s')}, el ${tv(f0((100 * a.now('H').v) / a.at(1500).v) + ' %')} de antes, cerca del 73 % esperado. La fase cambió menos de ${tv(Math.ceil(Math.abs(a.at(1500).lag - a.at(1350).lag)) + '°')}.`, '#cvAmp'),
      S.quiz('¿Qué tiene el ventilador B?', ['Resonancia: hay que rigidizar', 'Desbalance: limpiar el rodete y balancear'], 1, 'Correcto. H y V comparables, amplitud que sigue a la velocidad y fase estable: es una fuerza grande, no una estructura que amplifica.'),
      S.when((a) => a.balances() >= 1, '👉 Compruébalo: pulsa <b>Balancear en sitio</b>.', '#btnBal'),
      S.when((a) => near(a, 1500), (a) => `La lectura bajó en proporción. 👉 Vuelve a <b>1500 RPM</b> para cerrar el trabajo a la velocidad normal: ${tv(f1(a.now().v) + ' mm/s')}.`, '#rpm', 'Entre 1485 y 1515 RPM.'),
    ],
    conclusion: { title: '✅ Mismo 1X, dos causas', rows: [['H/V', 'Desbalance: comparables · Resonancia: una domina'], ['−10 % de RPM', 'Desbalance: baja de forma moderada · Resonancia: se desploma o se dispara'], ['Fase', 'Desbalance: estable · Resonancia: gira'], ['Balancear', 'Desbalance: resuelve · Resonancia: alivia un tiempo']] },
  },
  {
    id: 'confirmar', title: '3 · Confirma con un arranque', setup: { maq: 'estructura', rpm: 1500, dir: 'H' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b> (nivel CAT II)<br>Encontrar la frecuencia natural con amplitud y fase 1X durante un arranque, y calcular el margen de separación.</div>`,
    steps: [
      S.when((a) => a.runs() >= 1 && !a.running(), '👉 Pulsa <b>▶ Arranque 600 → 1800</b> y observa cómo se dibujan amplitud y fase.', '#btnRun'),
      S.info((a) => { const k = a.peak(); return `La amplitud horizontal hace un pico de ${tv(f1(k.H) + ' mm/s')} cerca de ${tv(k.rpm + ' RPM')}. Ahí la fase está cerca de <b>90°</b> y, al terminar de cruzar, se acerca a 180°. Pico <b>y</b> giro de fase juntos confirman la frecuencia natural.`; }, '#cvAmp'),
      S.quiz('La frecuencia natural es de unos 1560 CPM y la máquina gira a 1500 RPM. ¿Qué margen hay?', ['4 %', '20 %', '60 %'], 0, 'Correcto: (1560 − 1500)/1500 = 4 %. Como regla práctica se busca al menos un 20 %.'),
      S.when((a) => a.curve(), '👉 Activa <b>Mostrar curva y fn</b> para comparar con el modelo.', '#curve'),
      S.info((a) => `Frecuencia natural horizontal: ${tv(f1(a.fn().H) + ' Hz')} (${tv(f0(a.fn().H * 60) + ' CPM')}); vertical: ${tv(f1(a.fn().V) + ' Hz')}, por encima del rango del variador. Por eso solo la horizontal da problemas.`, '#tFn'),
      S.info('Si no puedes arrancar la máquina con el tacómetro puesto, la alternativa es la <b>prueba de impacto</b> con la máquina detenida: está en su propia escena.'),
    ],
    conclusion: { title: '✅ Confirmación', rows: [['Arranque o parada', 'Pico de 1X + giro de fase de casi 180°'], ['En el pico', 'La fase está a 90° de la fuerza'], ['Margen', '|fn − f| / f; regla práctica: ≥ 20 %'], ['Alternativa', 'Prueba de impacto con la máquina parada']] },
  },
  {
    id: 'corregir', title: '4 · Corrige: ¿balancear, rigidizar o cambiar la velocidad?', setup: { maq: 'estructura', rpm: 1500, dir: 'H', curve: true },
    intro: `<div class="gsym">🎯 <b>Objetivo</b> (nivel CAT II)<br>Comparar soluciones y comprobar que la elegida sirve en <b>todo</b> el rango del variador (900 a 1800 RPM).</div>`,
    steps: [
      S.when((a) => a.balances() >= 1, (a) => `Ahora hay ${tv(f1(a.now('H').v) + ' mm/s')}. 👉 Prueba lo de siempre: <b>Balancear en sitio</b>.`, '#btnBal'),
      S.info((a) => `Bajó a ${tv(f1(a.now('H').v) + ' mm/s')}, pero el margen sigue en ${tv(f0(Math.abs(a.margin().pct)) + ' %')}. Con un poco de polvo en el rodete la vibración volverá: la estructura sigue amplificando.`, '#tMar'),
      S.when((a) => a.p.brace === 'parcial', '👉 Coloca <b>una riostra</b>.', '#brace'),
      S.info((a) => `A 1500 RPM baja a ${tv(f1(a.now('H').v) + ' mm/s')}. Pero la frecuencia natural subió a ${tv(f0(a.fn().H * 60) + ' CPM')}: ahora el problema está en el <b>extremo superior del variador</b>. A 1800 RPM daría ${tv(f1(a.at(1800).v) + ' mm/s')}.`, '#cvAmp'),
      S.when((a) => a.p.brace === 'completo', '👉 Cambia a <b>arriostrado completo</b>.', '#brace'),
      S.when((a) => a.p.rpm >= 1790, (a) => `fn = ${tv(f0(a.fn().H * 60) + ' CPM')}. 👉 Compruébalo en el peor caso: sube a <b>1800 RPM</b>.`, '#rpm'),
      S.info((a) => `${tv(f1(a.now('H').v) + ' mm/s')} y margen del ${tv(f0(Math.abs(a.margin().pct)) + ' %')}. Sirve en todo el rango.`, '#tMar'),
      S.quiz('¿Qué efecto tiene agregar masa a la estructura?', ['Sube la frecuencia natural', 'Baja la frecuencia natural: en un arranque habrá que cruzarla', 'No cambia nada'], 1, 'Correcto. fn ∝ √(k/m). Puede servir a velocidad fija, pero con variador deja la resonancia dentro del rango. Pruébalo con la casilla de lastre.'),
    ],
    conclusion: { title: '✅ Corregir una resonancia', rows: [['Balancear', 'Reduce la fuerza; el margen no cambia'], ['Rigidizar', 'Sube fn: comprobar hasta la velocidad máxima'], ['Agregar masa', 'Baja fn: hay que cruzarla al arrancar'], ['Velocidades prohibidas', 'Útil con variador mientras llega la obra'], ['Siempre', 'Repetir la medición después del cambio']] },
  },
];
