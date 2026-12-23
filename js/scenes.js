// Registro de escenas del laboratorio
export const MODULES = [
  { id: 'intro', name: 'Comienza aquí', desc: 'Aprende a usar la interfaz en 3 minutos: vista 3D, paneles, gráficos y lecciones guiadas.' },
  { id: 'fund', name: 'Fundamentos', desc: 'Los conceptos físicos y de procesamiento de señal sobre los que se apoya todo el análisis.' },
  { id: 'corr', name: 'Corrección', desc: 'Del diagnóstico a la solución: procedimientos de campo.' },
  { id: 'diag', name: 'Diagnóstico integrador', desc: 'Aplica todo lo aprendido en una máquina completa con fallas reales.' },
  { id: 'comp', name: 'Componentes', desc: 'Escenas dedicadas a cada elemento de máquina.' },
  { id: 'pdm', name: 'Mantenimiento predictivo', desc: 'Rutas, tendencias y decisiones de intervención.' },
];

export const SCENES = [
  {
    id: 'inicio', module: 'intro', order: 0, status: 'ok', icon: '👋', minutes: 3, lessons: 1,
    title: 'Inicio rápido de la interfaz',
    concepts: ['Vista 3D', 'Paneles', 'Gráficos', 'Lecciones guiadas'],
    desc: 'Recorrido por los paneles típicos de cada escena y cómo interactuar con la vista 3D y los controles.',
  },
  {
    id: 'resonancia', module: 'fund', order: 1, status: 'ok', icon: '🌀', minutes: 40, lessons: 6,
    title: 'Masa-resorte-amortiguador',
    concepts: ['Frecuencia natural', 'Resonancia', 'Fase 0° → 90° → 180°', 'Amortiguamiento', 'Aislamiento', 'Desplazamiento / velocidad / aceleración', 'Envolvente'],
    desc: 'El modelo de un grado de libertad: por qué las máquinas amplifican la vibración cerca de su frecuencia natural.',
  },
  {
    id: 'dosgdl', module: 'fund', order: 1.5, status: 'ok', icon: '🔀', minutes: 30, lessons: 4,
    title: 'Sistema de 2 grados de libertad (H–V)',
    concepts: ['2 frecuencias naturales', 'Órbita y precesión', 'Fase H–V', 'Desplazamiento / velocidad / aceleración', 'Envolvente y batido'],
    desc: 'Una masa que vibra en horizontal y vertical: cómo se relacionan ambas direcciones en fase, amplitud, magnitud medida y envolvente.',
  },
  {
    id: 'espectro', module: 'fund', order: 2, status: 'ok', icon: '📊', minutes: 35, lessons: 6,
    title: 'De la señal al espectro',
    concepts: ['Descomposición de Fourier', 'Tiempo vs frecuencia', 'Resolución Δf', 'Ventanas y fuga', 'Aliasing', 'Pico / pico-pico / RMS'],
    desc: 'Cómo funciona la FFT de un analizador y cómo configurarlo para no engañarse.',
  },
  {
    id: 'montaje', module: 'fund', order: 2.5, status: 'ok', icon: '🧲', minutes: 25, lessons: 3,
    title: 'Montaje y ubicación del sensor',
    concepts: ['Resonancia de montaje', 'Perno / adhesivo / imán / mano', 'Rango útil', 'Zona de carga', 'Camino de transmisión'],
    desc: 'Cómo la fijación del acelerómetro y el punto de medición cambian lo que ve el analizador, sobre todo en alta frecuencia.',
  },
  {
    id: 'balanceo', module: 'corr', order: 3, status: 'ok', icon: '⚖️', minutes: 30, lessons: 2,
    title: 'Balanceo en sitio',
    concepts: ['Método de masa de prueba', 'Coeficiente de influencia', 'Diagrama polar', 'Tolerancia ISO 21940'],
    desc: 'Balancea un rotor en un plano con el método vectorial de coeficientes de influencia.',
  },
  {
    id: 'balanceo2p', module: 'corr', order: 3.5, status: 'ok', icon: '⚖️', minutes: 45, lessons: 4,
    title: 'Balanceo en dos planos',
    concepts: ['Desbalance estático, de par y dinámico', 'Matriz de influencia 2×2', 'W = −α⁻¹·O paso a paso', 'Efecto cruzado'],
    desc: 'Un rotor largo con dos discos de corrección y dos cojinetes medidos: por qué un plano no basta y cómo corregir en dos.',
  },
  {
    id: 'diagnostico', module: 'diag', order: 4, status: 'ok', icon: '🏭', minutes: 100, lessons: 16,
    title: 'Diagnóstico de máquina: motor + bomba',
    concepts: ['14 fallas', 'Espectro, fase, forma de onda, órbita', 'ISO 10816-3', 'Casos de estudio'],
    desc: 'Máquina completa con desbalance, desalineación, holgura, rodamientos, resonancia, fallas eléctricas y más.',
  },
  {
    id: 'resmaquina', module: 'diag', order: 4.5, status: 'ok', icon: '📈', minutes: 30, lessons: 4,
    title: 'Resonancia en una máquina',
    concepts: ['1X direccional', 'Cambio de fase', 'Arranque y parada', 'Margen de separación', 'Balancear o rigidizar'],
    desc: 'Dos ventiladores con el mismo 1X alto: uno está desbalanceado y el otro en resonancia. Reconócela en la ruta, confírmala y corrígela.',
  },
  {
    id: 'rodamiento', module: 'comp', order: 5, status: 'ok', icon: '⚙️', minutes: 35, lessons: 4,
    title: 'Rodamiento ampliado', concepts: ['Cinemática', 'BPFO/BPFI/BSF/FTF', 'Envolvente', 'Etapas de falla'],
    desc: 'Un rodamiento ×20 con geometría editable: de dónde salen las frecuencias de defecto y cómo detectarlas con la envolvente.',
  },
  {
    id: 'motor', module: 'comp', order: 5.5, status: 'ok', icon: '⚡', minutes: 35, lessons: 4,
    title: 'Motor eléctrico y análisis de corriente (MCSA)', concepts: ['Deslizamiento', 'Barras rotas f_L(1 ± 2s)', 'Excentricidad', '2f_L frente a 2X', 'Prueba de corte'],
    desc: 'Un motor de inducción en corte: campo giratorio, jaula de ardilla, espectro de corriente en dB y la vibración de origen eléctrico.',
  },
  {
    id: 'bomba', module: 'comp', order: 6.5, status: 'ok', icon: '💧', minutes: 40, lessons: 5,
    title: 'Bombas y ventiladores', concepts: ['Curva y punto de operación', 'BEP y rango preferente', 'Paso de álabes (BPF)', 'Cavitación y NPSH', 'Recirculación y pérdida rotativa'],
    desc: 'Una bomba centrífuga (y un ventilador) con su curva de operación: cómo el caudal, la succión y la geometría generan vibración hidráulica.',
  },
  {
    id: 'turbo', module: 'comp', order: 6, status: 'ok', icon: '🌪️', minutes: 30, lessons: 3,
    title: 'Turbomáquina y cojinetes de deslizamiento', concepts: ['Sondas de proximidad', 'Bode / Nyquist', 'Cascada', 'Oil whirl / whip'],
    desc: 'Arranque de un compresor: velocidad crítica, línea central del eje e inestabilidades de la película de aceite.',
  },
  {
    id: 'engranajes', module: 'comp', order: 7, status: 'ok', icon: '🔩', minutes: 30, lessons: 4,
    title: 'Engranajes y correas', concepts: ['Frecuencia de engrane', 'Bandas laterales', 'Diente roto', 'Frecuencia de correa'],
    desc: 'Un reductor y una transmisión por correa: GMF, bandas laterales y fallas típicas de correas y poleas.',
  },
  {
    id: 'alineacion', module: 'corr', order: 8, status: 'ok', icon: '📏', minutes: 30, lessons: 3,
    title: 'Alineación de ejes', concepts: ['Pata coja', 'Láser', 'Calzas', 'Tolerancias'],
    desc: 'Corrige la pata coja y alinea un motor con láser: calzas y movimientos por triángulos semejantes.',
  },
  {
    id: 'impacto', module: 'corr', order: 9, status: 'ok', icon: '🔨', minutes: 25, lessons: 3,
    title: 'Prueba de impacto', concepts: ['Martillo instrumentado', 'FRF', 'Coherencia', 'Formas modales'],
    desc: 'Golpea un pedestal con el martillo instrumentado, obtén la FRF y descubre si opera en resonancia.',
  },
  {
    id: 'planta', module: 'pdm', order: 10, status: 'ok', icon: '🗺️', minutes: 30, lessons: 3,
    title: 'Planta: ruta predictiva', concepts: ['Tendencias', 'Alarmas ISO 20816', 'Curva P-F', 'Costos'],
    desc: 'Gestiona 6 máquinas durante 24 meses: rutas, tendencias, detección temprana y decisiones con costos.',
  },
];
