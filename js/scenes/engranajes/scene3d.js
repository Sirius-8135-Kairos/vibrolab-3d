// Escena 3D: par de engranes rectos en carcasa abierta, o transmisión de dos poleas con correa
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, addMesh } from '../../core/stage.js';

const MOD = 0.05, CY = 1.6, TH = 0.3;

function gearGeometry(z, broken = -1) {
  const rp = (MOD * z) / 2, ra = rp + MOD, rf = rp - 1.25 * MOD, s = new THREE.Shape();
  for (let i = 0; i < z; i++) {
    const a0 = (i / z) * Math.PI * 2, da = (Math.PI * 2) / z;
    const top = i === broken ? rp - 0.2 * MOD : ra;
    const pts = [[rf, a0], [rf, a0 + da * 0.12], [top, a0 + da * 0.3], [top, a0 + da * 0.5], [rf, a0 + da * 0.68], [rf, a0 + da]];
    pts.forEach(([r, a], k) => { const x = r * Math.cos(a), y = r * Math.sin(a); i === 0 && k === 0 ? s.moveTo(x, y) : s.lineTo(x, y); });
  }
  const hole = new THREE.Path(); hole.absarc(0, 0, Math.min(0.12, rf * 0.4), 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: TH, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -TH / 2);
  return g;
}

export class TransmissionScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [0.6, 2.9, 6.6], target: [0.3, CY - 0.1, 0], floorY: 0, fog: [12, 30], shadowBox: 5 });
    this.gearG = new THREE.Group(); this.beltG = new THREE.Group(); this.stage.scene.add(this.gearG, this.beltG);
    addMesh(new THREE.BoxGeometry(5, 0.2, 1.8), std('#222d38', 0.5, 0.6), this.stage.scene, [0.3, 0.1, 0]);
  }

  buildGears(z1, z2) {
    this.gearG.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); this.gearG.clear();
    const r1 = (MOD * z1) / 2, r2 = (MOD * z2) / 2, C = r1 + r2;
    this.z1 = z1; this.z2 = z2; this.x1 = -C / 2 + 0.3; this.x2 = C / 2 + 0.3;
    // carcasa inferior transparente
    addMesh(new THREE.BoxGeometry(C + r1 + r2 + 0.6, 0.5, 0.9), std('#3d5266', 0.5, 0.5, { transparent: true, opacity: 0.35 }), this.gearG, [0.3, CY - Math.max(r1, r2) - 0.25, 0]);
    this.p1 = new THREE.Group(); this.p1.position.set(this.x1, CY, 0); this.gearG.add(this.p1);
    this.p2 = new THREE.Group(); this.p2.position.set(this.x2, CY, 0); this.gearG.add(this.p2);
    this.m1 = new THREE.Mesh(gearGeometry(z1), std('#c0c8d0', 0.9, 0.3)); this.p1.add(this.m1);
    this.m1b = new THREE.Mesh(gearGeometry(z1, 0), std('#c0c8d0', 0.9, 0.3)); this.p1.add(this.m1b); this.m1b.visible = false;
    this.red = new THREE.Mesh(new THREE.BoxGeometry(MOD * 1.2, MOD * 1.5, TH * 1.02), std('#ff3030', 0.3, 0.4, { emissive: '#7a0000' }));
    this.red.position.set(r1 - 0.2 * MOD, 0, 0); this.red.rotation.z = 0; this.p1.add(this.red);
    const rotRed = (Math.PI * 2 / z1) * 0.4; this.red.position.set(Math.cos(rotRed) * r1, Math.sin(rotRed) * r1, 0);
    this.m2 = new THREE.Mesh(gearGeometry(z2), std('#b08d57', 0.9, 0.3)); this.p2.add(this.m2);
    for (const [g, x] of [[this.p1, this.x1], [this.p2, this.x2]]) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 20), std('#9aa5b1', 0.9, 0.3)); sh.rotation.x = Math.PI / 2; g.add(sh);
      addMesh(new THREE.BoxGeometry(0.3, CY - 0.2, 0.3), std('#34495e', 0.6, 0.45), this.gearG, [x, 0.2 + (CY - 0.2) / 2, -0.7]);
    }
    const l1 = document.createElement('div'); l1.className = 'blabel'; l1.innerHTML = `<b>piñón</b> z₁=${z1}`;
    const o1 = new CSS2DObject(l1); o1.position.set(this.x1, CY + r1 + 0.3, 0); this.gearG.add(o1);
    const l2 = document.createElement('div'); l2.className = 'blabel'; l2.innerHTML = `<b>rueda</b> z₂=${z2}`;
    const o2 = new CSS2DObject(l2); o2.position.set(this.x2, CY + r2 + 0.3, 0); this.gearG.add(o2);
    this.labels = [l1, l2];
  }

  buildBelt(d1, d2) {
    this.beltG.clear();
    const r1 = d1 / 400, r2 = d2 / 400, C = 2.6, c1 = new THREE.Vector2(-C / 2 + 0.3, 0), c2 = new THREE.Vector2(C / 2 + 0.3, 0);
    this.bx1 = c1.x; this.bx2 = c2.x; this.br1 = r1; this.br2 = r2;
    const mkPulley = (r, x, col) => {
      const g = new THREE.Group(); g.position.set(x, CY, 0); this.beltG.add(g);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.22, 48), std(col, 0.8, 0.35)); body.rotation.x = Math.PI / 2; g.add(body);
      for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, 0.05, 0.24), std('#555', 0.6, 0.5)); sp.rotation.z = (i * Math.PI) / 4; g.add(sp); }
      addMesh(new THREE.BoxGeometry(0.3, CY - 0.2, 0.3), std('#34495e', 0.6, 0.45), this.beltG, [x, 0.2 + (CY - 0.2) / 2, -0.4]);
      return g;
    };
    this.q1 = mkPulley(r1, c1.x, '#9aa5b1'); this.q2 = mkPulley(r2, c2.x, '#7d8a96');
    // trayectoria de la correa abierta
    const beta = Math.asin((r2 - r1) / C), pts = [];
    const arc = (c, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push(new THREE.Vector3(c.x + r * Math.cos(a), CY + r * Math.sin(a), 0)); } };
    arc(c2, r2 + 0.02, Math.PI / 2 + beta, -Math.PI / 2 - beta, 40);
    arc(c1, r1 + 0.02, -Math.PI / 2 - beta + 2 * Math.PI, Math.PI / 2 + beta, 30);
    this.beltCurve = new THREE.CatmullRomCurve3(pts, true);
    this.beltMat = std('#2b2b2b', 0.1, 0.9);
    this.beltMesh = new THREE.Mesh(new THREE.TubeGeometry(this.beltCurve, 300, 0.03, 6, true), this.beltMat); this.beltMesh.scale.z = 3; this.beltG.add(this.beltMesh);
    this.mark = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.2), std('#ffca28', 0.3, 0.4, { emissive: '#5a4300' })); this.beltG.add(this.mark);
  }

  setMode(m) { this.gearG.visible = m === 'gear'; this.beltG.visible = m === 'belt'; this.labels?.forEach((l) => (l.style.display = m === 'gear' ? '' : 'none')); }

  /** u: { mode, th1, fault, sev, beltU, bfault } */
  update(u) {
    if (u.mode === 'gear' && this.p1) {
      const broken = u.fault === 'tooth';
      this.m1.visible = !broken; this.m1b.visible = broken; this.red.visible = broken;
      this.p1.rotation.z = u.th1;
      this.p2.rotation.z = -u.th1 * (this.z1 / this.z2) + Math.PI / this.z2 + Math.PI;
      const e = u.fault === 'ecc' ? 0.03 * u.sev : 0;
      this.p2.position.set(this.x2 + e * Math.cos(this.p2.rotation.z), CY + e * Math.sin(this.p2.rotation.z), u.fault === 'mis' ? 0.06 * u.sev : 0);
      this.p2.rotation.y = u.fault === 'mis' ? 0.08 * u.sev : 0;
      this.m1.material.color.set(u.fault === 'wear' ? '#8d8270' : '#c0c8d0');
    }
    if (u.mode === 'belt' && this.q1) {
      this.q1.rotation.z = u.th1; this.q2.rotation.z = u.th1 * (this.br1 / this.br2);
      const e = u.bfault === 'ecc' ? 0.04 * u.sev : 0;
      this.q2.position.set(this.bx2 + e * Math.cos(this.q2.rotation.z), CY + e * Math.sin(this.q2.rotation.z), u.bfault === 'mis' ? 0.12 * u.sev : 0);
      this.q2.rotation.y = u.bfault === 'mis' ? 0.12 * u.sev : 0;
      const p = this.beltCurve.getPointAt(((u.beltU % 1) + 1) % 1); this.mark.position.copy(p);
      this.beltMat.color.set(u.bfault === 'worn' ? '#5a3b2a' : '#2b2b2b');
      // la correa gastada "flamea" en los tramos libres
      this.beltMesh.position.y = u.bfault === 'worn' ? 0.03 * u.sev * Math.sin(u.th1 * 3.1) : 0;
    }
    this.stage.render();
  }
}
