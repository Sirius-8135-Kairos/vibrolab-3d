// Escena de bienvenida: inicio rápido de la interfaz
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';
import { drawSpectrum, drawWave } from '../../core/charts.js';
import { rmsSpectrum } from '../../core/fft.js';
import { Guide, Steps as S } from '../../core/guide.js';
import { markVisited } from '../../core/progress.js';

const $ = (id) => document.getElementById(id);
const CAM0 = [3.4, 2.6, 4.8], TGT0 = [0, 0.9, 0];
const stage = createStage($('viewport'), { camera: CAM0, target: TGT0, floorY: 0, fog: [12, 30], shadowBox: 4 });
const st = { rpm: 1200, ub: 0.2, picked: null, picks: 0, hovered: false, resets: 0 };

// ------------------------------------------------------------------ máquina de ejemplo
const sc = stage.scene, parts = [];
const part = (mesh, name, desc) => { mesh.userData.part = { name, desc }; parts.push(mesh); return mesh; };
addMesh(new THREE.BoxGeometry(3.2, 0.2, 1.2), std('#2b3a4a', 0.6, 0.45), sc, [0.2, 0.1, 0]);
const body = new THREE.Group(); body.position.set(-0.5, 0.85, 0); sc.add(body);
const shellMat = std('#2f6690', 0.45, 0.45);
part(addMesh(cylX(0.45, 0.45, 1.2, 40), shellMat, body), 'Motor', 'Convierte energía eléctrica en giro. Sus cojinetes son puntos de medición típicos.');
addMesh(new THREE.BoxGeometry(1.0, 0.3, 0.7), std('#264f70', 0.5, 0.5), body, [0, -0.45, 0]);
const brgMat = std('#466a8c', 0.5, 0.45);
const brg = part(addMesh(cylX(0.22, 0.22, 0.3, 32), brgMat, sc, [0.9, 0.85, 0]), 'Cojinete', 'Soporta el eje. Aquí se coloca el sensor de vibración (acelerómetro) en H, V y A.');
addMesh(new THREE.BoxGeometry(0.3, 0.55, 0.5), std('#33475b', 0.6, 0.45), sc, [0.9, 0.475, 0]);
const spin = new THREE.Group(); spin.position.set(0, 0.85, 0); sc.add(spin);
addMesh(cylX(0.06, 0.06, 2.2, 16), std('#c0c8d0', 0.95, 0.25), spin, [0.6, 0, 0]);
const fan = new THREE.Group(); fan.position.x = 1.45; spin.add(fan);
part(addMesh(cylX(0.5, 0.5, 0.05, 48), std('#8a96a3', 0.75, 0.35), fan), 'Rotor / ventilador', 'Parte que gira. Un desbalance en él produce vibración a 1X (una vez por vuelta).');
for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const b = addMesh(new THREE.BoxGeometry(0.03, 0.34, 0.12), std('#a7b2bd', 0.7, 0.35), fan, [0.04, Math.cos(a) * 0.28, Math.sin(a) * 0.28]); b.rotation.x = -a; }
const ubMass = addMesh(new THREE.BoxGeometry(0.06, 0.08, 0.08), std('#ff3b30', 0.3, 0.4, { emissive: '#7a0000' }), fan, [-0.04, 0.42, 0]);
const sensor = part(addMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 16), std('#d9dee3', 0.9, 0.25), sc, [0.9, 1.13, 0]), 'Sensor (acelerómetro)', 'Mide la vibración. Su posición y dirección se eligen en cada escena.');
const labels = [];
for (const [txt, pos] of [['Motor', [-0.5, 1.5, 0]], ['Cojinete', [0.9, 1.45, 0.3]], ['Rotor', [1.45, 1.55, 0]]]) {
  const d = document.createElement('div'); d.className = 'blabel'; d.innerHTML = `<b>${txt}</b>`;
  const o = new CSS2DObject(d); o.position.set(...pos); sc.add(o); labels.push(o);
}
stage.pickable(parts, (hit) => {
  const p = hit.object.userData.part; st.picked = p.name; st.picks++;
  parts.forEach((m) => m.material.emissive?.set(m === hit.object ? '#1e4a66' : '#000'));
  $('vpSel').textContent = `Seleccionado: ${p.name}`;
  $('selInfo').innerHTML = `<b>${p.name}</b><br>${p.desc}`;
});

// ------------------------------------------------------------------ controles
const upd = () => {
  st.rpm = +$('rpm').value; st.ub = +$('ub').value / 100;
  $('rpmOut').textContent = `${st.rpm} RPM`; $('ubOut').textContent = `${Math.round(st.ub * 100)} %`;
};
$('rpm').oninput = upd; $('ub').oninput = upd; upd();
$('color').onchange = (e) => shellMat.color.set(e.target.value);
$('labels').onchange = (e) => labels.forEach((l) => (l.visible = e.target.checked));
$('btnReset').onclick = () => { stage.flyTo(CAM0, TGT0); st.resets++; };
const cvS = $('cvSpec');
cvS.addEventListener('mousemove', (e) => { st.hoverX = e.clientX - cvS.getBoundingClientRect().left; st.hovered = true; });
cvS.addEventListener('mouseleave', () => (st.hoverX = null));

// ------------------------------------------------------------------ señal de ejemplo
function signal() {
  const fs = 1024, n = 2048, f1 = st.rpm / 60, x = new Float64Array(n), t0 = performance.now() / 1000;
  const a1 = (0.4 + 6 * st.ub) * (st.rpm / 1800) ** 2;
  for (let i = 0; i < n; i++) {
    const t = t0 + i / fs;
    x[i] = Math.SQRT2 * (a1 * Math.sin(2 * Math.PI * f1 * t) + 0.25 * Math.sin(4 * Math.PI * f1 * t + 1) + 0.15 * Math.sin(10 * Math.PI * f1 * t)) + 0.05 * (Math.random() - 0.5);
  }
  return { x, fs, f1 };
}
let sig = signal();
function draw() {
  const f1 = sig.f1;
  drawSpectrum(cvS, { amp: rmsSpectrum(sig.x), df: sig.fs / sig.x.length, fmax: +$('fmax').value, f1, xUnit: 'Hz', unit: 'Velocidad (mm/s RMS)', unitShort: 'mm/s',
    markers: [1, 2, 3, 4, 5].map((k) => ({ f: k * f1, label: k + 'X', color: '#7f8c9a' })), hoverX: st.hoverX, log: $('logY').checked, minY: 0.2 });
  const w = drawWave($('cvWave'), { y: sig.x, fs: sig.fs, unit: 'mm/s', f1, revs: 5 });
  $('tRpm').innerHTML = `${st.rpm} <small>RPM</small>`; $('tF1').innerHTML = `${f1.toFixed(2)} <small>Hz</small>`;
  $('tOv').innerHTML = `${w.rms.toFixed(2)} <small>mm/s RMS</small>`;
}
$('fmax').onchange = draw; $('logY').onchange = draw;
setInterval(() => { sig = signal(); }, 500);

// ------------------------------------------------------------------ bucle
let ang = 0, last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  ang += dt * (st.rpm / 60) * 0.25 * 2 * Math.PI;           // cámara lenta
  spin.rotation.x = ang;
  ubMass.visible = st.ub > 0.01;
  const sh = 0.03 * st.ub * (st.rpm / 1800) ** 2;
  body.position.y = 0.85 + sh * 0.3 * Math.cos(ang); brg.position.z = sh * Math.sin(ang); sensor.position.z = brg.position.z;
  stage.render(); draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ------------------------------------------------------------------ lección de inicio rápido
const camDist = () => stage.camera.position.distanceTo(stage.controls.target);
const camAz = () => Math.atan2(stage.camera.position.x - stage.controls.target.x, stage.camera.position.z - stage.controls.target.z);
const base = {};
const app = {
  startLesson() {
    $('rpm').value = 1200; $('ub').value = 20; upd(); $('labels').checked = true; labels.forEach((l) => (l.visible = true));
    st.picked = null; st.picks = 0; st.hovered = false; st.resets = 0; $('fmax').value = '200';
  },
};
const mark = (k, fn) => (a) => { if (base[k] === undefined) base[k] = fn(); return base[k]; };
const az0 = mark('az', camAz), d0 = mark('d', camDist), t0 = mark('t', () => stage.controls.target.clone());

const LESSONS = [{
  id: 'quickstart', title: 'Inicio rápido de la interfaz',
  intro: `<div class="gsym">👋 <b>¡Bienvenido a VibroLab 3D!</b><br>Este es el laboratorio virtual de vibraciones mecánicas de Sirius 8135. Cada escena enseña un concepto con una máquina en 3D, gráficos en vivo y lecciones guiadas como esta.</div>
    <p>En 3 minutos aprenderás a moverte por la interfaz. Todas las escenas comparten esta misma estructura.</p>`,
  steps: [
    S.info(`Esta <b>tarjeta de lección</b> te acompañará en cada escena:<ul>
      <li>Arrástrala desde su barra de título si tapa algo.</li><li><b>–</b> la minimiza, <b>☰</b> abre el menú de lecciones, <b>✕</b> la cierra (modo libre).</li>
      <li>Cuando el botón dice <b>"Realiza la acción…"</b>, haz lo que pide el paso: aparecerá <b>✔ ¡Bien hecho!</b> y se activará <b>Siguiente ▶</b>. Tú decides cuándo avanzar.</li><li><b>💡 Pista</b> aparece cuando hay ayuda disponible.</li></ul>
      Lo que debes mirar o tocar se marca con un <b>borde amarillo pulsante</b>.`, '#guide .gh'),
    S.info('La <b>cabecera</b>: a la izquierda, <b>← Laboratorio</b> vuelve al menú de escenas. A la derecha, <b>📘 Lecciones guiadas</b> reabre las lecciones si las cerraste, y un resumen del estado de la escena.', '#hdr'),
    S.when(() => Math.abs(camAz() - az0()) > 0.35, '🖱 <b>Rotar la vista:</b> mantén pulsado el <b>botón izquierdo</b> sobre la escena 3D y arrastra hacia un lado.', '#viewport'),
    S.when(() => Math.abs(camDist() / d0() - 1) > 0.2, '🖱 <b>Acercar / alejar:</b> gira la <b>rueda del ratón</b> sobre la escena (o pellizca en un panel táctil).', '#viewport'),
    S.when(() => stage.controls.target.distanceTo(t0()) > 0.25, '🖱 <b>Desplazar:</b> mantén pulsado el <b>botón derecho</b> y arrastra para mover la vista lateralmente.', '#viewport',
      'En portátiles sin botón derecho: mantén pulsadas las teclas Ctrl o Mayús mientras arrastras con el botón izquierdo.'),
    S.when(() => st.resets > 0, '¿Te perdiste? Pulsa <b>⟲ Restablecer vista</b> en el panel izquierdo. (En las escenas, a veces hay botones de vistas predefinidas).', '#btnReset'),
    S.when(() => st.picked === 'Cojinete', '🖱 <b>Seleccionar:</b> haz <b>clic</b> sobre el <b>cojinete</b> (la pieza con la etiqueta "Cojinete"). El cursor cambia a una mano sobre las piezas seleccionables.', '#viewport'),
    S.info('Mira el panel <b>Selección</b> a la derecha: muestra la información de la pieza. En las escenas, al seleccionar un cojinete o un agujero aparecen sus datos y acciones.', '#selInfo'),
    S.when(() => st.rpm >= 2400, '🎚 <b>Panel izquierdo:</b> aquí están los controles del experimento. Sube la <b>Velocidad del motor</b> a 2400 RPM o más: arrastra el control o usa sus botones <b>+</b> y <b>−</b>.', '#rpm'),
    S.when(() => st.ub >= 0.6, (a) => `Ahora sube el <b>Desbalance</b> a 60 % o más. Observa la masa roja en el rotor y cómo vibra el cojinete (el movimiento está <b>amplificado</b> para que se vea).`, '#ub'),
    S.when(() => !$('labels').checked, 'Las casillas activan o desactivan opciones. Desmarca <b>Etiquetas 3D</b>.', '#labels'),
    S.when(() => st.hovered, '📊 <b>Gráficos:</b> pasa el ratón sobre el <b>espectro</b>. Un cursor muestra la frecuencia (Hz, CPM y órdenes "X") y la amplitud del pico más cercano.', '#cvSpec'),
    S.when(() => $('fmax').value === '100', 'Cada gráfico tiene su barra de herramientas. Cambia el rango del espectro a <b>0–100 Hz</b> con el menú de su barra.', '#fmax'),
    S.info('La <b>forma de onda</b> muestra la señal en el tiempo; las líneas naranjas marcan cada revolución del eje. Espectro y forma de onda se actualizan en vivo.', '#cvWave'),
    S.info('📋 <b>Panel derecho:</b> lecturas numéricas (valor global, frecuencias, fases…) y, abajo, el panel de <b>Teoría</b> con las fórmulas y criterios del tema.', '#right'),
    S.quiz('Si cierras esta tarjeta con ✕, ¿cómo vuelves a las lecciones?', ['Recargando la página', 'Con el botón 📘 Lecciones guiadas de la cabecera', 'No se puede'], 1,
      'Correcto. (Recargar también funciona: cada escena abre automáticamente la primera lección que no hayas completado).'),
  ],
  conclusion: {
    title: '🎉 ¡Listo para empezar!',
    rows: [['Vista 3D', 'Izquierdo rota · rueda acerca · derecho desplaza · clic selecciona'], ['Panel izquierdo', 'Controles del experimento'], ['Centro abajo', 'Gráficos con cursor y barra de herramientas'], ['Panel derecho', 'Lecturas y teoría'], ['Lecciones', 'Se abren solas al entrar; tu progreso se guarda en este navegador']],
    note: 'Siguiente paso recomendado: vuelve al <b>← Laboratorio</b> y entra en <b>Masa-resorte-amortiguador</b>.',
  },
}];

const guide = new Guide(app, LESSONS, { scene: 'inicio', container: $('viewport'), title: 'Inicio rápido', intro: 'Una lección corta para conocer la interfaz común de todas las escenas.' });
$('btnGuide').onclick = () => guide.openMenu();
markVisited('inicio');
guide.autoStart();
