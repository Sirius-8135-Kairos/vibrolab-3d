// Rotor entre cojinetes con dos discos de corrección (planos 1 y 2), 12 agujeros cada uno,
// sensores en los cojinetes A y B. Las caras con agujeros miran hacia −x (lado de la cámara).
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';
import { ROTOR, DEG } from './model.js';

const SH = 1.25, HOLE_R = 0.42, DISK_R = 0.58, PLANE_X = [-0.9, 0.7], BRG_X = [-1.75, 1.55];

function label(html, cls = 'flabel', bg) { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; if (bg) d.style.background = bg; return new CSS2DObject(d); }

export class Balance2PScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [-4.4, 2.6, 3.6], target: [-0.1, 1.1, 0], floorY: 0, fog: [12, 32], shadowBox: 5 });
    const sc = this.stage.scene, steel = std('#33475b', 0.6, 0.45);
    addMesh(new THREE.BoxGeometry(6.2, 0.25, 1.4), std('#222d38', 0.5, 0.6), sc, [0.5, 0.125, 0]);
    this.housings = [];
    BRG_X.forEach((x, i) => {
      addMesh(new THREE.BoxGeometry(0.34, SH - 0.47, 0.7), steel, sc, [x, 0.25 + (SH - 0.47) / 2, 0]);
      const h = new THREE.Group(); h.position.set(x, SH, 0); sc.add(h);
      addMesh(cylX(0.26, 0.26, 0.34, 32), std('#466a8c', 0.5, 0.45), h);
      const acc = addMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), std('#d9dee3', 0.9, 0.25), h, [0, 0, 0.32]); acc.rotation.x = Math.PI / 2;
      const l = label(`<b>${'AB'[i]}</b>`, 'blabel'); l.position.set(0, 0.55, 0.3); h.add(l);
      this.housings.push(h);
    });
    addMesh(cylX(0.45, 0.45, 1.0, 40), std('#2f6690', 0.45, 0.45), sc, [2.9, SH, 0]);
    addMesh(new THREE.BoxGeometry(0.9, SH - 0.7, 0.8), steel, sc, [2.9, 0.25 + (SH - 0.7) / 2, 0]);
    this.rotor = new THREE.Group(); this.rotor.position.set(0, SH, 0); sc.add(this.rotor);
    this.spin = new THREE.Group(); this.rotor.add(this.spin);
    addMesh(cylX(0.08, 0.08, 4.4, 20), std('#c0c8d0', 0.95, 0.25), this.spin, [0.15, 0, 0]);
    addMesh(cylX(0.2, 0.2, 0.18, 24), std('#d0a03a', 0.8, 0.35), this.spin, [2.3, 0, 0]);
    // tambor central (el cuerpo del rotor) entre los discos
    addMesh(cylX(0.32, 0.32, PLANE_X[1] - PLANE_X[0] - 0.12, 40), std('#5a6470', 0.7, 0.4), this.spin, [(PLANE_X[0] + PLANE_X[1]) / 2, 0, 0]);
    this.disks = []; this.holes = []; this.holeLabels = []; this.weights = [new Map(), new Map()];
    PLANE_X.forEach((x, pl) => {
      const d = new THREE.Group(); d.position.x = x; this.spin.add(d); this.disks.push(d);
      addMesh(cylX(DISK_R, DISK_R, 0.1, 64), std(pl ? '#8d8a7c' : '#7d8a96', 0.75, 0.35), d);
      addMesh(new THREE.BoxGeometry(0.02, 0.1, 0.05), std('#ffffff', 0, 0.3, { emissive: '#bbbbbb' }), d, [-0.06, DISK_R - 0.06, 0], false);
      for (let i = 0; i < ROTOR.holes; i++) {
        const deg = i * (360 / ROTOR.holes), y = Math.cos(deg * DEG) * HOLE_R, z = Math.sin(deg * DEG) * HOLE_R;
        const h = addMesh(cylX(0.04, 0.04, 0.12, 16), std('#0b0f14', 0.3, 0.8), d, [-0.005, y, z], false);
        h.userData = { plane: pl, deg }; this.holes.push(h);
        const l = label(`${deg}°`, 'flabel', 'rgba(20,30,40,.85)'); l.position.set(-0.09, y * 1.3, z * 1.3); d.add(l); this.holeLabels.push(l);
      }
      const pl2 = label(`<b>Plano ${pl + 1}</b>`, 'blabel'); pl2.position.set(0, DISK_R + 0.3, 0); this.rotor.add(pl2); pl2.position.x = x;
    });
    // keyphasor sobre el plano 1
    addMesh(new THREE.BoxGeometry(0.12, 0.08, 0.1), std('#333', 0.5, 0.5), sc, [PLANE_X[0] - 0.12, SH + DISK_R + 0.35, 0]);
    this.beam = addMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: 0.4 }), sc, [PLANE_X[0] - 0.06, SH + DISK_R + 0.16, 0], false);
    const kl = label('keyphasor'); kl.position.set(PLANE_X[0] - 0.12, SH + DISK_R + 0.55, 0.25); sc.add(kl);
    this.stage.pickable(() => this.holes, (hit) => this.onHole?.(hit.object.userData.plane, hit.object.userData.deg));
  }

  setWeights(ws, sel) {
    this.weights.forEach((map, pl) => { for (const [, g] of map) { g.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); this.disks[pl].remove(g); } map.clear(); });
    for (const w of ws) {
      const y = Math.cos(w.deg * DEG) * HOLE_R, z = Math.sin(w.deg * DEG) * HOLE_R, s = 0.6 + Math.cbrt(w.g) * 0.16;
      const g = new THREE.Group(); g.position.set(-0.08, y, z); g.rotation.x = -w.deg * DEG;
      addMesh(new THREE.BoxGeometry(0.06 * s, 0.08 * s, 0.07 * s), std('#ffca28', 0.6, 0.35, { emissive: '#5a4300' }), g);
      const l = label(`${w.g.toFixed(1)} g`, 'flabel', 'rgba(90,67,0,.9)'); l.position.set(-0.05, 0.12, 0); g.add(l);
      this.disks[w.plane].add(g); this.weights[w.plane].set(w.deg, g);
    }
    this.holes.forEach((h) => h.material.emissive.set(sel && h.userData.plane === sel.plane && h.userData.deg === sel.deg ? '#4fc3f7' : '#000'));
  }

  /** u: { angle, running, shake:[a,b] (escena), phase:[a,b] (°) } */
  update(u) {
    this.spin.rotation.x = u.angle;
    const d = [0, 1].map((b) => (u.running ? { s: u.shake[b] * Math.sin(u.angle - u.phase[b] * DEG), c: u.shake[b] * Math.cos(u.angle - u.phase[b] * DEG) } : { s: 0, c: 0 }));
    this.housings.forEach((h, b) => h.position.set(BRG_X[b], SH + d[b].c * 0.5, d[b].s));
    // el eje se inclina entre los dos cojinetes: se aproxima trasladando + girando el rotor
    const xm = (BRG_X[0] + BRG_X[1]) / 2, L = BRG_X[1] - BRG_X[0];
    this.rotor.position.set(0, SH + (d[0].c + d[1].c) * 0.3, (d[0].s + d[1].s) * 0.6);
    this.rotor.rotation.set(0, -Math.atan((d[1].s - d[0].s) * 1.2 / L), Math.atan((d[1].c - d[0].c) * 0.6 / L));
    void xm;
    this.holeLabels.forEach((l) => (l.visible = !u.running));
    for (const map of this.weights) for (const [, g] of map) g.children.forEach((c) => { if (c.isCSS2DObject) c.visible = !u.running; });
    this.beam.material.opacity = u.running && Math.cos(u.angle) > 0.995 ? 1 : 0.35;
    this.stage.render();
  }
}
