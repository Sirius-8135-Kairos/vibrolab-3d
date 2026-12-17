// Lecciones: bombas y ventiladores
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const pct = (a) => `${(a.s.x * 100).toFixed(0)} %`;

export const LESSONS = [
  {
    id: 'curve', title: '1 · Curva de la bomba, curva del sistema y BEP', setup: { valve: 70 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Entender que una bomba no "elige" su caudal: opera donde su curva corta la curva del sistema. Y por qué importa estar cerca del punto de mejor eficiencia (BEP).</div>
      <p>Bomba centrífuga de 6 álabes a 1780 RPM. El agua sube del tanque, atraviesa el impulsor y sale por la válvula de descarga.</p>`,
    steps: [
      S.info('En el gráfico de curvas: la <b>curva de la bomba</b> (azul) baja con el caudal; la <b>curva del sistema</b> (naranja) sube: altura estática + pérdidas por fricción (∝ Q²). El <b>punto de operación</b> (amarillo) es su intersección.', '#cvCurve'),
      S.when((a) => a.p.valve <= 35, (a) => `👉 Cierra la válvula de descarga hasta 35 % o menos. Observa cómo la curva del sistema se empina y el punto se mueve a la izquierda: Q = ${tv(a.fq(a.s.Q) + ' m³/h')} (${tv(pct(a))} del BEP).`, '#valve'),
      S.info((a) => `Al estrangular, el caudal baja y la altura sube un poco, pero la <b>eficiencia</b> cae (${tv((a.s.eta * 100).toFixed(0) + ' %')}): se gasta energía en la válvula. Fíjate también en la BPF del espectro: ya subió.`, '#tEta'),
      S.when((a) => a.s.x >= 0.9 && a.s.x <= 1.1, (a) => `👉 Lleva la bomba al <b>BEP</b>: ajusta la válvula hasta que el caudal esté entre 90 y 110 % del BEP (ahora ${tv(pct(a))}).`, '#valve'),
      S.quiz('¿Cuál es el rango de operación preferente (POR) habitual de una bomba centrífuga?', ['10–50 % del BEP', '70–120 % del BEP', 'Cualquier caudal: la bomba se adapta', '150–200 % del BEP'], 1,
        'Correcto (referencia ANSI/HI 9.6.3). Fuera de ese rango crecen las fuerzas radiales, la recirculación, la BPF y el NPSH requerido: más vibración y menor vida de sellos y rodamientos.'),
      S.when((a) => a.p.rpm <= 1400 && a.s.x >= 0.9 && a.s.x <= 1.1, '👉 Otra forma de reducir caudal sin estrangular: baja la <b>velocidad</b> con el variador (≤ 1400 RPM) y reajusta la válvula para volver al 90–110 % del BEP. Observa cómo se desplaza toda la curva de la bomba (leyes de afinidad: Q ∝ n, H ∝ n²).', '#rpm'),
    ],
    conclusion: { title: '✅ Punto de operación', rows: [['Punto', 'Intersección curva de la bomba × curva del sistema'], ['BEP', 'Máxima eficiencia y mínima vibración hidráulica'], ['POR', '70–120 % del BEP'], ['Afinidad', 'Q ∝ n · H ∝ n² · P ∝ n³: un variador ahorra frente a estrangular']] },
  },
  {
    id: 'bpf', title: '2 · Paso de álabes (BPF)', setup: { valve: 70, smode: 'v' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Reconocer la frecuencia de paso de álabes y saber qué la amplifica: operación lejos del BEP y holgura pequeña entre el impulsor y la lengüeta.</div>`,
    steps: [
      S.info((a) => `Cada vez que un álabe pasa frente a la <b>lengüeta</b> (cutwater, en naranja en la voluta) se produce un pulso de presión. Con Z = ${tv(a.p.Z)} álabes a ${tv(a.s.fr.toFixed(1) + ' Hz')}: <b>BPF = Z·f<sub>r</sub></b> = ${tv(a.s.bpf.toFixed(0) + ' Hz')}. Búscala en el espectro.`, '#cvSpec'),
      S.when((a) => a.p.Z === 7, '👉 Cambia el número de álabes a <b>7</b>. La BPF se desplaza a 7X.', '#Z'),
      S.when((a) => a.p.valve <= 30, (a) => `👉 Ahora cierra la válvula a 30 % o menos. BPF actual: ${tv(a.peakV(a.s.bpf).toFixed(2) + ' mm/s')}.`, '#valve'),
      S.info((a) => `Lejos del BEP (${tv(pct(a))}) el flujo choca con la lengüeta con el ángulo equivocado: la BPF sube a ${tv(a.peakV(a.s.bpf).toFixed(2) + ' mm/s')}.`, '#tBpf'),
      S.when((a) => a.p.valve >= 60 && a.p.valve <= 80 && a.p.gap <= 3, '👉 Vuelve la válvula a ≈ 70 % (cerca del BEP) y reduce la <b>holgura álabe–lengüeta</b> a 3 % o menos (como un impulsor sobredimensionado o recargado).', '#gap'),
      S.quiz((a) => `Aun en el BEP la BPF es ${a.peakV(a.s.bpf).toFixed(2)} mm/s. ¿Qué corrección es la adecuada?`, ['Cambiar los rodamientos', 'Aumentar la holgura con la lengüeta (recortar el impulsor o limar la lengüeta, típicamente ≥ 6 % del diámetro)', 'Balancear el impulsor', 'Alinear el acople'], 1,
        'Correcto. La BPF es un fenómeno hidráulico: balancear o alinear no la cambia. Se corrige con holgura suficiente (6–10 % del diámetro), escalonando álabes o en impulsores dobles desfasados.'),
    ],
    conclusion: { title: '✅ Paso de álabes', rows: [['BPF', 'Z · f<sub>r</sub> (y 2·BPF)'], ['Crece con', 'Operación lejos del BEP y holgura pequeña con la lengüeta'], ['Bandas ±1X', 'Impulsor excéntrico o desgaste desigual'], ['No se corrige', 'Con balanceo ni alineación: es hidráulica']] },
  },
  {
    id: 'cav', title: '3 · Cavitación y NPSH', setup: { valve: 70, level: 1, filter: 1, temp: 25, smode: 'a' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Provocar cavitación reduciendo el NPSH disponible, reconocer su firma en vibración (banda ancha de alta frecuencia) y corregirla.</div>
      <p>La cavitación ocurre cuando la presión en el ojo del impulsor baja de la presión de vapor: se forman burbujas que colapsan violentamente al ganar presión, erosionando el metal.</p>`,
    steps: [
      S.info((a) => `NPSH disponible ${tv(a.s.npsha.toFixed(2) + ' m')} frente a requerido ${tv(a.s.npshr.toFixed(2) + ' m')}: margen ${tv(a.s.sigma.toFixed(2))}. El espectro de aceleración (log) muestra un piso bajo entre 1 y 5 kHz.`, '#npshSec'),
      S.when((a) => a.p.level <= -2.5, (a) => `👉 Baja el <b>nivel del tanque</b> a −2.5 m o menos (la bomba debe aspirar). NPSHa = ${tv(a.s.npsha.toFixed(2) + ' m')}.`, '#level'),
      S.when((a) => a.s.cav > 0.6, (a) => `👉 Ahora obstruye el <b>filtro de succión</b> (más pérdidas antes de la bomba) hasta que aparezca cavitación fuerte. Margen actual ${tv(a.s.sigma.toFixed(2))}.`, '#filter'),
      S.info('Mira la escena: <b>burbujas blancas</b> en el ojo del impulsor. En el espectro de aceleración el piso entre 1 y 5 kHz subió varias veces (escala log): ruido de banda ancha, aleatorio. Se oye como "grava" pasando por la bomba. La altura de la bomba también cae.', '#cvSpec'),
      S.quiz('¿Cuál de estas acciones aumenta el NPSH disponible?', ['Abrir más la válvula de descarga', 'Subir el nivel del tanque o limpiar el filtro de succión', 'Calentar el agua', 'Aumentar la velocidad de la bomba'], 1,
        'Correcto. NPSHa = h<sub>atm</sub> + z − h<sub>vap</sub> − pérdidas de succión. Abrir la descarga aumenta el caudal: suben las pérdidas y el NPSH requerido (empeora). Calentar el agua sube la presión de vapor.'),
      S.when((a) => a.s.sigma >= 1.3, (a) => `👉 Elimina la cavitación: consigue un margen NPSHa/NPSHr ≥ 1.3 con las variables de succión (ahora ${tv(a.s.sigma.toFixed(2))}).`, '#suctionBox'),
      S.when((a) => a.p.temp >= 70, '👉 Experimenta: sube la <b>temperatura del agua</b> a 70 °C o más. La presión de vapor sube y el NPSHa vuelve a caer sin tocar nada más.', '#temp'),
    ],
    conclusion: { title: '✅ Cavitación', rows: [['Causa', 'NPSHa &lt; NPSHr (presión local &lt; presión de vapor)'], ['Firma', 'Banda ancha aleatoria 1–5 kHz en aceleración, BPF inestable, caída de altura, ruido de grava'], ['NPSHa ↑', 'Más nivel, menos pérdidas de succión, agua más fría'], ['NPSHr ↓', 'Menos caudal o menos velocidad'], ['Margen', '≥ 1.1–1.3 (más en agua caliente o hidrocarburos)']] },
  },
  {
    id: 'rec', title: '4 · Recirculación y pérdida rotativa en ventiladores', setup: { valve: 70, smode: 'vlow' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver qué pasa a caudal muy bajo: recirculación en bombas y pérdida rotativa (stall) en ventiladores, ambas con vibración <b>subsíncrona</b>.</div>`,
    steps: [
      S.when((a) => a.s.rec > 0.5, (a) => `👉 Cierra la válvula de la bomba hasta que el caudal baje de ≈ 40 % del BEP (ahora ${tv(pct(a))}).`, '#valve'),
      S.info('Con tan poco caudal el agua no sigue los álabes: se forman <b>remolinos de recirculación</b> (partículas naranjas) en la entrada y la salida del impulsor. En el espectro 0–60 Hz aparece una <b>joroba aleatoria por debajo de 1X</b> y la BPF también crece. La recirculación puede erosionar el impulsor aunque no haya cavitación por NPSH.', '#cvSpec'),
      S.quiz('¿Cómo se distingue la recirculación de un desbalance en el espectro?', ['No se puede', 'El desbalance es un pico limpio en 1X; la recirculación es energía aleatoria de banda ancha por debajo de 1X que cambia con el caudal', 'La recirculación aparece a 2X'], 1,
        'Correcto. Además, la recirculación desaparece al volver al rango de operación preferente; el desbalance no depende del caudal.'),
      S.when((a) => a.p.kind === 'fan', '👉 Cambia la máquina a <b>🌬️ Ventilador</b>.', '#kindSeg'),
      S.info((a) => `La curva del ventilador tiene un máximo: a su izquierda la pendiente es positiva y el flujo es <b>inestable</b> (marcador rojo "pérdida"). Ahora estás en ${tv(pct(a))} del BEP.`, '#cvCurve'),
      S.when((a) => a.s.stall > 0.5, '👉 Cierra la <b>compuerta</b> hasta entrar en la zona de pérdida (≈ 30 %).', '#valve'),
      S.quiz((a) => `Aparece un pico en ${(0.42 * a.s.fr).toFixed(1)} Hz (≈ 0.42X). ¿Qué es?`, ['Remolino de aceite (oil whirl)', 'Pérdida rotativa: celdas de flujo desprendido que giran a una fracción de la velocidad del rotor', 'La frecuencia de la jaula del rodamiento'], 1,
        'Correcto. Las celdas de pérdida giran a ≈ 20–80 % de la velocidad del rotor. Se corrige operando a la derecha del máximo de la curva: abrir la compuerta, recircular aire o reducir la velocidad con el variador.'),
    ],
    conclusion: { title: '✅ Bajo caudal', rows: [['Bomba', 'Recirculación (&lt; 40–50 % BEP): banda ancha subsíncrona, BPF ↑, erosión'], ['Ventilador', 'Pérdida rotativa / bombeo a la izquierda del máximo de la curva: pico subsíncrono'], ['Corrección', 'Volver al rango preferente: válvula/compuerta, variador, recirculación mínima']] },
  },
  {
    id: 'challenge', title: '5 · Desafío: rescata la bomba', setup: { valve: 22, level: -3, filter: 3.5, temp: 45, gap: 3, smode: 'v' },
    intro: `<div class="gsym">🏆 <b>Desafío</b><br>Esta bomba opera mal: vibra, cavita y gasta energía. Ajusta la válvula, la succión, la velocidad y la holgura con la lengüeta para dejarla en buen estado.</div>
      <p>Metas: caudal entre 80 y 115 % del BEP, margen NPSH ≥ 1.3 y vibración global &lt; 2.3 mm/s (zona A/B).</p>`,
    steps: [
      S.when((a) => a.p.kind === 'pump' && a.s.x >= 0.8 && a.s.x <= 1.15 && a.s.sigma >= 1.3 && a.sig && a.sig.vRms < 2.3,
        (a) => `Estado actual: caudal ${tv(pct(a))} del BEP ${a.s.x >= 0.8 && a.s.x <= 1.15 ? '✔' : '✘'} · margen NPSH ${tv(a.s.sigma.toFixed(2))} ${a.s.sigma >= 1.3 ? '✔' : '✘'} · vibración ${tv(a.sig ? a.sig.vRms.toFixed(2) + ' mm/s' : '—')} ${a.sig && a.sig.vRms < 2.3 ? '✔' : '✘'}`, '#right',
        'Empieza por la succión (nivel y filtro), luego lleva el caudal al BEP con la válvula y, si la BPF sigue alta, aumenta la holgura con la lengüeta.'),
      S.info('¡Bomba rescatada! Operar cerca del BEP con margen de NPSH es la mejor "reparación" de vibración hidráulica: no requiere repuestos.'),
    ],
    conclusion: { title: '🏆 Desafío superado', rows: [['Orden', 'Succión (NPSH) → punto de operación (BEP) → geometría (holgura lengüeta)'], ['Lección', 'Muchos problemas de vibración en bombas son de operación, no mecánicos']] },
  },
];
