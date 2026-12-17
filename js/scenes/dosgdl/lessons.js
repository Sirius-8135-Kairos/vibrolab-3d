// Lecciones: sistema de 2 grados de libertad (H–V)
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const f2 = (v) => v.toFixed(2);

export const LESSONS = [
  {
    id: 'modes', title: '1 · Dos direcciones, dos frecuencias naturales', setup: { mode: 'none', kxy: 0 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver que un soporte con rigidez distinta en horizontal (H) y vertical (V) tiene <b>dos</b> frecuencias naturales, una por dirección.</div>
      <p>La masa azul cuelga en un marco de resortes: los <b>dorados</b> dan la rigidez horizontal k<sub>x</sub> y los <b>verdes</b> la vertical k<sub>y</sub>. Dos acelerómetros miden H y V.</p>`,
    steps: [
      S.when((a) => a.hits.h > 0, '👉 Pulsa <b>🔨 Golpe H</b>: golpeamos la masa en dirección horizontal.', '#hitH'),
      S.info((a) => `Solo se mueve en <b>H</b>: la estela 3D y la órbita son una línea horizontal. Oscila a f<sub>n1</sub> = √(k<sub>x</sub>/m)/2π = ${tv(f2(a.modes()[0].f) + ' Hz')}. La señal V queda prácticamente en cero.`, '#cvTime'),
      S.when((a) => a.hits.v > 0, '👉 Ahora pulsa <b>🔨 Golpe V</b>.', '#hitV'),
      S.info((a) => `En V la masa oscila más rápido: f<sub>n2</sub> = √(k<sub>y</sub>/m)/2π = ${tv(f2(a.modes()[1].f) + ' Hz')}, porque k<sub>y</sub> = 2·k<sub>x</sub>. Cada frecuencia natural tiene su <b>forma modal</b>: aquí, una es puramente H y la otra puramente V.`, '#tM2'),
      S.quiz('Una bomba sobre un pedestal es mucho más rígida en vertical que en horizontal. ¿Qué esperas?', ['Una sola frecuencia natural', 'Una frecuencia natural horizontal más baja que la vertical', 'La horizontal más alta'], 1,
        'Correcto. Por eso en las máquinas la vibración horizontal suele ser mayor: su frecuencia natural está más cerca de la velocidad de operación.'),
      S.when((a) => Math.abs(a.p.kx - a.p.ky) <= 100, '👉 Iguala las rigideces: lleva <b>k<sub>y</sub></b> al mismo valor que k<sub>x</sub> (1500 N/m) y observa las frecuencias naturales.', '#ky'),
      S.info('Con k<sub>x</sub> = k<sub>y</sub> el soporte es <b>isótropo</b>: las dos frecuencias naturales coinciden y la masa vibra igual en cualquier dirección. Golpéala en H y en V para comprobarlo.', '#tM1'),
    ],
    conclusion: { title: '✅ Dos frecuencias naturales', rows: [['2 GDL', '2 frecuencias naturales y 2 formas modales'], ['Soporte anisótropo', 'k<sub>x</sub> ≠ k<sub>y</sub> ⇒ f<sub>nH</sub> ≠ f<sub>nV</sub>'], ['En máquinas', 'H suele ser menos rígida ⇒ vibra más']] },
  },
  {
    id: 'orbit', title: '2 · Desbalance: órbita y fase entre H y V', setup: { mode: 'unb', f: 0.8, kxy: 0 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver cómo un desbalance (fuerza que gira) produce vibración en H y V, y cómo cambian su fase relativa y la órbita al variar la velocidad.</div>`,
    steps: [
      S.when((a) => a.settled(), (a) => `El rotor gira a ${tv(f2(a.f()) + ' Hz')}, por debajo de ambas frecuencias naturales. Espera a que la respuesta se estabilice…`, '#cvOrb'),
      S.info((a) => `La órbita es una <b>elipse</b> alargada en H (el soporte horizontal es más blando). Desfase V − H = ${tv(a.dphi().toFixed(0) + '°')}: V va ~90° atrasada respecto a H y la órbita gira en el mismo sentido que el desbalance: <b>precesión directa</b>.`, '#tDphi'),
      S.when((a) => Math.abs(a.f() - a.modes()[0].f) < 0.04 && a.settled(), '👉 Pulsa <b>↦ f = f<sub>n1</sub></b> y espera: excitamos en la resonancia horizontal.', '#btnF1'),
      S.info((a) => `H entra en resonancia (${tv(f2(a.amp('h')) + ' mm')}) y su fase gira 90° respecto a la fuerza. Ahora el desfase V − H es ${tv(a.dphi().toFixed(0) + '°')}: la órbita se aplana en H.`, '#cvBodeP'),
      S.when((a) => a.prec() === 'inversa' && a.settled(), '👉 Pulsa <b>↦ entre ambas</b>: velocidad entre f<sub>n1</sub> y f<sub>n2</sub>. Espera a que se estabilice y mira el sentido de giro de la órbita (flecha blanca).', '#btnMid'),
      S.info((a) => `¡La órbita gira <b>al revés</b> que el desbalance: <b>precesión inversa</b>! H ya pasó su resonancia (va en contrafase) y V todavía no. Desfase V − H = ${tv(a.dphi().toFixed(0) + '°')}.`, '#tPrec'),
      S.when((a) => a.f() > a.modes()[1].f * 1.4 && a.settled(), '👉 Sube la frecuencia por encima de ambas resonancias (f &gt; 1.4·f<sub>n2</sub>).', '#f'),
      S.quiz('Por encima de las dos frecuencias naturales, la órbita…', ['Sigue en precesión inversa', 'Vuelve a precesión directa y tiende a un círculo de radio ≈ m<sub>e</sub>·e / m', 'Desaparece'], 1,
        'Correcto: ambas direcciones quedan controladas por la masa y responden igual. La precesión inversa solo aparece entre las dos resonancias de un soporte anisótropo.'),
    ],
    conclusion: { title: '✅ Órbita y fase', rows: [['Bajo f<sub>n1</sub>', 'Elipse, precesión directa, V ≈ 90° atrasada'], ['Entre f<sub>n1</sub> y f<sub>n2</sub>', 'Precesión inversa'], ['Sobre f<sub>n2</sub>', 'Directa, casi circular'], ['Diagnóstico', 'El desfase H–V distingue desbalance (≈90°) de vibración direccional (≈0°/180°)']] },
  },
  {
    id: 'dva', title: '3 · Desplazamiento, velocidad y aceleración', setup: { mode: 'unb', f: 1.2, kxy: 0, qty: 'disp' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Relacionar las tres formas de medir la misma vibración en H y V: amplitud y fase.</div>`,
    steps: [
      S.info((a) => `Tabla "H vs V": para una vibración senoidal de frecuencia f, cada magnitud es la anterior multiplicada por <b>ω = 2πf</b> = ${tv(f2(2 * Math.PI * a.f()) + ' rad/s')} y adelantada <b>90°</b>.`, '#qtyTable'),
      S.when((a) => a.qty() === 'vel', '👉 En el gráfico de tiempo cambia la magnitud a <b>Velocidad</b>.', '#qty'),
      S.info((a) => `La velocidad H (${tv(f2(a.amp('h', 'vel')) + ' mm/s')}) es el desplazamiento (${tv(f2(a.amp('h')) + ' mm')}) × ω. Compara las fases en la tabla: la velocidad va <b>+90°</b> respecto al desplazamiento. La órbita mantiene su forma.`, '#qtyTable'),
      S.when((a) => a.qty() === 'acc', '👉 Ahora selecciona <b>Aceleración</b>.', '#qty'),
      S.info('La aceleración = desplazamiento × ω² y está adelantada <b>180°</b>: cuando la masa está en su posición más a la derecha, la aceleración apunta a la izquierda (el resorte la frena).', '#cvTime'),
      S.when((a) => a.f() >= 3.5, '👉 Sube la frecuencia a 3.5 Hz o más y compara el gráfico de respuesta en frecuencia en <b>Aceleración</b> y luego en <b>Desplazamiento</b>.', '#f'),
      S.quiz('¿Por qué se usa aceleración para defectos de alta frecuencia (rodamientos) y desplazamiento para baja frecuencia?', ['Por costumbre', 'Porque la aceleración crece con ω² y realza las altas frecuencias; el desplazamiento las atenúa y realza las bajas', 'Porque son más baratas'], 1,
        'Correcto. La velocidad queda en medio: por eso es la magnitud de las normas ISO para el rango de 10 a 1000 Hz.'),
    ],
    conclusion: { title: '✅ D, V y A', rows: [['Velocidad', 'v = ω·x, +90°'], ['Aceleración', 'a = ω²·x, +180°'], ['Uso', 'x: baja frecuencia, v: general (ISO), a: alta frecuencia']] },
  },
  {
    id: 'coupling', title: '4 · Acoplamiento y envolvente', setup: { mode: 'none', kx: 2000, ky: 2300, kxy: 250, z: 0.01 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver cómo la energía se transfiere entre H y V cuando las direcciones están acopladas, y cómo la <b>envolvente</b> revela ese intercambio.</div>
      <p>Ahora hay un <b>resorte diagonal</b> (k<sub>xy</sub>, violeta) que acopla H y V, y las dos rigideces son parecidas.</p>`,
    steps: [
      S.when((a) => a.hits.h > 0, '👉 Pulsa <b>🔨 Golpe H</b> y observa la estela y la señal en el tiempo durante unos segundos.', '#hitH'),
      S.info('Aunque golpeaste solo en H, la vibración <b>pasa a V</b>, luego vuelve a H, y así sucesivamente. La órbita va cambiando de horizontal a vertical. Es el intercambio de energía entre dos modos acoplados de frecuencias cercanas.', '#cvTime'),
      S.when((a) => a.envOn(), '👉 Activa la casilla <b>Envolvente</b> sobre el gráfico de tiempo.', '#env'),
      S.info((a) => { const [m1, m2] = a.modes(); return `Las <b>envolventes</b> (líneas discontinuas) muestran la amplitud instantánea: cuando la de H es máxima, la de V es mínima. Se repiten cada 1/|f<sub>n2</sub> − f<sub>n1</sub>| = ${tv(f2(1 / Math.abs(m2.f - m1.f)) + ' s')} (batido a ${tv(f2(Math.abs(m2.f - m1.f)) + ' Hz')}).`; }, '#cvTime'),
      S.quiz('En una máquina, una vibración que "sube y baja" lentamente de amplitud (pulsa) suele indicar…', ['Un sensor flojo', 'Dos frecuencias cercanas que se suman (batido): p. ej. dos máquinas vecinas o dos modos cercanos', 'Desalineación'], 1,
        'Correcto. La frecuencia de la pulsación es la diferencia entre las dos frecuencias. La envolvente (la misma idea que el análisis de envolvente de rodamientos) la hace visible.'),
      S.when((a) => a.p.kxy === 0, '👉 Quita el acoplamiento: lleva <b>k<sub>xy</sub></b> a 0 y vuelve a dar un <b>Golpe H</b>.', '#kxy'),
      S.info('Sin acoplamiento, el golpe en H se queda en H: no hay transferencia. Además, los modos vuelven a ser puramente H y V (mira la dirección de los modos en el panel derecho).', '#tM1'),
    ],
    conclusion: { title: '✅ Acoplamiento y envolvente', rows: [['Acoplamiento', 'Una fuerza en H mueve V; los modos se inclinan'], ['Batido', 'Dos frecuencias cercanas ⇒ pulsación a |f₂ − f₁|'], ['Envolvente', 'Amplitud instantánea: revela modulaciones y transferencia de energía']] },
  },
];
