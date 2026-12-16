// Escena 3D de alineación: motor móvil sobre calzas, bomba fija, cabezales láser en el acople
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';
import { GEOM } from './model.js';

const SH = 1.15, K = 1 / 250, EX = 40;      // 1 unidad = 250 mm; desalineación ×40
const VIEWS = { iso: [[2.2, 2.6, 4.6], [-0.6, 0.9, 0]], side: [[-0.7, 1.0, 6.5], [-0.7, 1.0, 0]], top: [[-0.7, 6.5, 0.01], [-0.7, 0.9, 0]] };

export class AlignScene {
  constructor(el) {
    this.stage = createStage(el, { camera: VIEWS.iso[0], target: VIEWS.iso[1], floorY: 0, fog: [12, 30], shadowBox: 5 });
    const sc = this.stage.scene;
    addMesh(new THREE.BoxGeometry(5.2, 0.25, 1.6), std('#2b3a4a', 0.6, 0.45), sc, [-0.4, 0.125, 0]);
    // bomba fija (+x)
    const red = std('#a8402d', 0.4, 0.5);
    addMesh(cylX(0.25, 0.25, 1.0, 32), red, sc, [0.9, SH, 0]);
    addMesh(cylX(0.62, 0.62, 0.45, 40), red, sc, [1.65, SH, 0]);
    addMesh(new THREE.BoxGeometry(1.6, SH - 0.5, 0.7), std('#7a3324', 0.4, 0.55), sc, [1.2, 0.25 + (SH - 0.5) / 2, 0]);
    this.pumpShaft = new THREE.Group(); this.pumpShaft.position.set(0, SH, 0); sc.add(this.pumpShaft);
    addMesh(cylX(0.06, 0.06, 0.5, 16), std('#c0c8d0', 0.95, 0.25), this.pumpShaft, [0.25, 0, 0]);
    addMesh(cylX(0.2, 0.2, 0.14, 24), std('#d0a03a', 0.8, 0.35), this.pumpShaft, [0.09, 0, 0]);
    this.headP = addMesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), std('#263238', 0.4, 0.5), this.pumpShaft, [0.22, 0.24, 0]);
    // motor móvil (pivote en el acople)
    this.motor = new THREE.Group(); this.motor.position.set(0, SH, 0); sc.add(this.motor);
    const blue = std('#2f6690', 0.45, 0.45);
    const dF = GEOM.F * K, dR = (GEOM.F + GEOM.Lf) * K;
    addMesh(cylX(0.5, 0.5, dR - dF + 0.6, 40), blue, this.motor, [-(dF + dR) / 2, 0, 0]);
    this.motorShaft = new THREE.Group(); this.motor.add(this.motorShaft);
    addMesh(cylX(0.06, 0.06, 0.5, 16), std('#c0c8d0', 0.95, 0.25), this.motorShaft, [-0.25, 0, 0]);
    addMesh(cylX(0.2, 0.2, 0.14, 24), std('#d0a03a', 0.8, 0.35), this.motorShaft, [-0.09, 0, 0]);
    this.headM = addMesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), std('#263238', 0.4, 0.5), this.motorShaft, [-0.22, 0.24, 0]);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), new THREE.MeshBasicMaterial({ color: '#ff1744' }));
    sc.add(this.beam); this.beam.visible = false;
    // patas: 0 del-operador(+z), 1 del-opuesta, 2 tras-operador, 3 tras-opuesta
    this.feet = []; this.stacks = []; this.hits = [];
    const footY = -(SH - 0.25) + 0.12;
    [[dF, 0.42], [dF, -0.42], [dR, 0.42], [dR, -0.42]].forEach(([d, z], i) => {
      const f = addMesh(new THREE.BoxGeometry(0.3, 0.12, 0.26), std('#264f70', 0.5, 0.5), this.motor, [-d, footY + 0.2, z]);
      f.userData.foot = i; this.feet.push(f);
      // zona de clic más grande e invisible alrededor de la pata
      const hit = addMesh(new THREE.BoxGeometry(0.55, 0.5, 0.45), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), this.motor, [-d, footY + 0.25, z], false);
      hit.userData.foot = i; this.hits.push(hit);
      addMesh(new THREE.BoxGeometry(0.16, footY + 0.6 - footY, 0.12), std('#264f70', 0.5, 0.5), this.motor, [-d, footY + 0.45, z * 0.75]);
      const st = new THREE.Group(); st.position.set(-d, footY + 0.14, z); this.motor.add(st); this.stacks.push(st);
      const l = document.createElement('div'); l.className = 'flabel'; l.textContent = ['DO', 'DP', 'TO', 'TP'][i];
      l.style.pointerEvents = 'auto'; l.style.cursor = 'pointer'; l.onclick = () => this.onFoot?.(i);
      const lo = new CSS2DObject(l); lo.position.set(-d, footY + 0.35, z * 1.5); this.motor.add(lo);
    });
    this.feeler = addMesh(new THREE.BoxGeometry(0.25, 0.01, 0.06), std('#ffd54f', 0.9, 0.3), sc, [0, 0, 0], false); this.feeler.visible = false;
    const op = document.createElement('div'); op.className = 'flabel'; op.style.background = 'rgba(20,60,90,.85)'; op.textContent = 'lado del operador (+)';
    const opo = new CSS2DObject(op); opo.position.set(-0.6, 0.3, 1.0); sc.add(opo);
    this.stage.pickable([...this.feet, ...this.hits], (hit) => this.onFoot?.(hit.object.userData.foot));
  }

  setView(v) { this.stage.flyTo(...VIEWS[v]); }

  setShims(shims) {
    this.stacks.forEach((st, i) => {
      st.clear();
      const n = Math.round(shims[i] / 0.25);
      for (let k = 0; k < n; k++) addMesh(new THREE.BoxGeometry(0.3, 0.018, 0.26), std(k % 2 ? '#c9b26a' : '#b89a4a', 0.8, 0.4), st, [0, -k * 0.022, 0], false);
    });
  }

  /** u: { v:{off,ang}, h:{off,ang}, rot (ángulo de medición), measuring, feelerFoot, softGap } */
  update(u) {
    // y(d) = off + ang·d/100 (d hacia el motor = −x)
    this.motor.position.set(0, SH + u.v.off * K * EX, u.h.off * K * EX);
    // y(x) = off − ang·x/100 → pendiente −ang/100; z(x) igual en el plano horizontal
    this.motor.rotation.set(0, Math.atan((u.h.ang / 100) * EX), Math.atan(-(u.v.ang / 100) * EX));
    this.motorShaft.rotation.x = u.rot; this.pumpShaft.rotation.x = u.rot;
    this.beam.visible = u.measuring;
    if (u.measuring) {
      const a = new THREE.Vector3(), b = new THREE.Vector3(); this.headM.getWorldPosition(a); this.headP.getWorldPosition(b);
      this.beam.position.copy(a).add(b).multiplyScalar(0.5); this.beam.scale.y = a.distanceTo(b);
      this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    }
    this.feet.forEach((f, i) => f.material.color.set(u.softFoot === i ? '#ff4a3a' : '#264f70'));
    if (u.feelerFoot != null) {
      const p = new THREE.Vector3(); this.feet[u.feelerFoot].getWorldPosition(p);
      this.feeler.visible = true; this.feeler.position.set(p.x, p.y - 0.07, p.z + (p.z > 0 ? 0.15 : -0.15));
    } else this.feeler.visible = false;
    this.stage.render();
  }
}
