// Lecciones: montaje y ubicación del sensor
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const pct = (e) => `${e >= 0 ? '+' : ''}${e.toFixed(0)} %`;
const kHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(1)} kHz` : `${f.toFixed(0)} Hz`);
const HIDDEN = ['magnetFlat', 'magnetCurved', 'hand'][Math.floor(Math.random() * 3)];
const MOUNT_OPTS = ['Perno o adhesivo', 'Imán plano', 'Imán de dos polos', 'Punta de mano'];

export const LESSONS = [
  {
    id: 'mounting', title: '1 · El método de montaje fija el rango de frecuencia', setup: { mount: 'stud', point: 'brgH', fmax: '20000' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver cómo la forma de fijar el acelerómetro cambia lo que mide, sobre todo en alta frecuencia.</div>
      <p>El motor tiene un defecto incipiente en el rodamiento: sus impactos excitan resonancias en ≈ <b>4.5 kHz</b> y ≈ <b>9 kHz</b>. Para detectarlo a tiempo hay que medir bien esa zona.</p>`,
    steps: [
      S.info((a) => `Con el sensor <b>atornillado (perno)</b> la resonancia del montaje está en ${tv(kHz(a.fr()))}: el rango útil llega a ${tv(kHz(a.fr() / 3))}. El espectro medido (azul) coincide con el real (gris) y las dos "jorobas" del rodamiento se ven completas. Mira los errores pequeños en la tabla "Medido vs real".`, '#cmpTable'),
      S.when((a) => a.p.mount === 'magnetFlat', '👉 Cambia el montaje a <b>Imán plano</b>.', '#mountList'),
      S.info((a) => `Con el imán la resonancia baja a ${tv(kHz(a.fr()))}. Mira la curva de respuesta: entre f<sub>r</sub>/3 y f<sub>r</sub> el montaje <b>amplifica</b> (la banda de 4.5 kHz sale ${tv(pct(a.err(1)))}) y por encima de f<sub>r</sub> <b>atenúa</b> (9 kHz: ${tv(pct(a.err(2)))}). En el espectro aparece además un <b>pico falso</b> en la resonancia del montaje.`, '#cvMount'),
      S.when((a) => a.p.mount === 'magnetFlat' && a.p.dirty, '👉 Marca <b>Superficie pintada, oxidada o curva</b>: el imán ya no apoya bien.', '#dirty'),
      S.info((a) => `La resonancia cae a ${tv(kHz(a.fr()))}. Por eso antes de medir con imán se limpia la superficie, o se instala una <b>base plana</b> pegada o atornillada en cada punto de la ruta.`, '#tFr'),
      S.when((a) => a.p.mount === 'magnetCurved', '👉 Prueba el <b>Imán de dos polos</b> (para superficies curvas).', '#mountList'),
      S.info((a) => `f<sub>r</sub> ≈ ${tv(kHz(a.fr()))}: la banda de 4.5 kHz cae ${tv(pct(a.err(1)))} y la de 9 kHz casi desaparece (${tv(pct(a.err(2)))}). El defecto del rodamiento se vuelve <b>invisible</b>, y en su lugar aparece un pico en ${tv(kHz(a.fr()))} que no es de la máquina.`, '#cvSpec'),
      S.when((a) => a.p.mount === 'hand', '👉 Por último, la <b>Punta de mano</b>.', '#mountList'),
      S.when((a) => a.fmax() === 1000, (a) => `Todo lo que está por encima de ≈ 1 kHz se pierde (factor de cresta medido: ${tv(a.meas(4).toFixed(1))}, frente a uno alto en la señal real). 👉 Cambia el rango del espectro a <b>0–1 kHz</b>.`, '#fmax'),
      S.info((a) => `En baja frecuencia la punta de mano sí sirve: la <b>1X</b> sale con ${tv(pct(a.err(0)))} de error. Pero la lectura cambia en cada toma según la presión de la mano (f<sub>r</sub> ahora: ${tv(kHz(a.fr()))}) y el temblor añade ruido por debajo de 10 Hz.`, '#cmpTable'),
      S.quiz('¿Qué montaje usarías para detectar defectos de rodamientos (análisis hasta 10–20 kHz)?', ['Punta de mano', 'Imán de dos polos', 'Perno o base pegada'], 2,
        'Correcto. La alta frecuencia exige un montaje rígido. En rutas se usan bases planas pegadas o roscadas en cada punto y un imán plano de buena calidad sobre ellas.'),
      S.quiz('Regla práctica: el montaje mide con error menor que ±10 % hasta aproximadamente…', ['f<sub>r</sub> × 2', 'f<sub>r</sub>', 'f<sub>r</sub> / 3'], 2,
        'Correcto: hasta ≈ f<sub>r</sub>/3. Por eso los fabricantes indican el rango útil del sensor para cada método de montaje.'),
    ],
    conclusion: { title: '✅ Montaje', rows: [['Perno / adhesivo', 'f<sub>r</sub> 20–30 kHz: rodamientos y engranajes'], ['Imán plano', 'f<sub>r</sub> ≈ 5–8 kHz si la superficie está limpia y plana'], ['Imán 2 polos', 'f<sub>r</sub> ≈ 1.5–3 kHz: solo baja y media frecuencia'], ['A mano', 'f<sub>r</sub> &lt; 1 kHz: solo 1X, 2X…; poco repetible'], ['Regla', 'Rango útil ≈ f<sub>r</sub>/3; cerca de f<sub>r</sub>, picos falsos']] },
  },
  {
    id: 'location', title: '2 · Dónde y en qué dirección medir', setup: { mount: 'stud', point: 'brgH', fmax: '20000' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver cómo cambia la lectura según el punto y la dirección de medición, con el mejor montaje (perno).</div>`,
    steps: [
      S.when((a) => a.p.point === 'brgV', '👉 Mueve el sensor al punto <b>1V</b> (cojinete lado acople, vertical): haz clic en el punto amarillo de arriba de la tapa o en la lista.', '#pointList'),
      S.info((a) => `En vertical la <b>1X</b> es menor (${tv(pct(a.err(0)))} respecto a 1H): la máquina es más rígida en esa dirección. Pero las bandas del rodamiento son <b>mayores</b> (${tv(pct(a.err(1)))}): estamos en la <b>zona de carga</b>, por donde pasan las fuerzas del eje al alojamiento.`, '#cmpTable'),
      S.when((a) => a.p.point === 'brgA', '👉 Ahora mide en <b>1A</b> (axial).', '#pointList'),
      S.info('En axial la 1X es pequeña y el 2X relativamente grande: la dirección axial es clave para la <b>desalineación</b>. En cambio, las bandas del rodamiento caen mucho: no es una buena dirección para un rodamiento radial.', '#cvSpec'),
      S.when((a) => a.p.point === 'casing', '👉 Mide en el <b>centro de la carcasa</b> del motor, lejos del rodamiento.', '#pointList'),
      S.info((a) => `La baja frecuencia casi no cambia, pero las bandas altas caen (9 kHz: ${tv(pct(a.err(2)))}): la energía de alta frecuencia se pierde en las juntas y la distancia. Para rodamientos, <b>camino de transmisión lo más corto posible</b>.`, '#cvMount'),
      S.when((a) => a.p.point === 'cover' && a.fmax() === 1000, '👉 Mide en la <b>cubierta del ventilador</b> y pon el espectro en <b>0–1 kHz</b>.', '#pointList'),
      S.info('Aparece un pico grande en ≈ 185 Hz que <b>no es de la máquina</b>: es la resonancia de la chapa delgada de la cubierta. Medir en chapas, cubiertas o guardas da lecturas engañosas.', '#cvSpec'),
      S.quiz('¿Cuál es el mejor punto para vigilar el rodamiento lado acople?', ['La cubierta del ventilador', 'El centro de la carcasa', 'El alojamiento del rodamiento en la zona de carga (1V), sobre metal macizo', 'La caja de conexiones'], 2,
        'Correcto: cerca del rodamiento, en la zona de carga, sobre metal macizo y siempre en el mismo punto marcado, para que la tendencia sea comparable.'),
    ],
    conclusion: { title: '✅ Ubicación', rows: [['Rodamientos', 'Alojamiento, zona de carga, camino corto'], ['Direcciones', 'H y V (radial) + A (axial: desalineación)'], ['Evitar', 'Cubiertas, guardas, chapas delgadas'], ['Repetibilidad', 'Mismo punto marcado y mismo montaje en cada ruta']] },
  },
  {
    id: 'challenge', title: '3 · Desafío: ¿cómo se tomó esta medición?', setup: { mount: HIDDEN, point: 'brgV', fmax: '20000', hidden: true },
    intro: `<div class="gsym">🏆 <b>Desafío</b><br>Un técnico te entrega esta medición del punto 1V, pero no anotó cómo fijó el sensor. Compara el espectro medido con el real y deduce el método de montaje.</div>`,
    steps: [
      S.info('Pistas: ¿hasta qué frecuencia se ven las dos jorobas del rodamiento? ¿Aparece un pico que no está en la señal real? ¿Dónde? Puedes cambiar el rango del espectro y quitar la escala logarítmica.', '#cvSpec'),
      S.quiz('¿Qué montaje usó el técnico?', MOUNT_OPTS, ['stud', 'magnetFlat', 'magnetCurved', 'hand'].indexOf(HIDDEN),
        'Correcto. Ahora el método se muestra en el panel izquierdo y en la curva de respuesta: comprueba dónde estaba la resonancia del montaje.'),
    ],
    conclusion: { title: '🏆 Montaje identificado', rows: [['Clave', 'El pico falso marca f<sub>r</sub>; por encima, la información se pierde'], ['En campo', 'Anota siempre punto, dirección y método de montaje']] },
  },
];
