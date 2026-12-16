// Lecciones: rodamiento ampliado
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const f2 = (v) => v.toFixed(2);
const HIDDEN = ['outer', 'inner', 'ball', 'cage'][Math.floor(Math.random() * 4)];

export const LESSONS = [
  {
    id: 'kinematics', title: '1 · Cinemática del rodamiento', setup: { defect: 'none', stage: 2 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Entender de dónde salen las frecuencias de defecto FTF, BSF, BPFO y BPFI.</div>
      <p>Ves un rodamiento de bolas <b>SKF 6205</b> ampliado 20 veces. El <b>anillo interior</b> gira con el eje (marca blanca); el <b>exterior</b> está fijo en el alojamiento.</p>`,
    steps: [
      S.info('Observa la <b>jaula</b> (dorada) con las bolas: gira en el mismo sentido que el eje pero <b>más despacio</b>. Las bolas, además, giran sobre sí mismas (mira su franja oscura) en sentido contrario.', '#viewport'),
      S.quiz('Aproximadamente, ¿a qué fracción de la velocidad del eje gira la jaula?', ['≈ 0.1', '≈ 0.4', '≈ 1.0', '≈ 2.4'], 1,
        'Correcto: FTF ≈ 0.4 × f₁. Las bolas "ruedan" entre una pista que gira y otra fija, así que avanzan a menos de la mitad de la velocidad del eje.', '#ftiles'),
      S.info((a) => `Cada vez que una bola pasa por un punto de la pista exterior se produce un "golpe": con ${a.p.g.n} bolas pasando a la velocidad de la jaula, <b>BPFO = n × (f₁ − f<sub>jaula</sub>)</b>… = ${tv(f2(a.F().BPFO) + ' Hz')} = ${tv(f2(a.F().BPFO / a.f1()) + 'X')}.`, '#ftiles'),
      S.when((a) => a.p.g.n >= 12, (a) => `👉 Sube el <b>número de bolas</b> a 12 o más. BPFO = ${tv(f2(a.F().BPFO / a.f1()) + 'X')}, BPFI = ${tv(f2(a.F().BPFI / a.f1()) + 'X')}.`, '#n'),
      S.quiz((a) => `Suma BPFO + BPFI en órdenes (${f2(a.F().BPFO / a.f1())} + ${f2(a.F().BPFI / a.f1())}). ¿Qué obtienes?`, ['2 × FTF', 'El número de bolas n', '1X'], 1,
        'Exacto: BPFO + BPFI = n × f₁. Es un truco útil para estimar el número de bolas cuando no se conoce la geometría.', '#ftiles'),
      S.when((a) => a.p.g.alpha >= 30, '👉 Ahora aumenta el <b>ángulo de contacto α</b> a 30° o más (rodamientos de contacto angular). Observa cómo se separan menos BPFO y BPFI: el término r = (d/D)·cos α disminuye.', '#alpha'),
      S.info('Regla de campo sin datos de geometría: <b>BPFO ≈ 0.4·n·f₁</b> y <b>BPFI ≈ 0.6·n·f₁</b>. Para un diagnóstico serio usa siempre la geometría del fabricante.', '#ftiles'),
    ],
    conclusion: { title: '✅ Cinemática', rows: [['FTF', 'Jaula ≈ 0.4X (subsíncrona)'], ['BSF', 'Giro de la bola; un defecto golpea 2 veces por giro (2×BSF)'], ['BPFO', 'Paso de bolas por la pista exterior (no síncrona)'], ['BPFI', 'Paso de bolas por la pista interior (no síncrona)'], ['Propiedad', 'BPFO + BPFI = n·f₁']] },
  },
  {
    id: 'envelope', title: '2 · Demodulación: el espectro de envolvente', setup: { defect: 'outer', stage: 2, proc: 'raw', smode: 'acc', sfmax: '600', lo: 1800, hi: 3600 },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Detectar un defecto temprano en la pista exterior con la técnica de envolvente, paso a paso.</div>`,
    steps: [
      S.info((a) => `Hay un pequeño defecto en la pista exterior (etapa 2). En el <b>espectro de aceleración 0–600 Hz</b> busca BPFO = ${tv(f2(a.F().BPFO) + ' Hz')}: casi no se ve nada. Los impactos son muy cortos y su energía está en alta frecuencia.`, '#cvSpec'),
      S.select('sfmax', '5000', '👉 Abre el rango del espectro a <b>0–5000 Hz</b>.'),
      S.info('¿Ves la "<b>joroba</b>" alrededor de 2.6 kHz? Es una <b>resonancia</b> del rodamiento/alojamiento que los impactos excitan como un martillo a una campana. La información de "cada cuánto golpea" está en cómo se modula esa resonancia.', '#cvSpec'),
      S.select('proc', 'bp', '👉 Paso 1 de la demodulación: en el gráfico de tiempo elige <b>2 · Filtrada pasa-banda</b>. Se conserva solo la banda de la resonancia (panel derecho: filtro).'),
      S.select('proc', 'env', '👉 Paso 2: elige <b>3 · Envolvente</b>. Se "rectifica" la señal y se extrae su contorno: cada impacto se convierte en un pulso.'),
      S.when((a) => a.v.smode === 'env' && +a.v.sfmax <= 600, '👉 Paso 3: cambia el espectro a <b>Espectro de envolvente</b> y el rango a <b>0–600 Hz</b> (o menos).', '#smode'),
      S.info((a) => `¡Ahí está! Picos en <b>BPFO</b> (${f2(a.F().BPFO)} Hz) y sus armónicos, alineados con los marcadores. El espectro de envolvente muestra la <b>frecuencia de repetición</b> de los impactos.`, '#cvSpec'),
      S.when((a) => a.v.lo >= 4000, '👉 Experimento: mueve la <b>banda inferior</b> del filtro a 4000 Hz o más (fuera de la resonancia).', '#lo'),
      S.quiz('¿Qué le pasó al espectro de envolvente?', ['Mejoró', 'Los picos de BPFO casi desaparecen: la banda ya no contiene la resonancia excitada', 'No cambió'], 1,
        'Correcto. Elegir bien la banda de demodulación es clave: debe contener la resonancia que excitan los impactos.'),
      S.when((a) => a.v.lo <= 2000 && a.v.hi >= 3000, '👉 Devuelve la banda a ~1800–3600 Hz.', '#lo'),
    ],
    conclusion: { title: '✅ Envolvente', rows: [['1', 'Filtrar pasa-banda alrededor de la resonancia excitada'], ['2', 'Rectificar / extraer la envolvente (Hilbert)'], ['3', 'FFT de la envolvente → frecuencia de repetición de impactos'], ['Uso', 'Detección temprana de defectos de rodamientos y engranajes']] },
  },
  {
    id: 'stages', title: '3 · Las cuatro etapas de falla', setup: { defect: 'outer', stage: 1, proc: 'raw', smode: 'env', sfmax: '600' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Ver cómo evoluciona la firma de un defecto de pista exterior desde su origen hasta la falla.</div>`,
    steps: [
      S.info((a) => `${a.stageDesc()}<br><br>Fíjate en el espectro de envolvente y en el factor de cresta (${tv(f2(a.cf()))}).`, '#stage'),
      S.when((a) => a.p.stage === 2, (a) => `👉 Pasa a la <b>etapa 2</b>. ${a.stageDesc()}`, '#stage'),
      S.when((a) => a.p.stage === 3, (a) => `👉 Pasa a la <b>etapa 3</b>. ${a.stageDesc()} Factor de cresta: ${tv(f2(a.cf()))}.`, '#stage'),
      S.select('smode', 'acc', '👉 Cambia a <b>Espectro de aceleración</b> (0–600 Hz): en etapa 3 ya se ven BPFO y armónicos sin demodular.'),
      S.when((a) => a.p.stage === 4, (a) => `👉 Pasa a la <b>etapa 4</b>. ${a.stageDesc()} Factor de cresta: ${tv(f2(a.cf()))}.`, '#stage'),
      S.quiz('En la etapa 4 el factor de cresta bajó aunque el rodamiento está peor. ¿Por qué?', ['Porque el defecto se reparó solo', 'Porque el ruido aleatorio sube el RMS más que el pico: los impactos individuales se "ahogan"', 'Error del sensor'], 1,
        'Correcto. Por eso la tendencia del factor de cresta sube y luego baja: hay que mirarla junto con el RMS y la envolvente.'),
      S.quiz('¿En qué etapa conviene planificar el cambio del rodamiento?', ['Etapa 1', 'Etapas 2–3, con tiempo para planificar', 'Etapa 4'], 1,
        'Exacto: detectar en etapa 2 (envolvente) da semanas o meses para planificar; en etapa 4 el riesgo de falla catastrófica es alto.'),
    ],
    conclusion: { title: '✅ Etapas', rows: [['Etapa 1', 'Ultrasonido / HFD'], ['Etapa 2', 'Envolvente: frecuencias de defecto claras'], ['Etapa 3', 'Frecuencias de defecto en el espectro normal; planificar'], ['Etapa 4', 'Ruido de banda ancha, 1X sube; falla inminente']] },
  },
  {
    id: 'identify', title: '4 · Desafío: identifica el defecto', setup: { defect: HIDDEN, stage: 3, proc: 'env', smode: 'env', sfmax: '300', hidden: true },
    intro: `<div class="gsym">🏆 <b>Desafío</b><br>El rodamiento tiene un defecto oculto (etapa 3). Usa el espectro de envolvente, los marcadores y la forma de onda para identificarlo.</div>`,
    steps: [
      S.info('Pistas: ¿hay picos en FTF, BSF/2×BSF, BPFO o BPFI? ¿Tienen bandas laterales a ±1X o a ±FTF? ¿La forma de onda de la envolvente está modulada? Pasa el ratón por el espectro para medir.', '#cvSpec'),
      S.quiz('¿Dónde está el defecto?', ['Pista exterior (BPFO)', 'Pista interior (BPFI con bandas ±1X)', 'Bola (2×BSF con bandas ±FTF)', 'Jaula (FTF)'], ['outer', 'inner', 'ball', 'cage'].indexOf(HIDDEN),
        'Correcto. Activa "Sano/…" en el panel izquierdo para compararlo con otros defectos.'),
    ],
    conclusion: { title: '🏆 Defecto identificado', rows: [['Siguiente', 'Aplica esto en la escena "Diagnóstico de máquina" (casos 8–11)']] },
  },
];
