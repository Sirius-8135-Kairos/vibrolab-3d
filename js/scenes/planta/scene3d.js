// Planta: 6 unidades (bombas, ventiladores, compresor) con anillo de estado y baliza de falla
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';

const ZC = { A: '#2ecc71', B: '#c6d63a', C: '#f39c12', D: '#e74c3c', '-': '#546e7a', X: '#b71c1c' };

export class PlantScene {
  constructor(el, machines) {
    this.stage = createStage(el, { camera: [0, 7.5, 9.5], target: [0, 0.4, 0.3], floorY: 0, fog: [18, 40], shadowBox: 9, maxDist: 30 });
    const sc = this.stage.scene;
    addMesh(new THREE.BoxGeometry(14, 0.05, 9), std('#39424e', 0.1, 0.9), sc, [0, 0.025, 0]);
    for (const z of [-0.2]) addMesh(new THREE.BoxGeometry(13, 0.012, 0.6), std('#c9a227', 0, 0.7), sc, [0, 0.06, z], false);   // pasillo
    this.units = []; this.pick = [];
    machines.forEach((m, i) => {
      const g = new THREE.Group(); g.position.set(-4.4 + (i % 3) * 4.4, 0.05, i < 3 ? -2.6 : 2.2); sc.add(g);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.65, 48), new THREE.MeshBasicMaterial({ color: ZC['-'], side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
      addMesh(new THREE.BoxGeometry(2.6, 0.2, 1.1), std('#2b3a4a', 0.6, 0.45), g, [0, 0.1, 0]);
      addMesh(cylX(0.38, 0.38, 0.9, 32), std('#2f6690', 0.45, 0.45), g, [-0.7, 0.62, 0]);
      const spin = new THREE.Group(); spin.position.set(0, 0.62, 0); g.add(spin);
      addMesh(cylX(0.05, 0.05, 1.4, 12), std('#c0c8d0', 0.9, 0.3), spin, [0.2, 0, 0]);
      addMesh(cylX(0.15, 0.15, 0.12, 20), std('#d0a03a', 0.8, 0.35), spin, [0, 0, 0]);
      if (m.icon === 'bomba') { addMesh(cylX(0.5, 0.5, 0.35, 32), std('#a8402d', 0.4, 0.5), g, [0.75, 0.62, 0]); addMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.6, 16), std('#8c3626', 0.4, 0.5), g, [0.75, 1.2, 0.25]); }
      if (m.icon === 'vent') { addMesh(cylX(0.62, 0.62, 0.4, 40), std('#6d7f3c', 0.4, 0.5), g, [0.8, 0.75, 0]); addMesh(new THREE.BoxGeometry(0.45, 0.6, 0.7), std('#5a6a32', 0.4, 0.5), g, [0.8, 1.35, 0]); }
      if (m.icon === 'comp') { addMesh(new THREE.BoxGeometry(0.9, 0.8, 0.8), std('#7b5ea7', 0.4, 0.5), g, [0.8, 0.62, 0]); addMesh(cylX(0.2, 0.2, 1.0, 16), std('#5e4785', 0.4, 0.5), g, [0.8, 1.15, 0]); }
      const beacon = addMesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff1744', emissive: '#ff1744', emissiveIntensity: 0 }), g, [-0.7, 1.15, 0]);
      beacon.visible = false;
      const smoke = []; for (let k = 0; k < 6; k++) { const s = addMesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#555', transparent: true, opacity: 0.5 }), g, [0.6, 1, 0], false); s.visible = false; smoke.push(s); }
      const d = document.createElement('div'); d.className = 'blabel'; d.style.pointerEvents = 'auto'; d.style.cursor = 'pointer'; d.onclick = () => this.onPick?.(i);
      const lab = new CSS2DObject(d); lab.position.set(0, 1.9, 0); g.add(lab);
      g.traverse((o) => { if (o.isMesh) { o.userData.mid = i; this.pick.push(o); } });
      this.units.push({ g, ring, spin, beacon, smoke, div: d });
    });
    this.stage.pickable(this.pick, (hit) => this.onPick?.(hit.object.userData.mid));
  }

  /** st: [{ zone, label, failed, planned, sel }] */
  setStatus(st) {
    st.forEach((s, i) => {
      const u = this.units[i];
      u.ring.material.color.set(s.failed ? ZC.X : ZC[s.zone || '-']);
      u.ring.scale.setScalar(s.sel ? 1.12 : 1);
      u.div.innerHTML = `<b>${s.label}</b>${s.value ? `<br><span style="font-size:10.5px">${s.value}</span>` : ''}${s.planned ? '<br><span style="color:#ffd54f;font-size:10.5px">🛠 planificada</span>' : ''}`;
      u.div.style.borderColor = s.failed ? ZC.X : ZC[s.zone || '-'];
      u.div.classList.toggle('sel', !!s.sel);
      u.failed = s.failed;
    });
  }

  update(t) {
    this.units.forEach((u, i) => {
      if (!u.failed) u.spin.rotation.x = t * 6 + i;
      u.beacon.visible = !!u.failed; u.beacon.material.emissiveIntensity = u.failed ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
      u.smoke.forEach((s, k) => { s.visible = !!u.failed; const ph = (t * 0.5 + k / 6) % 1; s.position.set(0.6 + Math.sin(k) * 0.2, 1 + ph * 1.5, Math.cos(k) * 0.2); s.scale.setScalar(0.6 + ph * 1.5); s.material.opacity = 0.5 * (1 - ph); });
    });
    this.stage.render();
  }
}
