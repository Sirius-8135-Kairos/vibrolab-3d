// Escenario three.js común: renderer, entorno PBR, luces, cámara orbital, etiquetas CSS2D y piso
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';

export const std = (color, metalness = 0.4, roughness = 0.5, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

/** Cilindro con eje a lo largo de X */
export function cylX(r1, r2, len, seg = 40) {
  const g = new THREE.CylinderGeometry(r1, r2, len, seg);
  g.rotateZ(Math.PI / 2);
  return g;
}

export function addMesh(geo, mat, parent, pos = [0, 0, 0], cast = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos);
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

/**
 * opts: { camera:[x,y,z], target:[x,y,z], fov, floorY, fog:[near,far], shadowBox }
 */
export function createStage(el, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);
  const labelR = new CSS2DRenderer();
  labelR.domElement.className = 'label-layer';
  el.appendChild(labelR.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d1218');
  const [fn, ff] = opts.fog || [14, 32];
  scene.fog = new THREE.Fog('#0d1218', fn, ff);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(opts.fov || 38, 1, 0.05, 100);
  camera.position.set(...(opts.camera || [4, 3, 7]));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...(opts.target || [0, 1, 0]));
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = opts.minDist || 1.5; controls.maxDistance = opts.maxDist || 20;

  scene.add(new THREE.HemisphereLight('#bcd6ff', '#20262e', 0.7));
  const sun = new THREE.DirectionalLight('#ffffff', 1.8);
  sun.position.set(4, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sb = opts.shadowBox || 6;
  Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb });
  scene.add(sun);

  const floorY = opts.floorY ?? -0.5;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std('#1a2029', 0, 0.95));
  floor.rotation.x = -Math.PI / 2; floor.position.y = floorY; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(60, 60, '#2a3644', '#1e2833'); grid.position.y = floorY + 0.005; scene.add(grid);

  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h); labelR.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(el);
  resize();

  // animación suave de cámara
  let camAnim = null;
  const flyTo = (pos, target, ms = 900) => {
    camAnim = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), s: performance.now(), ms };
  };

  const render = () => {
    if (camAnim) {
      let k = (performance.now() - camAnim.s) / camAnim.ms;
      if (k >= 1) k = 1;
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(camAnim.p0, camAnim.p1, e);
      controls.target.lerpVectors(camAnim.t0, camAnim.t1, e);
      if (k === 1) camAnim = null;
    }
    controls.update();
    renderer.render(scene, camera);
    labelR.render(scene, camera);
  };

  /** Selección con clic (sin arrastre) sobre una lista de objetos; cb(hit) */
  const pickable = (objects, cb, hoverCursor = true) => {
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const cast = (e) => {
      const rc = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObjects(typeof objects === 'function' ? objects() : objects, true)[0];
    };
    let down = null;
    renderer.domElement.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const hit = cast(e); if (hit) cb(hit, e);
    });
    if (hoverCursor) renderer.domElement.addEventListener('pointermove', (e) => {
      if (e.buttons) return;
      renderer.domElement.style.cursor = cast(e) ? 'pointer' : '';
    });
  };

  return { THREE, renderer, labelR, scene, camera, controls, sun, render, flyTo, pickable, resize };
}
