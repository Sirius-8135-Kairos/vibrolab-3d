// Escena 3D: rotor de ventilador en voladizo con 12 agujeros para masas de balanceo.
// La cara del disco mira a la cámara (lado −x), de modo que los ángulos crecen en sentido horario en pantalla,
// igual que en el diagrama polar.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';
import { ROTOR, DEG } from './model.js';

const SH = 1.25, DISK_X = -1.35, HOLE_R = 0.5, DISK_R = 0.68;

export class BalanceScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [-4.6, 2.3, 2.9], target: [-0.6, 1.1, 0], floorY: 0, fog: [12, 30], shadowBox: 5 });
    this.weightMeshes = new Map();
    this.build();
    this.stage.pickable(() => this.holes, (hit) => this.onHole?.(hit.object.userData.deg));
  }

  build() {
    const sc = this.stage.scene;
    const steel = std('#33475b', 0.6, 0.45), dark = std('#222d38', 0.5, 0.6);
    addMesh(new THREE.BoxGeometry(5.2, 0.25, 1.4), dark, sc, [0.6, 0.125, 0]);
    // pedestales y alojamientos
    this.housings = [];
    for (const x of [-0.6, 0.8]) {
      addMesh(new THREE.BoxGeometry(0.34, SH - 0.25 - 0.22, 0.7), steel, sc, [x, 0.25 + (SH - 0.47) / 2, 0]);
      const h = new THREE.Group(); h.position.set(x, SH, 0); sc.add(h);
      addMesh(cylX(0.26, 0.26, 0.34, 32), std('#466a8c', 0.5, 0.45), h);
      this.housings.push(h);
    }
    // motor
    addMesh(cylX(0.45, 0.45, 1.1, 40), std('#2f6690', 0.45, 0.45), sc, [2.25, SH, 0]);
    addMesh(new THREE.BoxGeometry(1.0, SH - 0.25 - 0.3, 0.8), steel, sc, [2.25, 0.25 + (SH - 0.55) / 2, 0]);
    // rotor (gira): eje + acople + disco
    const rot = (this.rotor = new THREE.Group()); rot.position.set(0, SH, 0); sc.add(rot);
    const spin = (this.spin = new THREE.Group()); rot.add(spin);
    addMesh(cylX(0.07, 0.07, 3.3, 20), std('#c0c8d0', 0.95, 0.25), spin, [0.25, 0, 0]);
    addMesh(cylX(0.2, 0.2, 0.18, 24), std('#d0a03a', 0.8, 0.35), spin, [1.55, 0, 0]);
    // disco / ventilador
    const disk = (this.disk = new THREE.Group()); disk.position.x = DISK_X; spin.add(disk);
    addMesh(cylX(DISK_R, DISK_R, 0.08, 64), std('#7d8a96', 0.75, 0.35), disk);
    addMesh(cylX(0.16, 0.16, 0.2, 24), std('#5a6470', 0.7, 0.4), disk, [0.05, 0, 0]);
    for (let i = 0; i < 6; i++) {   // álabes
      const b = addMesh(new THREE.BoxGeometry(0.03, 0.42, 0.16), std('#9aa5b1', 0.7, 0.35), disk, [0.07, 0, 0]);
      const a = (i / 6) * Math.PI * 2 + 0.26;
      b.position.set(0.07, Math.cos(a) * 0.38, Math.sin(a) * 0.38); b.rotation.x = -a; b.rotation.y = 0.5;
    }
    // marca de referencia (cinta reflectiva) en 0°
    addMesh(new THREE.BoxGeometry(0.02, 0.1, 0.05), std('#ffffff', 0, 0.3, { emissive: '#bbbbbb' }), disk, [-0.05, DISK_R - 0.06, 0], false);
    // agujeros
    this.holes = []; this.holeLabels = [];
    const holeM = std('#0d1827', 0.3, 0.8);
    for (let i = 0; i < ROTOR.holes; i++) {
      const deg = i * (360 / ROTOR.holes), p = this.holePos(deg);
      const h = addMesh(cylX(0.045, 0.045, 0.1, 16), holeM.clone(), disk, [-0.005, p.y, p.z], false);
      h.userData.deg = deg; this.holes.push(h);
      const d = document.createElement('div'); d.className = 'flabel'; d.style.background = 'rgba(20,30,40,.85)'; d.textContent = `${deg}°`;
      const l = new CSS2DObject(d); l.position.set(-0.08, p.y * 1.27, p.z * 1.27); disk.add(l); this.holeLabels.push(l);
    }
    // sensor de keyphasor (óptico) arriba del disco, fijo
    addMesh(new THREE.BoxGeometry(0.12, 0.08, 0.1), std('#333', 0.5, 0.5), sc, [DISK_X - 0.12, SH + DISK_R + 0.35, 0]);
    addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 8), std('#666', 0.5, 0.5), sc, [DISK_X - 0.12, SH + DISK_R + 0.66, 0]);
    this.beam = addMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: 0.7 }), sc, [DISK_X - 0.06, SH + DISK_R + 0.16, 0], false);
    const kl = document.createElement('div'); kl.className = 'flabel'; kl.textContent = 'keyphasor';
    const klo = new CSS2DObject(kl); klo.position.set(DISK_X - 0.12, SH + DISK_R + 0.52, 0.25); sc.add(klo);
    // acelerómetro en el cojinete del lado del ventilador (horizontal, +z)
    const acc = new THREE.Group(); this.housings[0].add(acc); acc.position.set(0, 0, 0.27); acc.rotation.x = Math.PI / 2;
    addMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), std('#d9dee3', 0.9, 0.25), acc, [0, 0.06, 0]);
    // flecha de giro
    const curve = new THREE.EllipseCurve(0, 0, DISK_R + 0.12, DISK_R + 0.12, Math.PI * 0.35, Math.PI * 0.05, true);
    const pts = curve.getPoints(30).map((p) => new THREE.Vector3(DISK_X - 0.1, SH + p.y, p.x));
    const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#05c3dd' }));
    sc.add(arc);
    const tip = pts[pts.length - 1], prev = pts[pts.length - 3];
    const cone = addMesh(new THREE.ConeGeometry(0.04, 0.12, 12), std('#05c3dd', 0, 0.5, { emissive: '#1a5a7a' }), sc, [tip.x, tip.y, tip.z], false);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(prev).normalize());
    const gl = document.createElement('div'); gl.className = 'flabel'; gl.style.background = 'rgba(20,60,90,.85)'; gl.textContent = 'giro';
    const glo = new CSS2DObject(gl); glo.position.set(DISK_X - 0.1, SH + 0.55, 0.78); sc.add(glo);
  }

  /** posición de un agujero en el plano del disco (y arriba = 0°, ángulo creciente en sentido de giro) */
  holePos(deg) { return { y: Math.cos(deg * DEG) * HOLE_R, z: Math.sin(deg * DEG) * HOLE_R }; }

  setWeights(ws, selected) {
    for (const [, m] of this.weightMeshes) {
      // CSS2DRenderer no retira del DOM las etiquetas de hijos de un grupo eliminado
      m.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); });
      this.disk.remove(m);
    }
    this.weightMeshes.clear();
    for (const w of ws) {
      const p = this.holePos(w.deg), s = 0.6 + Math.cbrt(w.g) * 0.18;
      const g = new THREE.Group(); g.position.set(-0.07, p.y, p.z); g.rotation.x = -w.deg * DEG;
      addMesh(new THREE.BoxGeometry(0.06 * s, 0.09 * s, 0.07 * s), std('#ffca28', 0.6, 0.35, { emissive: '#5a4300' }), g);
      addMesh(cylX(0.022, 0.022, 0.06), std('#333', 0.7, 0.4), g, [-0.03 * s, 0, 0]);
      const d = document.createElement('div'); d.className = 'flabel'; d.style.background = 'rgba(90,67,0,.9)'; d.textContent = `${w.g.toFixed(1)} g`;
      const l = new CSS2DObject(d); l.position.set(-0.05, 0.12, 0); g.add(l);
      this.disk.add(g); this.weightMeshes.set(w.deg, g);
    }
    this.holes.forEach((h) => h.material.emissive.set(h.userData.deg === selected ? '#05c3dd' : '#000'));
  }

  /** u: { angle, running, shake (unidades de escena), phase (grados) } */
  update(u) {
    this.spin.rotation.x = u.angle;
    const s = u.running ? u.shake * Math.sin(u.angle - u.phase * DEG) : 0;
    const c = u.running ? u.shake * Math.cos(u.angle - u.phase * DEG) : 0;
    this.rotor.position.set(0, SH + c * 0.6, s);
    this.housings[0].position.set(-0.6, SH + c * 0.5, s);
    this.housings[1].position.set(0.8, SH + c * 0.15, s * 0.3);
    this.holeLabels.forEach((l) => (l.visible = !u.running));
    for (const [, m] of this.weightMeshes) m.children.forEach((ch) => { if (ch.isCSS2DObject) ch.visible = !u.running; });
    this.beam.material.opacity = u.running && Math.cos(u.angle) > 0.995 ? 1 : 0.35;
    this.stage.render();
  }
}
