// Escena 3D: masa guiada verticalmente sobre resorte + amortiguador, excitador de masas contrarrotantes
// y registrador de papel que dibuja el desplazamiento.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, addMesh } from '../../core/stage.js';

const BASE_TOP = 0.2, REST_Y = 1.55, BLOCK_H = 0.5;

function helixGeometry(turns = 9, radius = 0.2, wire = 0.028) {
  const pts = [];
  for (let i = 0; i <= turns * 32; i++) {
    const a = (i / 32) * Math.PI * 2, y = i / (turns * 32);
    pts.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 64, wire, 8, false);
}

export class ResonanceScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [2.6, 2.3, 4.6], target: [0.55, 1.2, 0], floorY: 0, fog: [10, 26], shadowBox: 4 });
    this.build();
  }

  build() {
    const sc = this.stage.scene;
    const steel = std('#3a4a5c', 0.6, 0.45), dark = std('#22303d', 0.6, 0.5), chrome = std('#c9d2db', 0.95, 0.2);
    // base y columnas guía
    addMesh(new THREE.BoxGeometry(2.0, BASE_TOP, 1.2), dark, sc, [0, BASE_TOP / 2, 0]);
    for (const x of [-0.75, 0.75]) addMesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 16), chrome, sc, [x, BASE_TOP + 1.3, -0.25]);
    addMesh(new THREE.BoxGeometry(1.7, 0.08, 0.12), steel, sc, [0, BASE_TOP + 2.62, -0.25]);

    // masa móvil
    const mass = (this.mass = new THREE.Group()); sc.add(mass);
    this.blockMat = std('#2f6690', 0.45, 0.45);
    addMesh(new THREE.BoxGeometry(1.3, BLOCK_H, 0.8), this.blockMat, mass, [0, 0, 0]);
    for (const x of [-0.75, 0.75]) addMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 16), steel, mass, [x, 0, -0.25]);  // bujes
    for (const x of [-0.72, 0.72]) addMesh(new THREE.BoxGeometry(0.12, 0.08, 0.1), steel, mass, [x * 0.9, 0, -0.25]);
    const lbl = document.createElement('div'); lbl.className = 'blabel'; lbl.innerHTML = '<b>m</b>';
    this.massLabel = lbl; const lo = new CSS2DObject(lbl); lo.position.set(-0.45, 0.45, 0.4); mass.add(lo);

    // excitador: dos discos contrarrotantes con masas excéntricas (la componente horizontal se cancela)
    this.exciter = new THREE.Group(); this.exciter.position.set(0, 0, 0.41); mass.add(this.exciter);
    addMesh(new THREE.BoxGeometry(0.9, 0.38, 0.06), steel, this.exciter, [0, 0, -0.02]);
    this.discs = [];
    for (const x of [-0.22, 0.22]) {
      const d = new THREE.Group(); d.position.set(x, 0, 0.04); this.exciter.add(d);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 32), std('#9aa5b1', 0.85, 0.3));
      disc.rotation.x = Math.PI / 2; d.add(disc);
      const ecc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 20), std('#ff3b30', 0.3, 0.4, { emissive: '#7a0000' }));
      ecc.rotation.x = Math.PI / 2; ecc.position.set(0, 0.1, 0.02); d.add(ecc);
      this.discs.push(d);
    }
    // actuador para el modo de fuerza constante
    this.shaker = new THREE.Group(); mass.add(this.shaker);
    addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16), chrome, this.shaker, [0, 0.5, 0]);
    addMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 32), std('#5a3c8c', 0.4, 0.5), this.shaker, [0, 0.85, 0]);

    // resorte y amortiguador
    this.spring = new THREE.Mesh(helixGeometry(), std('#d4a13b', 0.85, 0.3));
    this.spring.position.set(-0.35, BASE_TOP, 0); this.spring.castShadow = true; sc.add(this.spring);
    addMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.75, 24), std('#444c55', 0.7, 0.4), sc, [0.38, BASE_TOP + 0.375, 0]);
    this.rod = addMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 12), chrome, sc, [0.38, 0, 0]);
    const sl = document.createElement('div'); sl.className = 'blabel'; sl.innerHTML = '<b>k</b>';
    const so = new CSS2DObject(sl); so.position.set(-0.7, BASE_TOP + 0.6, 0.2); sc.add(so);
    const dl = document.createElement('div'); dl.className = 'blabel'; dl.innerHTML = '<b>c</b>';
    const dlo = new CSS2DObject(dl); dlo.position.set(0.72, BASE_TOP + 0.4, 0.2); sc.add(dlo);

    // flecha de fuerza
    this.arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), 0.5, 0xff5252, 0.14, 0.09);
    sc.add(this.arrow);

    // regla de desplazamiento
    const ruler = std('#e8e2c8', 0, 0.7);
    addMesh(new THREE.BoxGeometry(0.04, 1.2, 0.02), ruler, sc, [1.0, REST_Y, 0.3], false);
    for (let i = -6; i <= 6; i++) addMesh(new THREE.BoxGeometry(i % 5 === 0 ? 0.1 : 0.06, 0.006, 0.025), std('#222', 0, 0.8), sc, [1.0, REST_Y + i * 0.1, 0.31], false);
    this.pointer = addMesh(new THREE.ConeGeometry(0.035, 0.1, 12), std('#ffd54f', 0.2, 0.4, { emissive: '#664d00' }), sc, [0.92, REST_Y, 0.3], false);
    this.pointer.rotation.z = -Math.PI / 2;

    // registrador de papel
    this.paperX0 = 1.25; this.paperW = 2.2;
    addMesh(new THREE.BoxGeometry(this.paperW + 0.2, 1.5, 0.06), std('#2a3440', 0.4, 0.6), sc, [this.paperX0 + this.paperW / 2, REST_Y, -0.06]);
    addMesh(new THREE.PlaneGeometry(this.paperW, 1.3), std('#f2efe4', 0, 0.9), sc, [this.paperX0 + this.paperW / 2, REST_Y, -0.025], false);
    const gridPts = [];
    for (let i = -6; i <= 6; i++) gridPts.push(this.paperX0, REST_Y + i * 0.1, -0.02, this.paperX0 + this.paperW, REST_Y + i * 0.1, -0.02);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    sc.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: '#c9c1a6' })));
    this.penArm = addMesh(new THREE.BoxGeometry(1, 0.025, 0.025), std('#9aa5b1', 0.8, 0.3), sc, [0, 0, 0], false);
    this.pen = addMesh(new THREE.SphereGeometry(0.03, 12, 10), std('#1565c0', 0.2, 0.4), sc, [0, 0, 0], false);
    this.traceN = 600; this.trace = [];
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.traceN * 3), 3));
    this.traceLine = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#1565c0' }));
    sc.add(this.traceLine);
    // traza de fuerza (roja, escalada)
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.traceN * 3), 3));
    this.forceLine = new THREE.Line(fg, new THREE.LineBasicMaterial({ color: '#e53935', transparent: true, opacity: 0.55 }));
    sc.add(this.forceLine);
  }

  /** u: { y (desplazamiento escena), theta, mode, Fn (fuerza normalizada -1..1), t } */
  update(u) {
    const y = Math.tanh(u.y / 0.7) * 0.7;   // límite visual suave
    const my = REST_Y + y;
    this.mass.position.set(0, my, 0);
    const springLen = my - BLOCK_H / 2 - BASE_TOP;
    this.spring.scale.set(1, springLen, 1);
    const rodTop = my - BLOCK_H / 2, rodBot = BASE_TOP + 0.55;
    this.rod.scale.y = rodTop - rodBot; this.rod.position.y = (rodTop + rodBot) / 2;
    this.discs[0].rotation.z = u.theta; this.discs[1].rotation.z = -u.theta;
    this.exciter.visible = u.mode === 'unb'; this.shaker.visible = u.mode !== 'unb';
    const F = u.Fn;
    this.arrow.position.set(-0.55, my + (F >= 0 ? BLOCK_H / 2 : -BLOCK_H / 2), 0.45);
    this.arrow.setDirection(new THREE.Vector3(0, Math.sign(F) || 1, 0));
    this.arrow.setLength(Math.max(0.02, Math.abs(F) * 0.55), 0.12, 0.08);
    this.arrow.visible = Math.abs(F) > 0.01;
    this.pointer.position.y = my;

    // registrador
    const penX = this.paperX0 + this.paperW - 0.05;
    this.penArm.scale.x = penX - 0.65; this.penArm.position.set((penX + 0.65) / 2, my, 0.02);
    this.pen.position.set(penX, my, 0.0);
    this.trace.push([u.t, y, F]);
    while (this.trace.length > this.traceN) this.trace.shift();
    const speed = 0.45, pos = this.traceLine.geometry.attributes.position, fpos = this.forceLine.geometry.attributes.position;
    let n = 0;
    for (let i = this.trace.length - 1; i >= 0; i--) {
      const [t, yy, ff] = this.trace[i], x = penX - (u.t - t) * speed;
      if (x < this.paperX0) break;
      pos.setXYZ(n, x, REST_Y + Math.max(-0.64, Math.min(0.64, yy)), -0.015);
      fpos.setXYZ(n, x, REST_Y + ff * 0.3, -0.018);
      n++;
    }
    pos.needsUpdate = true; fpos.needsUpdate = true;
    this.traceLine.geometry.setDrawRange(0, n); this.forceLine.geometry.setDrawRange(0, n);
    this.stage.render();
  }

  clearTrace() { this.trace = []; }
}
