// Rodamiento de bolas ampliado (eje del rodamiento = z, mira a la cámara)
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStage, std, addMesh } from '../../core/stage.js';

const K = 1 / 20;           // 1 unidad = 20 mm
const CY = 1.6;             // altura del centro
const W = 15 * K;           // ancho del rodamiento

function ring(rIn, rOut, groove, grooveR, color, opacity = 1) {
  // perfil rectangular con ranura semicircular (pista) en el lado indicado
  const pts = [], h = W / 2, seg = 16;
  if (groove === 'in') {
    pts.push(new THREE.Vector2(rOut, -h), new THREE.Vector2(rOut, h), new THREE.Vector2(rIn, h));
    for (let i = 0; i <= seg; i++) { const a = Math.PI / 2 - (i / seg) * Math.PI; pts.push(new THREE.Vector2(rIn + grooveR * 0.35 * Math.cos(a) * 0 + (grooveR * 0.3) * Math.cos(a) * 0 + rIn * 0 + grooveR * 0.3 * Math.max(0, Math.cos(a)), grooveR * Math.sin(a) * 0.9)); }
    pts.push(new THREE.Vector2(rIn, -h), new THREE.Vector2(rOut, -h));
  } else {
    pts.push(new THREE.Vector2(rIn, -h), new THREE.Vector2(rIn, h), new THREE.Vector2(rOut, h));
    for (let i = 0; i <= seg; i++) { const a = Math.PI / 2 - (i / seg) * Math.PI; pts.push(new THREE.Vector2(rOut - grooveR * 0.3 * Math.max(0, Math.cos(a)), grooveR * Math.sin(a) * 0.9)); }
    pts.push(new THREE.Vector2(rOut, -h), new THREE.Vector2(rIn, -h));
  }
  const g = new THREE.LatheGeometry(pts, 96); g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, std(color, 0.95, 0.22, { transparent: opacity < 1, opacity, side: THREE.DoubleSide }));
  m.castShadow = true; return m;
}

export class BearingScene {
  constructor(el) {
    this.stage = createStage(el, { camera: [1.6, 2.4, 4.4], target: [0, CY, 0], floorY: 0, fog: [12, 30], shadowBox: 4, minDist: 1.2 });
    this.root = new THREE.Group(); this.root.position.y = CY; this.stage.scene.add(this.root);
    this.flashes = [];
    // soporte y eje
    addMesh(new THREE.BoxGeometry(3.4, 0.18, 1.4), std('#222d38', 0.5, 0.6), this.stage.scene, [0, 0.09, 0]);
    const lz = document.createElement('div'); lz.className = 'flabel'; lz.textContent = 'zona de carga ↓';
    this.lzLabel = new CSS2DObject(lz); this.lzLabel.position.set(0, -1.75, 0.4); this.root.add(this.lzLabel);
    this.arrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1.9, 0.6, 0), 0.9, 0xff7043, 0.18, 0.12);
    this.root.add(this.arrow);
    const al = document.createElement('div'); al.className = 'flabel'; al.textContent = 'carga radial';
    const alo = new CSS2DObject(al); alo.position.set(-1.9, 0.75, 0); this.root.add(alo);
  }

  /** (Re)construye el rodamiento para la geometría g */
  build(g) {
    if (this.bearing) { this.bearing.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); this.root.remove(this.bearing); }
    const B = (this.bearing = new THREE.Group()); this.root.add(B);
    this.g = g;
    const Rp = (g.D / 2) * K, rb = (g.d / 2) * K;
    this.Rp = Rp; this.rb = rb;
    // anillos
    this.outer = ring(Rp + rb * 0.92, Rp + rb + 0.32, 'in', rb, '#c7cdd4', 0.55); B.add(this.outer);
    this.inner = new THREE.Group(); B.add(this.inner);
    this.inner.add(ring(Math.max(0.12, Rp - rb - 0.3), Rp - rb * 0.92, 'out', rb, '#d6dbe0'));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.1, Rp - rb - 0.3), Math.max(0.1, Rp - rb - 0.3), 2.4, 32), std('#9aa5b1', 0.9, 0.3));
    shaft.rotation.x = Math.PI / 2; this.inner.add(shaft);
    // marca del eje
    const mk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.02), std('#ffffff', 0, 0.3, { emissive: '#888' }));
    mk.position.set(0, Math.max(0.1, Rp - rb - 0.3) - 0.12, 1.21); this.inner.add(mk);
    // jaula
    this.cage = new THREE.Group(); B.add(this.cage);
    this.cageMat = std('#c9a24a', 0.8, 0.35);
    for (const z of [-W * 0.42, W * 0.42]) { const t = new THREE.Mesh(new THREE.TorusGeometry(Rp, rb * 0.12, 8, 96), this.cageMat); t.position.z = z; this.cage.add(t); }
    // bolas
    this.balls = [];
    for (let i = 0; i < g.n; i++) {
      const a = (i / g.n) * Math.PI * 2;
      const holder = new THREE.Group(); holder.position.set(Math.cos(a) * Rp, Math.sin(a) * Rp, 0); this.cage.add(holder);
      const ball = new THREE.Group(); holder.add(ball);
      ball.add(new THREE.Mesh(new THREE.SphereGeometry(rb, 24, 18), std(i === 0 ? '#e8ecf0' : '#e8ecf0', 1, 0.12)));
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(rb * 1.002, rb * 0.08, 6, 32), std('#3a4a5c', 0.6, 0.4)); stripe.rotation.y = Math.PI / 2; ball.add(stripe);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(rb * 0.3, rb * 0.3, W * 0.84), this.cageMat);
      const ab = a + Math.PI / g.n; bar.position.set(Math.cos(ab) * Rp, Math.sin(ab) * Rp, 0); this.cage.add(bar);
      this.balls.push({ holder, ball, a0: a });
    }
    // defectos
    const red = std('#ff2a2a', 0.2, 0.5, { emissive: '#ff0000', emissiveIntensity: 1.1 });
    this.spotO = new THREE.Mesh(new THREE.BoxGeometry(rb * 0.5, rb * 0.25, W * 0.4), red); this.spotO.position.set(0, -(Rp + rb * 0.98), 0); B.add(this.spotO);
    this.spotI = new THREE.Mesh(new THREE.BoxGeometry(rb * 0.5, rb * 0.25, W * 0.4), red); this.spotI.position.set(0, -(Rp - rb * 0.98), 0); this.inner.add(this.spotI);
    this.spotB = new THREE.Mesh(new THREE.SphereGeometry(rb * 0.28, 10, 8), red); this.spotB.position.set(rb * 0.92, 0, 0); this.balls[0].ball.add(this.spotB);
    // zona de carga (arco inferior)
    const zg = new THREE.RingGeometry(Rp + rb + 0.34, Rp + rb + 0.42, 48, 1, Math.PI * 1.5 - 1.1, 2.2);
    const zm = new THREE.Mesh(zg, new THREE.MeshBasicMaterial({ color: '#ff7043', transparent: true, opacity: 0.6, side: THREE.DoubleSide })); B.add(zm);
    this.lzLabel.position.y = -(Rp + rb + 0.6);
  }

  flash(x, y) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(this.rb * 0.5, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffeb3b', transparent: true, opacity: 0.95 }));
    m.position.set(x, y, W * 0.55); this.root.add(m); this.flashes.push({ m, t: 0 });
  }

  /** u: { thI, thC, spin, defect, flashOn, events:[{x,y}] } */
  update(u) {
    this.inner.rotation.z = u.thI;
    this.cage.rotation.z = u.thC;
    for (const b of this.balls) b.ball.rotation.z = u.spin;
    this.spotO.visible = u.defect === 'outer'; this.spotI.visible = u.defect === 'inner'; this.spotB.visible = u.defect === 'ball';
    this.cageMat.color.set(u.defect === 'cage' ? '#e53935' : '#c9a24a');
    if (u.flashOn) for (const e of u.events) this.flash(e.x, e.y);
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i]; f.t += u.dt;
      f.m.scale.setScalar(1 + f.t * 6); f.m.material.opacity = Math.max(0, 0.95 - f.t * 2.5);
      if (f.t > 0.4) { this.root.remove(f.m); this.flashes.splice(i, 1); }
    }
    this.stage.render();
  }
}
