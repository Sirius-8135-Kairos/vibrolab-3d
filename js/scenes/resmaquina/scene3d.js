// Ventilador centrífugo sobre estructura metálica (o bloque de concreto). x = eje, y = vertical, z = horizontal
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, addMesh, cylX } from '../../core/stage.js';

const HB = 1.5, LX = 1.5, LZ = 0.72, SH = 0.72;     // altura de la base, semilargo, semiancho y altura del eje sobre ella
const UP = new THREE.Vector3(0, 1, 0);

/** coloca un cilindro unitario entre dos puntos */
function link(m, a, b) {
  const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.y = d.length(); m.quaternion.setFromUnitVectors(UP, d.normalize());
}

export class FanScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [4.6, 3.3, 5.4], target: [0, 1.55, 0], floorY: 0, fog: [14, 34], shadowBox: 5 });
    const sc = this.stage.scene, steel = std('#3f5f7f', 0.6, 0.45), dark = std('#2b3a4a', 0.6, 0.45);
    // --- base A: estructura de cuatro columnas
    this.frame = new THREE.Group(); sc.add(this.frame); this.cols = [];
    for (const x of [-LX, LX]) for (const z of [-LZ, LZ]) {
      const c = addMesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 12), steel, this.frame); this.cols.push({ m: c, x, z });
      addMesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), dark, this.frame, [x, 0.025, z]);
    }
    // riostras diagonales en el plano horizontal de vibración (z)
    this.braces = []; const braceM = std('#ffb74d', 0.5, 0.45);
    for (const x of [-LX, LX]) for (const s of [1, -1]) this.braces.push({ x, s, m: addMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10), braceM, this.frame) });
    // --- base B: bloque de concreto
    this.block = addMesh(new THREE.BoxGeometry(2 * LX + 0.7, HB, 2 * LZ + 0.7), std('#6b6f73', 0, 0.9), sc, [0, HB / 2, 0]);
    // --- lo que vibra
    const top = (this.top = new THREE.Group()); sc.add(top);
    addMesh(new THREE.BoxGeometry(2 * LX + 0.3, 0.12, 2 * LZ + 0.25), dark, top, [0, 0.06, 0]);
    this.ballast = addMesh(new THREE.BoxGeometry(2 * LX - 0.2, 0.16, 2 * LZ - 0.1), std('#8d6e63', 0.1, 0.9), top, [0, -0.08, 0]);
    addMesh(cylX(0.33, 0.33, 0.95), std('#2f6690', 0.45, 0.45), top, [-0.95, SH, 0]);                 // motor
    addMesh(new THREE.BoxGeometry(0.75, 0.32, 0.5), dark, top, [-0.95, 0.27, 0]);
    this.brg = addMesh(new THREE.BoxGeometry(0.2, 0.42, 0.34), std('#5e8e86', 0.5, 0.45), top, [0.12, 0.5, 0]);   // pedestal del rodamiento
    addMesh(cylX(0.17, 0.17, 0.22), std('#5e8e86', 0.5, 0.45), top, [0.12, SH, 0]);
    const shell = std('#90a4ae', 0.3, 0.4, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    addMesh(cylX(0.78, 0.78, 0.5, 48), shell, top, [0.95, SH + 0.1, 0], false);                        // voluta
    // rotor: eje, acople, rodete con álabes y punto pesado
    const rot = (this.rotor = new THREE.Group()); rot.position.set(0, SH, 0); top.add(rot);
    addMesh(cylX(0.05, 0.05, 1.7), std('#cfd8dc', 0.9, 0.25), rot, [0.35, 0, 0]);
    addMesh(cylX(0.13, 0.13, 0.16), std('#f9a825', 0.4, 0.5), rot, [-0.28, 0, 0]);
    addMesh(cylX(0.6, 0.6, 0.03), std('#b0bec5', 0.7, 0.35), rot, [1.12, 0, 0]);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * Math.PI, b = addMesh(new THREE.BoxGeometry(0.32, 0.26, 0.02), std('#b0bec5', 0.7, 0.35), rot, [0.95, 0.46 * Math.cos(a), 0.46 * Math.sin(a)]);
      b.rotation.x = a + 0.6;
    }
    this.heavy = addMesh(new THREE.SphereGeometry(0.07, 18, 14), std('#ef5350', 0.2, 0.4, { emissive: '#7a1010' }), rot, [1.12, 0, 0.6]);
    // sensor y etiqueta
    this.sensor = addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 16), std('#ffd54f', 0.6, 0.3, { emissive: '#4a3a00' }), top);
    this.tag = document.createElement('div'); this.tag.className = 'blabel';
    this.tagO = new CSS2DObject(this.tag); this.tagO.position.set(0, 0.16, 0); this.sensor.add(this.tagO);
    this.th = 0;
  }

  config(p) {
    this.steelBase = p.maq === 'estructura';
    this.frame.visible = this.steelBase; this.block.visible = !this.steelBase;
    this.braces.forEach((b, i) => (b.m.visible = p.brace === 'completo' || (p.brace === 'parcial' && i === 0)));
    this.ballast.visible = !!p.mass;
    this.heavy.scale.setScalar(p.e > 0.1 ? 1.6 : p.e > 0.005 ? 1 : 0.6);
    if (p.dir === 'H') { this.sensor.position.set(0.12, SH, 0.24); this.sensor.rotation.set(Math.PI / 2, 0, 0); this.tagO.position.set(0, 0.22, 0); }
    else { this.sensor.position.set(0.12, SH + 0.24, 0); this.sensor.rotation.set(0, 0, 0); this.tagO.position.set(0, 0.2, 0); }
  }

  /** u: { rpm, H:{v,lag}, V:{v,lag}, gain, tag } — movimiento en cámara lenta y exagerado */
  update(u, dt) {
    this.th += dt * 2 * Math.PI * 0.9 * (u.rpm / 1500);
    const D = Math.PI / 180, amp = (v) => Math.min(0.2, 0.017 * v * u.gain);
    const z = amp(u.H.v) * Math.cos(this.th - u.H.lag * D), y = amp(u.V.v) * Math.cos(this.th - u.V.lag * D);
    this.rotor.rotation.x = -this.th;                      // punto pesado en +z cuando th = 0
    this.top.position.set(0, HB + y, z);
    const T = (x, zz) => new THREE.Vector3(x, HB + y, zz + z);
    if (this.steelBase) {
      for (const c of this.cols) link(c.m, new THREE.Vector3(c.x, 0, c.z), T(c.x, c.z));
      for (const b of this.braces) if (b.m.visible) link(b.m, new THREE.Vector3(b.x, 0.05, -b.s * LZ), T(b.x, b.s * LZ));
    }
    if (this.tag.innerHTML !== u.tag) this.tag.innerHTML = u.tag;
    this.stage.render();
  }
}
