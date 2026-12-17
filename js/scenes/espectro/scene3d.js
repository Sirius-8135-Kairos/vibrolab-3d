// "Cubo tiempo-frecuencia": las senoides componentes se ubican a lo largo del eje de frecuencia;
// su suma (lo que mide el sensor) está en el plano frontal; las barras del fondo forman el espectro.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, addMesh } from '../../core/stage.js';
import { COLORS } from './analyzer.js';

const XL = 4.2, ZL = 3.2, Y0 = 1.3, YS = 0.95, NP = 500;
const VIEWS = {
  // el tiempo crece hacia la derecha en la vista de tiempo y la frecuencia hacia la derecha en la vista de frecuencia
  iso: { pos: [-1.9, 3.4, ZL + 4.4], target: [XL / 2 + 0.2, Y0 - 0.1, ZL / 2] },
  // vistas laterales: campo de visión estrecho y cámara lejana ≈ proyección ortográfica
  time: { pos: [XL / 2, Y0, ZL / 2 + 30], target: [XL / 2, Y0, ZL / 2], fov: 9 },
  freq: { pos: [XL / 2 - 30, Y0, ZL / 2], target: [XL / 2, Y0, ZL / 2], fov: 9 },
};

function label(text, cls = 'blabel') {
  const d = document.createElement('div'); d.className = cls; d.innerHTML = text; return new CSS2DObject(d);
}
function line(color, n, opacity = 1, width = 1) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  return new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, linewidth: width }));
}

export class SpectrumCube {
  constructor(el) {
    this.stage = createStage(el, { camera: VIEWS.iso.pos, target: VIEWS.iso.target, floorY: 0, fog: [60, 90], shadowBox: 6, minDist: 2, maxDist: 45 });
    this.view = 'iso';
    this.build();
  }

  build() {
    const sc = this.stage.scene;
    // planos guía
    const glass = new THREE.MeshBasicMaterial({ color: '#1d3348', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(XL, 2.4), glass); front.position.set(XL / 2, Y0, 0); sc.add(front);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(ZL, 2.4), glass.clone()); side.material.color.set('#2a2050');
    side.rotation.y = Math.PI / 2; side.position.set(XL, Y0, ZL / 2); sc.add(side);
    // ejes
    const axM = new THREE.LineBasicMaterial({ color: '#8fa3b5' });
    const ax = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, Y0, 0), new THREE.Vector3(XL + 0.3, Y0, 0), new THREE.Vector3(XL, Y0, 0), new THREE.Vector3(XL, Y0, ZL + 0.3)]);
    sc.add(new THREE.LineSegments(ax, axM));
    const lt = label('Tiempo →', 'flabel'); lt.position.set(XL / 2, Y0 - 1.3, 0); sc.add(lt);
    const lf = label('Frecuencia →', 'flabel'); lf.position.set(XL + 0.1, Y0 - 1.3, ZL / 2); sc.add(lf);
    this.fLabels = [];
    for (let i = 0; i <= 4; i++) { const l = label('', 'flabel'); l.element.style.background = 'rgba(20,30,40,.8)'; l.position.set(XL + 0.15, Y0 - 0.12, (i / 4) * ZL); sc.add(l); this.fLabels.push(l); }
    // base
    addMesh(new THREE.BoxGeometry(XL + 1.2, 0.12, ZL + 1.0), std('#1b2430', 0.3, 0.8), sc, [XL / 2, 0.06, ZL / 2]);

    this.sumLine = line('#ffd54f', NP); sc.add(this.sumLine);
    this.ghostLine = line('#8fa3b5', NP, 0.35); this.ghostLine.visible = false; sc.add(this.ghostLine);   // señal original (animación)
    this.dec = null;
    this.comps = []; this.bars = []; this.tags = [];
    for (let i = 0; i < 5; i++) {
      const l = line(COLORS[i], NP, 0.9); l.material.transparent = true; sc.add(l); this.comps.push(l);
      const b = addMesh(new THREE.BoxGeometry(0.05, 1, 0.05), std(COLORS[i], 0.2, 0.4, { emissive: COLORS[i], emissiveIntensity: 0.35 }), sc, [0, 0, 0], false);
      this.bars.push(b);
      const t = label('', 'flabel'); t.element.style.background = 'rgba(10,14,20,.8)'; t.element.style.color = COLORS[i]; sc.add(t); this.tags.push(t);
    }
    // proyecciones (líneas punteadas componente → barra)
    this.links = [];
    for (let i = 0; i < 5; i++) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: COLORS[i], dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.5 }));
      sc.add(l); this.links.push(l);
    }
  }

  setView(v) {
    this.view = v; const V = VIEWS[v], cam = this.stage.camera;
    cam.fov = V.fov || 38; cam.updateProjectionMatrix();
    this.stage.flyTo(V.pos, V.target);
  }

  // ---------------------------------------------------------------- modo "descomposición" (lección guiada)
  // Cada componente tiene un estado { show, ext, bar } ∈ [0,1]:
  //   show = visibilidad de la senoide · ext = 0 sobre la señal (plano del tiempo) … 1 en su frecuencia · bar = altura de su barra.
  // La señal amarilla es la suma de lo que NO se ha extraído: Σ (1 − ext)·senoide.
  beginDecomp(order) {
    const z = () => ({ show: 0, ext: 0, bar: 0 });
    this.dec = { order, cur: {}, from: {}, tgt: {} };
    for (const i of order) { this.dec.cur[i] = z(); this.dec.from[i] = z(); this.dec.tgt[i] = { ...z(), t: 0, delay: 0, dur: 1 }; }
    this.ghostLine.visible = true;
  }
  endDecomp() { this.dec = null; this.ghostLine.visible = false; }
  /** targets(k, i) → { show, ext, bar, delay (s), dur (s) } para la componente i (k = orden por frecuencia) */
  setStage(targets, view) {
    if (!this.dec) return;
    const now = performance.now();
    this.dec.order.forEach((i, k) => {
      this.dec.from[i] = { ...this.dec.cur[i] };
      this.dec.tgt[i] = { show: 0, ext: 0, bar: 0, delay: 0, dur: 1.6, ...targets(k, i), t: now };
    });
    if (view) this.setView(view);
  }
  stepDecomp() {
    const now = performance.now(), ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
    for (const i of this.dec.order) {
      const T = this.dec.tgt[i], F = this.dec.from[i], C = this.dec.cur[i];
      const u = ease(Math.min(1, Math.max(0, (now - T.t) / 1000 - T.delay) / T.dur));
      for (const k of ['show', 'ext', 'bar']) C[k] = F[k] + (T[k] - F[k]) * u;
    }
  }
  animState(i) {
    if (!this.dec) return { show: 1, ext: 1, bar: 1 };
    return this.dec.cur[i] || { show: 0, ext: 0, bar: 0 };
  }

  /** sig: señal; fScale: Hz a lo largo de ZL; Tview: segundos a lo largo de XL; tau: tiempo animado */
  update(sig, fScale, Tview, tau, ampMax) {
    const ys = YS / Math.max(ampMax, 1e-6);
    const zf = (f) => Math.min(ZL, (f / fScale) * ZL);
    const sum = this.sumLine.geometry.attributes.position;
    const sums = new Float32Array(NP), ghost = new Float32Array(NP);
    if (this.dec) this.stepDecomp();
    const animOn = !!this.dec;
    sig.comps.forEach((c, i) => {
      const l = this.comps[i], b = this.bars[i], tg = this.tags[i], lk = this.links[i];
      const vis = c.on && c.f > 0, st = this.animState(i);
      l.visible = b.visible = tg.visible = lk.visible = vis;
      if (!vis) return;
      // durante la animación la senoide nace sobre la señal (z ≈ 0) y viaja a su frecuencia
      const pos = l.geometry.attributes.position, z = 0.02 + (zf(c.f) - 0.02) * st.ext, w = 2 * Math.PI * c.f, ph = (c.ph * Math.PI) / 180;
      for (let k = 0; k < NP; k++) {
        const t = tau + (k / (NP - 1)) * Tview, v = c.a * Math.sin(w * t + ph);
        pos.setXYZ(k, (k / (NP - 1)) * XL, Y0 + v * ys, z); sums[k] += animOn ? v * (1 - st.ext) : v; ghost[k] += v;
      }
      pos.needsUpdate = true;
      l.visible = st.show > 0.01; l.material.opacity = 0.9 * st.show;
      b.visible = tg.visible = st.bar > 0.01; lk.visible = st.bar > 0.01;
      const h = Math.max(0.01, c.a * ys * st.bar);
      b.scale.y = h; b.position.set(XL, Y0 + h / 2, z);
      tg.position.set(XL + 0.05, Y0 + h + 0.12, z); tg.element.textContent = `${c.f.toFixed(c.f < 10 ? 2 : 1)} Hz`;
      const lp = lk.geometry.attributes.position; lp.setXYZ(0, XL, Y0 + pos.getY(NP - 1) - Y0, z); lp.setXYZ(1, XL, Y0 + h, z);
      lp.needsUpdate = true; lk.computeLineDistances();
    });
    for (let k = 0; k < NP; k++) sum.setXYZ(k, (k / (NP - 1)) * XL, Y0 + sums[k] * ys, -0.02);
    sum.needsUpdate = true;
    if (animOn) {
      const gp = this.ghostLine.geometry.attributes.position;
      for (let k = 0; k < NP; k++) gp.setXYZ(k, (k / (NP - 1)) * XL, Y0 + ghost[k] * ys, -0.04);
      gp.needsUpdate = true;
    }
    this.fLabels.forEach((l, i) => (l.element.textContent = `${((i / 4) * fScale).toFixed(0)} Hz`));
    this.stage.render();
  }
}
