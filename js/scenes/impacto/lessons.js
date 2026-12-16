// Lecciones: prueba de impacto
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;

export const LESSONS = [
  {
    id: 'tips', title: '1 · El martillo y su punta', setup: { tip: 'steel', pt: 'A', resp: 'A' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Elegir la punta adecuada para excitar el rango de frecuencias de interés.</div>
      <p>Este pedestal soporta una bomba a <b>1780 RPM (29.7 Hz)</b>. Sospechamos de una resonancia. Con la máquina detenida haremos una prueba de impacto.</p>`,
    steps: [
      S.when((a) => a.st.hits >= 1, '👉 Pulsa <b>🔨 Golpear</b> (o haz clic en el punto amarillo <b>A</b> de la escena). La punta es de <b>acero</b>.', '#btnHit'),
      S.info('Mira la <b>fuerza</b>: un pulso muy corto (0.4 ms). Un pulso corto reparte su energía en un rango de frecuencias muy ancho (hasta kHz), pero deja <b>poca energía en bajas frecuencias</b>, donde está nuestra resonancia sospechosa.', '#cvF'),
      S.when((a) => a.st.tip === 'rubber' && a.avg() >= 1, '👉 Cambia a la punta de <b>goma</b> y golpea de nuevo.', '#tipSeg'),
      S.info('Con goma el pulso dura ~8 ms: concentra la energía por debajo de ~125 Hz. La respuesta a bajas frecuencias es mucho más fuerte y limpia. El acelerómetro "ve" mejor los primeros modos.', '#cvX'),
      S.quiz('Para medir modos entre 10 y 150 Hz en una estructura pesada, ¿qué punta eliges?', ['Acero', 'Goma o plástico blando', 'Da igual'], 1,
        'Correcto. Punta blanda → pulso largo → energía en bajas frecuencias. Para componentes pequeños y modos de kHz (rodamientos, álabes) se usa acero.'),
    ],
    conclusion: { title: '✅ Punta del martillo', rows: [['Blanda (goma)', 'Pulso largo, bajas frecuencias'], ['Dura (acero)', 'Pulso corto, banda ancha y alta frecuencia'], ['Regla', 'El espectro de fuerza no debe caer más de 10–20 dB en el rango de interés']] },
  },
  {
    id: 'frf', title: '2 · FRF, coherencia y frecuencias naturales', setup: { tip: 'plastic', pt: 'A', resp: 'A' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Obtener una FRF confiable promediando golpes y encontrar las frecuencias naturales.</div>`,
    steps: [
      S.when((a) => a.avg() >= 5, (a) => `👉 Da <b>5 golpes</b> en A con la punta de plástico (promedios: ${tv(a.avg())}). Cada golpe se promedia en la FRF.`, '#btnHit'),
      S.info((a) => `Los picos de la FRF son las <b>frecuencias naturales</b>: ${a.peaks().map((p) => tv(p.f.toFixed(1) + ' Hz')).join(', ') || '—'}. En cada una la fase cambia ~180°.`, '#cvFrf'),
      S.info((a) => `La <b>coherencia</b> (verde) indica la calidad: cerca de 1 = la respuesta se explica por la fuerza aplicada. Media actual: ${tv(a.coh().toFixed(2))}. Cae en las antirresonancias (respuesta muy baja) y donde la punta no excita.`, '#cvCoh'),
      S.quiz('La bomba gira a 29.7 Hz. Encontraste un modo cerca de 28 Hz. ¿Qué significa?', ['Nada', 'La máquina opera prácticamente en resonancia: cualquier desbalance se amplificará mucho', 'Que el martillo está mal'], 1,
        'Correcto: está a ~6 % de 1X, dentro de la zona de riesgo (±10–20 %). Es la resonancia que veías en el caso 7 de "Diagnóstico de máquina".'),
      S.when((a) => a.st.dbl && a.avg() >= 3, '👉 Activa <b>Simular doble golpe</b>, pulsa <b>Borrar promedios</b> y da 3 golpes.', '#dbl'),
      S.info('Un rebote del martillo crea <b>muescas</b> periódicas en el espectro de fuerza: la coherencia cae en bandas y la FRF se vuelve ruidosa. Los analizadores rechazan los dobles golpes automáticamente.', '#cvCoh'),
    ],
    conclusion: { title: '✅ FRF', rows: [['Promedios', '3–5 golpes como mínimo'], ['Coherencia', '&gt; 0.9 en los picos de interés'], ['Evitar', 'Dobles golpes, saturación, golpes descentrados'], ['Criterio', 'Ninguna fn a ±10–20 % de 1X, 2X, paso de álabes…']] },
  },
  {
    id: 'modes', title: '3 · Formas modales y puntos de golpe', setup: { tip: 'plastic', pt: 'C', resp: 'A' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver que cada frecuencia natural tiene una "forma" de vibrar, y que el punto de golpe importa.</div>`,
    steps: [
      S.when((a) => a.st.mode === 0, '👉 En <b>Formas modales</b> pulsa <b>Modo 1</b>: flexión del pedestal en X (28 Hz).', '#modeSeg'),
      S.when((a) => a.st.mode === 2, '👉 Ahora <b>Modo 3</b> (2ª flexión, 112 Hz): fíjate que hay un punto de la columna que casi no se mueve, un <b>nodo</b>.', '#modeSeg'),
      S.when((a) => a.st.mode === -1 && a.st.pt === 'C' && a.avg() >= 2, '👉 Vuelve a <b>Respuesta</b> y golpea 2 veces en el punto <b>C</b> (dirección Z) midiendo en X.', '#modeSeg'),
      S.quiz('Golpeando en Z y midiendo en X casi no se ve nada. ¿Por qué?', ['El acelerómetro falla', 'Los modos en Z no se mueven en X: hay que medir en la misma dirección que el modo', 'Falta promediar'], 1,
        'Correcto. Cambia "Respuesta" a Dirección Z y verás el modo de 41 Hz. Mide siempre en las direcciones de los modos que buscas.'),
      S.when((a) => a.st.pt === 'D' && a.avg() >= 2, '👉 Por último, golpea 2 veces en <b>D</b>, cerca de la base (respuesta en X).', '#pt'),
      S.info('Cerca de la base el pedestal casi no se deforma (amplitud modal pequeña): golpear ahí excita poco los modos. Se golpea donde la estructura tiene movimiento, y nunca justo en un nodo.', '#cvFrf'),
    ],
    conclusion: { title: '✅ Formas modales', rows: [['Modo', 'Frecuencia + forma de deformación'], ['Nodos', 'Puntos sin movimiento: no golpear ni medir allí'], ['Dirección', 'Medir en la dirección del modo'], ['Corrección', 'Rigidizar o agregar masa donde el modo se mueve más']] },
  },
];
