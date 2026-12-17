// Motor de inducción en corte: estator, jaula de ardilla (barras), entrehierro, campo giratorio y pinza de corriente.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, cylX, addMesh } from '../../core/stage.js';
import { BARS } from './model.js';

const SH = 1.05;        // altura del eje
const RS = 0.62;        // radio exterior de la carcasa
const RR = 0.36;        // radio del rotor
const GAP = 0.05;       // entrehierro (exagerado)
const LEN = 1.3;        // longitud del paquete

function label(txt, parent, pos) {
  const d = document.createElement('div'); d.className = 'flabel'; d.textContent = txt;
  const o = new CSS2DObject(d); o.position.set(...pos); parent.add(o); return d;
}

export class MotorScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [0.9, 2.1, 4.3], target: [0.2, 1.0, 0], floorY: 0, fog: [12, 30], shadowBox: 4 });
    const sc = this.stage.scene, blue = std('#2f6690', 0.45, 0.45), dark = std('#264f70', 0.5, 0.5);
    addMesh(new THREE.BoxGeometry(4.2, 0.18, 1.5), std('#2b3a4a', 0.6, 0.45), sc, [0.4, 0.09, 0]);
    addMesh(new THREE.BoxGeometry(1.5, SH - 0.18 - RS + 0.1, 1.1), dark, sc, [0, 0.18 + (SH - 0.18 - RS + 0.1) / 2, 0]);
    // carcasa: media carcasa trasera opaca + media delantera translúcida (corte)
    this.shellMat = std('#2f6690', 0.45, 0.45, { transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
    const back = new THREE.CylinderGeometry(RS, RS, LEN + 0.2, 48, 1, true, Math.PI / 2, Math.PI); back.rotateZ(Math.PI / 2);
    addMesh(back, std('#2f6690', 0.45, 0.45, { side: THREE.DoubleSide }), sc, [0, SH, 0]);
    const front = new THREE.CylinderGeometry(RS, RS, LEN + 0.2, 48, 1, true, -Math.PI / 2, Math.PI); front.rotateZ(Math.PI / 2);
    this.front = addMesh(front, this.shellMat, sc, [0, SH, 0], false);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2; if (Math.sin(a) < -0.9) continue;
      const f = addMesh(new THREE.BoxGeometry(LEN + 0.1, 0.06, 0.02), Math.cos(a) > 0.05 ? this.shellMat : blue, sc, [0, SH + Math.sin(a) * (RS + 0.03), Math.cos(a) * (RS + 0.03)]);
      f.rotation.x = -a;
    }
    // tapas, caja de conexiones, ventilador trasero
    for (const x of [-(LEN / 2 + 0.16), LEN / 2 + 0.16]) addMesh(cylX(RS - 0.04, RS - 0.12, 0.14, 40), std('#3c78a8', 0.5, 0.4), sc, [x, SH, 0]);
    addMesh(new THREE.BoxGeometry(0.44, 0.26, 0.4), dark, sc, [0.1, SH + RS + 0.12, -0.15]);
    addMesh(cylX(RS - 0.06, RS - 0.06, 0.4, 40), std('#7a8794', 0.6, 0.5), sc, [-(LEN / 2 + 0.43), SH, 0]);
    // estator: anillo laminado con ranuras y bobinas (cobre) — visible a través del corte
    const stator = new THREE.Group(); stator.position.set(0, SH, 0); sc.add(stator);
    // paquete de chapas: solo la mitad trasera (la delantera está "cortada")
    const ring = new THREE.CylinderGeometry(RS - 0.03, RS - 0.03, LEN, 48, 1, true, Math.PI / 2, Math.PI); ring.rotateZ(Math.PI / 2);
    const lam = std('#5b6570', 0.7, 0.4, { side: THREE.DoubleSide });
    stator.add(new THREE.Mesh(ring, lam));
    const ringIn = new THREE.CylinderGeometry(RR + GAP, RR + GAP, LEN, 48, 1, true, Math.PI / 2, Math.PI); ringIn.rotateZ(Math.PI / 2);
    stator.add(new THREE.Mesh(ringIn, std('#6d7782', 0.7, 0.4, { side: THREE.DoubleSide })));
    this.statorFront = new THREE.Mesh(new THREE.CylinderGeometry(RS - 0.03, RS - 0.03, LEN, 48, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), std('#5b6570', 0.7, 0.4, { side: THREE.DoubleSide }));
    stator.add(this.statorFront);
    this.coils = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = RR + GAP + 0.08;
      const c = addMesh(new THREE.BoxGeometry(LEN + 0.12, 0.07, 0.1), std('#b87333', 0.85, 0.35, { emissive: '#000000' }), stator, [0, Math.sin(a) * r, Math.cos(a) * r]);
      c.rotation.x = -a; this.coils.push({ m: c, a });
    }
    // rotor: núcleo + barras + anillos de cortocircuito, sobre un pivote que permite la excentricidad
    this.rotorPivot = new THREE.Group(); this.rotorPivot.position.set(0, SH, 0); sc.add(this.rotorPivot);
    this.rotor = new THREE.Group(); this.rotorPivot.add(this.rotor);
    addMesh(cylX(RR - 0.02, RR - 0.02, LEN - 0.02, 40), std('#4a535c', 0.7, 0.45), this.rotor);
    this.bars = [];
    for (let i = 0; i < BARS; i++) {
      const a = (i / BARS) * Math.PI * 2;
      const b = addMesh(cylX(0.016, 0.016, LEN, 8), std('#c9a14a', 0.9, 0.3), this.rotor, [0, Math.sin(a) * (RR - 0.01), Math.cos(a) * (RR - 0.01)]);
      this.bars.push(b);
    }
    for (const x of [-LEN / 2, LEN / 2]) addMesh(cylX(RR + 0.005, RR + 0.005, 0.06, 40), std('#c9a14a', 0.9, 0.3), this.rotor, [x, 0, 0]);
    addMesh(new THREE.BoxGeometry(LEN * 0.6, 0.03, 0.03), std('#ffffff', 0.2, 0.4, { emissive: '#666666' }), this.rotor, [0, RR + 0.012, 0]);   // marca del rotor
    // eje, acople y carga (freno)
    this.shaft = addMesh(cylX(0.07, 0.07, 3.0, 16), std('#c0c8d0', 0.95, 0.25), this.rotorPivot, [0.75, 0, 0]);
    addMesh(cylX(0.17, 0.17, 0.14, 24), std('#d0a03a', 0.8, 0.35), sc, [1.65, SH, 0]);
    this.load = addMesh(cylX(0.45, 0.45, 0.35, 40), std('#6b5b95', 0.5, 0.5), sc, [2.15, SH, 0]);
    addMesh(new THREE.BoxGeometry(0.6, SH - 0.18 - 0.3, 0.8), dark, sc, [2.15, 0.18 + (SH - 0.48) / 2, 0]);
    // indicador del campo giratorio: dos "polos" luminosos que giran a la velocidad síncrona
    this.field = new THREE.Group(); this.field.position.set(LEN / 2 + 0.24, SH, 0); sc.add(this.field);
    this.fieldMarks = [];
    for (let i = 0; i < 6; i++) this.fieldMarks.push(addMesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#05c3dd' : '#ff7043' }), this.field, [0, 0, 0], false));
    this.fieldRing = addMesh(cylX(RS - 0.06, RS - 0.06, 0.01, 48), std('#0d2236', 0.2, 0.8, { transparent: true, opacity: 0.6 }), this.field, [0, 0, 0], false);
    // pinza de corriente en un cable de alimentación
    const cableMat = std('#1b1b1b', 0.2, 0.8);
    const top = SH + RS + 0.12;
    // tres cables desde la caja de conexiones hacia el tablero (lado izquierdo)
    for (let i = 0; i < 3; i++) {
      const z = -0.25 + i * 0.1, xv = -1.75;
      const h = addMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1 - xv, 10), cableMat, sc, [(0.1 + xv) / 2, top, z]); h.rotation.z = Math.PI / 2;
      addMesh(new THREE.CylinderGeometry(0.025, 0.025, top - 0.18, 10), cableMat, sc, [xv, (top + 0.18) / 2, z]);
    }
    this.clamp = addMesh(new THREE.TorusGeometry(0.075, 0.03, 10, 24), std('#ffca28', 0.3, 0.5, { emissive: '#4a3a00' }), sc, [-1.75, 0.9, -0.15]);
    this.clamp.rotation.x = Math.PI / 2;
    label('pinza de corriente (MCSA)', sc, [-1.75, 0.68, 0.1]);
    label('estator', sc, [-0.2, SH + RS + 0.05, RS * 0.6]);
    this.lblRotor = label('rotor (jaula de ardilla)', sc, [-0.35, SH - 0.1, RR + 0.35]);
    label('campo giratorio', sc, [LEN / 2 + 0.3, SH + RS + 0.1, 0.2]);
    label('carga', sc, [2.15, SH + 0.65, 0]);
    this.broken = 0; this.t = 0;
  }

  setBroken(n) {
    if (n === this.broken) return; this.broken = n;
    this.bars.forEach((b, i) => {
      const br = i < n;
      b.material = std(br ? '#ff3d00' : '#c9a14a', 0.6, 0.35, br ? { emissive: '#7a1500' } : {});
      b.scale.set(br ? 0.45 : 1, 1, 1);
    });
  }

  /** u: { fieldAng, rotorAng, ecc:'none'|'static'|'dynamic', eccAmt, broken, cut, shake, coilHeat } */
  update(u) {
    this.setBroken(u.broken);
    this.front.visible = !u.cut; this.statorFront.visible = !u.cut;
    for (const c of this.coils) c.m.visible = !u.cut || Math.cos(c.a) < 0.3;
    this.rotor.rotation.x = u.rotorAng;
    const off = u.eccAmt * GAP * 0.8;
    if (u.ecc === 'static') this.rotorPivot.position.set(0, SH + off + u.shake.y, u.shake.z);
    else if (u.ecc === 'dynamic') this.rotorPivot.position.set(0, SH + off * Math.cos(u.rotorAng) + u.shake.y, off * Math.sin(u.rotorAng) + u.shake.z);
    else this.rotorPivot.position.set(0, SH + u.shake.y, u.shake.z);
    // bobinas iluminadas según el campo (dos polos por par de polos)
    for (const c of this.coils) {
      const k = u.powered ? Math.pow(Math.max(0, Math.cos(u.pp * (c.a + u.fieldAng))), 3) : 0;
      c.m.material.emissive.setRGB(0.9 * k, 0.35 * k + 0.25 * u.coilHeat * k, 0.05 * k);
    }
    this.fieldMarks.forEach((m, i) => {
      m.visible = u.powered && i < u.pp * 2;
      const a = -u.fieldAng + (i * Math.PI) / u.pp, r = RS - 0.16;
      m.position.set(0.01, Math.sin(a) * r, Math.cos(a) * r);
    });
    this.stage.render();
  }
}
