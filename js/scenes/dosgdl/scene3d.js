// Masa suspendida en un marco por resortes horizontales (H) y verticales (V) + resorte diagonal de acoplamiento.
// Plano de movimiento = plano XY de la escena (H → x, V → y); la cámara mira de frente (−z).
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, addMesh } from '../../core/stage.js';

const CY = 1.7, HALF = 1.35, B = 0.42;     // centro, medio lado interior del marco, medio lado del bloque

function helix(turns = 8, radius = 0.12, wire = 0.018) {
  const pts = [];
  for (let i = 0; i <= turns * 32; i++) { const a = (i / 32) * Math.PI * 2, y = i / (turns * 32); pts.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 48, wire, 6, false);
}
function label(html, cls = 'blabel') { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return new CSS2DObject(d); }

export class TwoDofScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [1.4, 2.2, 5.6], target: [0, CY, 0], floorY: 0, fog: [12, 30], shadowBox: 4 });
    const sc = this.stage.scene;
    const steel = std('#3a4a5c', 0.6, 0.45);
    // marco
    const t = 0.16, L = 2 * HALF + 2 * t;
    addMesh(new THREE.BoxGeometry(L, t, 0.5), steel, sc, [0, CY + HALF + t / 2, 0]);
    addMesh(new THREE.BoxGeometry(L, t, 0.5), steel, sc, [0, CY - HALF - t / 2, 0]);
    addMesh(new THREE.BoxGeometry(t, L, 0.5), steel, sc, [-HALF - t / 2, CY, 0]);
    addMesh(new THREE.BoxGeometry(t, L, 0.5), steel, sc, [HALF + t / 2, CY, 0]);
    addMesh(new THREE.BoxGeometry(L + 0.6, 0.12, 1.0), std('#222d38', 0.5, 0.6), sc, [0, 0.06, 0]);
    for (const x of [-HALF - 0.08, HALF + 0.08]) addMesh(new THREE.BoxGeometry(0.2, CY - HALF - t - 0.12, 0.4), steel, sc, [x, 0.12 + (CY - HALF - t - 0.12) / 2, 0]);
    // retícula de equilibrio
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-HALF, CY, -0.3), new THREE.Vector3(HALF, CY, -0.3), new THREE.Vector3(0, CY - HALF, -0.3), new THREE.Vector3(0, CY + HALF, -0.3)]);
    sc.add(new THREE.LineSegments(g, new THREE.LineDashedMaterial({ color: '#4a5a6a', dashSize: 0.06, gapSize: 0.05 })).computeLineDistances());
    // masa
    this.mass = new THREE.Group(); sc.add(this.mass);
    addMesh(new THREE.BoxGeometry(2 * B, 2 * B, 0.5), std('#2f6690', 0.45, 0.45), this.mass);
    const ml = label('<b>m</b>'); ml.position.set(-B + 0.12, B - 0.12, 0.3); this.mass.add(ml);
    // excitador: disco con masa excéntrica (gira antihorario visto de frente)
    this.exciter = new THREE.Group(); this.exciter.position.z = 0.27; this.mass.add(this.exciter);
    const disc = addMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 40), std('#9aa5b1', 0.85, 0.3), this.exciter); disc.rotation.x = Math.PI / 2;
    const ecc = addMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20), std('#ff3b30', 0.3, 0.4, { emissive: '#7a0000' }), this.exciter, [0.17, 0, 0.02]); ecc.rotation.x = Math.PI / 2;
    // flecha de fuerza (shaker)
    this.arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.5, 0xff5252, 0.14, 0.09); sc.add(this.arrow);
    // acelerómetros H (cara derecha) y V (cara superior)
    const accM = std('#d9dee3', 0.9, 0.25);
    const sH = addMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), accM, this.mass, [B + 0.06, 0.18, 0.12]); sH.rotation.z = Math.PI / 2;
    addMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), accM, this.mass, [-0.18, B + 0.06, 0.12]);
    const lh = label('<b>H</b>'); lh.position.set(B + 0.2, 0.36, 0.12); this.mass.add(lh);
    const lv = label('<b>V</b>'); lv.position.set(-0.42, B + 0.2, 0.12); this.mass.add(lv);
    // resortes: [anclaje en el marco, punto de la masa (local), etiqueta]
    const springM = std('#d4a13b', 0.85, 0.3), springV = std('#7cc4a0', 0.85, 0.3);
    this.springs = [
      { a: new THREE.Vector3(-HALF, CY, 0), p: new THREE.Vector3(-B, 0, 0), mat: springM },
      { a: new THREE.Vector3(HALF, CY, 0), p: new THREE.Vector3(B, 0, 0), mat: springM },
      { a: new THREE.Vector3(0, CY - HALF, 0), p: new THREE.Vector3(0, -B, 0), mat: springV },
      { a: new THREE.Vector3(0, CY + HALF, 0), p: new THREE.Vector3(0, B, 0), mat: springV },
    ];
    for (const s of this.springs) { s.grp = new THREE.Group(); s.mesh = new THREE.Mesh(helix(), s.mat); s.mesh.castShadow = true; s.grp.add(s.mesh); sc.add(s.grp); }
    // resorte diagonal de acoplamiento (esquina inferior izquierda ↔ esquina de la masa)
    this.diag = { a: new THREE.Vector3(-HALF, CY - HALF, 0.12), p: new THREE.Vector3(-B, -B, 0.12), grp: new THREE.Group() };
    this.diag.mesh = new THREE.Mesh(helix(10, 0.07, 0.012), std('#ce93d8', 0.7, 0.35)); this.diag.grp.add(this.diag.mesh); sc.add(this.diag.grp);
    this.kLabels = [label('<b>k<sub>x</sub>/2</b>'), label('<b>k<sub>y</sub>/2</b>'), label('<b>k<sub>xy</sub></b>')];
    this.kLabels[0].position.set(-HALF / 2 - 0.25, CY + 0.28, 0); this.kLabels[1].position.set(0.32, CY - HALF / 2 - 0.3, 0);
    this.kLabels[2].position.set(-HALF / 2 - 0.35, CY - HALF / 2 - 0.25, 0.2); this.kLabels.forEach((l) => sc.add(l));
    // estela de la órbita
    this.trailN = 240; this.trail = [];
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.trailN * 3), 3));
    this.trailLine = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#ffd54f' })); sc.add(this.trailLine);
    this.dot = addMesh(new THREE.SphereGeometry(0.035, 12, 10), std('#ffd54f', 0, 0.4, { emissive: '#7a6000' }), sc, [0, CY, 0.3], false);
  }

  setSpring(s, a, b) {
    const d = b.clone().sub(a), len = d.length();
    s.grp.position.copy(a); s.grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); s.mesh.scale.y = len;
  }

  /** u: { x, y (escena), theta, mode, F:[fx,fy] normalizada, coupling (bool), trail } */
  update(u) {
    const lim = (v) => Math.tanh(v / 0.75) * 0.75;
    const x = lim(u.x), y = lim(u.y);
    this.mass.position.set(x, CY + y, 0);
    for (const s of this.springs) this.setSpring(s, s.a, s.p.clone().add(this.mass.position));
    this.diag.grp.visible = u.coupling; this.kLabels[2].visible = u.coupling;
    if (u.coupling) this.setSpring(this.diag, this.diag.a, this.diag.p.clone().add(this.mass.position));
    this.exciter.visible = u.mode === 'unb'; this.exciter.rotation.z = u.theta;
    const fm = Math.hypot(u.F[0], u.F[1]);
    this.arrow.visible = (u.mode === 'h' || u.mode === 'v') && fm > 0.02;
    if (this.arrow.visible) {
      const dir = new THREE.Vector3(u.F[0], u.F[1], 0).normalize();
      this.arrow.position.set(x - dir.x * (B + 0.62 * fm), CY + y - dir.y * (B + 0.62 * fm), 0.3);
      this.arrow.setDirection(dir); this.arrow.setLength(Math.max(0.05, 0.6 * fm), 0.12, 0.08);
    }
    // estela de la órbita (posición del centro de la masa)
    this.trail.push([x, CY + y]); while (this.trail.length > this.trailN) this.trail.shift();
    const pos = this.trailLine.geometry.attributes.position;
    this.trail.forEach(([tx, ty], i) => pos.setXYZ(i, tx, ty, 0.37));
    pos.needsUpdate = true; this.trailLine.geometry.setDrawRange(0, this.trail.length);
    this.trailLine.visible = u.trail; this.dot.visible = u.trail; this.dot.position.set(x, CY + y, 0.37);
    this.stage.render();
  }
  clearTrail() { this.trail = []; }
}
