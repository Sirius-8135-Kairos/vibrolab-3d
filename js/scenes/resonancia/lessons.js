// Lecciones guiadas: masa-resorte-amortiguador
import { Steps as S } from '../../core/guide.js';

const tv = (v) => `<span class="tv">${v}</span>`;
const f2 = (v) => v.toFixed(2);

export const LESSONS = [
  {
    id: 'natural', title: '1 · Frecuencia natural',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Descubrir que todo sistema elástico tiene una frecuencia a la que "le gusta" vibrar, y de qué depende.</div>
      <p>La escena muestra una <b>masa m</b> (azul) apoyada sobre un <b>resorte k</b> y un <b>amortiguador c</b>. Solo puede moverse en vertical (columnas guía). A la derecha, un <b>registrador de papel</b> dibuja su desplazamiento.</p>`,
    steps: [
      S.when((a) => a.p.fTarget < 0.02, '👉 Primero apaga la excitación: pulsa <b>⏹ Excitación a 0</b>.', '#btnStop'),
      S.when((a) => a.hits > 0, '👉 Ahora pulsa <b>🔨 Golpe</b>: le damos un golpe seco a la masa y la dejamos vibrar libremente.', '#btnHit'),
      S.info((a) => `La masa oscila sola y la oscilación se va apagando. Mira el gráfico <b>Vibración libre</b>: cuenta los ciclos por segundo.<br><br>
        Esa es la <b>frecuencia natural</b>: f<sub>n</sub> = (1/2π)·√(k/m) = ${tv(f2(a.fn()) + ' Hz')} (${tv((a.fn() * 60).toFixed(0) + ' CPM')}).`, '#cvDecay'),
      S.quiz('Si <b>aumentamos la masa</b>, ¿qué le pasa a la frecuencia natural?', ['Aumenta', 'Disminuye', 'No cambia'], 1,
        'Correcto: f<sub>n</sub> ∝ √(1/m). Más masa → oscila más lento. (Por eso agregar masa a una estructura baja su frecuencia natural).'),
      S.when((a) => a.p.m >= 30, (a) => `👉 Compruébalo: sube la <b>masa</b> a 30 kg o más y vuelve a dar un golpe. Ahora f<sub>n</sub> = ${tv(f2(a.fn()) + ' Hz')}.`, '#m'),
      S.when((a) => a.p.k >= 6000, (a) => `👉 Ahora sube la <b>rigidez</b> a 6000 N/m o más y da otro golpe. f<sub>n</sub> = ${tv(f2(a.fn()) + ' Hz')}.`, '#k'),
      S.quiz('Una máquina tiene una resonancia muy cerca de su velocidad de trabajo. ¿Cuál de estas acciones <b>sube</b> su frecuencia natural?',
        ['Agregar masa al soporte', 'Rigidizar el soporte (más k)', 'Bajar la velocidad de la máquina'], 1,
        'Correcto. Rigidizar sube f<sub>n</sub>; agregar masa la baja. Ambas sirven para "alejar" la resonancia de la velocidad de trabajo: lo importante es el margen (típicamente ±20 %).'),
    ],
    conclusion: {
      title: '✅ Frecuencia natural',
      rows: [['Fórmula', 'f<sub>n</sub> = (1/2π)·√(k/m)'], ['Más masa', 'Baja f<sub>n</sub>'], ['Más rigidez', 'Sube f<sub>n</sub>'], ['En campo', 'Se mide con una prueba de impacto (bump test) o en arranque/parada.']],
    },
  },
  {
    id: 'resonance', title: '2 · Resonancia y fase',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver qué ocurre al excitar el sistema a distintas frecuencias: amplitud y, sobre todo, <b>fase</b>.</div>
      <p>Usaremos el excitador de <b>desbalance rotatorio</b>: dos discos con masas rojas que giran en sentidos opuestos (así solo queda fuerza vertical), igual que un rotor desbalanceado.</p>`,
    setup: { m: 10, k: 2000, z: 0.05, mode: 'unb', f: 0.8 },
    steps: [
      S.when((a) => a.r() < 0.5 && a.r() > 0.1 && a.settled(), (a) => `La excitación está en ${tv(f2(a.p.f) + ' Hz')} (r = ${tv(f2(a.r()))}): <b>por debajo</b> de f<sub>n</sub> = ${f2(a.fn())} Hz. Espera a que la respuesta se estabilice.`, '#f'),
      S.info((a) => `En el gráfico de <b>tiempo</b>, la fuerza (roja) y el desplazamiento (azul) suben y bajan <b>casi a la vez</b>: fase ≈ ${tv(a.phaseDeg().toFixed(0) + '°')}.<br><br>
        Por debajo de la resonancia manda la <b>rigidez</b>: el resorte "sigue" a la fuerza.`, '#cvTime'),
      S.when((a) => Math.abs(a.r() - 1) < 0.04 && a.settled(), (a) => `👉 Sube <b>despacio</b> la frecuencia hasta la resonancia (r ≈ 1, f ≈ ${f2(a.fn())} Hz). Puedes usar el botón <b>↦ Ir a f = fn</b>.<br>Ahora r = ${tv(f2(a.r()))}.`, '#f', 'Mueve el control "Frecuencia de excitación" hasta que r ≈ 1.00.'),
      S.info((a) => `¡La amplitud se dispara! Ahora es ${tv((a.ampMeas() * 1000).toFixed(1) + ' mm')}, unas ${tv(f2(a.Q()))} veces más que la respuesta "estática".<br><br>
        Y la fase: ${tv(a.phaseDeg().toFixed(0) + '°')}. En resonancia el desplazamiento va <b>90° atrasado</b> respecto a la fuerza: la fuerza empuja cuando la masa pasa por el centro a máxima velocidad.`, '#cvTime'),
      S.when((a) => a.r() > 2 && a.settled(), (a) => `👉 Sigue subiendo la frecuencia hasta <b>r &gt; 2</b>. Ahora r = ${tv(f2(a.r()))}.`, '#f'),
      S.info((a) => `Por encima de la resonancia manda la <b>masa</b> (su inercia): el desplazamiento va <b>en contrafase</b> con la fuerza, fase ≈ ${tv(a.phaseDeg().toFixed(0) + '°')}.<br><br>
        Observa el <b>Bode</b>: el punto blanco recorrió la curva. Con desbalance la amplitud no vuelve a cero: tiende a m<sub>e</sub>·e/m.`, '#cvBodeP'),
      S.quiz('Midiendo una máquina en arranque ves que la fase de 1X cambia unos 180° y la amplitud pasa por un máximo a 1500 RPM. Eso indica:',
        ['Un desbalance que creció', 'Que la máquina cruzó una velocidad crítica (resonancia) a ~1500 RPM', 'Un error del sensor'], 1,
        'Exacto: amplitud máxima + fase 90° en el pico + 180° de cambio total = resonancia. Es la base de los diagramas de Bode de arranque/parada.'),
    ],
    conclusion: {
      title: '✅ Resonancia y fase',
      rows: [['r ≪ 1', 'Controla la rigidez · fase ≈ 0°'], ['r = 1', 'Resonancia · amplitud × Q · fase = 90°'], ['r ≫ 1', 'Controla la masa · fase ≈ 180°'], ['Diagnóstico', 'Un cambio de fase de ~180° con pico de amplitud identifica una resonancia.']],
    },
  },
  {
    id: 'damping', title: '3 · Amortiguamiento',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Entender qué limita la amplitud en resonancia y cómo se mide el amortiguamiento.</div>`,
    setup: { m: 10, k: 2000, z: 0.05, mode: 'unb', f: 0 },
    steps: [
      S.when((a) => Math.abs(a.r() - 1) < 0.04, '👉 Pulsa <b>↦ Ir a f = fn</b> para excitar en resonancia.', '#btnFn'),
      S.when((a) => a.p.z <= 0.025 && a.settled(), (a) => `👉 Baja el <b>amortiguamiento ζ</b> a 0.02 o menos. Amplitud ahora: ${tv((a.ampMeas() * 1000).toFixed(1) + ' mm')}. (Tarda en crecer: poca disipación = mucha energía acumulada).`, '#z'),
      S.when((a) => a.p.z >= 0.3 && a.settled(), (a) => `👉 Ahora sube ζ a 0.30 o más. Amplitud: ${tv((a.ampMeas() * 1000).toFixed(1) + ' mm')}.`, '#z'),
      S.info((a) => `En resonancia el factor de amplificación es <b>Q = 1/(2ζ)</b>: con ζ = 0.02 → Q = 25; con ζ = 0.30 → Q ≈ 1.7. Lejos de la resonancia el amortiguamiento casi no importa (mira las curvas de Bode al cambiar ζ).`, '#cvBodeA'),
      S.when((a) => a.p.z >= 0.04 && a.p.z <= 0.08, '👉 Deja ζ entre 0.04 y 0.08 para la medición.', '#z'),
      S.when((a) => a.p.fTarget < 0.02, '👉 Apaga la excitación (<b>⏹ Excitación a 0</b>).', '#btnStop'),
      S.when((a) => a.decay && a.decayDone(), '👉 Da un <b>🔨 Golpe</b> y espera unos segundos a que se registre el decaimiento.', '#btnHit'),
      S.info((a) => `Del decaimiento se mide el <b>decremento logarítmico</b> δ = (1/n)·ln(x₁/xₙ₊₁) = ${tv(a.decay ? f2(a.decay.delta) : '—')} y de ahí
        ζ = δ/√(4π² + δ²) = ${tv(a.decay ? a.decay.zeta.toFixed(3) : '—')}. El valor ajustado en el control es ${tv(a.p.z.toFixed(3))}. ¡Coinciden!`, '#cvDecay'),
    ],
    conclusion: {
      title: '✅ Amortiguamiento',
      rows: [['En resonancia', 'Amplitud ∝ Q = 1/(2ζ)'], ['Lejos de fn', 'El amortiguamiento influye poco'], ['Medición', 'Decremento logarítmico de la vibración libre'], ['Típico', 'Estructuras de acero soldado: ζ ≈ 0.01–0.05']],
    },
  },
  {
    id: 'isolation', title: '4 · Aislamiento de vibraciones',
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Montar una máquina sobre resortes para que transmita menos fuerza al piso: ¿cuándo funciona y cuándo empeora todo?</div>`,
    setup: { m: 10, k: 2000, z: 0.08, mode: 'force', f: 1 },
    steps: [
      S.checkbox('showTR', true, '👉 Activa <b>Mostrar transmisibilidad en Bode</b>. TR = fuerza transmitida al piso / fuerza aplicada.'),
      S.info('Observa la curva TR (verde): vale 1 a baja frecuencia, se dispara en resonancia y cae por debajo de 1 solo a partir de <b>r = √2 ≈ 1.41</b>.', '#cvBodeA'),
      S.when((a) => Math.abs(a.r() - 1) < 0.05, (a) => `👉 Pon la excitación en resonancia (r ≈ 1). TR = ${tv(f2(a.TR()))}: el montaje elástico <b>amplifica</b> la fuerza hacia el piso.`, '#f'),
      S.when((a) => a.r() > 2.5, (a) => `👉 Sube la frecuencia hasta <b>r &gt; 2.5</b>. TR = ${tv(f2(a.TR()))}: ahora el piso recibe solo una fracción de la fuerza (${tv((a.TR() * 100).toFixed(0) + ' %')}).`, '#f'),
      S.quiz('Una bomba gira a 1800 RPM (30 Hz). Para aislarla del piso, ¿qué frecuencia natural del montaje elegirías?',
        ['fn ≈ 30 Hz', 'fn ≈ 40 Hz (más rígido)', 'fn ≈ 8–10 Hz (resortes blandos)'], 2,
        'Correcto: r = 30/10 = 3 → buen aislamiento. Ojo: en el arranque la máquina pasará por la resonancia del montaje, por eso se necesita algo de amortiguamiento.'),
      S.when((a) => a.p.z >= 0.3, (a) => `👉 Último detalle: con r &gt; 2.5, sube ζ a 0.30. TR = ${tv(f2(a.TR()))}. En la zona de aislamiento, <b>más amortiguamiento empeora</b> el aislamiento (el amortiguador "conecta" la masa con el piso).`, '#z'),
    ],
    conclusion: {
      title: '✅ Aislamiento',
      rows: [['TR &lt; 1', 'Solo si r &gt; √2'], ['Diseño', 'fn del montaje ≈ 1/3 de la frecuencia de operación'], ['Amortiguamiento', 'Necesario para cruzar la resonancia en el arranque, pero reduce el aislamiento']],
    },
  },
];
