// Lecciones guiadas: de la señal al espectro
import { Steps as S } from '../../core/guide.js';

const tv = (v) => `<span class="tv">${v}</span>`;
const f2 = (v) => v.toFixed(2);

export const LESSONS = [
  {
    id: 'domains', title: '1 · Tiempo y frecuencia: dos vistas de la misma señal', preset: 'basic',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Entender qué es un espectro: la misma vibración vista "de lado".</div>
      <p>El sensor solo ve la <b>suma</b> (línea amarilla del plano frontal). Pero esa suma está formada por varias senoides de distinta frecuencia, ordenadas a lo largo del eje de <b>frecuencia</b>.</p>`,
    steps: [
      S.when((a) => a.view === 'time', '👉 Pulsa <b>⟷ Vista tiempo</b> (abajo a la derecha de la escena 3D): verás la señal como la ve un osciloscopio.', '.viewBtns [data-v="time"]'),
      S.info('Desde el frente, todas las senoides se superponen y la suma (amarilla) parece compleja: es la <b>forma de onda</b>. Es difícil saber qué frecuencias contiene.', '#viewport'),
      S.when((a) => a.view === 'freq', '👉 Ahora pulsa <b>⟂ Vista frecuencia</b>: miramos el mismo cubo desde el costado.', '.viewBtns [data-v="freq"]'),
      S.info((a) => `Desde el costado cada senoide se ve como una <b>barra</b>: su posición indica la frecuencia y su altura, la amplitud. ¡Eso es un <b>espectro</b>! Compáralo con el gráfico de espectro inferior: picos en ${a.onComps().map((c) => tv(c.f + ' Hz')).join(', ')}.`, '#cvSpec'),
      S.when((a) => a.view === 'iso', '👉 Vuelve a la <b>◇ Vista 3D</b> y gira la cámara para ver ambas vistas a la vez.', '.viewBtns [data-v="iso"]'),
      S.when((a) => a.comps[1].a >= 1.2, '👉 Edita la <b>amplitud de la componente 2</b> (tabla de la izquierda) a 1.2 o más. Observa cómo cambia la forma de onda y cómo crece solo una barra del espectro.', '#comps tr:nth-child(3)'),
      S.quiz('¿Por qué los analistas prefieren el espectro a la forma de onda para el diagnóstico?',
        ['Porque es más bonito', 'Porque separa la vibración en frecuencias, y cada falla excita frecuencias características', 'Porque elimina el ruido'], 1,
        'Exacto. Cada mecanismo de falla tiene su "firma" de frecuencias (1X, 2X, BPFO…). La forma de onda sigue siendo útil para impactos y modulaciones.'),
    ],
    conclusion: { title: '✅ Dos vistas', rows: [['Forma de onda', 'Amplitud vs tiempo: lo que mide el sensor'], ['Espectro', 'Amplitud vs frecuencia: la señal descompuesta (FFT)'], ['Clave', 'Son la misma información vista desde dos ejes distintos']] },
  },
  {
    id: 'fourier', title: '2 · Descomposición de Fourier (animación)', preset: 'basic', decomp: true,
    introEnter: (a) => a.stage('signal'),
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver, paso a paso, cómo una vibración compleja se <b>descompone</b> en senoides (dominio de la frecuencia) y cómo esas senoides se <b>recomponen</b> en la señal original (dominio del tiempo).</div>
      <p>En la escena ves de frente la <b>forma de onda</b> que mide el sensor (amarilla), como en un osciloscopio. Parece complicada: ¿qué frecuencias contiene? Avanza con <b>Siguiente</b> a tu ritmo.</p>`,
    steps: [
      { enter: (a) => a.stage('overlay'), target: '#viewport', text: (a) => `La señal amarilla es en realidad la <b>suma punto a punto</b> de ${tv(a.decompN() + ' senoides')} superpuestas (las líneas de colores que acaban de aparecer sobre ella). Cada una tiene su propia <b>frecuencia</b>, <b>amplitud</b> y <b>fase</b>.<br><br>Mira cómo, en cada instante, las alturas de las tres líneas de color sumadas dan la altura de la amarilla.` },
      ...[0, 1, 2].map((k) => ({
        enter: (a) => a.stage('extract', k + 1), target: '#viewport',
        text: (a) => { const c = a.decompComp(k); if (!c) return 'No hay más componentes.'; const left = a.decompN() - k - 1;
          return `<b>Separamos la ${['primera', 'segunda', 'tercera'][k]} senoide</b>: ${tv(c.f + ' Hz')}, amplitud ${tv(c.a.toFixed(2))}. Viaja por el eje de <b>frecuencia</b> hasta su posición y deja una <b>barra</b> con su amplitud.<br><br>
            La línea amarilla ahora muestra lo que <b>queda</b> de la señal (la original sigue en gris como referencia). ${left > 0 ? `Quedan ${tv(left)} componente(s) dentro.` : '¡Ya no queda nada: la amarilla es una línea plana!'}`; },
      })),
      { enter: (a) => a.stage('spectrum'), target: '#viewport', text: `Giramos la cámara para mirar desde el costado: cada senoide se ve ahora como una <b>barra</b> en su frecuencia, con altura igual a su amplitud. Esto es el <b>espectro</b>: la misma vibración en el <b>dominio de la frecuencia</b>. Es lo que calcula la <b>FFT</b> del analizador (compáralo con el gráfico de espectro de abajo).` },
      { enter: (a) => a.stage('recompose'), target: '#viewport', text: `Ahora el camino inverso, la <b>recomposición</b>: las senoides vuelven una a una al plano del tiempo y la línea amarilla se va <b>reconstruyendo</b> al sumarlas. Las barras del espectro se vacían a medida que cada componente regresa.` },
      { enter: (a) => a.stage('time'), target: '#viewport', text: `Volvemos a la vista de tiempo: la señal reconstruida (amarilla) coincide exactamente con la original (gris). No se perdió información: <b>tiempo y frecuencia son dos representaciones de la misma vibración</b>. Pasar del espectro a la señal es la <b>transformada inversa</b>.<br><br>Puedes usar <b>◀ Anterior</b> para repetir cualquier etapa.` },
      S.quiz('Según la animación, ¿qué muestra el espectro?', ['Una foto de la señal en un instante', 'Las senoides (frecuencia y amplitud) que, sumadas, forman la señal en el tiempo', 'Solo el ruido de la medición'], 1,
        'Correcto. Fourier demostró que una señal periódica es una suma de senoides. El espectro dice cuáles son y cuánto pesa cada una; por eso cada falla de máquina (1X, 2X, BPFO…) aparece como una línea en su frecuencia característica.'),
    ],
    conclusionEnter: (a) => a.stage('time'),
    conclusion: { title: '✅ Descomposición y recomposición', rows: [['Descomponer', 'Señal en el tiempo → suma de senoides → espectro (FFT)'], ['Recomponer', 'Sumar las senoides → señal original (FFT inversa)'], ['Clave', 'Tiempo y frecuencia contienen la misma información'], ['Repetir', 'Botón 🎬 Descomposición de Fourier en la escena']] },
  },
  {
    id: 'resolution', title: '3 · Resolución: ¿son uno o dos picos?', preset: 'lf2',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Un motor de 4 polos gira a 1780 RPM: su 4X = 118.67 Hz está muy cerca de 2×LF = 120 Hz (falla eléctrica). ¿Puede el analizador separarlos?</div>`,
    steps: [
      S.info((a) => `Con ${tv(a.an.lines + ' líneas')} y F<sub>max</sub> = ${a.an.fmax} Hz, la resolución es Δf = ${tv(f2(a.par().df) + ' Hz')}. Mira el espectro cerca de 120 Hz (puedes pasar el ratón por encima).`, '#cvSpec'),
      S.quiz('¿Cuántos picos distingues entre 115 y 125 Hz?', ['Uno solo', 'Dos picos claramente separados'], 0,
        'Correcto: con Δf ≈ 1 Hz, dos frecuencias separadas 1.33 Hz caen casi en la misma línea y se ven como un solo pico "gordo". Podrías diagnosticar mal la falla.'),
      S.when((a) => a.an.lines >= 1600, (a) => `👉 Aumenta las <b>líneas de resolución</b> a 1600 o más. Ahora Δf = ${tv(f2(a.par().df) + ' Hz')}.`, '#lines'),
      S.info((a) => `¡Ahora aparecen dos picos! Pero mira <b>Tiempo por bloque</b>: ${tv(f2(a.par().T) + ' s')} (antes ~${f2(400 / a.an.fmax)} s). La resolución se paga con tiempo: <b>Δf = 1/T</b>.`, '#tT'),
      S.when((a) => a.an.fmax === 100, (a) => `👉 Otra forma de mejorar Δf: <b>reducir F<sub>max</sub></b>. Cambia F<sub>max</sub> a 100 Hz… ¿qué pasa con los picos de 118–120 Hz? Δf = ${tv(f2(a.par().df) + ' Hz')}.`, '#fmax'),
      S.info('Δf mejoró, ¡pero los picos desaparecieron! Quedaron <b>fuera del rango</b> (&gt; 100 Hz). Reducir F<sub>max</sub> solo sirve si la zona de interés queda dentro. Vuelve a F<sub>max</sub> = 200 Hz cuando quieras.', '#cvSpec'),
      S.quiz('Para separar dos componentes a 1.33 Hz de distancia necesitas, como mínimo:', ['Δf ≈ 1.33 Hz', 'Δf varias veces menor que 1.33 Hz (≈ 0.3–0.5 Hz)', 'Más promedios'], 1,
        'Correcto. Con ventana Hanning cada pico ocupa unas 3–4 líneas; para separarlos hace falta que la distancia sea al menos 3–4 veces Δf.'),
    ],
    conclusion: { title: '✅ Resolución', rows: [['Δf', 'F<sub>max</sub> / líneas = 1 / T'], ['Más resolución', 'Más líneas o menor F<sub>max</sub>'], ['Costo', 'Más tiempo de adquisición (la máquina debe estar estable)'], ['Práctica', '2×LF vs 4X, bandas laterales de polos, batidos: requieren alta resolución']] },
  },
  {
    id: 'leakage', title: '4 · Fuga espectral y ventanas', preset: 'leak',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Entender por qué un mismo pico puede leerse con amplitud distinta según la ventana.</div>
      <p>La componente es de <b>101.25 Hz</b> y amplitud <b>1.00 mm/s pico</b>. No coincide exactamente con ninguna línea del analizador.</p>`,
    steps: [
      S.when((a) => a.an.win === 'rect', '👉 Selecciona la ventana <b>Rectangular</b> (sin ventana).', '#win'),
      S.info((a) => `Lectura del pico: ${tv(f2(a.peakRead()) + ' mm/s')} frente a 1.00 real. Y la "falda" del pico se extiende por todo el espectro: es la <b>fuga espectral</b>. Ocurre porque el bloque no contiene un número entero de ciclos y la FFT "ve" un salto en los bordes.`, '#cvSpec'),
      S.when((a) => a.an.win === 'hann', '👉 Cambia a ventana <b>Hanning</b>.', '#win'),
      S.info((a) => `Con Hanning la fuga se concentra cerca del pico (mira la forma de onda: la ventana lleva la señal suavemente a cero en los bordes). Lectura: ${tv(f2(a.peakRead()) + ' mm/s')}. Mejor, pero todavía puede tener hasta ~15 % de error (−1.4 dB).`, '#cvWave'),
      S.when((a) => a.an.win === 'flattop', '👉 Prueba la ventana <b>Flat-top</b>.', '#win'),
      S.info((a) => `Lectura: ${tv(f2(a.peakRead()) + ' mm/s')} → error ${tv(Math.abs((a.peakRead() - 1) * 100).toFixed(1) + ' %')}. La flat-top mide la amplitud con precisión, a cambio de picos más anchos (peor separación de frecuencias cercanas).`, '#peakTable'),
      S.quiz('¿Qué ventana usarías para una ruta de mantenimiento con tendencia de amplitudes?', ['Rectangular', 'Hanning (uso general) o flat-top si la precisión de amplitud es crítica', 'Ninguna: no importa'], 1,
        'Correcto. Hanning es el estándar de la industria para vibración de máquinas; flat-top para calibración y amplitudes exactas; rectangular solo para transitorios (impactos) que caben completos en el bloque.'),
    ],
    conclusion: { title: '✅ Ventanas', rows: [['Rectangular', 'Fuga máxima; solo para transitorios completos'], ['Hanning', 'Uso general en máquinas; error de amplitud ≤ 15 %'], ['Flat-top', 'Amplitud exacta (±1 %); picos anchos']] },
  },
  {
    id: 'aliasing', title: '5 · Aliasing: frecuencias fantasma', preset: 'alias',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver qué pasa si la señal contiene frecuencias mayores que la mitad de la frecuencia de muestreo.</div>
      <p>La señal tiene una componente de <b>30 Hz</b> y otra de <b>230 Hz</b>. El analizador está en F<sub>max</sub> = 100 Hz (F<sub>s</sub> = 256 Hz, Nyquist = 128 Hz).</p>`,
    steps: [
      S.info('Con el <b>filtro anti-aliasing activo</b> el espectro muestra solo 30 Hz: la componente de 230 Hz queda fuera del rango y el filtro la elimina antes de muestrear. Correcto.', '#cvSpec'),
      S.when((a) => !a.an.aa, '👉 Desactiva el <b>Filtro anti-aliasing</b>.', '#aa'),
      S.info((a) => `¡Aparece un pico en ${tv(f2(a.alias(230)) + ' Hz')} que <b>no existe</b>! Es el alias de 230 Hz: |230 − 256| = 26 Hz. Mira la forma de onda: los <b>puntos de muestreo</b> (pocos por ciclo de la señal real gris) dibujan una onda lenta falsa.`, '#cvWave'),
      S.quiz('Un pico aparece en 26 Hz y no corresponde a nada en la máquina. ¿Cómo comprobarías si es un alias?',
        ['Cambiando F<sub>max</sub>: un alias cambia de frecuencia, un pico real no', 'Aumentando los promedios', 'Cambiando de ventana'], 0,
        'Exacto: al cambiar la frecuencia de muestreo, la frecuencia del alias se desplaza. Pruébalo: cambia F<sub>max</sub> y observa el pico fantasma.'),
      S.when((a) => a.an.fmax >= 200 && !a.an.aa, (a) => `👉 Cambia F<sub>max</sub> a <b>200 Hz o más</b> (F<sub>s</sub> = ${a.par().Fs.toFixed(0)} Hz). Ahora 230 Hz cae por debajo de Nyquist y aparece en su <b>frecuencia real</b>: ${tv(f2(a.alias(230)) + ' Hz')}. El fantasma de 26 Hz desapareció.`, '#fmax'),
      S.when((a) => a.an.aa, '👉 Vuelve a activar el <b>filtro anti-aliasing</b>. Todos los analizadores de vibración lo tienen; por eso F<sub>s</sub> = 2.56·F<sub>max</sub> (y no 2·F<sub>max</sub>): deja margen para que el filtro atenúe antes de Nyquist.', '#aa'),
    ],
    conclusion: { title: '✅ Aliasing', rows: [['Nyquist', 'Solo se representan bien frecuencias &lt; F<sub>s</sub>/2'], ['Alias', 'Una f &gt; F<sub>s</sub>/2 aparece en |f − k·F<sub>s</sub>|'], ['Protección', 'Filtro anti-aliasing + F<sub>s</sub> = 2.56·F<sub>max</sub>']] },
  },
  {
    id: 'units', title: '6 · Unidades, ruido y promedios', preset: 'noise',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Leer bien la amplitud (pico, pico-pico, RMS) y limpiar el espectro de ruido.</div>
      <p>La señal: una senoide de <b>1.00 mm/s pico</b> a 50 Hz más bastante ruido aleatorio.</p>`,
    steps: [
      S.info((a) => `El piso de ruido es alto y "baila" de una adquisición a otra. Lectura del pico de 50 Hz: ${tv(f2(a.peakRead()) + ' mm/s ' + a.unitName())}.`, '#cvSpec'),
      S.when((a) => a.an.avg >= 8, '👉 Sube los <b>promedios</b> a 8 o más.', '#avg'),
      S.info((a) => `El piso de ruido se vuelve <b>suave y estable</b> y el pico se distingue mejor. Los promedios no eliminan el ruido (es aleatorio), pero reducen su variación. Costo: tiempo total ${tv(f2(a.par().T * a.an.avg) + ' s')}.`, '#tTT'),
      S.when((a) => a.an.units === 'rms', '👉 Cambia las unidades a <b>RMS</b>.', '#units'),
      S.info((a) => `Lectura: ${tv(f2(a.peakRead()) + ' mm/s RMS')}. Para una senoide: <b>RMS = pico × 0.707</b> y <b>pico-pico = 2 × pico</b>. La norma ISO usa velocidad <b>RMS</b>; los desplazamientos (sondas) suelen darse en <b>pico-pico</b>.`, '#peakTable'),
      S.quiz('Un informe dice "4.5 mm/s" y otro "6.4 mm/s" para la misma senoide. ¿Qué puede estar pasando?',
        ['Uno de los sensores está dañado', 'Uno reporta RMS y otro pico (4.5 / 0.707 ≈ 6.4)', 'Diferente resolución'], 1,
        'Correcto. Siempre verifica las unidades (pk, pp o RMS) antes de comparar mediciones o aplicar una norma.'),
    ],
    conclusion: { title: '✅ Unidades y promedios', rows: [['RMS', 'pico × 0.707 (senoide); base de ISO 10816/20816'], ['Pico-pico', '2 × pico; típico en desplazamiento'], ['Promedios', 'Estabilizan el piso de ruido; más tiempo de medición']] },
  },
];
