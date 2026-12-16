// =====================================================================
//  Escena 3D: motor + acople + bomba centrífuga en voladizo
//  Ejes: x = eje del rotor (axial), y = vertical, z = horizontal radial
// =====================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const SH = 1.2;                 // altura del eje
const BRG_X = [-2.66, -0.84, 0.75, 1.9];
const MOTOR_C = -1.75, PUMP_C = (BRG_X[2] + BRG_X[3]) / 2;

const std = (color, metalness = 0.4, roughness = 0.5, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

function cylX(r1, r2, len, seg = 40) {
  const g = new THREE.CylinderGeometry(r1, r2, len, seg);
  g.rotateZ(Math.PI / 2);
  return g;
}

export class MachineScene {
  constructor(el) {
    this.el = el;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    el.appendChild(r.domElement);
    this.labelR = new CSS2DRenderer();
    this.labelR.domElement.className = 'label-layer';
    el.appendChild(this.labelR.domElement);

    const sc = (this.scene = new THREE.Scene());
    sc.background = new THREE.Color('#0d1218');
    sc.fog = new THREE.Fog('#0d1218', 14, 32);
    const pm = new THREE.PMREMGenerator(r);
    sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.camera.position.set(3.2, 3.6, 7.6);
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.target.set(0.1, 1.0, 0);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 2; this.controls.maxDistance = 20;

    sc.add(new THREE.HemisphereLight('#bcd6ff', '#20262e', 0.7));
    const dl = new THREE.DirectionalLight('#ffffff', 1.8);
    dl.position.set(4, 9, 6); dl.castShadow = true;
    dl.shadow.mapSize.set(2048, 2048);
    Object.assign(dl.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
    sc.add(dl);

    this.shellMats = [];
    this.housings = [];
    this.build();

    // selección de cojinete con clic (sin arrastre)
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let down = null;
    r.domElement.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
    r.domElement.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const rc = r.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      const hit = ray.intersectObjects(this.housings.map((h) => h.grp), true)[0];
      if (!hit) return;
      let o = hit.object; while (o && o.userData.brg === undefined) o = o.parent;
      if (o && this.onPick) this.onPick(o.userData.brg);
    });
    r.domElement.addEventListener('pointermove', (e) => {
      if (e.buttons) return;
      const rc = r.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      r.domElement.style.cursor = ray.intersectObjects(this.housings.map((h) => h.grp), true).length ? 'pointer' : '';
    });
    this.hideCues = false;

    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h); this.labelR.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  shell(color, m = 0.35, rgh = 0.55) {
    const mat = std(color, m, rgh); mat.userData.baseOpacity = 1; this.shellMats.push(mat); return mat;
  }

  mesh(geo, mat, parent, pos = [0, 0, 0], cast = true) {
    const m = new THREE.Mesh(geo, mat); m.position.set(...pos);
    m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  }

  build() {
    const sc = this.scene;
    // ---------- piso, cimentación y bancada ----------
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std('#1a2029', 0, 0.95));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.5; floor.receiveShadow = true; sc.add(floor);
    const grid = new THREE.GridHelper(60, 60, '#2a3644', '#1e2833'); grid.position.y = -0.495; sc.add(grid);
    this.mesh(new THREE.BoxGeometry(8.2, 0.5, 2.6), std('#6b6f73', 0, 0.9), sc, [0.2, -0.25, 0]);   // cimentación
    const steel = std('#2b3a4a', 0.6, 0.45);
    this.mesh(new THREE.BoxGeometry(7.4, 0.1, 1.6), steel, sc, [0.2, 0.25, 0]);      // placa base
    for (const z of [-0.72, 0.72]) this.mesh(new THREE.BoxGeometry(7.4, 0.2, 0.14), steel, sc, [0.2, 0.1, z]);
    for (const x of [-3.2, -1.4, 0.4, 2.2, 3.7]) this.mesh(new THREE.BoxGeometry(0.12, 0.2, 1.3), steel, sc, [x, 0.1, 0]);
    // pernos de anclaje
    const boltM = std('#9aa5b1', 0.9, 0.3);
    for (const x of [-3.5, 3.85]) for (const z of [-0.6, 0.6]) this.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), boltM, sc, [x, 0.33, z]);

    this.buildMotor();
    this.buildPump();
    this.buildSensor();
    this.buildBubbles();
  }

  // ------------------------------------------------------------------
  buildMotor() {
    const root = (this.motorRoot = new THREE.Group());
    root.position.set(MOTOR_C, SH, 0); this.scene.add(root);
    const L = (x) => x - MOTOR_C;
    const blue = this.shell('#2f6690', 0.45, 0.45);
    this.mesh(cylX(0.6, 0.6, 1.66, 48), blue, root, [0, 0, 0]);
    // aletas de refrigeración
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      if (Math.abs(Math.sin(a) + 1) < 0.35) continue;  // sin aletas abajo
      const f = this.mesh(new THREE.BoxGeometry(1.6, 0.1, 0.035), blue, root, [0, Math.sin(a) * 0.63, Math.cos(a) * 0.63]);
      f.rotation.x = -a;
    }
    // ventilador / tapa
    const cover = this.shell('#3a4b5c', 0.5, 0.5);
    this.mesh(cylX(0.55, 0.55, 0.42, 40), cover, root, [L(-2.93), 0, 0]);
    const grill = std('#11161c', 0.3, 0.8);
    this.mesh(cylX(0.48, 0.48, 0.02, 40), grill, root, [L(-3.145), 0, 0]);
    // caja de conexiones
    this.terminalMat = this.shell('#2f6690', 0.45, 0.45);
    this.mesh(new THREE.BoxGeometry(0.5, 0.25, 0.48), this.terminalMat, root, [0.15, 0.71, 0]);
    // patas
    const feetM = std('#264f70', 0.5, 0.5);
    this.mesh(new THREE.BoxGeometry(1.5, 0.12, 1.1), feetM, root, [0, -0.62, 0]);
    this.motorFeet = [];
    for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.45]) {
      const ft = this.mesh(new THREE.BoxGeometry(0.32, 0.22, 0.26), std('#264f70', 0.5, 0.5), root, [x, -0.79, z]);
      this.motorFeet.push(ft);
      this.mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 6), std('#9aa5b1', 0.9, 0.3), root, [x, -0.66, z]);
    }
    // placa de identificación
    this.mesh(new THREE.BoxGeometry(0.4, 0.22, 0.01), std('#c9ccd1', 0.8, 0.3), root, [-0.3, 0.05, 0.665], false);

    // rotor (giro)
    const rOuter = (this.motorRotor = new THREE.Group()); root.add(rOuter);
    const spin = (this.motorSpin = new THREE.Group()); rOuter.add(spin);
    const shaftM = std('#b8c2cc', 0.95, 0.25);
    this.mesh(cylX(0.08, 0.08, 2.62, 24), shaftM, spin, [L(-1.44), 0, 0]);
    const core = std('#6d7680', 0.7, 0.45);
    this.mesh(cylX(0.42, 0.42, 1.4, 36), core, spin, [0, 0, 0]);
    const cu = std('#b87333', 0.9, 0.35);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.mesh(new THREE.BoxGeometry(1.42, 0.05, 0.05), cu, spin, [0, Math.sin(a) * 0.4, Math.cos(a) * 0.4], false);
    }
    this.buildHub(spin, L(-0.14), '#d0a03a');

    // alojamientos de rodamiento (escudos) 1 y 2
    for (const b of [0, 1]) this.buildHousing(b, root, [L(BRG_X[b]), 0, 0], 'motor');
  }

  buildHub(parent, x, color) {
    const hubM = std(color, 0.8, 0.35);
    this.mesh(cylX(0.27, 0.27, 0.2, 36), hubM, parent, [x, 0, 0]);
    const boltM = std('#22262b', 0.8, 0.4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.mesh(cylX(0.03, 0.03, 0.24, 8), boltM, parent, [x, Math.sin(a) * 0.19, Math.cos(a) * 0.19], false);
    }
    // marca de referencia (keyphasor) blanca
    this.mesh(new THREE.BoxGeometry(0.2, 0.03, 0.08), std('#ffffff', 0, 0.4, { emissive: '#666' }), parent, [x, 0.27, 0], false);
  }

  bearingModel(R) {
    const g = new THREE.Group();
    const ringM = std('#c7cdd4', 0.95, 0.2);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.14, 12, 48), ringM.clone());
    outer.rotation.y = Math.PI / 2; g.add(outer);
    const inner = new THREE.Group(); g.add(inner);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, R * 0.11, 12, 40), ringM.clone());
    innerRing.rotation.y = Math.PI / 2; inner.add(innerRing);
    const cage = new THREE.Group(); g.add(cage);
    const cageRing = new THREE.Mesh(new THREE.TorusGeometry(R * 0.78, R * 0.035, 8, 48), std('#c9a24a', 0.8, 0.35));
    cageRing.rotation.y = Math.PI / 2; cage.add(cageRing);
    const balls = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(R * 0.17, 16, 12), std('#e8ecf0', 1, 0.15));
      ball.position.set(0, Math.sin(a) * R * 0.78, Math.cos(a) * R * 0.78);
      cage.add(ball); balls.push(ball);
    }
    // marcadores de defectos (ocultos por defecto)
    const defM = std('#ff2a2a', 0.2, 0.5, { emissive: '#ff0000', emissiveIntensity: 1.2 });
    const spotO = new THREE.Mesh(new THREE.SphereGeometry(R * 0.12, 10, 8), defM);
    spotO.position.set(0, -R * 0.88, 0); g.add(spotO);
    const spotI = new THREE.Mesh(new THREE.SphereGeometry(R * 0.1, 10, 8), defM);
    spotI.position.set(0, -R * 0.66, 0); inner.add(spotI);
    return { g, outer, inner, innerRing, cage, cageRing, balls, spotO, spotI };
  }

  buildHousing(b, parent, pos, kind) {
    const grp = new THREE.Group(); grp.position.set(...pos); parent.add(grp);
    grp.userData.brg = b;
    let mat, R;
    if (kind === 'motor') {
      mat = this.shell('#3f6f95', 0.5, 0.45);
      this.mesh(cylX(0.64, 0.64, 0.13, 48), mat, grp);
      this.mesh(cylX(0.26, 0.3, 0.22, 32), mat, grp, [b === 0 ? -0.1 : 0.1, 0, 0]);
      R = 0.2;
    } else {
      mat = this.shell('#8f3b2a', 0.45, 0.5);
      this.mesh(cylX(0.3, 0.3, 0.38, 40), mat, grp);
      const capM = this.shell('#6f2c1f', 0.45, 0.5);
      this.mesh(cylX(0.32, 0.32, 0.05, 40), capM, grp, [0.2, 0, 0]);
      this.mesh(cylX(0.32, 0.32, 0.05, 40), capM, grp, [-0.2, 0, 0]);
      // engrasadora
      this.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), std('#d4af37', 0.9, 0.3), grp, [0, 0.34, 0]);
      R = 0.2;
    }
    mat.emissive = new THREE.Color('#000');
    const bm = this.bearingModel(R); grp.add(bm.g);
    // etiqueta
    const div = document.createElement('div'); div.className = 'blabel';
    div.innerHTML = `<b>${b + 1}</b>`;
    div.style.pointerEvents = 'auto'; div.style.cursor = 'pointer';
    div.addEventListener('click', () => this.onPick && this.onPick(b));
    const lab = new CSS2DObject(div); lab.position.set(0, kind === 'motor' ? 0.95 : 0.62, 0); grp.add(lab);
    this.housings[b] = { grp, mat, bm, base: new THREE.Vector3(...pos), div, lab, kind, r: kind === 'motor' ? 0.64 : 0.32 };
  }

  // ------------------------------------------------------------------
  buildPump() {
    const root = (this.pumpRoot = new THREE.Group());
    root.position.set(PUMP_C, SH, 0); this.scene.add(root);
    const L = (x) => x - PUMP_C;
    const red = this.shell('#a8402d', 0.4, 0.5);
    // bastidor de rodamientos
    this.mesh(cylX(0.22, 0.22, BRG_X[3] - BRG_X[2], 32), red, root, [0, 0, 0]);
    this.mesh(new THREE.BoxGeometry(0.9, 0.08, 0.06), red, root, [0, 0.24, 0]);
    // tapa posterior + voluta
    this.mesh(cylX(0.3, 0.8, 0.32, 48), red, root, [L(2.28), 0, 0]);
    this.mesh(cylX(0.8, 0.8, 0.5, 56), red, root, [L(2.68), 0, 0]);
    const vol = this.mesh(new THREE.TorusGeometry(0.76, 0.2, 18, 56), red, root, [L(2.68), 0, 0]);
    vol.rotation.y = Math.PI / 2;
    // succión (axial) y descarga (vertical tangencial)
    const pipeM = this.shell('#8c3626', 0.4, 0.5);
    this.mesh(cylX(0.28, 0.32, 0.6, 32), pipeM, root, [L(3.22), 0, 0]);
    this.mesh(cylX(0.44, 0.44, 0.07, 32), pipeM, root, [L(3.55), 0, 0]);
    this.mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.75, 32), pipeM, root, [L(2.68), 0.95, 0.42]);
    this.mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 32), pipeM, root, [L(2.68), 1.33, 0.42]);
    // soporte de la carcasa
    this.mesh(new THREE.BoxGeometry(0.35, 0.36, 0.9), std('#5e2a20', 0.4, 0.6), root, [L(2.68), -0.92 + 0.08, 0]);
    // placa
    this.mesh(new THREE.BoxGeometry(0.01, 0.2, 0.36), std('#c9ccd1', 0.8, 0.3), root, [L(2.68) + 0.255, 0.1, 0], false);

    // pedestales (fijos a la bancada, se deforman con la vibración)
    this.pedestals = [];
    const pedM = std('#7a3324', 0.4, 0.55);
    const ph = SH - 0.3 - 0.28;
    for (const b of [2, 3]) {
      const geo = new THREE.BoxGeometry(0.3, ph, 0.6); geo.translate(0, ph / 2, 0);
      const ped = this.mesh(geo, pedM, this.scene, [BRG_X[b], 0.3, 0]);
      this.mesh(new THREE.BoxGeometry(0.5, 0.05, 0.9), pedM, this.scene, [BRG_X[b], 0.325, 0]);
      const bolts = [];
      for (const z of [-0.36, 0.36]) {
        const bolt = this.mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 6), std('#9aa5b1', 0.9, 0.3), this.scene, [BRG_X[b], 0.4, z]);
        bolts.push(bolt);
      }
      this.pedestals[b] = { mesh: ped, h: ph, bolts };
    }

    // rotor de la bomba
    const rOuter = (this.pumpRotor = new THREE.Group()); root.add(rOuter);
    const spin = (this.pumpSpin = new THREE.Group()); rOuter.add(spin);
    this.pumpShaftMat = std('#b8c2cc', 0.95, 0.25);
    this.pumpL = L;
    this.setBend(0);
    this.buildHub(spin, L(0.14), '#d0a03a');
    // impulsor (6 álabes)
    const imp = (this.impeller = new THREE.Group()); imp.position.x = L(2.68); spin.add(imp);
    const brz = std('#b08d57', 0.9, 0.3);
    this.mesh(cylX(0.62, 0.62, 0.04, 40), brz, imp, [-0.12, 0, 0]);
    this.mesh(cylX(0.62, 0.62, 0.03, 40), brz, imp, [0.12, 0, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const v = this.mesh(new THREE.BoxGeometry(0.22, 0.04, 0.5), brz, imp, [0, Math.sin(a) * 0.35, Math.cos(a) * 0.35]);
      v.rotation.x = -a + 0.5;
    }
    // masa de desbalance (roja) en el impulsor y en el acople
    const ubM = std('#ff3030', 0.3, 0.4, { emissive: '#aa0000', emissiveIntensity: 0.8 });
    this.ubMass = this.mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), ubM, imp, [0, 0.57, 0]);
    this.ubTag = this.mesh(new THREE.SphereGeometry(0.05, 12, 10), ubM, spin, [L(0.14), 0.29, 0]);

    for (const b of [2, 3]) this.buildHousing(b, root, [L(BRG_X[b]), 0, 0], 'pump');
  }

  setBend(amount) {
    if (this.pumpShaft) { this.pumpSpin.remove(this.pumpShaft); this.pumpShaft.geometry.dispose(); }
    const L = this.pumpL, x0 = L(0.04), x1 = L(2.75), pts = [];
    for (let i = 0; i <= 30; i++) {
      const x = x0 + ((x1 - x0) * i) / 30;
      const u = (x - L(BRG_X[2])) / (BRG_X[3] - BRG_X[2]);   // 0 en cojinete 3, 1 en cojinete 4
      // flecha entre apoyos y voladizo proporcional
      const y = amount * (u < 0 ? -0.6 * u : u <= 1 ? Math.sin(Math.PI * u) : -1.6 * (u - 1));
      pts.push(new THREE.Vector3(x, y, 0));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.08, 16, false);
    this.pumpShaft = new THREE.Mesh(geo, this.pumpShaftMat); this.pumpShaft.castShadow = true;
    this.pumpSpin.add(this.pumpShaft);
    this.bendAmount = amount;
  }

  buildSensor() {
    const s = (this.sensor = new THREE.Group());
    const body = std('#d9dee3', 0.9, 0.25);
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 6), body); hex.position.y = 0.025; s.add(hex);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 20), body); cyl.position.y = 0.12; s.add(cyl);
    const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 12), std('#333', 0.6, 0.5)); conn.position.y = 0.22; s.add(conn);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0.3, 0.75, 0.2)), 20, 0.014, 8),
      std('#1e88e5', 0.1, 0.6));
    s.add(cable);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 8, 32), std('#4fc3f7', 0, 0.5, { emissive: '#4fc3f7', emissiveIntensity: 1.5 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; s.add(ring);
    this.sensorRing = ring;
  }

  placeSensor(b, d) {
    const h = this.housings[b];
    h.grp.add(this.sensor);
    this.sensor.rotation.set(0, 0, 0); this.sensor.position.set(0, 0, 0);
    const r = h.r;
    if (d === 0) { this.sensor.rotation.x = Math.PI / 2; this.sensor.position.set(0, 0, r); }
    else if (d === 1) { this.sensor.position.set(0, r, 0); if (h.kind === 'pump') this.sensor.position.x = 0.1; }
    else {
      const side = b === 0 ? -1 : b === 1 ? 1 : b === 2 ? -1 : 1;
      const xoff = h.kind === 'motor' ? (b === 0 ? -0.07 : 0.07) : side * 0.225;
      this.sensor.rotation.z = -side * Math.PI / 2;
      this.sensor.position.set(xoff, h.kind === 'motor' ? 0.45 : 0.22, 0);
    }
    for (const hh of this.housings) hh.div.classList.toggle('sel', hh === h);
  }

  buildBubbles() {
    const n = 260, pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.bubbles = new THREE.Points(g, new THREE.PointsMaterial({ color: '#e0f7ff', size: 0.035, transparent: true, opacity: 0.85, depthWrite: false }));
    this.bubbles.visible = false; this.scene.add(this.bubbles);
  }

  setXray(on) {
    for (const m of this.shellMats) {
      m.transparent = on; m.opacity = on ? 0.16 : 1; m.depthWrite = !on; m.needsUpdate = true;
    }
    this.xray = on;
  }

  setLabels(on) { for (const h of this.housings) h.lab.visible = on; if (this.footLabel) this.footLabel.visible = on && this.footLabel.userData.active; }

  /** Actualiza colores/etiquetas por zona ISO (llamar cuando cambian los valores). */
  setZones(info) {
    info.forEach((z, b) => {
      const h = this.housings[b];
      h.zoneColor = new THREE.Color(z.color);
      h.div.style.borderColor = z.color;
      h.div.innerHTML = `<b>${b + 1}</b> · ${z.val.toFixed(2)}<br><span style="font-size:10px;color:#aab">mm/s ${z.dir}</span>`;
    });
  }

  /**
   * u: { disp:[{h,v,a}] escena, angle, f1, ftf, faults, defBrg, tau, pulse:[0..1 por cojinete] }
   */
  update(u) {
    const F0 = u.faults, d = u.disp;
    // con hideCues (modo guiado) se ocultan las pistas visuales de la causa; la vibración sí se muestra
    const F = this.hideCues ? { ...F0, misParallel: 0, misAngular: 0, bentShaft: 0, unbalance: 0, softFoot: 0, looseness: 0, bpfo: 0, bpfi: 0, bsf: 0, ftf: 0, cavitation: 0, electrical: 0 } : F0;
    // --- motor: cuerpo rígido definido por cojinetes 1 y 2
    const Lm = BRG_X[1] - BRG_X[0], Lp = BRG_X[3] - BRG_X[2];
    const avg = (a, b) => ({ h: (a.h + b.h) / 2, v: (a.v + b.v) / 2, a: (a.a + b.a) / 2 });
    const m = avg(d[0], d[1]);
    this.motorRoot.position.set(MOTOR_C + m.a, SH + m.v, m.h);
    this.motorRoot.rotation.set(F.softFoot * 0.03, -(d[1].h - d[0].h) / Lm, (d[1].v - d[0].v) / Lm);
    // --- bomba
    const p = avg(d[2], d[3]);
    const misP = F.misParallel * 0.09, misA = F.misAngular * 0.05;
    this.pumpRoot.position.set(PUMP_C + p.a, SH + p.v + misP * 0.4, p.h + misP);
    this.pumpRoot.rotation.set(0, -(d[3].h - d[2].h) / Lp + misA, (d[3].v - d[2].v) / Lp + misA * 0.3);

    // axial relativo de cada alojamiento
    for (let b = 0; b < 4; b++) {
      const h = this.housings[b], ref = b < 2 ? m : p;
      h.grp.position.x = h.base.x + (d[b].a - ref.a);
    }

    // giro
    this.motorSpin.rotation.x = u.angle;
    this.pumpSpin.rotation.x = u.angle;
    // eje doblado
    const bend = F.bentShaft * 0.07;
    if (Math.abs(bend - this.bendAmount) > 0.002) this.setBend(bend);
    // desbalance
    this.ubMass.visible = this.ubTag.visible = F.unbalance > 0.01;
    this.ubMass.scale.setScalar(0.6 + F.unbalance);

    // rodamientos: aro interior gira con el eje, jaula a FTF
    const cageAng = u.angle * (u.ftf / u.f1);
    for (let b = 0; b < 4; b++) {
      const bm = this.housings[b].bm, isDef = b === u.defBrg;
      bm.inner.rotation.x = u.angle;
      bm.cage.rotation.x = cageAng;
      bm.spotO.visible = isDef && F.bpfo > 0.01;
      bm.spotI.visible = isDef && F.bpfi > 0.01;
      bm.balls[0].material.color.set(isDef && F.bsf > 0.01 ? '#ff3030' : '#e8ecf0');
      bm.balls[0].material.emissive.set(isDef && F.bsf > 0.01 ? '#aa0000' : '#000');
      bm.cageRing.material.color.set(isDef && F.ftf > 0.01 ? '#ff3030' : '#c9a24a');
      bm.cageRing.material.emissive.set(isDef && F.ftf > 0.01 ? '#880000' : '#000');
      // color ISO + pulso de impactos
      const h = this.housings[b];
      if (h.zoneColor) {
        h.mat.emissive.copy(h.zoneColor);
        h.mat.emissiveIntensity = 0.28 + 0.9 * (this.hideCues ? 0 : u.pulse[b] || 0);
      }
    }

    // pedestales de bomba: se flexionan siguiendo al alojamiento
    for (const b of [2, 3]) {
      const ped = this.pedestals[b];
      const wp = new THREE.Vector3(); this.housings[b].grp.getWorldPosition(wp);
      ped.mesh.rotation.x = Math.atan2(wp.z, ped.h);
      ped.mesh.rotation.z = -Math.atan2(wp.x - BRG_X[b], ped.h);
      ped.mesh.scale.y = (ped.h + (wp.y - SH)) / ped.h;
      // holgura: pernos del pedestal 4 flojos
      const loose = b === 3 ? F.looseness : 0;
      ped.bolts.forEach((bo, i) => {
        bo.position.y = 0.4 + loose * 0.09 + (loose > 0 ? Math.abs(d[3].v) * 0.6 : 0);
        bo.material.color.set(loose > 0.05 ? '#ff6b4a' : '#9aa5b1');
      });
    }

    // pata coja
    const sf = F.softFoot;
    this.motorFeet.forEach((ft, i) => {
      ft.material.color.set(i === 3 && sf > 0.02 ? '#ff4a3a' : '#264f70');
      ft.material.emissive.set(i === 3 && sf > 0.02 ? '#550000' : '#000');
    });

    // falla eléctrica: caja de conexiones pulsa a 2xLF (en cámara lenta)
    this.terminalMat.emissive.set(F.electrical > 0.01 && u.power ? '#ff8f00' : '#000');
    this.terminalMat.emissiveIntensity = F.electrical * (0.4 + 0.6 * Math.abs(Math.sin(2 * Math.PI * u.lf2 * u.tau)));

    // cavitación: burbujas en la succión y la voluta
    const cav = F.cavitation;
    this.bubbles.visible = cav > 0.02;
    if (this.bubbles.visible) {
      const pos = this.bubbles.geometry.attributes.position, n = Math.floor(260 * cav);
      for (let i = 0; i < n; i++) {
        const inSuction = Math.random() < 0.5;
        const a = Math.random() * Math.PI * 2, r = Math.random() * (inSuction ? 0.26 : 0.7);
        const x = inSuction ? 2.9 + Math.random() * 0.6 : 2.5 + Math.random() * 0.35;
        pos.setXYZ(i, x + p.a, SH + Math.sin(a) * r + p.v + misP * 0.4, Math.cos(a) * r + p.h + misP);
      }
      this.bubbles.geometry.setDrawRange(0, n);
      pos.needsUpdate = true;
    }

    this.sensorRing.material.emissiveIntensity = 1 + 0.8 * Math.sin(performance.now() / 200);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labelR.render(this.scene, this.camera);
  }
}
