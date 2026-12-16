// Turbomáquina: rotor con ruedas de compresor entre dos cojinetes de deslizamiento, sondas de proximidad X–Y
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';

const SH = 1.3, BX = [-1.6, 1.6];

export class TurboScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [2.6, 2.6, 5.4], target: [0, 1.2, 0], floorY: 0, fog: [14, 32], shadowBox: 5 });
    const sc = this.stage.scene;
    addMesh(new THREE.BoxGeometry(6.4, 0.3, 1.6), std('#222d38', 0.5, 0.6), sc, [0, 0.15, 0]);
    // carcasa inferior (mitad) de la máquina
    const caseM = std('#3d5266', 0.5, 0.5, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const half = new THREE.CylinderGeometry(0.95, 0.95, 2.4, 48, 1, true, Math.PI / 2, Math.PI); half.rotateZ(Math.PI / 2);
    const c = new THREE.Mesh(half, caseM); c.position.set(0, SH, 0); sc.add(c);
    // rotor
    this.rotor = new THREE.Group(); this.rotor.position.set(0, SH, 0); sc.add(this.rotor);
    this.spin = new THREE.Group(); this.rotor.add(this.spin);
    const steel = std('#c0c8d0', 0.95, 0.25);
    addMesh(cylX(0.12, 0.12, 5.2, 24), steel, this.spin, [0.2, 0, 0]);
    for (const x of [-0.7, -0.15, 0.4]) {
      addMesh(cylX(0.62, 0.3, 0.32, 48), std('#9aa8b6', 0.85, 0.3), this.spin, [x, 0, 0]);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const b = addMesh(new THREE.BoxGeometry(0.26, 0.3, 0.025), std('#b7c2cd', 0.8, 0.3), this.spin, [x, Math.cos(a) * 0.45, Math.sin(a) * 0.45]); b.rotation.x = -a; b.rotation.y = 0.4; }
    }
    addMesh(cylX(0.22, 0.22, 0.2, 24), std('#d0a03a', 0.8, 0.35), this.spin, [2.7, 0, 0]);
    addMesh(new THREE.BoxGeometry(0.04, 0.05, 0.13), std('#ffffff', 0, 0.3, { emissive: '#999' }), this.spin, [2.3, 0.13, 0]);  // ranura keyphasor
    // cojinetes (alojamiento partido) con película de aceite
    this.films = [];
    for (const x of BX) {
      addMesh(new THREE.BoxGeometry(0.5, SH - 0.3 - 0.32, 0.9), std('#34495e', 0.6, 0.45), sc, [x, 0.3 + (SH - 0.62) / 2, 0]);
      const hs = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.12, 16, 48), std('#4f6f8f', 0.6, 0.4, { transparent: true, opacity: 0.55 }));
      hs.rotation.y = Math.PI / 2; hs.position.set(x, SH, 0); sc.add(hs);
      const film = new THREE.Mesh(cylX(0.2, 0.2, 0.36, 40), new THREE.MeshStandardMaterial({ color: '#ffb300', transparent: true, opacity: 0.35, emissive: '#7a4a00' }));
      film.position.set(x, SH, 0); sc.add(film); this.films.push(film);
      // sondas de proximidad a ±45° desde la vertical
      for (const s of [-1, 1]) {
        const a = (s * 45 * Math.PI) / 180, r = 0.62;
        const pr = addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 12), std('#e0e0e0', 0.8, 0.3), sc, [x + 0.3, SH + Math.cos(a) * r, Math.sin(a) * r], false);
        pr.rotation.x = a;
        const tag = document.createElement('div'); tag.className = 'flabel'; tag.textContent = s > 0 ? 'X' : 'Y';
        const to = new CSS2DObject(tag); to.position.set(x + 0.3, SH + Math.cos(a) * 0.95, Math.sin(a) * 0.95); sc.add(to);
      }
    }
    // motor de accionamiento
    addMesh(cylX(0.55, 0.55, 1.3, 40), std('#2f6690', 0.45, 0.45), sc, [3.6, SH, 0]);
    // indicador de tacómetro
    const d = document.createElement('div'); d.className = 'blabel'; d.innerHTML = '<b>KΦ</b>';
    const ko = new CSS2DObject(d); ko.position.set(2.3, SH + 0.45, 0); sc.add(ko);
  }

  /** u: { angle, dx, dy (escena), whip } */
  update(u) {
    this.spin.rotation.x = u.angle;
    // deflexión del rotor (máxima al centro); los muñones se desplazan menos
    this.rotor.position.set(0, SH + u.dy, u.dx);
    this.films.forEach((f) => f.material.color.set(u.whip ? '#ff5722' : '#ffb300'));
    this.stage.render();
  }
}
