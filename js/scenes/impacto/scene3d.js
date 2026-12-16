// Pedestal en voladizo con una máquina arriba, martillo instrumentado y acelerómetro
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, addMesh } from '../../core/stage.js';
import { MODES, POINTS, TIPS } from './model.js';

const H = 2.2, NSEG = 14, Y0 = 0.3;

export class ImpactScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [3.4, 2.4, 3.8], target: [0, 1.4, 0], floorY: 0, fog: [12, 30], shadowBox: 4 });
    const sc = this.stage.scene;
    addMesh(new THREE.BoxGeometry(2.4, Y0, 2.0), std('#6b6f73', 0, 0.9), sc, [0, Y0 / 2, 0]);
    this.segs = [];
    const colM = std('#3f5f7f', 0.6, 0.45);
    for (let i = 0; i < NSEG; i++) {
      const seg = addMesh(new THREE.BoxGeometry(0.34, H / NSEG + 0.005, 0.28), colM, sc, [0, Y0 + (i + 0.5) * (H / NSEG), 0]);
      this.segs.push(seg);
    }
    this.top = new THREE.Group(); sc.add(this.top);
    addMesh(new THREE.BoxGeometry(1.0, 0.08, 0.7), std('#2b3a4a', 0.6, 0.45), this.top, [0, 0.04, 0]);
    addMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 32), std('#2f6690', 0.45, 0.45), this.top, [0, 0.36, 0]).rotation.z = Math.PI / 2;
    // acelerómetro (arriba, en X)
    this.sensor = addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 16), std('#d9dee3', 0.9, 0.25), this.top, [0.55, 0.04, 0.2]);
    this.sensor.rotation.z = Math.PI / 2;
    // puntos de golpe
    this.points = {}; this.markers = [];
    for (const [k, p] of Object.entries(POINTS)) {
      const m = addMesh(new THREE.SphereGeometry(0.06, 16, 12), std('#ffca28', 0.2, 0.4, { emissive: '#5a4300' }), sc, [0, 0, 0], false);
      m.userData.pt = k; this.markers.push(m); this.points[k] = m;
      const d = document.createElement('div'); d.className = 'blabel'; d.innerHTML = `<b>${k}</b>`; d.style.pointerEvents = 'auto'; d.style.cursor = 'pointer';
      d.onclick = () => this.onPoint?.(k);
      const o = new CSS2DObject(d); o.position.set(p.dir === 'x' ? -0.18 : 0, 0.12, p.dir === 'z' ? 0.18 : 0); m.add(o);
    }
    // martillo
    this.hammer = new THREE.Group(); sc.add(this.hammer);
    addMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 12), std('#424242', 0.3, 0.6), this.hammer, [0, -0.3, 0]);
    this.head = addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 16), std('#90a4ae', 0.8, 0.3), this.hammer, [0, 0, 0]);
    this.head.rotation.z = Math.PI / 2;
    this.tip = addMesh(new THREE.SphereGeometry(0.045, 12, 10), std('#d32f2f', 0.2, 0.5), this.hammer, [0.11, 0, 0]);
    this.stage.pickable(this.markers, (hit) => this.onPoint?.(hit.object.userData.pt));
    this.swing = null;
  }

  pos(s, dx = 0, dz = 0) { return new THREE.Vector3(dx, Y0 + s * H, dz); }

  setTip(tip) { this.tip.material.color.set(TIPS[tip].color); }

  strike(pt) { this.swing = { pt, t: 0 }; }

  /** u: { hitPt, defl: (s)=>({x,z}), sel } */
  update(u, dt) {
    for (let i = 0; i < NSEG; i++) { const s = (i + 0.5) / NSEG, d = u.defl(s); this.segs[i].position.x = d.x; this.segs[i].position.z = d.z; }
    const dt0 = u.defl(1); this.top.position.set(dt0.x, Y0 + H, dt0.z);
    for (const [k, p] of Object.entries(POINTS)) {
      const d = u.defl(p.s), m = this.points[k];
      m.position.set(d.x + (p.dir === 'x' ? -0.2 : 0), Y0 + p.s * H - (p.s === 1 ? 0.15 : 0), d.z + (p.dir === 'z' ? 0.17 : 0));
      m.material.emissive.set(k === u.sel ? '#ff9800' : '#5a4300');
    }
    // martillo: se coloca frente al punto elegido y golpea
    const P = POINTS[u.sel], m = this.points[u.sel].position;
    let back = 0.45;
    if (this.swing) { this.swing.t += dt; const k = this.swing.t / 0.25; back = k < 1 ? 0.45 * (1 - k) + 0.02 : 0.02 + Math.min(0.43, (k - 1) * 0.6); if (k > 2) this.swing = null; }
    if (P.dir === 'x') { this.hammer.position.set(m.x - 0.11 - back, m.y, m.z); this.hammer.rotation.set(0, 0, 0); }
    else { this.hammer.position.set(m.x, m.y, m.z + 0.11 + back); this.hammer.rotation.set(0, Math.PI / 2, 0); }
    this.stage.render();
  }
}
