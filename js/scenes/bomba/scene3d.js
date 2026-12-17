// Bomba centrífuga (o ventilador) con voluta translúcida, impulsor de Z álabes, tanque de succión, válvula de descarga,
// partículas de flujo, burbujas de cavitación y remolinos de recirculación.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';

const SH = 1.0;                // altura del eje
const PX = 0.9;                // posición del impulsor en x (eje a lo largo de x; la succión entra por +x)

function label(txt, parent, pos) {
  const d = document.createElement('div'); d.className = 'flabel'; d.textContent = txt;
  const o = new CSS2DObject(d); o.position.set(...pos); parent.add(o); return o;
}
/** tubo recto entre dos puntos */
function pipe(a, b, r, mat, parent) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 20, 1, true), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; parent.add(m); return m;
}

export class PumpScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [3.2, 2.6, 4.4], target: [0.9, 1.0, 0], floorY: 0, fog: [12, 32], shadowBox: 5 });
    const sc = this.stage.scene;
    this.root = sc;
    addMesh(new THREE.BoxGeometry(3.6, 0.16, 1.3), std('#2b3a4a', 0.6, 0.45), sc, [-0.2, 0.08, 0]);
    // motor y acople
    const blue = std('#2f6690', 0.45, 0.45);
    addMesh(cylX(0.38, 0.38, 1.1, 40), blue, sc, [-1.2, SH, 0]);
    addMesh(new THREE.BoxGeometry(0.9, SH - 0.16 - 0.3, 0.7), std('#264f70', 0.5, 0.5), sc, [-1.2, 0.16 + (SH - 0.46) / 2, 0]);
    this.shaft = addMesh(cylX(0.05, 0.05, 2.0, 14), std('#c0c8d0', 0.95, 0.25), sc, [-0.2, SH, 0]);
    this.coupling = addMesh(cylX(0.13, 0.13, 0.12, 20), std('#d0a03a', 0.8, 0.35), sc, [-0.45, SH, 0]);
    addMesh(new THREE.BoxGeometry(0.5, SH - 0.16 - 0.2, 0.5), std('#3a4b5c', 0.6, 0.5), sc, [0.15, 0.16 + (SH - 0.36) / 2, 0]);
    addMesh(cylX(0.16, 0.16, 0.5, 24), std('#5d6d7e', 0.6, 0.4), sc, [0.15, SH, 0]);   // soporte de rodamientos
    // voluta: espiral translúcida + carcasa posterior opaca
    this.casingMat = std('#8fa6b8', 0.3, 0.35, { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
    this.volute = new THREE.Group(); this.volute.position.set(PX, SH, 0); sc.add(this.volute);
    addMesh(cylX(0.62, 0.62, 0.04, 48), std('#4c5d6e', 0.6, 0.4), this.volute, [-0.2, 0, 0]);
    const pts = [];
    for (let i = 0; i <= 64; i++) { const t = (i / 64) * Math.PI * 1.9 + 0.25, R = 0.5 + 0.12 * (i / 64); pts.push(new THREE.Vector3(0, Math.sin(t) * R, Math.cos(t) * R)); }
    const spiral = new THREE.CatmullRomCurve3(pts);
    this.spiralMesh = new THREE.Mesh(new THREE.TubeGeometry(spiral, 80, 0.15, 16, false), this.casingMat); this.volute.add(this.spiralMesh);
    addMesh(cylX(0.5, 0.5, 0.36, 48, true), this.casingMat, this.volute, [-0.02, 0, 0], false);
    // lengüeta (cutwater) marcada
    this.tongue = addMesh(new THREE.BoxGeometry(0.34, 0.05, 0.12), std('#ff7043', 0.4, 0.5, { emissive: '#4a1500' }), this.volute, [0, Math.sin(0.25) * 0.47, Math.cos(0.25) * 0.47]);
    this.tongue.rotation.x = -0.25;
    // descarga (tangente a la espiral, hacia arriba) y succión axial
    const pipeMat = std('#7d8c99', 0.7, 0.35, { side: THREE.DoubleSide });
    this.pipeMat = pipeMat;
    pipe([PX, SH + 0.55, -0.3], [PX, SH + 1.3, -0.3], 0.12, pipeMat, sc);
    pipe([PX, SH + 1.3, -0.3], [PX + 1.8, SH + 1.3, -0.3], 0.12, pipeMat, sc);
    pipe([PX + 0.18, SH, 0], [PX + 1.2, SH, 0], 0.15, pipeMat, sc);
    pipe([PX + 1.2, SH, 0], [PX + 1.9, SH, 0], 0.15, pipeMat, sc);
    // válvula de descarga con volante
    this.valveG = new THREE.Group(); sc.add(this.valveG);
    addMesh(new THREE.SphereGeometry(0.2, 20, 14), std('#3d6b4f', 0.5, 0.4), this.valveG, [PX + 0.9, SH + 1.3, -0.3]);
    addMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), std('#999', 0.8, 0.3), this.valveG, [PX + 0.9, SH + 1.55, -0.3]);
    this.wheel = addMesh(new THREE.TorusGeometry(0.17, 0.025, 8, 28), std('#c62828', 0.5, 0.4), this.valveG, [PX + 0.9, SH + 1.72, -0.3]);
    this.wheel.rotation.x = Math.PI / 2;
    this.valveLbl = label('válvula de descarga', sc, [PX + 0.9, SH + 2.0, -0.3]);
    // tanque de succión con nivel de agua
    this.tank = new THREE.Group(); this.tank.position.set(PX + 2.5, 0, 0); sc.add(this.tank);
    addMesh(new THREE.BoxGeometry(1.1, 2.6, 1.2), std('#9fb3c4', 0.2, 0.3, { transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), this.tank, [0, 1.3, 0], false);
    this.water = addMesh(new THREE.BoxGeometry(1.06, 1, 1.16), std('#2a7fc4', 0.1, 0.2, { transparent: true, opacity: 0.45, depthWrite: false }), this.tank, [0, 0.5, 0], false);
    this.filter = addMesh(new THREE.BoxGeometry(0.1, 0.42, 0.42), std('#7a6a4a', 0.3, 0.8), sc, [PX + 1.6, SH, 0]);
    this.filterLbl = label('filtro de succión', sc, [PX + 1.6, SH + 0.38, 0]);
    this.tankLbl = label('tanque de succión', sc, [PX + 2.5, 2.8, 0]);
    // ducto y compuerta del ventilador (modo ventilador)
    this.fanParts = new THREE.Group(); sc.add(this.fanParts);
    const duct = std('#8d99a6', 0.6, 0.4, { side: THREE.DoubleSide });
    pipe([PX + 0.18, SH, 0], [PX + 2.6, SH, 0], 0.3, duct, this.fanParts);
    this.damper = new THREE.Group(); this.damper.position.set(PX + 1.6, SH + 1.3, -0.3); this.fanParts.add(this.damper);
    this.dampBlades = [];
    for (let i = 0; i < 3; i++) { const b = addMesh(new THREE.BoxGeometry(0.02, 0.07, 0.22), std('#c62828', 0.4, 0.5), this.damper, [0, (i - 1) * 0.075, 0]); this.dampBlades.push(b); }
    label('compuerta', this.fanParts, [PX + 1.6, SH + 1.6, -0.3]);
    label('ducto de aspiración', this.fanParts, [PX + 2.3, SH + 0.45, 0]);
    label('lengüeta (cutwater)', this.volute, [0.1, 0.75, 0.4]);
    // impulsor
    this.imp = new THREE.Group(); this.imp.position.set(PX, SH, 0); sc.add(this.imp);
    // partículas: flujo, burbujas, remolinos
    const mk = (n, color, size) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.9, depthWrite: false })); sc.add(pts); return pts;
    };
    this.flow = mk(160, '#9be7ff', 0.045); this.flowT = Array.from({ length: 160 }, () => Math.random());
    this.bub = mk(220, '#ffffff', 0.08); this.bubS = Array.from({ length: 220 }, () => ({ t: Math.random(), a: Math.random() * 6.283, r: Math.random() }));
    this.swirl = mk(120, '#ffb74d', 0.07); this.swS = Array.from({ length: 120 }, () => ({ a: Math.random() * 6.283, r: Math.random(), x: Math.random() }));
    this.kind = null; this.Z = 0; this.ang = 0;
  }

  buildImpeller(Z, kind) {
    this.imp.clear(); this.Z = Z;
    const fan = kind === 'fan';
    addMesh(cylX(0.44, 0.44, 0.025, 40), std('#b0bac4', 0.9, 0.3), this.imp, [-0.14, 0, 0]);
    if (!fan) addMesh(new THREE.RingGeometry(0.16, 0.44, 40).rotateY(Math.PI / 2), std('#b0bac4', 0.9, 0.3, { side: THREE.DoubleSide, transparent: true, opacity: 0.35 }), this.imp, [0.14, 0, 0], false);
    addMesh(cylX(0.1, 0.1, 0.3, 20), std('#8a96a2', 0.9, 0.3), this.imp);
    const bm = std(fan ? '#d9c27a' : '#d0d7de', 0.85, 0.3);
    for (let i = 0; i < Z; i++) {
      const g = new THREE.Group(); g.rotation.x = (i / Z) * Math.PI * 2; this.imp.add(g);
      // álabe curvado hacia atrás: 3 segmentos
      for (let j = 0; j < 3; j++) {
        const r0 = 0.15 + j * 0.095, b = addMesh(new THREE.BoxGeometry(fan ? 0.26 : 0.24, 0.1, 0.022), bm, g, [0, r0 + 0.045, -j * 0.035]);
        b.rotation.x = 0.35 + j * 0.15;
      }
    }
  }

  /** u: { kind, Z, rpmViz, valve, level (m), filter, cav, rec, stall, Q01, dt, transparent } */
  update(u) {
    if (u.kind !== this.kind || u.Z !== this.Z) { this.kind = u.kind; this.buildImpeller(u.Z, u.kind); }
    const fan = u.kind === 'fan';
    this.fanParts.visible = fan; this.tank.visible = !fan; this.filter.visible = !fan; this.filterLbl.visible = !fan; this.tankLbl.visible = !fan;
    this.valveLbl.visible = !fan; this.valveG.visible = !fan;
    this.volute.scale.setScalar(fan ? 1.25 : 1); this.imp.scale.setScalar(fan ? 1.25 : 1);
    this.casingMat.opacity = u.transparent ? 0.22 : 0.95; this.casingMat.depthWrite = !u.transparent;
    this.ang += u.rpmViz * 2 * Math.PI * u.dt;
    this.imp.rotation.x = -this.ang; this.coupling.rotation.x = -this.ang;
    this.wheel.rotation.z = (u.valve / 100) * Math.PI * 4;
    this.dampBlades.forEach((b) => (b.rotation.y = (1 - u.valve / 100) * 1.35));
    this.water.scale.y = Math.max(0.05, 1.3 + u.level * 0.25); this.water.position.y = this.water.scale.y / 2;
    this.filter.material.color.set(u.filter > 3 ? '#5a4220' : u.filter > 1.8 ? '#6d5a35' : '#7a6a4a');
    // flujo: succión (+x → impulsor) y descarga (sube y sale por +x)
    const P = this.flow.geometry.attributes.position, sp = 0.2 + 0.9 * u.Q01, sx = fan ? 1.25 : 1;
    for (let i = 0; i < this.flowT.length; i++) {
      let t = (this.flowT[i] += u.dt * sp * 0.25 * (0.8 + 0.4 * ((i * 37) % 10) / 10)); if (t > 1) t = this.flowT[i] = t - 1;
      const jit = ((i * 7919) % 100) / 100 - 0.5, jz = ((i * 104729) % 100) / 100 - 0.5;
      if (u.Q01 < 0.02) { P.setXYZ(i, 0, -10, 0); continue; }
      if (t < 0.45) { const k = t / 0.45; P.setXYZ(i, PX + 2.0 - k * 1.8, SH + jit * 0.18, jz * 0.18); }
      else if (t < 0.7) { const k = (t - 0.45) / 0.25; P.setXYZ(i, PX + jit * 0.2, SH + 0.55 * sx * k + 0.1, -0.3 * k + jz * 0.1); }
      else { const k = (t - 0.7) / 0.3; P.setXYZ(i, PX + k * 1.8, SH + 1.3 + jit * 0.12, -0.3 + jz * 0.12); }
    }
    P.needsUpdate = true;
    // burbujas de cavitación: nacen en el ojo del impulsor y colapsan al ganar presión (hacia la periferia)
    const B = this.bub.geometry.attributes.position, nb = Math.round(u.cav * this.bubS.length);
    this.bubS.forEach((b, i) => {
      if (i >= nb) { B.setXYZ(i, 0, -10, 0); return; }
      b.t += u.dt * (1.2 + b.r); if (b.t > 1) { b.t = 0; b.a = Math.random() * 6.283; b.r = Math.random(); }
      const rr = (0.12 + b.t * 0.3) * sx, a = b.a - this.ang * 0.3;
      B.setXYZ(i, PX + 0.12 - b.t * 0.15, SH + Math.sin(a) * rr, Math.cos(a) * rr);
    });
    B.needsUpdate = true; this.bub.material.size = 0.06 + 0.05 * u.cav;
    // remolinos de recirculación / pérdida rotativa en la entrada del impulsor
    const S = this.swirl.geometry.attributes.position, sw = Math.max(u.rec, u.stall), ns = Math.round(sw * this.swS.length);
    this.swS.forEach((s, i) => {
      if (i >= ns) { S.setXYZ(i, 0, -10, 0); return; }
      s.a += u.dt * (1.5 + s.r); s.x += u.dt * 0.25; if (s.x > 1) s.x = 0;
      const rr = (0.2 + 0.08 * Math.sin(s.a * 3)) * sx;
      S.setXYZ(i, PX + 0.2 + s.x * 0.55, SH + Math.sin(s.a) * rr, Math.cos(s.a) * rr);
    });
    S.needsUpdate = true;
    this.stage.render();
  }
}
