// Motor eléctrico con puntos de medición clicables; el acelerómetro se dibuja con su método de montaje.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';

const SH = 1.0, R = 0.5;
// posición y normal (hacia fuera) de cada punto
const PTS = {
  brgH: { pos: [0.92, SH, 0.47], n: [0, 0, 1] },
  brgV: { pos: [0.92, SH + 0.47, 0], n: [0, 1, 0] },
  brgA: { pos: [1.13, SH + 0.24, 0.16], n: [1, 0, 0] },
  casing: { pos: [-0.05, SH, R + 0.005], n: [0, 0, 1] },
  cover: { pos: [-1.3, SH, 0.43], n: [0, 0, 1] },
};

export class MountScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [2.6, 2.3, 3.4], target: [0.1, 1.0, 0], floorY: 0, fog: [12, 30], shadowBox: 4 });
    const sc = this.stage.scene, blue = std('#2f6690', 0.45, 0.45), dark = std('#264f70', 0.5, 0.5);
    addMesh(new THREE.BoxGeometry(3.6, 0.2, 1.4), std('#2b3a4a', 0.6, 0.45), sc, [0, 0.1, 0]);
    addMesh(new THREE.BoxGeometry(1.8, SH - 0.2 - R + 0.08, 1.0), dark, sc, [0, 0.2 + (SH - 0.2 - R + 0.08) / 2, 0]);
    // carcasa con aletas
    addMesh(cylX(R, R, 1.6, 48), blue, sc, [0, SH, 0]);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; if (Math.abs(Math.sin(a)) > 0.97 && Math.cos(a) < 0) continue; const f = addMesh(new THREE.BoxGeometry(1.5, 0.05, 0.02), blue, sc, [0, SH + Math.sin(a) * (R + 0.02), Math.cos(a) * (R + 0.02)]); f.rotation.x = -a; }
    // tapa lado acople (alojamiento del rodamiento) y caja de conexiones
    addMesh(cylX(0.47, 0.42, 0.25, 40), std('#3c78a8', 0.5, 0.4), sc, [0.92, SH, 0]);
    addMesh(cylX(0.22, 0.22, 0.08, 24), std('#3c78a8', 0.5, 0.4), sc, [1.08, SH, 0]);
    addMesh(new THREE.BoxGeometry(0.42, 0.22, 0.36), dark, sc, [0.1, SH + R + 0.1, 0]);
    // eje y acople
    addMesh(cylX(0.06, 0.06, 0.6, 16), std('#c0c8d0', 0.95, 0.25), sc, [1.35, SH, 0]);
    addMesh(cylX(0.16, 0.16, 0.14, 24), std('#d0a03a', 0.8, 0.35), sc, [1.6, SH, 0]);
    // cubierta del ventilador (chapa perforada)
    const cov = addMesh(cylX(0.45, 0.45, 0.42, 40, true), std('#7a8794', 0.6, 0.5, { side: THREE.DoubleSide }), sc, [-1.05, SH, 0]);
    cov.material.wireframe = false;
    for (let i = 0; i < 6; i++) addMesh(cylX(0.452, 0.452, 0.015, 40), std('#55606a', 0.6, 0.5), sc, [-1.2 + i * 0.06, SH, 0]);
    // marcadores de puntos de medición
    this.markers = []; this.tags = {};
    for (const [k, P] of Object.entries(PTS)) {
      const m = addMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 20), std('#ffca28', 0.2, 0.4, { emissive: '#5a4300' }), sc, P.pos, false);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...P.n)); m.userData.pt = k; this.markers.push(m);
      const d = document.createElement('div'); d.className = 'blabel'; d.style.pointerEvents = 'auto'; d.style.cursor = 'pointer'; d.onclick = () => this.onPoint?.(k);
      const o = new CSS2DObject(d); o.position.set(P.pos[0] + P.n[0] * 0.3, P.pos[1] + P.n[1] * 0.3 + (P.n[1] ? 0 : 0.18), P.pos[2] + P.n[2] * 0.3); sc.add(o); this.tags[k] = d;
    }
    // sensor (grupo orientado con su eje +y a lo largo de la normal)
    this.sensor = new THREE.Group(); sc.add(this.sensor);
    this.body = new THREE.Group(); this.sensor.add(this.body);
    addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 20), std('#d9dee3', 0.9, 0.25), this.body, [0, 0.08, 0]);
    addMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10), std('#333', 0.4, 0.6), this.body, [0, 0.2, 0]);
    this.cable = addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), std('#222', 0.2, 0.8), this.body, [0.16, 0.38, 0]); this.cable.rotation.z = -0.6;
    this.mountG = new THREE.Group(); this.sensor.add(this.mountG);
    this.stage.pickable(this.markers, (hit) => this.onPoint?.(hit.object.userData.pt));
    this.mountKey = null;
  }

  buildMount(key) {
    this.mountG.clear(); this.mountKey = key;
    const steel = std('#9aa5b1', 0.9, 0.3), red = std('#c62828', 0.4, 0.5);
    let lift = 0;
    if (key === 'stud') { addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 6), steel, this.mountG, [0, 0.01, 0]); lift = 0.02; }
    if (key === 'adhesive') { addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 20), std('#e0c068', 0.2, 0.6), this.mountG, [0, 0.0075, 0]); lift = 0.015; }
    if (key === 'magnetFlat') { addMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 24), red, this.mountG, [0, 0.03, 0]); lift = 0.06; }
    if (key === 'magnetCurved') {
      for (const x of [-0.045, 0.045]) addMesh(new THREE.BoxGeometry(0.03, 0.05, 0.11), red, this.mountG, [x, 0.025, 0]);
      addMesh(new THREE.BoxGeometry(0.13, 0.03, 0.11), red, this.mountG, [0, 0.065, 0]); lift = 0.08;
    }
    if (key === 'hand') {
      addMesh(new THREE.CylinderGeometry(0.008, 0.004, 0.22, 8), steel, this.mountG, [0, 0.11, 0]);
      addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 14), std('#37474f', 0.2, 0.7), this.mountG, [0, 0.55, 0]);
      lift = 0.22;
    }
    this.body.position.y = lift;
    this.body.visible = key !== 'hand' || true;
  }

  /** u: { point, mount, sel, t, shake } */
  update(u) {
    if (u.mount !== this.mountKey) this.buildMount(u.mount);
    const P = PTS[u.point], n = new THREE.Vector3(...P.n);
    this.sensor.position.set(...P.pos);
    this.sensor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    if (u.mount === 'hand') { this.sensor.rotateX(0.03 * Math.sin(u.t * 9)); this.sensor.rotateZ(0.02 * Math.sin(u.t * 6.3)); }
    for (const [k, d] of Object.entries(this.tags)) { d.innerHTML = `<b>${u.labels[k]}</b>`; d.style.borderColor = k === u.point ? '#ffca28' : ''; d.style.opacity = k === u.point ? '1' : '0.75'; }
    this.sensor.visible = !u.hidden;   // en el desafío no se muestra cómo está fijado
    this.markers.forEach((m) => (m.visible = u.hidden || m.userData.pt !== u.point));
    this.stage.render();
  }
}
