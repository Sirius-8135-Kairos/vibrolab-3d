// Lecciones guiadas: balanceo en sitio en un plano
import { Steps as S } from '../../core/guide.js';

const tv = (v) => `<span class="tv">${v}</span>`;
const f1 = (v) => v.toFixed(1);
const vec = (m) => `${m.amp.toFixed(2)} mm/s ∠ ${m.phase.toFixed(0)}°`;

export const LESSONS = [
  {
    id: 'onePlane', title: '1 · Balanceo en un plano, paso a paso', calc: true, noise: false,
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Balancear el ventilador con el método de <b>coeficientes de influencia</b> (masa de prueba).</div>
      <p>El rotor tiene un <b>desbalance desconocido</b>. Disponemos de 12 agujeros cada 30° en el disco, una marca de referencia (0°) leída por un <b>keyphasor</b> óptico y un acelerómetro en el cojinete.</p>`,
    steps: [
      S.info('Observa la escena: los ángulos de los agujeros se miden desde la <b>marca blanca</b> (0°) <b>en el sentido de giro</b>. El diagrama polar usa la misma convención (0° arriba, sentido horario).', '#viewport'),
      S.when((a) => a.O(), '👉 <b>Paso 1 · Corrida original.</b> Sin colocar ninguna masa, pulsa <b>▶ Arrancar y medir</b>.', '#btnRun'),
      S.info((a) => `Corrida original: O = ${tv(vec(a.O()))}. En el polar aparece como el vector azul <b>O</b>.<br><br>
        La <b>fase</b> es el ángulo entre el pulso del keyphasor y el pico de vibración 1X. Indica <i>dónde</i> está el punto pesado, pero desplazado por el retraso del sistema (desconocido). Por eso no basta con poner masa "enfrente" de la fase medida.`, '#cvPolar'),
      S.info((a) => `<b>Paso 2 · Elegir la masa de prueba.</b> Regla práctica: que su fuerza centrífuga sea ≈ 10 % del peso del rotor → m<sub>p</sub> ≈ ${tv(f1(a.trialSugg) + ' g')}. Demasiado pequeña: el efecto se pierde en el ruido. Demasiado grande: puede ser peligrosa.`, '#fTrial'),
      S.when((a) => a.weights.length === 1 && a.totalMass() >= 8 && a.totalMass() <= 80 && a.mode === 'idle',
        (a) => `👉 Haz clic en <b>cualquier agujero</b> del disco (por ejemplo 0°) y coloca ≈ ${tv(f1(a.trialSugg) + ' g')} con el botón <b>Colocar</b>.`, '#viewport',
        'El agujero se selecciona con un clic sobre el disco cuando el rotor está detenido; aparece un recuadro a la izquierda para escribir la masa.'),
      S.when((a) => a.trialRun(), '👉 <b>Paso 3 · Corrida de prueba.</b> Pulsa <b>▶ Arrancar y medir</b> con la masa de prueba colocada.', '#btnRun'),
      S.info((a) => { const c = a.calc(); return `O+T = ${tv(vec(a.trialRun()))}. El vector verde punteado <b>T = (O+T) − O</b> es el efecto que produjo <i>solo</i> la masa de prueba: ${tv((c.effect * 100).toFixed(0) + ' %')} de O.<br><br>
        Dividiendo T entre la masa de prueba (como vectores) obtenemos el <b>coeficiente de influencia α</b>: cuánto y con qué retraso responde la máquina a 1 g en ese plano.`; }, '#cvPolar'),
      S.quiz('¿Por qué la masa de prueba debe cambiar la vibración al menos un 25–30 % (o 30° en fase)?',
        ['Para que el rotor se balancee solo', 'Porque T se obtiene restando dos mediciones parecidas: si T es pequeño, el ruido domina y α sale mal', 'Por norma de seguridad'], 1,
        'Correcto. T es la diferencia de dos vectores; si son casi iguales, un pequeño error de medición cambia mucho a T y, por tanto, a la corrección.'),
      S.info((a) => { const c = a.calc(); return `<b>Paso 4 · Corrección.</b> Queremos una masa cuyo efecto sea exactamente −O: m<sub>c</sub> = −O / α = ${tv(f1(c.remove.g) + ' g ∠ ' + c.remove.deg.toFixed(0) + '°')}.<br><br>
        Como no hay un agujero en ${c.remove.deg.toFixed(0)}°, la dividimos entre los dos agujeros vecinos: ${tv(c.splitRemove.map((s) => `${f1(s.g)} g @ ${s.deg}°`).join(' + '))}.`; }, '#calc'),
      S.when((a) => a.weights.length === 0, '👉 Retira la masa de prueba: pulsa <b>Quitar todas las masas</b> (el cálculo asumió que se retira).', '#btnClearW'),
      S.when((a) => { const p = a.predicted(); return p && a.weights.length >= 1 && p.amp < 0.2 * a.O().amp; },
        (a) => { const c = a.calc(); return `👉 Coloca la corrección: ${c.splitRemove.map((s) => `<b>${f1(s.g)} g en el agujero ${s.deg}°</b>`).join(' y ')}. (Al hacer clic en esos agujeros, el valor ya viene sugerido).<br>Vibración prevista: ${tv(a.predicted() ? a.predicted().amp.toFixed(2) + ' mm/s' : '—')}`; }, '#viewport'),
      S.when((a) => a.success(), '👉 <b>Paso 5 · Verificación.</b> Pulsa <b>▶ Arrancar y medir</b>.', '#btnRun',
        'Si la verificación no queda en tolerancia, revisa que colocaste las masas en los agujeros correctos y vuelve a medir.'),
      S.info((a) => `¡Rotor balanceado! La vibración bajó de ${tv(a.O().amp.toFixed(2))} a ${tv(a.runs[a.runs.length - 1].amp.toFixed(2) + ' mm/s')} en ${tv(a.runs.length + ' corridas')}. Fíjate en el polar: el vector final verde queda dentro del círculo de tolerancia.`, '#cvPolar'),
    ],
    conclusion: {
      title: '✅ Balanceo en un plano',
      rows: [['Corridas', 'Original (O) → prueba (O+T) → verificación'], ['Coeficiente', 'α = [(O+T) − O] / m<sub>p</sub>'], ['Corrección', 'm<sub>c</sub> = −O / α (retirando la prueba)'], ['Tolerancia', 'ISO 21940-11: U<sub>per</sub> = 9549·G·M/n'], ['Cuándo 2 planos', 'Rotores largos (L/D grande) o con desbalance de par: se necesitan 2 planos y una matriz de coeficientes.']],
    },
  },
  {
    id: 'challenge', title: '2 · Desafío: balancea sin asistente', calc: false, noise: true,
    intro: `<div class="gsym">🏆 <b>Desafío</b><br>Nuevo rotor, con <b>ruido de medición</b> y sin el cálculo automático. Balancéalo con el menor número de corridas.</div>
      <p>Usa el diagrama polar y las fórmulas del panel derecho. Puedes activar "mostrar" para comprobar tu cálculo, pero ¡inténtalo primero tú!</p>`,
    steps: [
      S.when((a) => a.success(), (a) => `Corridas realizadas: ${tv(a.runs.length)}. Objetivo: ≤ 3 corridas (original, prueba y verificación). Si te quedas fuera de tolerancia, haz una corrección de ajuste con el mismo α.`, '#runPanel'),
      S.info((a) => `${a.runs.length <= 3 ? '🥇 ¡Excelente!' : a.runs.length <= 5 ? '🥈 ¡Bien hecho!' : '🥉 Lo lograste.'} Balanceaste el rotor en ${tv(a.runs.length + ' corridas')}. Con ruido de medición, una corrección de ajuste ("trim") es normal en campo.`),
      S.quiz('Tras balancear, la amplitud 1X bajó solo un 30 % y la fase quedó inestable entre corridas. ¿Qué sospecharías?',
        ['Que el balanceo se hizo mal y hay que repetirlo igual', 'Que el 1X no era (solo) desbalance: revisar holgura, resonancia, desalineación o eje doblado antes de seguir', 'Que falta poner más masa'], 1,
        'Correcto. Antes de balancear hay que confirmar que el problema es desbalance (1X radial dominante, fase estable, ~90° entre H y V). El balanceo no corrige otras fallas.'),
    ],
    conclusion: { title: '🏆 Desafío superado', rows: [['Buenas prácticas', 'Verificar el diagnóstico, masa de prueba adecuada, repetir lecturas, registrar todo'], ['Siguiente paso', 'Aplica el diagnóstico completo en la escena "Diagnóstico de máquina"']] },
  },
];
