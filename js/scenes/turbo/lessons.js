// Lecciones: turbomáquina
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;

export const LESSONS = [
  {
    id: 'critical', title: '1 · Velocidad crítica en el arranque', setup: { thr: 3.2, unb: 1, zeta: 0.08 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Identificar la primera velocidad crítica de un compresor con los gráficos de arranque.</div>
      <p>El rotor tiene tres ruedas de compresor y gira sobre dos <b>cojinetes de película de aceite</b>. Medimos el eje con <b>sondas de proximidad</b> X e Y a 45° y un <b>keyphasor</b> (KΦ).</p>`,
    steps: [
      S.when((a) => a.recording() && a.rpm() > 500, '👉 Pulsa <b>▶ Arranque 0 → 9000</b>. Mientras sube la velocidad se registran el Bode, el polar y la cascada.', '#btnUp'),
      S.when((a) => a.rpm() > 4200, (a) => `Observa el <b>Bode</b> mientras sube: ${tv(a.rpm().toFixed(0) + ' RPM')}. La amplitud 1X crece, alcanza un máximo y luego baja.`, '#cvBodeA'),
      S.info((a) => `El pico de amplitud está cerca de ${tv(a.peakRpm().toFixed(0) + ' RPM')}: es la <b>primera velocidad crítica</b>. Mira la fase: en el pico pasa por ~90° de retraso adicional y al final ha girado ~180°.`, '#cvBodeP'),
      S.select('bodeMode', 'nyq', '👉 Cambia el gráfico a <b>Polar / Nyquist</b>.'),
      S.info('El vector 1X traza un <b>lazo</b>: la crítica es el punto más alejado del origen, donde el lazo gira 90°. El diagrama polar ayuda a separar resonancias cercanas y a ver la "alta mancha" (punto pesado).', '#cvNyq'),
      S.quiz('El compresor opera a 3300 RPM. ¿Es aceptable?', ['Sí, cualquier velocidad sirve', 'No: está a 10 % de la crítica; las normas (API) piden un margen de separación de ~15–20 %', 'Solo si el desbalance es bajo'], 1,
        'Correcto. Operar cerca de una crítica amplifica cualquier desbalance. Se diseña con margen de separación y se cruza la crítica rápido en el arranque.'),
      S.when((a) => a.p.zeta >= 0.2, '👉 Sube el <b>amortiguamiento ζ</b> a 0.20 o más y repite el arranque (▶). Observa el pico más bajo y ancho, y la fase más gradual.', '#zeta'),
    ],
    conclusion: { title: '✅ Velocidad crítica', rows: [['Bode', 'Pico de amplitud + fase 90° (180° total)'], ['Polar', 'Lazo; la crítica es el punto más lejano'], ['Margen', 'Operar lejos de la crítica (API ≈ 15–20 %)']] },
  },
  {
    id: 'centerline', title: '2 · Línea central del eje', setup: { thr: 3.2, unb: 1, zeta: 0.08 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver cómo "flota" el eje sobre la película de aceite al aumentar la velocidad.</div>`,
    steps: [
      S.select('orbMode', 'center', '👉 Cambia el gráfico de la derecha a <b>Línea central del eje</b>.'),
      S.when((a) => a.rpm() > 8000, '👉 Haz un <b>▶ Arranque</b> completo y observa la trayectoria de la posición media del eje dentro del círculo de holgura.', '#btnUp'),
      S.info((a) => `En reposo el eje descansa en el fondo del cojinete (ε ≈ 0.95). Al girar, la <b>cuña de aceite</b> lo levanta y lo desplaza en el sentido de giro. Ahora ε = ${tv(a.eps().toFixed(2))}.`, '#cvOrb'),
      S.quiz('Una línea central que, con la misma velocidad y carga, queda más baja y a la derecha que en meses anteriores puede indicar:', ['Nada importante', 'Desgaste del cojinete (holgura mayor) o cambio en la carga/alineación', 'Mayor desbalance'], 1,
        'Correcto. La posición media (DC) de las sondas es una variable de diagnóstico muy útil en cojinetes de deslizamiento.'),
    ],
    conclusion: { title: '✅ Línea central', rows: [['Reposo', 'Eje en el fondo (ε ≈ 1)'], ['Operación', 'El eje sube y gira (ángulo de posición)'], ['Diagnóstico', 'Desgaste, carga, desalineación']] },
  },
  {
    id: 'whirl', title: '3 · Oil whirl y oil whip', setup: { thr: 1.7, unb: 1, zeta: 0.08 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Reconocer la inestabilidad de la película de aceite en la cascada y en la órbita.</div>
      <p>Este cojinete tiene <b>carga ligera</b> (umbral de inestabilidad bajo, 1.7 × N<sub>c</sub> = 5100 RPM).</p>`,
    steps: [
      S.when((a) => a.rpm() > 6000, '👉 Haz un <b>▶ Arranque</b> y mira la <b>cascada</b> mientras sube la velocidad.', '#btnUp'),
      S.info('Por encima de ~5100 RPM aparece una componente <b>subsíncrona</b> a ~0.45X que crece con la velocidad (línea diagonal con la mitad de pendiente que 1X): es el <b>oil whirl</b>.', '#cvCas'),
      S.when((a) => a.rpm() > 8500, '👉 Deja que siga hasta 9000 RPM…', '#cvCas'),
      S.info((a) => `Cuando 0.45X alcanza la crítica (50 Hz = 3000 CPM), la componente <b>deja de subir</b>: se "bloquea" en la frecuencia natural y su amplitud crece mucho (${tv(a.wAmp().toFixed(0) + ' µm pp')}). Es el <b>oil whip</b>, una vibración autoexcitada peligrosa.`, '#cvCas'),
      S.select('orbMode', 'orbit', '👉 Mira la <b>órbita</b>: el lazo grande subsíncrono domina sobre el 1X.'),
      S.quiz('¿Qué medida corrige un oil whip?', ['Balancear el rotor', 'Cambiar el diseño/estado del cojinete (lóbulos, zapatas basculantes), la carga o la temperatura del aceite', 'Aumentar la velocidad'], 1,
        'Correcto. Es una inestabilidad del cojinete: el balanceo no la corrige. Por eso las turbomáquinas modernas usan cojinetes de zapatas basculantes.'),
      S.when((a) => a.p.thr >= 3.1, '👉 Sube el <b>umbral de inestabilidad</b> (cojinete más estable) y comprueba que la subsíncrona desaparece.', '#thr'),
    ],
    conclusion: { title: '✅ Whirl / whip', rows: [['Whirl', 'Subsíncrona 0.42–0.48X que sigue a la velocidad'], ['Whip', 'Se bloquea en la crítica, gran amplitud'], ['Cascada', 'Herramienta ideal para verlo'], ['Solución', 'Cojinetes estables (zapatas basculantes), carga, aceite']] },
  },
];
