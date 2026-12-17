// Lecciones: motor eléctrico y análisis de corriente (MCSA)
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const f2 = (v) => v.toFixed(2);
const HIDDEN = ['bars', 'ecc_s', 'ecc_d', 'stator', 'unb'];
const HNAMES = ['Barras rotas del rotor', 'Excentricidad estática', 'Excentricidad dinámica', 'Estator (espiras en corto / desbalance de fase)', 'Desbalance mecánico'];

export const LESSONS = [
  {
    id: 'slip', title: '1 · Campo giratorio, deslizamiento y paso de polos', setup: { fault: 'none', load: 100, poles: 4 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Entender por qué un motor de inducción gira un poco más lento que su campo magnético (deslizamiento) y de dónde sale la frecuencia de paso de polos f<sub>p</sub>.</div>
      <p>Ves un motor de 4 polos en corte: el <b>estator</b> (bobinas de cobre), la <b>jaula de ardilla</b> del rotor (barras doradas) y, en la tapa, el <b>campo giratorio</b> (polos rojo y azul).</p>`,
    steps: [
      S.info('Mira las bobinas que se iluminan y los polos de la tapa: el campo gira a la <b>velocidad síncrona</b>. La marca blanca del rotor gira <b>un poco más lento</b> (la animación exagera la diferencia ×10). Esa diferencia induce corriente en las barras y produce el par.', '#viewport'),
      S.quiz((a) => `Con f<sub>L</sub> = ${a.p.fL} Hz y ${a.p.poles} polos, ¿cuál es la velocidad síncrona n<sub>s</sub> = 120·f<sub>L</sub>/P?`, ['3600 RPM', '1800 RPM', '1755 RPM', '1200 RPM'], 1,
        'Correcto: 120·60/4 = 1800 RPM. El rotor nunca la alcanza: a plena carga gira ≈ 1755 RPM (placa del motor).', '#tNs'),
      S.when((a) => a.p.load <= 20, (a) => `👉 Baja la <b>carga</b> a 20 % o menos. Deslizamiento actual: ${tv((a.sp().s * 100).toFixed(2) + ' %')}, rotor ${tv(a.sp().nr.toFixed(0) + ' RPM')}.`, '#load'),
      S.when((a) => a.p.load >= 110, (a) => `Casi sin carga el rotor se acerca a n<sub>s</sub>: basta un deslizamiento pequeño para vencer las pérdidas. 👉 Ahora sube la carga a 110 % o más. s = ${tv((a.sp().s * 100).toFixed(2) + ' %')}.`, '#load'),
      S.info((a) => `Con más carga el rotor "se atrasa" más: s = ${tv((a.sp().s * 100).toFixed(2) + ' %')}, n<sub>r</sub> = ${tv(a.sp().nr.toFixed(0) + ' RPM')}.<br><br>
        Cada vez que un polo del campo "adelanta" a una barra del rotor hay un pulso de par. Por segundo, eso ocurre <b>P·(n<sub>s</sub> − n<sub>r</sub>)/60 = 2·s·f<sub>L</sub></b> veces: es la <b>frecuencia de paso de polos</b> f<sub>p</sub> = ${tv(f2(a.sp().fp) + ' Hz')}. Aparecerá como bandas laterales en las fallas del rotor.`, '#tFp'),
      S.quiz('Un motor de 60 Hz trabaja con s = 2 %. ¿Cuánto vale f<sub>p</sub> = 2·s·f<sub>L</sub>?', ['1.2 Hz', '2.4 Hz', '60 Hz', '120 Hz'], 1,
        'Correcto: 2·0.02·60 = 2.4 Hz. Es una frecuencia baja: para verla como banda lateral hace falta buena resolución espectral.'),
    ],
    conclusion: { title: '✅ Deslizamiento', rows: [['n<sub>s</sub>', '120·f<sub>L</sub>/P'], ['s', '(n<sub>s</sub> − n<sub>r</sub>)/n<sub>s</sub>: 0.3 % en vacío, 1–3 % a plena carga'], ['f<sub>p</sub>', 'P·(n<sub>s</sub> − n<sub>r</sub>)/60 = 2·s·f<sub>L</sub>'], ['Por qué importa', 'Las fallas del rotor se ven como bandas ± f<sub>p</sub> o ± 2s·f<sub>L</sub>']] },
  },
  {
    id: 'bars', title: '2 · Barras rotas con análisis de corriente (MCSA)', setup: { fault: 'bars', bars: 1, load: 100, acq: '25.6', cRange: 'zoom' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Detectar barras rotas del rotor midiendo la <b>corriente</b> de alimentación con una pinza, y saber qué condiciones de medición hacen falta.</div>
      <p>El rotor tiene <b>1 barra rota</b> (roja en el corte). La pinza amarilla mide la corriente de una fase.</p>`,
    steps: [
      S.info((a) => `El espectro de corriente está en <b>dB respecto a la fundamental</b> f<sub>L</sub> (0 dB). A cada lado aparecen dos picos pequeños: las bandas laterales <b>f<sub>L</sub>(1 ± 2s)</b> = ${tv(f2(a.p.fL * (1 - 2 * a.sp().s)) + ' y ' + f2(a.p.fL * (1 + 2 * a.sp().s)) + ' Hz')}. Pasa el ratón sobre ellas.`, '#cvCur'),
      S.info((a) => `La diferencia entre f<sub>L</sub> y la banda inferior es ${tv(a.lsbDb()?.toFixed(1) + ' dB')}. Es el indicador de severidad del rotor: <b>cuanto menor la diferencia, peor el rotor</b> (tabla de la derecha).`, '#tDb'),
      S.when((a) => a.p.bars >= 4, '👉 Aumenta el número de <b>barras rotas</b> a 4. Observa cómo suben las bandas (baja la diferencia en dB) y cambia la clasificación.', '#bars'),
      S.quiz('¿Por qué las bandas están separadas exactamente 2·s·f<sub>L</sub> de la fundamental?', ['Por la resolución del analizador', 'La barra rota crea un campo que gira hacia atrás a la frecuencia de deslizamiento: su efecto en la corriente aparece a f<sub>L</sub> − 2s·f<sub>L</sub>, y la oscilación de velocidad crea la banda superior', 'Porque el motor tiene 2 polos'], 1,
        'Correcto. La asimetría del rotor genera un campo inverso que induce en el estator corriente a f<sub>L</sub>(1 − 2s); la oscilación de par y velocidad resultante añade f<sub>L</sub>(1 + 2s).'),
      S.when((a) => a.p.load <= 30, (a) => `👉 Baja la carga a 30 % o menos. Las bandas se acercan a f<sub>L</sub> (s es menor) y bajan de nivel: diferencia actual ${tv(a.lsbDb() == null ? 'no se distingue' : a.lsbDb().toFixed(1) + ' dB')}.`, '#load'),
      S.select('acq', '1.6', '👉 Ahora cambia la adquisición a <b>T 1.6 s · Δf 0.63 Hz</b> (la que trae por defecto muchos analizadores).', 'El selector está en la barra del espectro de corriente.'),
      S.info((a) => `Con baja carga y poca resolución las bandas <b>se funden</b> con la fundamental (diferencia: ${tv(a.lsbDb() == null ? 'no se distingue' : a.lsbDb().toFixed(1) + ' dB')}). Un rotor con barras rotas podría pasar como sano.<br><br><b>Reglas de medición MCSA:</b> carga &gt; 70 %, resolución fina (Δf ≤ 0.05–0.1 Hz, es decir, T ≥ 10–20 s) y rango estrecho alrededor de f<sub>L</sub>.`, '#cvCur'),
      S.when((a) => a.p.load >= 80 && a.p.bars >= 1 && document.getElementById('acq').value === '25.6', '👉 Restablece las buenas condiciones: carga ≥ 80 % y T 25.6 s.', '#load'),
    ],
    conclusion: { title: '✅ Barras rotas (MCSA)', rows: [['Firma en corriente', 'Bandas f<sub>L</sub>(1 ± 2s) alrededor de la fundamental'], ['Severidad', 'Diferencia en dB: &gt; 54 bueno, 42–48 fisura, &lt; 36 varias barras rotas'], ['Condiciones', 'Carga &gt; 70 %, Δf fina (T largo), zoom alrededor de f<sub>L</sub>'], ['En vibración', '1X y 2X con bandas ± f<sub>p</sub>; "pulsación" audible']] },
  },
  {
    id: 'ecc', title: '3 · ¿2X o 2fL? Excentricidad y la prueba de corte', setup: { fault: 'ecc_s', sev: 0.7, poles: 2, load: 30, acq: '1.6', vRange: '140' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Distinguir un problema <b>eléctrico</b> (2f<sub>L</sub>) de uno <b>mecánico</b> (2X) en un motor de 2 polos, donde ambas frecuencias casi coinciden.</div>
      <p>El entrehierro no es uniforme (el rotor está desplazado hacia arriba: <b>excentricidad estática</b>). Motor de 2 polos al 30 % de carga.</p>`,
    steps: [
      S.info((a) => `En el espectro de vibración hay un pico grande cerca de 120 Hz. ¿Es <b>2X</b> = ${tv(f2(2 * a.sp().fr) + ' Hz')} (mecánico: desalineación, holgura) o <b>2f<sub>L</sub></b> = ${tv(2 * a.p.fL + ' Hz')} (fuerza magnética)? La diferencia es solo ${tv(f2(2 * a.p.fL - 2 * a.sp().fr) + ' Hz')}.`, '#cvVib'),
      S.select('vRange', 'zoom2', '👉 Haz zoom: elige <b>Zoom 2fL ± 6 Hz</b> en el espectro de vibración.'),
      S.info('Con Δf = 0.63 Hz se ve un solo pico ancho: no se puede saber cuál es.', '#cvVib'),
      S.select('acq', '25.6', '👉 Mejora la resolución: elige <b>T 25.6 s · Δf 0.04 Hz</b> (selector del espectro de corriente; afecta a ambas mediciones).'),
      S.quiz('Ahora se separan dos picos. ¿Cuál domina?', ['2X (mecánico)', '2f<sub>L</sub> = 120 Hz (eléctrico)', 'Son iguales'], 1,
        'Correcto: el pico grande está exactamente en 120 Hz = 2f<sub>L</sub>. La atracción magnética desigual del entrehierro tira del rotor dos veces por ciclo eléctrico.', '#cvVib'),
      S.when((a) => !a.st.powered, '👉 Haz la <b>prueba de corte</b>: pulsa <b>⚡ Cortar alimentación</b> y observa el espectro mientras el motor se detiene.', '#btnPower'),
      S.info('El pico de 2f<sub>L</sub> <b>desapareció al instante</b>, mientras 1X y 2X bajan poco a poco con la velocidad (cambia el rango a <b>0–140 Hz</b> para verlos desplazarse a la izquierda). Es la prueba clásica: <b>lo eléctrico se va con la corriente; lo mecánico, con la velocidad.</b>', '#cvVib'),
      S.when((a) => a.st.powered && a.p.fault === 'ecc_d', '👉 Reconecta el motor y cambia la falla a <b>Excentricidad dinámica</b> (el punto de entrehierro mínimo gira con el rotor).', '#fault'),
      S.select('cRange', '200', '👉 En el espectro de corriente elige <b>0–200 Hz</b>.', 'Busca picos en f<sub>L</sub> ± f<sub>r</sub>.'),
      S.info((a) => `Con excentricidad dinámica aparecen en la corriente bandas en <b>f<sub>L</sub> ± f<sub>r</sub></b> (${tv(f2(a.p.fL - a.sp().fr) + ' y ' + f2(a.p.fL + a.sp().fr) + ' Hz')}) y, en vibración, 2f<sub>L</sub> con bandas ± f<sub>p</sub> y 1X elevado. La estática, en cambio, da 2f<sub>L</sub> fijo y casi nada en f<sub>L</sub> ± f<sub>r</sub>.`, '#cvCur'),
    ],
    conclusion: { title: '✅ 2f<sub>L</sub> frente a 2X', rows: [['Resolución', 'En 2 polos, 2X y 2f<sub>L</sub> están a 2·s·f<sub>L</sub>: hace falta Δf fina'], ['Prueba de corte', '2f<sub>L</sub> desaparece al instante; lo mecánico decae con la velocidad'], ['Exc. estática', '2f<sub>L</sub> estable; armónicos de ranura en corriente'], ['Exc. dinámica', '2f<sub>L</sub> ± f<sub>p</sub> en vibración; f<sub>L</sub> ± f<sub>r</sub> en corriente']] },
  },
  {
    id: 'challenge', title: '4 · Desafío: diagnostica el motor',
    get setup() { return { hidden: true, fault: HIDDEN[Math.floor(Math.random() * HIDDEN.length)], sev: 0.75, bars: 3, poles: 2, load: 90, acq: '25.6', cRange: '200', vRange: '140' }; },
    intro: `<div class="gsym">🏆 <b>Desafío</b><br>El motor tiene una condición oculta. Usa ambos espectros, cambia rangos y resolución, varía la carga y haz la prueba de corte. Luego elige el diagnóstico.</div>`,
    steps: [
      S.info('Sugerencia de método: 1) ¿Qué domina la vibración: 1X o 2f<sub>L</sub>? 2) ¿Desaparece al cortar la alimentación? 3) En corriente: ¿bandas f<sub>L</sub>(1 ± 2s), f<sub>L</sub> ± f<sub>r</sub>, 3f<sub>L</sub> o armónicos de ranura (0–1000 Hz)?', '#charts'),
      { text: '¿Cuál es tu diagnóstico?', quiz: { options: HNAMES, correct: (a) => HIDDEN.indexOf(a.p.fault),
        explain: (a) => `Era <b>${HNAMES[HIDDEN.indexOf(a.p.fault)]}</b>. ${{ bars: 'Bandas f<sub>L</sub>(1 ± 2s) en corriente y 1X ± f<sub>p</sub> en vibración.', ecc_s: '2f<sub>L</sub> alto y estable que desaparece al cortar; armónicos de ranura reforzados en corriente.', ecc_d: '2f<sub>L</sub> con bandas ± f<sub>p</sub> en vibración y f<sub>L</sub> ± f<sub>r</sub> en corriente.', stator: '2f<sub>L</sub> sin bandas en vibración y 3f<sub>L</sub> elevado en corriente.', unb: '1X dominante que no desaparece al cortar la alimentación y corriente casi limpia.' }[a.p.fault]}` } },
    ],
    conclusion: { title: '🏆 Desafío completado', rows: [['Método', 'Vibración (1X / 2f<sub>L</sub>) + prueba de corte + espectro de corriente'], ['Complemento', 'MCSA ve el rotor y el entrehierro sin tocar la máquina, desde el tablero eléctrico']] },
  },
];
