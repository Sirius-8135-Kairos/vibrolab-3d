// Catálogo didáctico de fallas
export const FAULTS = [
  {
    key: 'unbalance', group: 'Rotor', name: 'Desbalance (impulsor)',
    causa: 'Distribución no uniforme de la masa respecto al eje de giro: desgaste, corrosión o acumulación de material en el impulsor, pérdida de pesas de balanceo, ensamble excéntrico.',
    firma: 'Pico dominante a <b>1X</b> RPM en dirección radial con armónicos muy bajos. La fuerza crece con el cuadrado de la velocidad (F = m·e·ω²): sube las RPM y observa cómo crece 1X.',
    fase: 'Fase 1X estable. ≈ 90° entre H y V del mismo cojinete (órbita circular/elíptica). Fases radiales similares entre cojinetes (desbalance estático). Al ser un impulsor en voladizo aparece también 1X axial en fase.',
    dir: 'Radial; H suele ser mayor que V (menor rigidez horizontal).',
    accion: 'Balanceo dinámico en sitio o en taller; limpiar/inspeccionar el impulsor.',
  },
  {
    key: 'bentShaft', group: 'Rotor', name: 'Eje doblado (bomba)',
    causa: 'Flexión permanente del eje por golpes, montaje forzado, calentamiento no uniforme o sobrecarga.',
    firma: 'Alta vibración <b>1X axial</b> (y algo de 2X si la flecha está cerca del acople). Se confunde fácilmente con desbalance o desalineación.',
    fase: 'Diferencia ≈ <b>180° axial</b> entre los dos cojinetes del mismo rotor (3 y 4). Fase radial similar a desbalance.',
    dir: 'Axial dominante.',
    accion: 'Medir runout con comparador; enderezar o reemplazar el eje.',
  },
  {
    key: 'misAngular', group: 'Alineación', name: 'Desalineación angular',
    causa: 'Las líneas centrales de los ejes se cruzan formando un ángulo en el acople.',
    firma: 'Alta vibración <b>1X axial</b>, acompañada de 2X y 3X axiales. Radial relativamente baja.',
    fase: '≈ <b>180° axial a través del acople</b> (cojinete 2 vs 3).',
    dir: 'Axial en los cojinetes cercanos al acople (2 y 3).',
    accion: 'Alineación láser o con comparadores; verificar tolerancias del acople.',
  },
  {
    key: 'misParallel', group: 'Alineación', name: 'Desalineación paralela (offset)',
    causa: 'Ejes paralelos pero desplazados entre sí (offset) en el plano vertical u horizontal.',
    firma: 'Alta vibración <b>2X radial</b> (a menudo mayor que 1X), con 3X y 4X. Órbita en forma de "banana" u "ocho".',
    fase: '≈ <b>180° radial a través del acople</b>. Vibración direccional (H y V con fase de 0° o 180°, no 90°).',
    dir: 'Radial en los cojinetes 2 y 3.',
    accion: 'Corregir alineación (calzas/movimiento horizontal), revisar crecimiento térmico.',
  },
  {
    key: 'softFoot', group: 'Soportes y estructura', name: 'Pata coja (motor)',
    causa: 'Una pata del motor no asienta plano sobre la base; al apretar el perno se distorsiona la carcasa.',
    firma: '1X elevado, sobre todo <b>vertical</b> en el motor; puede aparecer <b>2×LF</b> (frecuencia de red ×2) por distorsión del entrehierro.',
    fase: 'Gran diferencia de fase vertical entre la pata y la base. La vibración cambia mucho al aflojar el perno afectado.',
    dir: 'Vertical en el motor (cojinetes 1 y 2).',
    accion: 'Medir con galgas el juego en cada pata (< 0.05 mm); corregir con calzas antes de alinear.',
  },
  {
    key: 'looseness', group: 'Soportes y estructura', name: 'Holgura mecánica (cojinete 4)',
    causa: 'Ajuste flojo del rodamiento en el alojamiento o en el eje, pernos de pedestal sueltos, grietas.',
    firma: 'Serie larga de <b>armónicos de 1X</b> (hasta 10X) y <b>subarmónicos 0.5X, 1.5X, 2.5X…</b>. Forma de onda truncada con impactos; factor de cresta alto.',
    fase: 'Fase errática / inestable entre mediciones sucesivas.',
    dir: 'Radial, típicamente mayor en vertical.',
    accion: 'Revisar torque de pernos, ajuste del alojamiento (tolerancias), grietas en el pedestal.',
  },
  {
    key: 'resonance', group: 'Soportes y estructura', name: 'Resonancia (pedestal de bomba)',
    causa: 'Una frecuencia natural del soporte coincide con una frecuencia de excitación (aquí fn ≈ 28 Hz = 1680 CPM, horizontal). Se modela como pérdida de rigidez/amortiguamiento del pedestal.',
    firma: 'Amplificación grande de 1X (y del ruido) cerca de fn: aparece una <b>joroba</b> en el espectro. Varía las RPM y observa el pico de amplitud al pasar por 1680 RPM.',
    fase: '<b>Cambio de fase de ~180°</b> al cruzar la resonancia (90° justo en fn).',
    dir: 'Horizontal en los cojinetes 3 y 4 (muy direccional).',
    accion: 'Prueba de impacto (bump test); cambiar rigidez/masa del soporte o la velocidad de operación.',
  },
  {
    key: 'bpfo', group: 'Rodamientos', name: 'Defecto en pista externa (BPFO)',
    causa: 'Picadura/descascarado (spalling) en la pista exterior, normalmente en la zona de carga.',
    firma: 'Picos <b>no síncronos</b> en BPFO (≈ 3.58X para el 6205) y sus armónicos. Sin bandas laterales (la pista externa no gira). En el <b>espectro de envolvente</b> aparece claro BPFO y armónicos.',
    fase: 'No aplica (frecuencia no síncrona).',
    dir: 'Radial (zona de carga, normalmente vertical).',
    accion: 'Tendencia de envolvente/aceleración; planificar cambio de rodamiento; revisar lubricación y carga.',
  },
  {
    key: 'bpfi', group: 'Rodamientos', name: 'Defecto en pista interna (BPFI)',
    causa: 'Daño en la pista interior, que gira con el eje y entra/sale de la zona de carga en cada vuelta.',
    firma: 'Picos en BPFI (≈ 5.42X) y armónicos con <b>bandas laterales a ±1X</b> (modulación por la rotación del defecto a través de la zona de carga).',
    fase: 'No aplica.',
    dir: 'Radial.',
    accion: 'Cambio de rodamiento; verificar ajuste en el eje y causas (desalineación, sobrecarga).',
  },
  {
    key: 'bsf', group: 'Rodamientos', name: 'Defecto en elemento rodante (BSF)',
    causa: 'Daño en una bola/rodillo; el defecto impacta ambas pistas en cada giro de la bola.',
    firma: 'Picos en BSF (≈ 2.36X) y especialmente <b>2×BSF</b>, con <b>bandas laterales a ±FTF</b> (la bola viaja con la jaula).',
    fase: 'No aplica.',
    dir: 'Radial.',
    accion: 'Cambio de rodamiento; investigar contaminación y lubricación.',
  },
  {
    key: 'ftf', group: 'Rodamientos', name: 'Defecto de jaula (FTF)',
    causa: 'Jaula dañada o desgastada; elementos rodantes con espaciado irregular.',
    firma: 'Componente <b>subsíncrona en FTF</b> (≈ 0.40X) y armónicos; puede modular otras frecuencias (bandas ±FTF alrededor de 1X).',
    fase: 'No aplica.',
    dir: 'Radial.',
    accion: 'Cambio de rodamiento a la brevedad (falla de jaula evoluciona rápido).',
  },
  {
    key: 'oilWhirl', group: 'Lubricación / cojinetes', name: 'Remolino de aceite (oil whirl)',
    causa: 'Inestabilidad de la película de aceite en cojinetes de deslizamiento con carga ligera, holgura excesiva o viscosidad inadecuada. (Se incluye como caso didáctico).',
    firma: 'Componente <b>subsíncrona a 0.40–0.48X</b> (aquí 0.44X). Si coincide con la primera velocidad crítica se "bloquea" (oil whip).',
    fase: 'Órbita con lazos internos, precesión directa (en el sentido de giro).',
    dir: 'Radial.',
    accion: 'Revisar holgura y precarga del cojinete, temperatura/viscosidad del aceite; usar cojinetes de lóbulos o zapatas basculantes.',
  },
  {
    key: 'electrical', group: 'Eléctricas', name: 'Falla eléctrica (excentricidad / rotor)',
    causa: 'Entrehierro desigual (estator excéntrico, rotor excéntrico) o barras de rotor dañadas.',
    firma: 'Pico a <b>2×LF</b> (120 Hz con red de 60 Hz, 100 Hz con 50 Hz) y 1X con <b>bandas laterales a la frecuencia de paso de polos</b> (Fp = deslizamiento × polos). Ojo: 2×LF está muy cerca de 4X en un motor de 4 polos: se necesita buena resolución.',
    fase: '—',
    dir: 'Radial en el motor.',
    accion: '<b>Prueba clave:</b> desenergiza el motor (casilla "Motor energizado"): la vibración eléctrica desaparece instantáneamente; la mecánica decae con la velocidad.',
  },
  {
    key: 'cavitation', group: 'Proceso', name: 'Cavitación (bomba)',
    causa: 'La presión de succión cae por debajo de la presión de vapor (NPSH disponible < requerido); colapso de burbujas sobre el impulsor.',
    firma: '<b>Ruido de banda ancha</b> aleatorio en alta frecuencia (piso del espectro elevado) y aumento de la frecuencia de paso de álabes (6X, 6 álabes). Forma de onda aleatoria; suena como "grava".',
    fase: 'Inestable.',
    dir: 'Radial y axial en la bomba, mayor junto al impulsor (cojinete 4).',
    accion: 'Verificar NPSH, filtros/válvulas de succión, nivel del tanque, punto de operación.',
  },
];

export const GENERAL_INFO = `
<h4>¿Cómo usar el simulador?</h4>
<p>La máquina es un <b>motor eléctrico de inducción</b> acoplado a una <b>bomba centrífuga</b> en voladizo (6 álabes) con rodamientos SKF 6205.
Hay 4 puntos de medición (cojinetes 1–4) y 3 direcciones: <b>H</b> horizontal, <b>V</b> vertical y <b>A</b> axial.</p>
<span class="k">Flujo de análisis sugerido</span>
<ul>
<li>Revisa el <b>valor global</b> y la zona ISO 10816-3 de cada punto (tabla).</li>
<li>Identifica en el <b>espectro</b> las frecuencias dominantes (activa marcadores nX, rodamientos y 2×LF).</li>
<li>Compara direcciones (H/V/A) y cojinetes: ¿dónde es máxima la vibración?</li>
<li>Usa la <b>fase 1X</b> para diferenciar desbalance, desalineación y eje doblado.</li>
<li>Usa la <b>forma de onda</b> (factor de cresta) y el <b>espectro de envolvente</b> para impactos y rodamientos.</li>
<li>La <b>órbita</b> muestra el movimiento del eje: circular (desbalance), banana/ocho (desalineación), lazos internos (remolino).</li>
</ul>
<p class="hint">Activa "Vista interna" en la escena 3D para ver rodamientos, impulsor y rotor.</p>`;
