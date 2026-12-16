// =====================================================================
//  MODO GUIADO: casos de estudio paso a paso
//  Cada caso parte de un síntoma; el estudiante interactúa (selecciona
//  puntos, cambia vistas, responde preguntas) y descubre la falla.
// =====================================================================

const DN = ['H', 'V', 'A'];
const P = (b, d) => `${b + 1}${DN[d]}`;
const f2 = (v) => v.toFixed(2);
const f0 = (v) => v.toFixed(0);
const tv = (v) => `<span class="tv">${v}</span>`;
const dphase = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const val = (id) => document.getElementById(id).value;
const chk = (id) => document.getElementById(id).checked;

// ---------------------------------------------------------- pasos reutilizables
const S = {
  info: (text, target) => ({ text, target }),
  go: (b, d, text) => ({
    text: text || `Selecciona el punto de medición <b>${P(b, d)}</b> (en la cuadrícula de la derecha, en la tabla o haciendo clic en el cojinete ${b + 1} en la escena 3D).`,
    target: `pt:${b}${d}`, check: (a) => a.state.sel.b === b && a.state.sel.d === d,
  }),
  worst: (extra = '') => ({
    text: (a) => `Empieza siempre por el <b>panorama general</b>. En la <b>tabla de amplitud y fase</b> (derecha) cada celda muestra el valor global en mm/s RMS, coloreado según la norma ISO 10816-3.<br><br>
      👉 Encuentra la celda con el <b>valor global más alto</b> y haz clic en ella.${extra}`,
    target: '#phaseTable',
    check: (a) => { const w = a.worst(); return a.overall(a.state.sel.b, a.state.sel.d) >= 0.95 * w.v; },   // empates cercanos valen
    hint: (a) => { const w = a.worst(); return `Es el punto ${P(w.b, w.d)} con ${f2(a.overall(w.b, w.d))} mm/s.`; },
  }),
  spec: (m, text) => ({
    text, target: '#specMode', check: () => val('specMode') === m,
    hint: () => 'Usa el primer menú desplegable sobre el espectro.',
  }),
  wave: (m, text) => ({ text, target: '#waveMode', check: () => val('waveMode') === m }),
  fmax: (v, text) => ({ text, target: '#fmax', check: () => val('fmax') === String(v), hint: () => `Elige "0–${v} Hz" en el segundo menú del espectro.` }),
  xunit: (v, text) => ({ text, target: '#xUnit', check: () => val('xUnit') === v }),
  mark: (id, text) => ({ text, target: '#' + id, check: () => chk(id) }),
  log: (text) => ({ text, target: '#logY', check: () => chk('logY') }),
  quiz: (text, options, correct, explain, target) => ({ text, target, quiz: { options, correct, explain } }),
  rpm: (cond, text, hint) => ({ text, target: '#rpm', check: (a) => cond(a.state.rpm), hint: () => hint }),
};

// ---------------------------------------------------------- casos
export const LESSONS = [
  // ================================================================ 0
  {
    id: 'intro', title: 'Recorrido: firma de una máquina sana', fault: null, setup: {},
    symptom: 'Antes de diagnosticar fallas debes conocer la "huella" vibratoria de la máquina en buen estado: la línea base.',
    steps: [
      S.info(`Bienvenido al <b>modo guiado</b>. Tienes delante un <b>motor eléctrico</b> (azul) que mueve una <b>bomba centrífuga</b> (roja) a través de un <b>acople</b>.<br><br>
        Hay <b>4 cojinetes</b> numerados: 1 y 2 en el motor, 3 y 4 en la bomba. En cada uno se mide en 3 direcciones: <b>H</b> horizontal, <b>V</b> vertical y <b>A</b> axial (a lo largo del eje).<br><br>
        Arrastra la escena para rotarla y usa la rueda para acercarte. Cuando estés listo pulsa <b>Siguiente</b>.`, '#viewport'),
      { text: 'Haz clic directamente sobre la <b>etiqueta del cojinete 2</b> (motor, lado acople) en la escena 3D. El sensor (acelerómetro) se moverá a ese punto.',
        target: 'brg:1', check: (a) => a.state.sel.b === 1 },
      S.go(1, 2, 'Ahora cambia la dirección a <b>axial</b>: pulsa el botón <b>2A</b> en la cuadrícula "Punto de medición". Observa cómo el sensor se orienta a lo largo del eje.'),
      S.info((a) => `El recuadro <b>Velocidad global</b> resume toda la vibración entre 10 y 1000 Hz en un solo número: ${tv(f2(a.overall(1, 2)) + ' mm/s RMS')}.<br><br>
        La barra de colores es la norma <b>ISO 10816-3</b> (máquinas de 15–300 kW, base rígida): <b>A</b> &lt; 1.4 · <b>B</b> &lt; 2.8 · <b>C</b> &lt; 4.5 · <b>D</b> &gt; 4.5 mm/s.<br><br>
        ⚠ El valor global dice <i>cuánto</i> vibra la máquina, pero no <i>por qué</i>. Para eso usamos el espectro, la fase y la forma de onda.`, '#overallBox'),
      S.go(3, 0, 'Vamos a la bomba. Selecciona el punto <b>4H</b> (bomba, lado impulsor, horizontal).'),
      S.info((a) => `El <b>espectro FFT</b> descompone la vibración en frecuencias. Las líneas punteadas marcan los múltiplos de la velocidad de giro (1X = ${tv(f2(a.f1()) + ' Hz')} = ${a.state.rpm} RPM / 60).<br><br>
        En una máquina sana verás:<ul><li><b>1X</b> pequeño (${tv(f2(a.amp(3, 0, 1)) + ' mm/s')}): desbalance residual inevitable.</li>
        <li><b>2X</b> muy bajo (${tv(f2(a.amp(3, 0, 2)) + ' mm/s')}).</li><li>Un pico a <b>6X</b> (${tv(f2(a.amp(3, 0, 6)) + ' mm/s')}).</li></ul>
        Pasa el ratón sobre el espectro para leer frecuencia y amplitud.`, '#cvSpec'),
      S.quiz('¿Por qué aparece un pico a <b>6X</b> en la bomba aunque la máquina está sana?',
        ['Porque la bomba está desalineada', 'Es el paso de álabes: el impulsor tiene 6 álabes', 'Es un defecto de rodamiento', 'Es la frecuencia de red eléctrica'], 1,
        'Cada vez que un álabe pasa frente a la lengüeta de la voluta se produce un pulso de presión: 6 álabes × 1X = 6X. Es una frecuencia <b>normal</b> de la bomba; solo preocupa si crece.', '#cvSpec'),
      S.xunit('ord', 'Los analistas suelen trabajar en <b>órdenes</b> (múltiplos de 1X): así las fallas se reconocen sin importar la velocidad.<br><br>👉 Cambia la unidad del eje X a <b>Órdenes (X)</b> (tercer menú del espectro).'),
      S.info((a) => `La <b>forma de onda</b> muestra la señal en el tiempo. Las líneas naranjas verticales marcan cada <b>revolución</b> del eje.<br><br>
        En la máquina sana es casi senoidal y repetitiva. Debajo del valor global se muestra el <b>factor de cresta</b> (pico/RMS): una senoide pura tiene √2 ≈ 1.41; valores bajos (&lt; 3) indican señal suave, sin impactos.`, '#cvWave'),
      S.info(`La <b>órbita</b> dibuja el movimiento del eje visto de frente (H en el eje X, V en el eje Y), en micrómetros de desplazamiento. Los puntos blancos son el <b>keyphasor</b> (una marca por vuelta).<br><br>
        En una máquina sana la órbita es pequeña y casi elíptica.`, '#cvOrbit'),
      S.info(`La <b>tabla</b> muestra para cada punto: el valor global (arriba) y la componente <b>1X amplitud∠fase</b> (abajo).<br><br>
        La <b>fase</b> es el retraso entre la marca del eje (keyphasor) y el pico de vibración. Comparar fases entre puntos es la herramienta clave para distinguir desbalance, desalineación, eje doblado y resonancia.`, '#phaseTable'),
      S.info(`Por último, los controles de la escena: <b>Amplificación visual</b> exagera el movimiento y <b>Cámara lenta</b> fija cuántas revoluciones por segundo ves. Así se aprecia el movimiento de cada cojinete.<br><br>
        ✅ Ya conoces la línea base. En los siguientes casos la máquina tendrá un problema oculto: ¡descúbrelo!`, '#vpTools'),
    ],
  },

  // ================================================================ 1
  {
    id: 'unbalance', title: 'Caso 1 · "La bomba vibra más desde la última parada"', fault: 'unbalance', setup: { unbalance: 0.75 },
    symptom: 'Operaciones reporta que la bomba vibra más de lo normal desde que volvió a arrancar tras limpieza del tanque. No hay ruidos extraños.',
    steps: [
      S.worst(),
      S.info((a) => `Estás en ${tv(P(a.state.sel.b, a.state.sel.d))}. Observa el espectro: un <b>pico dominante a 1X</b> (${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 1)) + ' mm/s')}) y armónicos muy bajos (2X = ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 2)) + ' mm/s')}).`, '#cvSpec'),
      S.quiz('¿Qué tipo de vibración domina?', ['Síncrona a 1X (una vez por vuelta)', 'Síncrona a 2X', 'Muchos armónicos y subarmónicos', 'No síncrona (no múltiplo de 1X)'], 0,
        'Correcto: la energía está en 1X. Las fuentes típicas de 1X son desbalance, eje doblado, excentricidad y resonancia. Ahora hay que diferenciarlas.', '#cvSpec'),
      S.go(3, 1, 'Compara direcciones: selecciona el punto <b>4V</b>.'),
      S.info((a) => `Amplitud 1X en el cojinete 4: H = ${tv(f2(a.amp(3, 0, 1)))} · V = ${tv(f2(a.amp(3, 1, 1)))} mm/s. La horizontal suele ser mayor porque la máquina es menos rígida en horizontal.<br><br>
        Ahora mira la <b>fase</b> en la tabla: 4H ∠${tv(f0(a.phase(3, 0)) + '°')} y 4V ∠${tv(f0(a.phase(3, 1)) + '°')} → diferencia ${tv(f0(dphase(a.phase(3, 0), a.phase(3, 1))) + '°')}.<br><br>
        Una diferencia de <b>≈ 90°</b> entre H y V indica que el eje describe un <b>círculo/elipse</b>: es una fuerza que <b>gira con el eje</b>.`, '#phaseTable'),
      S.info((a) => `Compara también la fase horizontal de los cojinetes de la bomba: 3H ∠${tv(f0(a.phase(2, 0)) + '°')} vs 4H ∠${tv(f0(a.phase(3, 0)) + '°')} (diferencia ${tv(f0(dphase(a.phase(2, 0), a.phase(3, 0))) + '°')}).<br><br>
        Fases radiales <b>similares</b> entre cojinetes → los dos extremos se mueven juntos (desbalance <b>estático</b>). Si difirieran ~180° sería desbalance de <b>par</b>.`, '#phaseTable'),
      S.info('Mira la <b>órbita</b>: es ancha y elíptica, con un solo punto keyphasor que aparece siempre en la misma posición (vibración 1X estable). Ese es el patrón típico de desbalance.', '#cvOrbit'),
      S.rpm((r) => r >= 2400, (a) => `La fuerza de desbalance es <b>F = m·e·ω²</b>: crece con el cuadrado de la velocidad.<br><br>
        👉 Sube la velocidad a <b>2400 RPM o más</b> y observa el pico 1X. Ahora: ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 1)) + ' mm/s')} a ${a.state.rpm} RPM.`, 'Mueve el control "Velocidad (RPM)" del panel izquierdo hacia la derecha.'),
      S.info((a) => `A ${a.state.rpm} RPM el 1X es ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 1)) + ' mm/s')}: creció aproximadamente con (RPM/1780)² = ${tv(f2((a.state.rpm / 1780) ** 2) + '×')}. Ese crecimiento cuadrático con la velocidad es la "firma" del desbalance.<br><br>Puedes volver a bajar a 1780 RPM.`, '#rpm'),
      S.info('En la <b>forma de onda</b>: señal casi senoidal, <b>un ciclo por revolución</b> (entre líneas naranjas) y factor de cresta bajo (sin impactos).', '#cvWave'),
      S.go(3, 2, 'Último detalle: mide <b>4A</b> (axial). El impulsor está en <b>voladizo</b> (fuera de los cojinetes).'),
      S.info((a) => `1X axial en 4A: ${tv(f2(a.amp(3, 2, 1)) + ' mm/s')}. En rotores en voladizo el desbalance genera también un momento que produce <b>1X axial</b>, con fases axiales en fase entre cojinetes. No lo confundas con desalineación.`, '#phaseTable'),
    ],
    summary: {
      espectro: 'Pico dominante a <b>1X</b> radial; armónicos bajos. Amplitud ∝ RPM².',
      fase: '≈ 90° entre H y V del mismo cojinete; fases radiales similares entre cojinetes (estático). Fase estable.',
      tiempo: 'Senoidal, 1 ciclo por vuelta, factor de cresta bajo.',
      orbita: 'Circular o elíptica.',
      causa3d: 'Activa <b>Vista interna</b>: verás una <b>masa roja</b> en el impulsor (punto pesado) girando con el eje.',
    },
  },

  // ================================================================ 2
  {
    id: 'misAngular', title: 'Caso 2 · "Se calienta el acople tras cambiar el motor"', fault: 'misAngular', setup: { misAngular: 0.8 },
    symptom: 'Se sustituyó el motor la semana pasada. Desde entonces el acople se calienta y se reporta vibración en la zona del acople.',
    steps: [
      S.worst(),
      S.quiz('Fíjate en la tabla. ¿En qué <b>dirección</b> están los valores más altos?', ['Horizontal', 'Vertical', 'Axial'], 2,
        'Exacto: la vibración axial es la mayor, y es máxima en los cojinetes cercanos al acople (2 y 3). Esto apunta a un problema en el acople.', '#phaseTable'),
      S.info((a) => `Espectro en ${tv(P(a.state.sel.b, a.state.sel.d))}: dominante <b>1X axial</b> (${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 1)))} mm/s) acompañado de <b>2X</b> (${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 2)))}) y <b>3X</b> (${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 3)))}).`, '#cvSpec'),
      S.go(1, 2, 'Mide en el lado motor del acople: punto <b>2A</b>.'),
      S.go(2, 2, 'Ahora mide del otro lado del acople: punto <b>3A</b>.'),
      S.info((a) => `Compara la <b>fase axial</b> a ambos lados del acople:<br>2A ∠${tv(f0(a.phase(1, 2)) + '°')} · 3A ∠${tv(f0(a.phase(2, 2)) + '°')} → diferencia ${tv(f0(dphase(a.phase(1, 2), a.phase(2, 2))) + '°')}.<br><br>
        Cuando un lado "empuja" mientras el otro "tira", el acople está doblándose cada vuelta: los ejes forman un <b>ángulo</b>.`, '#phaseTable'),
      S.quiz('1X axial alto con <b>≈ 180° de fase axial a través del acople</b> es característico de:', ['Desbalance', 'Desalineación angular', 'Holgura mecánica', 'Defecto de rodamiento'], 1,
        'Correcto. La desalineación angular genera un momento flector en el acople que se traduce en vibración axial 1X en contrafase a cada lado.', '#phaseTable'),
      S.go(1, 0, 'Para comparar, mide <b>2H</b> (radial).'),
      S.info((a) => `Radial 2H: 1X = ${tv(f2(a.amp(1, 0, 1)))} mm/s frente a axial 2A: ${tv(f2(a.amp(1, 2, 1)))} mm/s. Cuando la axial supera ~50 % de la radial, sospecha de desalineación o eje doblado.`, '#cvSpec'),
      S.go(1, 2, 'Vuelve a <b>2A</b> para ver la forma de onda axial.'),
      S.info('La <b>forma de onda</b> axial es periódica a 1X con algo de 2X (picos ligeramente deformados). Factor de cresta bajo: no hay impactos.', '#cvWave'),
    ],
    summary: {
      espectro: 'Alta <b>1X axial</b>, con 2X y 3X axiales. Radial moderada.',
      fase: '<b>≈ 180° axial a través del acople</b> (2A vs 3A).',
      tiempo: 'Periódica a 1X con algo de 2X; sin impactos.',
      orbita: 'Elíptica (la información clave está en axial).',
      causa3d: 'En la vista 3D la bomba queda girada un pequeño ángulo respecto al motor (exagerado). Corrección: alineación láser.',
    },
  },

  // ================================================================ 3
  {
    id: 'misParallel', title: 'Caso 3 · "Vibración alta tras cambiar la base de la bomba"', fault: 'misParallel', setup: { misParallel: 0.8 },
    symptom: 'Se cambió la base de la bomba y se reinstaló sin verificar alineación. Ahora la vibración es alta cerca del acople.',
    steps: [
      S.worst(),
      S.info((a) => `Observa el espectro en ${tv(P(a.state.sel.b, a.state.sel.d))}: 1X = ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 1)))} · 2X = ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 2)))} · 3X = ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 3)))} mm/s.`, '#cvSpec'),
      S.quiz('¿Cuál es la componente dominante?', ['1X', '2X', '0.5X', 'Una frecuencia no síncrona'], 1,
        'Correcto: <b>2X radial mayor que 1X</b>. Es la marca típica de la desalineación paralela (offset): el acople se deforma dos veces por vuelta.', '#cvSpec'),
      S.go(1, 0, 'Mide <b>2H</b> (motor, lado acople, horizontal).'),
      S.go(2, 0, 'Ahora <b>3H</b> (bomba, lado acople, horizontal).'),
      S.info((a) => `Fase radial a través del acople: 2H ∠${tv(f0(a.phase(1, 0)) + '°')} · 3H ∠${tv(f0(a.phase(2, 0)) + '°')} → diferencia ${tv(f0(dphase(a.phase(1, 0), a.phase(2, 0))) + '°')}.<br><br>
        <b>≈ 180° radial a través del acople</b>: un eje sube mientras el otro baja.`, '#phaseTable'),
      S.info((a) => `Ahora compara H y V en el mismo cojinete 3: 3H ∠${tv(f0(a.phase(2, 0)) + '°')} · 3V ∠${tv(f0(a.phase(2, 1)) + '°')} → diferencia ${tv(f0(dphase(a.phase(2, 0), a.phase(2, 1))) + '°')}.<br><br>
        En desbalance esta diferencia es ≈ 90°. Aquí es ≈ 0° o 180°: la vibración es <b>direccional</b> (el eje se mueve en línea, no en círculo).`, '#phaseTable'),
      S.info('La <b>órbita</b> lo confirma: alargada, en forma de "<b>banana</b>" o de "<b>ocho</b>", con dos lazos por vuelta por el fuerte 2X.', '#cvOrbit'),
      S.info('En la <b>forma de onda</b> cuenta los picos entre dos líneas naranjas: hay <b>dos ciclos por revolución</b> (patrón tipo "M" o "W").', '#cvWave'),
      S.go(1, 2, 'Mide <b>2A</b> para comparar la axial.'),
      S.info((a) => `Axial 2A: 1X = ${tv(f2(a.amp(1, 2, 1)))} · 2X = ${tv(f2(a.amp(1, 2, 2)))} mm/s: mucho menor que la radial. En la desalineación paralela predomina lo <b>radial</b>; en la angular, lo <b>axial</b>. En la práctica suelen presentarse combinadas.`, '#cvSpec'),
    ],
    summary: {
      espectro: '<b>2X radial</b> alto (a menudo &gt; 1X), con 3X y 4X.',
      fase: '<b>≈ 180° radial a través del acople</b>; H vs V ≈ 0°/180° (direccional).',
      tiempo: 'Dos ciclos por revolución (patrón "M"/"W").',
      orbita: '"Banana" u "ocho", alargada.',
      causa3d: 'En la vista 3D la bomba está desplazada lateralmente respecto al motor (offset exagerado).',
    },
  },

  // ================================================================ 4
  {
    id: 'bentShaft', title: 'Caso 4 · "La bomba volvió del taller"', fault: 'bentShaft', setup: { bentShaft: 0.8 },
    symptom: 'La bomba se reparó en un taller externo y sufrió un golpe durante el transporte. Al arrancar, vibra más que antes.',
    steps: [
      S.worst(),
      S.info((a) => `Espectro en ${tv(P(a.state.sel.b, a.state.sel.d))}: dominante <b>1X</b> (${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 1)))} mm/s), algo de 2X. La dirección dominante es <b>axial</b> y la máxima vibración está en la <b>bomba</b>.`, '#cvSpec'),
      S.quiz('1X axial alto puede deberse a...', ['Solo a desalineación angular', 'Solo a eje doblado', 'Desalineación angular o eje doblado: se distinguen con la fase', 'Defecto de rodamiento'], 2,
        'Exacto. Ambos producen 1X axial alto. La <b>fase axial</b> es la que los separa.', '#cvSpec'),
      S.go(2, 2, 'Mide <b>3A</b> (bomba, lado acople).'),
      S.go(3, 2, 'Mide <b>4A</b> (bomba, lado impulsor): el otro extremo del mismo eje.'),
      S.info((a) => `Fases axiales:<br>• A través del acople: 2A ∠${tv(f0(a.phase(1, 2)) + '°')} vs 3A ∠${tv(f0(a.phase(2, 2)) + '°')} → ${tv(f0(dphase(a.phase(1, 2), a.phase(2, 2))) + '°')}<br>
        • En el <b>mismo eje</b> de la bomba: 3A vs 4A → ${tv(f0(dphase(a.phase(2, 2), a.phase(3, 2))) + '°')}<br><br>
        Los dos cojinetes de la bomba se mueven en <b>contrafase axial</b>: el eje "cabecea" porque está doblado.`, '#phaseTable'),
      S.quiz('Con ~180° axial entre 3A y 4A (mismo rotor) y no a través del acople, el diagnóstico más probable es:', ['Desalineación angular', 'Eje doblado', 'Desbalance estático'], 1,
        'Correcto. En la desalineación angular la contrafase aparece <b>a través del acople</b>; en el eje doblado aparece <b>entre los cojinetes del mismo rotor</b>.', '#phaseTable'),
      S.info('La <b>forma de onda</b> es senoidal a 1X (sin impactos), muy parecida a un desbalance: por eso el eje doblado se confunde con frecuencia. La fase axial es lo que lo delata.', '#cvWave'),
    ],
    summary: {
      espectro: '<b>1X axial</b> dominante; 2X si la flecha está cerca del acople.',
      fase: '<b>≈ 180° axial entre los cojinetes del mismo rotor</b> (3A vs 4A).',
      tiempo: 'Senoidal a 1X.',
      orbita: 'Elíptica, similar al desbalance.',
      causa3d: 'Con <b>Vista interna</b> verás el eje de la bomba curvado (exagerado) girando con "cabeceo". Verificación en campo: runout con comparador.',
    },
  },

  // ================================================================ 5
  {
    id: 'softFoot', title: 'Caso 5 · "El motor vibra tras reinstalarlo"', fault: 'softFoot', setup: { softFoot: 0.8 },
    symptom: 'El motor se desmontó para mantenimiento y se volvió a montar. El motor vibra más que la bomba.',
    steps: [
      S.worst(),
      S.quiz('¿Dónde y en qué dirección se concentra la vibración?', ['Bomba, horizontal', 'Motor, vertical', 'Bomba, axial', 'Motor, axial'], 1,
        'Correcto: el <b>motor</b> en dirección <b>vertical</b>. Algo relacionado con su apoyo sobre la base.', '#phaseTable'),
      S.mark('mkE', '👉 Activa el marcador <b>2×LF</b> (frecuencia de red × 2) sobre el espectro.'),
      S.info((a) => `Espectro en ${tv(P(a.state.sel.b, a.state.sel.d))}: 1X = ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 1)))}, 2X = ${tv(f2(a.amp(a.state.sel.b, a.state.sel.d, 2)))} y un pico a <b>2×LF = ${2 * a.state.lineHz} Hz</b> = ${tv(f2(a.ampF(a.state.sel.b, a.state.sel.d, 2 * a.state.lineHz)))} mm/s.<br><br>
        La pata coja <b>distorsiona la carcasa</b> del motor; eso deforma el entrehierro y aparece una componente magnética a 2×LF.`, '#cvSpec'),
      { text: '👉 Prueba de campo: <b>desenergiza el motor</b> (desmarca "Motor energizado" en el panel izquierdo) y observa el pico de 2×LF.', target: '#power', check: (a) => !a.state.power },
      S.info((a) => `Sin energía, 2×LF = ${tv(f2(a.ampF(a.state.sel.b, a.state.sel.d, 2 * a.state.lineHz)))} mm/s: la parte <b>magnética</b> desaparece al instante. (En la realidad el rotor seguiría girando por inercia unos segundos; el simulador mantiene la velocidad).`, '#cvSpec'),
      { text: '👉 Vuelve a <b>energizar el motor</b>.', target: '#power', check: (a) => a.state.power },
      S.go(2, 1, 'Compara con la bomba: mide <b>3V</b>.'),
      S.info((a) => `3V global = ${tv(f2(a.overall(2, 1)))} mm/s frente a 1V = ${tv(f2(a.overall(0, 1)))} mm/s: el problema es <b>local del motor</b>.<br><br>
        En campo se confirma aflojando un perno a la vez: si la vibración cambia mucho al soltar uno, esa es la pata coja. Se mide la holgura con galgas (&lt; 0.05 mm).`, '#phaseTable'),
    ],
    summary: {
      espectro: '1X (y 2X) elevados en <b>vertical</b> del motor; posible <b>2×LF</b>.',
      fase: 'Gran diferencia de fase vertical entre la pata y la base; cambia al aflojar pernos.',
      tiempo: 'Periódica a 1X; sin impactos.',
      orbita: 'Elíptica alargada en vertical.',
      causa3d: 'La pata afectada se marca en <b>rojo</b> y el motor queda ligeramente inclinado.',
    },
  },

  // ================================================================ 6
  {
    id: 'looseness', title: 'Caso 6 · "Golpeteo en la bomba"', fault: 'looseness', setup: { looseness: 0.8 },
    symptom: 'El operador escucha un golpeteo metálico en la bomba, del lado del impulsor.',
    steps: [
      S.worst(),
      S.xunit('ord', '👉 Cambia la unidad del eje X a <b>Órdenes (X)</b> para identificar armónicos fácilmente.'),
      S.info((a) => `Observa el espectro en ${tv(P(a.state.sel.b, a.state.sel.d))}: una <b>familia larga de armónicos</b> 1X, 2X, 3X… hasta ~10X, y además picos <b>entre</b> ellos.`, '#cvSpec'),
      S.quiz('Los picos en 0.5X, 1.5X, 2.5X, 3.5X... se llaman:', ['Bandas laterales', 'Subarmónicos / medios armónicos', 'Frecuencias de rodamiento', 'Paso de álabes'], 1,
        'Correcto. Los <b>medios armónicos</b> aparecen cuando la pieza floja golpea y se separa de forma no lineal (cada 2 vueltas). Junto con muchos armónicos son típicos de holgura.', '#cvSpec'),
      S.log('👉 Activa la escala <b>Log</b> del espectro: los picos pequeños se hacen visibles y la "escalera" de armónicos resulta evidente.'),
      S.wave('acc', '👉 Cambia la forma de onda a <b>Aceleración</b>: los impactos se ven mejor en aceleración.'),
      S.info((a) => `En la forma de onda aparecen <b>impactos</b> (picos agudos) <b>una vez por revolución</b>, con una señal truncada/irregular. Mira el <b>factor de cresta</b> bajo el valor global: valores &gt; 4–5 indican impactos.`, '#cvWave'),
      S.go(3, 0, 'Compara la dirección: mide <b>4H</b>.'),
      S.info((a) => `4V = ${tv(f2(a.overall(3, 1)))} vs 4H = ${tv(f2(a.overall(3, 0)))} mm/s. En el motor (1V = ${tv(f2(a.overall(0, 1)))}) casi no hay nada: el problema está <b>localizado</b> en el cojinete 4.<br><br>
        Un indicio más: en campo, la <b>fase</b> de la holgura es inestable de una medición a otra.`, '#phaseTable'),
    ],
    summary: {
      espectro: 'Muchos <b>armónicos de 1X</b> (hasta 10X) y <b>subarmónicos 0.5X, 1.5X…</b>; piso elevado.',
      fase: 'Errática e inestable entre mediciones.',
      tiempo: '<b>Impactos</b> una vez por vuelta, onda truncada; factor de cresta alto.',
      orbita: 'Irregular, no se repite exactamente.',
      causa3d: 'Los <b>pernos del pedestal 4</b> aparecen flojos (rojos) y el alojamiento "golpetea".',
    },
  },

  // ================================================================ 7
  {
    id: 'resonance', title: 'Caso 7 · "Vibra solo a cierta velocidad"', fault: 'resonance', setup: { resonance: 0.85, unbalance: 0.25 }, rpm: 1200,
    symptom: 'La bomba funciona con variador de frecuencia. Operaciones dice que a ciertas velocidades "tiembla" mucho y a otras no.',
    steps: [
      S.go(3, 0, 'La máquina está ahora a <b>1200 RPM</b>. Selecciona el punto <b>4H</b>.'),
      S.info((a) => `A ${a.state.rpm} RPM: 1X en 4H = ${tv(f2(a.amp(3, 0, 1)) + ' mm/s')}, fase ∠${tv(f0(a.phase(3, 0)) + '°')}.<br><br>Anota estos valores: los vamos a comparar.`, '#phaseTable'),
      S.rpm((r) => Math.abs(r - 1680) <= 40, (a) => `👉 Sube <b>lentamente</b> la velocidad hasta unas <b>1680 RPM</b> mirando la amplitud 1X.<br>Ahora: ${tv(a.state.rpm + ' RPM')} → 1X = ${tv(f2(a.amp(3, 0, 1)) + ' mm/s')} ∠${tv(f0(a.phase(3, 0)) + '°')}.`, 'Lleva el control de velocidad a un valor entre 1640 y 1720 RPM.'),
      S.info((a) => `A ${a.state.rpm} RPM el 1X es ${tv(f2(a.amp(3, 0, 1)) + ' mm/s')}: ¡varias veces mayor! Y la fase se atrasó del orden de 70–90° respecto a 1200 RPM.<br><br>
        La fuerza de excitación (un desbalance pequeño) apenas cambió; lo que ocurre es que la <b>frecuencia de giro coincide con una frecuencia natural</b> del pedestal (fn ≈ 28 Hz = 1680 CPM).`, '#phaseTable'),
      S.rpm((r) => r >= 2200, (a) => `👉 Ahora sube por encima de <b>2200 RPM</b>.<br>Ahora: ${tv(a.state.rpm + ' RPM')} → 1X = ${tv(f2(a.amp(3, 0, 1)) + ' mm/s')} ∠${tv(f0(a.phase(3, 0)) + '°')}.`, 'Lleva el control de velocidad por encima de 2200 RPM.'),
      S.info((a) => `Pasada la resonancia, la amplitud baja de nuevo y la fase ha seguido girando: compárala con la que anotaste a 1200 RPM (aquí ya más de 120°; muy por encima de fn el giro tiende a <b>180°</b>). <b>Pico de amplitud + cambio de fase de 90° en fn y ~180° al cruzarla</b> = resonancia.`, '#phaseTable'),
      S.quiz('Amplificación fuerte en una banda estrecha de velocidad, con cambio de fase de ~180°, indica:', ['Desbalance severo', 'Resonancia estructural', 'Holgura mecánica', 'Desalineación'], 1,
        'Correcto. El desbalance crecería de forma continua con la velocidad (∝ RPM²) sin un pico ni un salto de fase.', '#phaseTable'),
      S.rpm((r) => Math.abs(r - 1680) <= 40, () => '👉 Vuelve a unas <b>1680 RPM</b> para estudiar la direccionalidad.', 'Entre 1640 y 1720 RPM.'),
      S.go(3, 1, 'Mide <b>4V</b> (vertical, mismo cojinete).'),
      S.info((a) => `4V 1X = ${tv(f2(a.amp(3, 1, 1)))} mm/s frente a 4H 1X = ${tv(f2(a.amp(3, 0, 1)))} mm/s. La resonancia es <b>muy direccional</b>: solo se amplifica la dirección del modo de vibración (aquí horizontal).`, '#phaseTable'),
      S.go(3, 0, 'Regresa a <b>4H</b>.'),
      S.log('👉 Activa la escala <b>Log</b>: observa la "<b>joroba</b>" del piso de ruido alrededor de 28 Hz. El ruido aleatorio también excita la frecuencia natural.'),
    ],
    summary: {
      espectro: '1X muy amplificado cerca de fn; <b>joroba</b> en el piso de ruido alrededor de fn.',
      fase: '<b>90° en fn y ~180° al cruzarla</b>; muy direccional.',
      tiempo: 'Senoidal de gran amplitud; puede "pulsar".',
      orbita: 'Muy elíptica (direccional).',
      causa3d: 'Observa cómo los <b>pedestales de la bomba</b> se flexionan en horizontal. Solución: bump test, rigidizar o evitar esa velocidad en el variador.',
    },
  },

  // ================================================================ 8
  {
    id: 'bpfo', title: 'Caso 8 · "Ruido metálico, pero el global está bien"', fault: 'bpfo', setup: { bpfo: 0.75 }, defBrg: 3,
    symptom: 'En la ruta mensual el valor global está en zona aceptable, pero el técnico reporta un ruido metálico ("chirrido") en la bomba.',
    steps: [
      S.info((a) => `Mira la tabla: el punto más alto, ${tv(P(a.worst().b, a.worst().d))}, marca ${tv(f2(a.overall(a.worst().b, a.worst().d)) + ' mm/s')}. Los valores globales en velocidad <b>no alarman</b>.<br><br>
        Los defectos de rodamiento en etapa temprana generan <b>poca energía en velocidad</b> pero impactos de <b>alta frecuencia</b>. Hay que usar otras herramientas.`, '#phaseTable'),
      S.go(3, 1, 'Mide el cojinete donde se escucha el ruido: <b>4V</b> (la vertical suele coincidir con la zona de carga).'),
      S.mark('mkB', '👉 Activa los marcadores de <b>frecuencias de rodamiento</b> ("Rodam.") sobre el espectro.'),
      S.info((a) => `Busca picos que <b>no coinciden con armónicos de 1X</b>. Hay un pico en ${tv(f2(a.bf().BPFO / a.f1()) + 'X')} y sus armónicos, alineados con el marcador <b>BPFO</b>.`, '#cvSpec'),
      S.quiz('Un pico a 3.58X (no múltiplo entero de 1X) indica principalmente:', ['Desalineación', 'Una frecuencia no síncrona: defecto de rodamiento', 'Desbalance', 'Paso de álabes'], 1,
        'Correcto. Las frecuencias de defecto de rodamiento dependen de la geometría (número de bolas, diámetros) y no son múltiplos enteros de 1X.', '#cvSpec'),
      S.wave('acc', '👉 Cambia la forma de onda a <b>Aceleración</b>.'),
      S.info((a) => `Ahora se ven <b>impactos</b> repetitivos (cada vez que una bola pasa por el defecto). El <b>factor de cresta</b> sube. Cuenta los impactos por revolución: ≈ ${tv(f2(a.bf().BPFO / a.f1()))}.`, '#cvWave'),
      S.spec('env', '👉 Cambia el espectro a <b>Envolvente (gE)</b>: filtra la banda de alta frecuencia (500–1200 Hz), extrae la envolvente de los impactos y muestra con qué frecuencia se repiten.'),
      S.info((a) => `En la envolvente aparece clarísimo <b>BPFO = ${f2(a.bf().BPFO)} Hz</b> y sus armónicos (2×, 3×…), <b>sin bandas laterales</b>: la pista exterior está <b>fija</b>, así que el defecto siempre está en la misma posición respecto a la carga.`, '#cvSpec'),
      S.go(2, 1, 'Compara con el otro rodamiento de la bomba: mide <b>3V</b>.'),
      S.info('En 3V la envolvente es mucho más débil: solo llega la señal transmitida. El rodamiento dañado es el del <b>cojinete 4</b>.', '#cvSpec'),
    ],
    summary: {
      espectro: 'Picos <b>no síncronos en BPFO</b> (≈ 3.58X) y armónicos; envolvente con BPFO claro, <b>sin bandas laterales</b>.',
      fase: 'No aplica (frecuencia no síncrona).',
      tiempo: 'Impactos periódicos en aceleración a BPFO; factor de cresta alto.',
      orbita: 'Poco informativa (fenómeno de alta frecuencia).',
      causa3d: 'Con <b>Vista interna</b> verás un <b>punto rojo</b> fijo en la pista exterior (zona de carga) del rodamiento 4.',
    },
  },

  // ================================================================ 9
  {
    id: 'bpfi', title: 'Caso 9 · "¿Cuál rodamiento está dañado?"', fault: 'bpfi', setup: { bpfi: 0.8 }, defBrg: 2,
    symptom: 'El análisis de aceite de la bomba mostró partículas metálicas. Hay que encontrar qué rodamiento está dañado.',
    steps: [
      S.wave('acc', '👉 Para rodamientos trabajamos en aceleración: cambia la forma de onda a <b>Aceleración</b>.'),
      S.spec('env', '👉 Cambia el espectro a <b>Envolvente (gE)</b>.'),
      S.go(2, 1, 'Mide el cojinete <b>3V</b>.'),
      S.go(3, 1, 'Ahora mide el cojinete <b>4V</b>.'),
      S.quiz('Comparando la forma de onda y la envolvente en 3V y 4V, ¿qué rodamiento está dañado?', ['Cojinete 3 (bomba, lado acople)', 'Cojinete 4 (bomba, lado impulsor)'], 0,
        'Correcto: los impactos y los picos de envolvente son mucho mayores en el cojinete 3. Recuerda: el sensor más cercano al defecto recibe la señal más fuerte.', '#cvSpec'),
      S.go(2, 1, 'Vuelve a <b>3V</b>.'),
      S.fmax(200, '👉 Haz zoom: cambia el rango del espectro a <b>0–200 Hz</b>.'),
      S.mark('mkB', '👉 Activa los marcadores <b>Rodam.</b>'),
      S.info((a) => `Hay un pico en <b>BPFI = ${f2(a.bf().BPFI)} Hz (${f2(a.bf().BPFI / a.f1())}X)</b> rodeado de <b>bandas laterales separadas exactamente 1X</b> (${f2(a.f1())} Hz). Pasa el ratón sobre ellas para medir la separación.`, '#cvSpec'),
      S.quiz('¿Por qué aparecen bandas laterales a ±1X alrededor de BPFI?', ['Por desalineación del acople', 'Porque la pista interior gira con el eje y el defecto entra y sale de la zona de carga una vez por vuelta', 'Por la frecuencia de red', 'Porque la jaula está rota'], 1,
        'Exacto: la fuerza de los impactos se <b>modula</b> una vez por revolución. Esa modulación de amplitud genera bandas laterales a ±1X.', '#cvSpec'),
      S.info('En la <b>forma de onda de aceleración</b> verás que los impactos crecen y decrecen <b>una vez por revolución</b> (entre líneas naranjas): es la misma modulación vista en el tiempo.', '#cvWave'),
    ],
    summary: {
      espectro: 'Picos en <b>BPFI</b> (≈ 5.42X) y armónicos con <b>bandas laterales ±1X</b>.',
      fase: 'No aplica.',
      tiempo: 'Impactos a BPFI <b>modulados en amplitud una vez por vuelta</b>.',
      orbita: 'Poco informativa.',
      causa3d: 'Con <b>Vista interna</b> verás el <b>punto rojo</b> en la pista interior del rodamiento 3, girando con el eje.',
    },
  },

  // ================================================================ 10
  {
    id: 'bsf', title: 'Caso 10 · "Defecto que va y viene"', fault: 'bsf', setup: { bsf: 0.8 }, defBrg: 3,
    symptom: 'El técnico de ultrasonido reporta un ruido intermitente en el cojinete 4 que "aparece y desaparece".',
    steps: [
      S.go(3, 1, 'Mide <b>4V</b>.'),
      S.spec('env', '👉 Cambia el espectro a <b>Envolvente (gE)</b>.'),
      S.mark('mkB', '👉 Activa los marcadores <b>Rodam.</b>'),
      S.info((a) => `Observa los picos alineados con <b>BSF (${f2(a.bf().BSF / a.f1())}X)</b> y sobre todo con <b>2×BSF (${f2(2 * a.bf().BSF / a.f1())}X)</b>. Alrededor aparecen <b>bandas laterales a ±FTF</b> (${f2(a.bf().FTF)} Hz).`, '#cvSpec'),
      S.quiz('¿Por qué suele dominar <b>2×BSF</b> y no BSF?', ['Porque la bola gira el doble de rápido que el eje', 'Porque en cada giro de la bola el defecto golpea la pista interior y la exterior', 'Por un error del analizador'], 1,
        'Correcto: el defecto en la bola impacta ambas pistas en cada revolución de la bola → 2 impactos por giro.', '#cvSpec'),
      S.quiz('¿Y las bandas a ±FTF?', ['La bola viaja con la jaula: el defecto entra y sale de la zona de carga a la velocidad de la jaula', 'Vienen de la red eléctrica', 'Son armónicos de 1X'], 0,
        'Exacto. Por eso el defecto "aparece y desaparece": cuando la bola dañada pasa por la zona sin carga, los impactos casi desaparecen.', '#cvSpec'),
      S.wave('acc', '👉 Cambia la forma de onda a <b>Aceleración</b>: verás grupos de impactos que crecen y desaparecen (modulación a FTF, más lenta que una vuelta).'),
    ],
    summary: {
      espectro: 'Picos en <b>BSF y 2×BSF</b> con <b>bandas ±FTF</b>.',
      fase: 'No aplica.',
      tiempo: 'Impactos intermitentes, modulados a FTF.',
      orbita: 'Poco informativa.',
      causa3d: 'Con <b>Vista interna</b> verás una <b>bola roja</b> viajando con la jaula del rodamiento 4.',
    },
  },

  // ================================================================ 11
  {
    id: 'ftf', title: 'Caso 11 · "Pico por debajo de 1X"', fault: 'ftf', setup: { ftf: 0.85 }, defBrg: 3,
    symptom: 'Un nuevo analista encontró un pico extraño por debajo de la velocidad de giro en la bomba.',
    steps: [
      S.go(3, 1, 'Mide <b>4V</b>.'),
      S.fmax(100, '👉 Cambia el rango del espectro a <b>0–100 Hz</b> para ver la zona subsíncrona.'),
      S.info((a) => `Hay un pico <b>subsíncrono</b> (por debajo de 1X) en ≈ ${tv(f2(a.bf().FTF / a.f1()) + 'X')} (${f2(a.bf().FTF)} Hz) y armónicos.`, '#cvSpec'),
      S.mark('mkB', '👉 Activa los marcadores <b>Rodam.</b> y compara con <b>FTF</b>.'),
      S.quiz('El rodamiento es de bolas (6205) y el pico coincide con FTF calculada (0.40X). ¿Diagnóstico?', ['Remolino de aceite (oil whirl)', 'Defecto de jaula (FTF)', 'Holgura'], 1,
        'Correcto. El oil whirl (0.42–0.48X) se da en <b>cojinetes de deslizamiento</b>; aquí la máquina tiene rodamientos y el pico coincide con la FTF calculada.', '#cvSpec'),
      S.spec('env', '👉 Mira la <b>Envolvente</b>: FTF y sus armónicos también aparecen.'),
    ],
    summary: {
      espectro: 'Componente <b>subsíncrona en FTF</b> (≈ 0.40X) y armónicos; bandas ±FTF alrededor de 1X.',
      fase: 'No aplica.',
      tiempo: 'Modulación lenta, irregular.',
      orbita: 'Puede mostrar lazos lentos.',
      causa3d: 'Con <b>Vista interna</b> la <b>jaula</b> del rodamiento 4 aparece en rojo. Una falla de jaula evoluciona rápido: cambio urgente.',
    },
  },

  // ================================================================ 12
  {
    id: 'oilWhirl', title: 'Caso 12 · "Vibración subsíncrona en cojinetes de deslizamiento"', fault: 'oilWhirl', setup: { oilWhirl: 0.75 },
    symptom: 'Caso didáctico: imagina que esta máquina tuviera cojinetes de deslizamiento (película de aceite). Tras cambiar el aceite por uno más fluido aparece vibración.',
    steps: [
      S.worst(),
      S.fmax(100, '👉 Cambia el rango del espectro a <b>0–100 Hz</b>.'),
      S.info((a) => `Pico <b>subsíncrono</b> a ${tv('0.44X')} (${f2(0.44 * a.f1())} Hz), mayor que 1X.`, '#cvSpec'),
      S.info('Mira la <b>órbita</b>: el eje da vueltas en el mismo sentido de giro pero a menos de la mitad de velocidad, por eso se forman <b>lazos</b> y los puntos keyphasor <b>no caen en el mismo lugar</b> cada vuelta.', '#cvOrbit'),
      S.rpm((r) => r >= 2400, (a) => `👉 Sube la velocidad por encima de <b>2400 RPM</b>. El pico se mueve a ${tv(f2(0.44 * a.f1()) + ' Hz')}: sigue siendo 0.44X, es <b>proporcional a la velocidad</b>.`, 'Mueve el control de velocidad por encima de 2400 RPM.'),
      S.quiz('¿Qué lo diferencia de un defecto de jaula (FTF ≈ 0.40X)?', ['Nada, son lo mismo', 'El tipo de cojinete (deslizamiento vs rodamiento) y la órbita con lazos/precesión directa; en la práctica 0.42–0.48X', 'La frecuencia de red'], 1,
        'Correcto. Siempre interpreta el espectro junto con el tipo de máquina y cojinete.', '#cvOrbit'),
    ],
    summary: {
      espectro: 'Subsíncrona a <b>0.42–0.48X</b>; si coincide con la 1ª crítica se "bloquea" (oil whip).',
      fase: 'Precesión directa; keyphasor no estacionario.',
      tiempo: 'Pulsaciones (batido entre 1X y 0.44X).',
      orbita: '<b>Lazos internos</b>.',
      causa3d: 'Solución: revisar holgura, viscosidad y temperatura del aceite; cojinetes de lóbulos o zapatas basculantes.',
    },
  },

  // ================================================================ 13
  {
    id: 'electrical', title: 'Caso 13 · "El motor zumba"', fault: 'electrical', setup: { electrical: 0.8 },
    symptom: 'El motor tiene un zumbido fuerte. El electricista dice que la corriente está balanceada, pero la vibración en el motor es alta.',
    steps: [
      S.worst(),
      S.fmax(200, '👉 Cambia el rango a <b>0–200 Hz</b>.'),
      S.mark('mkE', '👉 Activa el marcador <b>2×LF</b>.'),
      S.info((a) => `Pico dominante en <b>2×LF = ${2 * a.state.lineHz} Hz</b> (${tv(f2(a.ampF(a.state.sel.b, a.state.sel.d, 2 * a.state.lineHz)) + ' mm/s')}). ¡Cuidado! 4X = ${f2(4 * a.f1())} Hz está muy cerca: con poca resolución se confunden.<br><br>
        Pasa el ratón sobre el pico: está en ${2 * a.state.lineHz} Hz exactos, no en 4X.`, '#cvSpec'),
      S.quiz('¿Cuál es la <b>prueba definitiva</b> para separar una vibración eléctrica de una mecánica?', ['Subir la velocidad', 'Desenergizar el motor y ver si la componente desaparece instantáneamente', 'Medir en axial'], 1,
        'Correcto. Las fuerzas magnéticas desaparecen en el instante en que se corta la energía; las mecánicas decaen lentamente con la velocidad.', '#cvSpec'),
      { text: '👉 Desmarca <b>Motor energizado</b>.', target: '#power', check: (a) => !a.state.power },
      S.info((a) => `Sin energía, 2×LF = ${tv(f2(a.ampF(a.state.sel.b, a.state.sel.d, 2 * a.state.lineHz)) + ' mm/s')} y el global baja a ${tv(f2(a.overall(a.state.sel.b, a.state.sel.d)) + ' mm/s')}. Problema <b>eléctrico</b> confirmado.`, '#overallBox'),
      { text: '👉 Vuelve a <b>energizar el motor</b>.', target: '#power', check: (a) => a.state.power },
      S.info((a) => `Hay otra firma eléctrica: <b>bandas laterales alrededor de 1X</b> separadas a la frecuencia de paso de polos Fp = ${tv(f2(a.Fp()) + ' Hz')} (deslizamiento × nº de polos). Pasa el ratón cerca de 1X con el rango 0–100 Hz para encontrarlas (indican excentricidad del rotor o barras rotas).`, '#cvSpec'),
    ],
    summary: {
      espectro: '<b>2×LF</b> (100/120 Hz) en el motor; 1X con <b>bandas a Fp</b>.',
      fase: '—',
      tiempo: 'Periódica a 2×LF; puede presentar "pulsaciones" (batido con 4X).',
      orbita: 'Poco relevante.',
      causa3d: 'La <b>caja de conexiones</b> se ilumina en naranja. Prueba clave: desenergizar.',
    },
  },

  // ================================================================ 14
  {
    id: 'cavitation', title: 'Caso 14 · "Suena como si bombeara grava"', fault: 'cavitation', setup: { cavitation: 0.8 },
    symptom: 'Bajó el nivel del tanque de succión. La bomba hace un ruido como de grava y la presión de descarga fluctúa.',
    steps: [
      S.worst(),
      S.fmax(1250, '👉 Abre el rango del espectro completo: <b>0–1250 Hz</b>.'),
      S.info('Observa que el <b>piso del espectro</b> se eleva en una banda ancha (≈ 150–1100 Hz) en lugar de mostrar picos discretos: es energía <b>aleatoria</b>.', '#cvSpec'),
      S.log('👉 Activa la escala <b>Log</b>: la "loma" de banda ancha se ve claramente.'),
      S.xunit('ord', '👉 Cambia el eje X a <b>Órdenes</b> y localiza el paso de álabes 6X.'),
      S.info((a) => `El <b>paso de álabes 6X</b> aumentó: ${tv(f2(a.amp(3, a.state.sel.d, 6)) + ' mm/s')} (en la máquina sana era ≈ 0.3). El flujo inestable intensifica los pulsos de presión.`, '#cvSpec'),
      S.wave('acc', '👉 Cambia la forma de onda a <b>Aceleración</b>.'),
      S.info('La forma de onda es <b>aleatoria</b>: no se repite de una vuelta a otra, sin un patrón periódico claro (a diferencia de los impactos periódicos de un rodamiento).', '#cvWave'),
      S.quiz('¿Qué distingue la cavitación de un defecto de rodamiento?', ['La cavitación produce picos discretos en BPFO', 'La cavitación es ruido de banda ancha aleatorio, sin frecuencias de defecto definidas', 'No hay diferencia'], 1,
        'Correcto. Y además depende del <b>proceso</b>: cambia con el caudal, la presión de succión o el nivel del tanque.', '#cvSpec'),
    ],
    summary: {
      espectro: '<b>Banda ancha</b> aleatoria en alta frecuencia; aumento de <b>paso de álabes</b>.',
      fase: 'Inestable.',
      tiempo: 'Aleatoria, no periódica.',
      orbita: 'Errática.',
      causa3d: 'Verás <b>burbujas</b> en la succión y la voluta. Solución: verificar NPSH disponible vs requerido, filtros y nivel del tanque.',
    },
  },
];

// =====================================================================
//  Motor del tutorial
// =====================================================================
export class Tutorial {
  constructor(app) {
    this.app = app;
    this.done = JSON.parse(localStorage.getItem('vibrolab_done') || '{}');
    this.lesson = null; this.idx = 0; this.passed = false;
    this.buildDOM();
    setInterval(() => this.tick(), 400);
  }

  buildDOM() {
    // tarjeta flotante
    const card = (this.card = document.createElement('div'));
    card.id = 'guide'; card.className = 'hidden';
    card.innerHTML = `
      <div class="gh"><span class="gtitle"></span>
        <span class="gbtns"><button class="gmin" title="Minimizar">–</button><button class="gmenu" title="Menú de casos">☰</button><button class="gclose" title="Salir del modo guiado">✕</button></span></div>
      <div class="gbody">
        <div class="gprog"><div></div></div>
        <div class="gstep"></div>
        <div class="gtext"></div>
        <div class="gquiz"></div>
        <div class="gfeed"></div>
        <div class="gnav"><button class="btn gprev">◀ Anterior</button><button class="btn ghint ghost">💡 Pista</button><button class="btn gnext">Siguiente ▶</button></div>
      </div>`;
    document.getElementById('viewport').appendChild(card);
    card.querySelector('.gprev').onclick = () => this.go(this.idx - 1);
    card.querySelector('.gnext').onclick = () => this.next();
    card.querySelector('.ghint').onclick = () => this.showHint();
    card.querySelector('.gmenu').onclick = () => this.openMenu();
    card.querySelector('.gclose').onclick = () => this.exit();
    card.querySelector('.gmin').onclick = () => card.classList.toggle('min');
    // arrastrar
    const gh = card.querySelector('.gh');
    gh.addEventListener('pointerdown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      const r = card.getBoundingClientRect(), pr = card.parentElement.getBoundingClientRect();
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (ev) => { card.style.left = `${ev.clientX - pr.left - ox}px`; card.style.top = `${ev.clientY - pr.top - oy}px`; };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });

    // menú
    const menu = (this.menu = document.createElement('div'));
    menu.id = 'guideMenu'; menu.className = 'hidden';
    document.body.appendChild(menu);
  }

  openMenu() {
    const items = LESSONS.map((L, i) => {
      const done = this.done[L.id];
      const sub = L.fault ? (done ? `Falla: <b>${this.app.faultName(L.fault)}</b>` : 'Falla: <i>por descubrir…</i>') : 'Conceptos básicos';
      return `<div class="gcase ${done ? 'done' : ''}" data-i="${i}"><div class="gnum">${done ? '✔' : i}</div>
        <div><div class="gct">${L.title}</div><div class="gcs">${sub}</div></div></div>`;
    }).join('');
    this.menu.innerHTML = `<div class="gm-box"><div class="gm-h"><b>📘 Modo guiado · casos de estudio</b><button class="btn sm gm-x">✕</button></div>
      <p class="hint">Cada caso empieza con un <b>síntoma</b> reportado en planta. Sigue los pasos, interactúa con la máquina y descubre la falla. Al final verás un resumen de su firma en <b>espectro, fase y forma de onda</b>.
      Recomendación: empieza por el recorrido básico.</p>
      <div class="gm-list">${items}</div>
      <div class="gm-f"><span class="hint">${Object.keys(this.done).length} / ${LESSONS.length} completados</span><button class="btn sm gm-reset">Reiniciar progreso</button></div></div>`;
    this.menu.classList.remove('hidden');
    this.menu.querySelectorAll('.gcase').forEach((el) => (el.onclick = () => { this.menu.classList.add('hidden'); this.start(+el.dataset.i); }));
    this.menu.querySelector('.gm-x').onclick = () => { this.menu.classList.add('hidden'); if (!this.lesson) this.app.setGuided(false); };
    this.menu.querySelector('.gm-reset').onclick = () => { this.done = {}; localStorage.removeItem('vibrolab_done'); this.openMenu(); };
    this.menu.onclick = (e) => { if (e.target === this.menu) this.menu.querySelector('.gm-x').click(); };
  }

  start(i) {
    const L = (this.lesson = LESSONS[i]); this.li = i;
    this.app.setGuided(true);
    this.app.loadScenario({ faults: L.setup, rpm: L.rpm || 1780, defBrg: L.defBrg ?? 3 });
    this.app.resetViews();
    this.app.setCues(false);
    this.card.classList.remove('hidden', 'min');
    // paso 0 = presentación del síntoma, último = conclusión
    this.steps = [
      { intro: true, text: `<div class="gsym">🏭 <b>Síntoma reportado</b><br>${L.symptom}</div>` + (L.fault ? '<p>Tu misión: usar las herramientas de análisis para descubrir <b>qué falla tiene la máquina</b>. Sigue los pasos; muchos avanzan solos cuando haces la acción indicada.</p>' : '') },
      ...L.steps,
    ];
    if (L.fault) this.steps.push({ conclusion: true });
    this.go(0);
  }

  go(i) {
    if (!this.lesson) return;
    this.idx = Math.max(0, Math.min(this.steps.length - 1, i));
    const st = this.steps[this.idx];
    this.passed = !st.check && !st.quiz;
    this.answered = false;
    const c = this.card;
    c.querySelector('.gtitle').textContent = this.lesson.title;
    c.querySelector('.gprog div').style.width = `${((this.idx + 1) / this.steps.length) * 100}%`;
    c.querySelector('.gstep').textContent = `Paso ${this.idx + 1} de ${this.steps.length}`;
    c.querySelector('.gfeed').innerHTML = ''; c.querySelector('.gfeed').className = 'gfeed';
    c.querySelector('.gquiz').innerHTML = '';
    c.querySelector('.ghint').classList.toggle('hidden', !st.hint);
    c.querySelector('.gprev').disabled = this.idx === 0;
    if (st.conclusion) this.renderConclusion();
    else {
      this.renderText();
      if (st.quiz) this.renderQuiz(st.quiz);
    }
    this.updateNext();
    this.highlight();
    c.querySelector('.gbody').scrollTop = 0;
  }

  renderText() {
    const st = this.steps[this.idx];
    const t = typeof st.text === 'function' ? st.text(this.app) : st.text;
    const el = this.card.querySelector('.gtext');
    if (el.innerHTML !== t) el.innerHTML = t;
  }

  renderQuiz(q) {
    const box = this.card.querySelector('.gquiz');
    box.innerHTML = q.options.map((o, i) => `<button class="gopt" data-i="${i}">${String.fromCharCode(65 + i)}) ${o}</button>`).join('');
    box.querySelectorAll('.gopt').forEach((b) => (b.onclick = () => {
      if (this.answered) return;
      const i = +b.dataset.i, fb = this.card.querySelector('.gfeed');
      if (i === q.correct) {
        b.classList.add('ok'); this.answered = true; this.passed = true;
        fb.className = 'gfeed ok'; fb.innerHTML = '✔ ' + q.explain;
        box.querySelectorAll('.gopt').forEach((x) => (x.disabled = true));
      } else {
        b.classList.add('bad'); b.disabled = true;
        fb.className = 'gfeed bad'; fb.innerHTML = '✘ No es correcto. Vuelve a observar los gráficos e inténtalo de nuevo.';
      }
      this.updateNext();
    }));
  }

  renderConclusion() {
    const L = this.lesson, s = L.summary;
    this.app.setCues(true);
    this.app.showInfo(L.fault);
    this.done[L.id] = true; localStorage.setItem('vibrolab_done', JSON.stringify(this.done));
    this.card.querySelector('.gtext').innerHTML = `
      <div class="greveal">🔎 Diagnóstico: <b>${this.app.faultName(L.fault)}</b></div>
      <table class="gsum">
        <tr><th>📊 Espectro</th><td>${s.espectro}</td></tr>
        <tr><th>🧭 Fase</th><td>${s.fase}</td></tr>
        <tr><th>〰 Forma de onda</th><td>${s.tiempo}</td></tr>
        <tr><th>◯ Órbita</th><td>${s.orbita}</td></tr>
        <tr><th>🧊 En 3D</th><td>${s.causa3d}</td></tr>
      </table>
      <p class="hint">La teoría completa de esta falla está en el panel "Teoría y diagnóstico" (derecha). Activa la <b>Vista interna (rayos X)</b> para ver la causa.</p>`;
    const nextL = LESSONS[this.li + 1];
    this.card.querySelector('.gquiz').innerHTML = nextL
      ? `<button class="btn gnextcase">Siguiente caso: ${nextL.title} ▶</button>` : '<p>🎓 ¡Has completado todos los casos!</p>';
    const nb = this.card.querySelector('.gnextcase');
    if (nb) nb.onclick = () => this.start(this.li + 1);
  }

  next() {
    if (!this.passed) return;
    if (this.idx < this.steps.length - 1) this.go(this.idx + 1);
    else this.openMenu();
  }

  updateNext() {
    const b = this.card.querySelector('.gnext'), st = this.steps[this.idx];
    b.disabled = !this.passed;
    b.textContent = this.idx === this.steps.length - 1 ? 'Menú de casos ☰' : 'Siguiente ▶';
    b.classList.toggle('waiting', !this.passed);
    if (!this.passed && st.check) b.textContent = 'Realiza la acción…';
  }

  showHint() {
    const st = this.steps[this.idx];
    if (!st.hint) return;
    const fb = this.card.querySelector('.gfeed');
    fb.className = 'gfeed hint'; fb.innerHTML = '💡 ' + st.hint(this.app);
  }

  // targets: selector CSS | pt:bd | brg:b
  targets() {
    const st = this.steps[this.idx]; if (!st || !st.target) return [];
    const t = st.target;
    if (t.startsWith('pt:')) {
      const b = +t[3], d = +t[4];
      return [document.querySelector(`#pointGrid button[data-b="${b}"][data-d="${d}"]`),
        document.querySelector(`#phaseTable td[data-b="${b}"][data-d="${d}"]`), this.app.labelEl(b)];
    }
    if (t.startsWith('brg:')) return [this.app.labelEl(+t.slice(4))];
    const el = document.querySelector(t);
    if (!el) return [];
    if (el.tagName === 'CANVAS') return [el.parentElement];
    if (el.type === 'checkbox') return [el.parentElement];
    return [el];
  }

  highlight() {
    document.querySelectorAll('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
    if (this.passed && this.steps[this.idx].check) return;
    for (const el of this.targets()) if (el) el.classList.add('tut-hl');
  }

  tick() {
    if (!this.lesson || this.card.classList.contains('hidden')) return;
    const st = this.steps[this.idx];
    if (!st.conclusion) this.renderText();
    if (st.check && !this.passed && st.check(this.app)) {
      this.passed = true;
      const fb = this.card.querySelector('.gfeed');
      fb.className = 'gfeed ok'; fb.innerHTML = '✔ ¡Bien hecho!';
      this.updateNext();
      const at = this.idx;
      setTimeout(() => { if (this.idx === at && this.lesson) this.go(this.idx + 1); }, 1100);
    }
    this.highlight();
  }

  exit() {
    this.lesson = null;
    this.card.classList.add('hidden');
    document.querySelectorAll('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
    this.app.setCues(true);
    this.app.setGuided(false);
    this.app.loadScenario({ faults: {}, rpm: 1780, defBrg: 3 });
  }
}
