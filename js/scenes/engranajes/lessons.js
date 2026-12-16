// Lecciones: engranajes y correas
import { Steps as S } from '../../core/guide.js';
const tv = (v) => `<span class="tv">${v}</span>`;
const f2 = (v) => v.toFixed(2);

export const LESSONS = [
  {
    id: 'gmf', title: '1 · Frecuencia de engrane (GMF)', setup: { mode: 'gear', fault: 'none', zoom: 'full' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Reconocer la frecuencia de engrane, la firma "normal" de cualquier reductor.</div>`,
    steps: [
      S.info((a) => `Cada vez que un diente del piñón entra en contacto se produce un pequeño pulso de fuerza. Con z₁ = ${a.p.z1} dientes girando a f₁ = ${f2(a.G().f1)} Hz:<br><b>GMF = z₁ × f₁ = z₂ × f₂ = ${tv(f2(a.G().gmf) + ' Hz')}</b>.<br>Búscala en el espectro.`, '#cvSpec'),
      S.when((a) => a.p.z1 >= 30, (a) => `👉 Sube los <b>dientes del piñón</b> a 30 o más. La GMF ahora es ${tv(f2(a.G().gmf) + ' Hz')}: se mueve proporcionalmente.`, '#z1'),
      S.quiz('Un reductor sano muestra un pico en GMF y otros más pequeños en 2×GMF y 3×GMF. ¿Es eso un problema?', ['Sí, hay que cambiarlo', 'No: la GMF y armónicos bajos son normales; preocupa si crecen o aparecen bandas laterales', 'Solo si GMF > 1000 Hz'], 1,
        'Correcto. Siempre hay GMF por la deformación de los dientes bajo carga. Se vigila su tendencia, sus armónicos y sus bandas laterales.'),
    ],
    conclusion: { title: '✅ GMF', rows: [['GMF', 'z₁·f₁ = z₂·f₂'], ['Normal', 'GMF y armónicos bajos y estables'], ['Vigilar', 'Crecimiento de 2×GMF, 3×GMF y bandas laterales']] },
  },
  {
    id: 'sidebands', title: '2 · Bandas laterales: ¿cuál engrane falla?', setup: { mode: 'gear', fault: 'ecc', zoom: 'gmf', hidden: false },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Usar la separación de las bandas laterales para saber qué engrane tiene el problema.</div>`,
    steps: [
      S.info((a) => `Alrededor de la GMF aparecen picos laterales simétricos. Pasa el ratón sobre ellos y mide su separación respecto a GMF.<br>Recuerda: f₁ (piñón) = ${tv(f2(a.G().f1) + ' Hz')}, f₂ (rueda) = ${tv(f2(a.G().f2) + ' Hz')}.`, '#cvSpec'),
      S.quiz('La separación de las bandas laterales coincide con…', ['f₁: el problema está en el piñón', 'f₂: el problema está en la rueda', 'La frecuencia de red'], 1,
        'Correcto. La modulación ocurre una vez por vuelta del engrane defectuoso, por eso las bandas están separadas su frecuencia de giro. Aquí la rueda es excéntrica.'),
      S.info('En la escena 3D la rueda "baila" (excentricidad exagerada): la distancia entre centros varía una vez por vuelta y modula la fuerza de engrane. También crece el pico de 1X de la rueda (f₂).', '#viewport'),
      S.when((a) => a.p.fault === 'wear', '👉 Compara con <b>Desgaste</b>: selecciona esa falla.', '#gfSeg'),
      S.when((a) => a.v.zoom === 'full', '👉 Mira el espectro completo (menú del espectro: <b>Completo</b>). En el desgaste crecen sobre todo los <b>armónicos de GMF</b> (2×, 3×) y el piso de ruido.', '#zoom'),
    ],
    conclusion: { title: '✅ Bandas laterales', rows: [['±f₁', 'Problema en el piñón'], ['±f₂', 'Problema en la rueda'], ['Desgaste', '2×GMF y 3×GMF crecen; piso de ruido'], ['Desalineación', '2×GMF alto con bandas']] },
  },
  {
    id: 'tooth', title: '3 · Diente roto', setup: { mode: 'gear', fault: 'tooth', zoom: 'gmf' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Reconocer un diente roto o agrietado en el tiempo y en la frecuencia.</div>`,
    steps: [
      S.info((a) => `Mira la <b>forma de onda</b>: un <b>impacto</b> fuerte una vez por vuelta del piñón (cada ${tv((1000 / a.G().f1).toFixed(1) + ' ms')}), cuando el diente dañado engrana.`, '#cvWave'),
      S.info((a) => `En el espectro alrededor de GMF aparece una <b>familia ancha</b> de bandas laterales separadas f₁ = ${f2(a.G().f1)} Hz. Un evento breve y repetitivo genera muchas bandas.`, '#cvSpec'),
      S.quiz('¿Qué herramienta es más clara para un diente roto en etapa temprana?', ['El valor global de velocidad', 'La forma de onda (impactos por vuelta) y la envolvente', 'Solo el pico de GMF'], 1,
        'Correcto. Un diente roto apenas cambia el global; la forma de onda en aceleración muestra el impacto y su periodicidad identifica el engrane.'),
    ],
    conclusion: { title: '✅ Diente roto', rows: [['Tiempo', 'Impacto una vez por vuelta del engrane dañado'], ['Frecuencia', 'Muchas bandas laterales a ±f del engrane dañado'], ['Acción', 'Inspección; reemplazo del par']] },
  },
  {
    id: 'belts', title: '4 · Correas y poleas', setup: { mode: 'belt', bfault: 'worn' },
    intro: `<div class="gsym">🎯 <b>Objetivo</b><br>Reconocer los problemas típicos de transmisiones por correa.</div>`,
    steps: [
      S.info((a) => `La frecuencia de paso de correa es <b>f<sub>b</sub> = π·d₁·f₁ / L = ${tv(f2(a.B().fb) + ' Hz')}</b>: cuántas veces por segundo pasa un punto de la correa por un mismo lugar (mira la marca amarilla). Es <b>subsíncrona</b>, menor que la velocidad de ambas poleas.`, '#ftiles'),
      S.quiz('Con la correa gastada, ¿qué componentes destacan en el espectro?', ['1X del motor', 'f<sub>b</sub> y sus armónicos (a menudo 2×f<sub>b</sub> es el mayor)', 'GMF'], 1,
        'Correcto. Una correa gastada, agrietada o mal tensada produce f<sub>b</sub> y armónicos; 2×f<sub>b</sub> suele dominar porque cada defecto pasa por dos poleas.', '#cvSpec'),
      S.when((a) => a.p.bfault === 'ecc', '👉 Selecciona <b>Polea excéntrica</b>.', '#bfSeg'),
      S.info((a) => `Ahora domina la <b>1X de la polea conducida</b> (${tv(f2(a.B().f2) + ' Hz')}), muy direccional en la línea de las correas. Se confunde con desbalance: la clave es la dirección y que no se corrige balanceando.`, '#cvSpec'),
      S.when((a) => a.p.bfault === 'mis', '👉 Selecciona <b>Poleas desalineadas</b>: suben 1X de ambas poleas, sobre todo en <b>axial</b>.', '#bfSeg'),
    ],
    conclusion: { title: '✅ Correas', rows: [['f<sub>b</sub>', 'π·d₁·f₁/L (subsíncrona)'], ['Correa gastada', 'f<sub>b</sub>, 2f<sub>b</sub>, 3f<sub>b</sub>'], ['Polea excéntrica', '1X de la polea, en la línea de las correas'], ['Desalineación', '1X axial alto']] },
  },
];
