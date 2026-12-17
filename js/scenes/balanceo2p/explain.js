// Desarrollo numérico detallado del balanceo en dos planos: de las tres corridas a las masas de corrección.
// Todo en gramos: m (g), α ((mm/s)/g), W (g). Los mismos bloques se usan en la ventana "Desarrollo paso a paso"
// y en la lección 3, para que el estudiante vea cada operación con sus propios números.
import { C, ROTOR } from './model.js';

const n360 = (d) => ((d % 360) + 360) % 360;
const num = (v, dp) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(dp)}`;
/** cifras significativas sin notación científica */
const sig = (v, s = 3) => { if (v === 0) return '0'; const dp = Math.max(0, s - 1 - Math.floor(Math.log10(Math.abs(v)))); return num(v, Math.min(dp, 6)); };
const pol = (z, s = 3) => `${sig(C.abs(z), s)} ∠ ${n360(C.arg(z)).toFixed(0)}°`;
const rect = (z, s = 3) => { const m = Math.max(Math.abs(z.re), Math.abs(z.im)) || 1, dp = Math.min(6, Math.max(0, s - 1 - Math.floor(Math.log10(m)))); return `(${num(z.re, dp)}, ${num(z.im, dp)})`; };
const rz = (z) => { const f = (v) => num(Math.abs(v) < 5e-4 ? 0 : v, 3); return `(${f(z.re)}, ${f(z.im)})`; };
const ang = (z) => n360(C.arg(z));
const B = (t) => `<b>${t}</b>`;

/** Calcula todos los pasos intermedios. o, r1, r2: corridas {V:[A,B], weights}; m1, m2: masas de prueba (vector en g) */
export function derive(o, r1, r2, m1, m2) {
  const O = [o.V[0].vec, o.V[1].vec], R1 = [r1.V[0].vec, r1.V[1].vec], R2 = [r2.V[0].vec, r2.V[1].vec];
  const d = [[C.sub(R1[0], O[0]), C.sub(R2[0], O[0])], [C.sub(R1[1], O[1]), C.sub(R2[1], O[1])]];
  const a = [[C.div(d[0][0], m1), C.div(d[0][1], m2)], [C.div(d[1][0], m1), C.div(d[1][1], m2)]];
  const p1 = C.mul(a[0][0], a[1][1]), p2 = C.mul(a[0][1], a[1][0]), D = C.sub(p1, p2);
  const nO = [C.neg(O[0]), C.neg(O[1])];
  const t = [C.mul(a[1][1], nO[0]), C.mul(a[0][1], nO[1]), C.mul(a[0][0], nO[1]), C.mul(a[1][0], nO[0])];
  const N = [C.sub(t[0], t[1]), C.sub(t[2], t[3])];
  const W = [C.div(N[0], D), C.div(N[1], D)];
  const res = [0, 1].map((b) => C.add(O[b], C.add(C.mul(a[b][0], W[0]), C.mul(a[b][1], W[1]))));
  return { O, R1, R2, m: [m1, m2], d, a, p1, p2, D, nO, t, N, W, res, r1, r2 };
}

/** reparto de una masa vectorial entre los dos agujeros vecinos (cada 360/holes grados) */
function splitHtml(W, plane) {
  const step = 360 / ROTOR.holes, th = ang(W), a1 = Math.floor(th / step) * step, a2 = (a1 + step) % 360, dl = th - a1;
  const g = C.abs(W), s = Math.sin(step * Math.PI / 180);
  const ma = (g * Math.sin((step - dl) * Math.PI / 180)) / s, mb = (g * Math.sin(dl * Math.PI / 180)) / s;
  return `Plano ${plane}: W = ${B(pol(W) + ' g')} cae entre los agujeros ${a1}° y ${a2}° (δ = ${th.toFixed(1)}° − ${a1}° = ${dl.toFixed(1)}°)<br>
    m<sub>${a1}°</sub> = |W|·sen(${step}° − δ)/sen ${step}° = ${sig(g)}·sen ${(step - dl).toFixed(1)}°/sen ${step}° = ${B(ma.toFixed(1) + ' g')}<br>
    m<sub>${a2}°</sub> = |W|·sen δ/sen ${step}° = ${sig(g)}·sen ${dl.toFixed(1)}°/sen ${step}° = ${B(mb.toFixed(1) + ' g')}`;
}

const sub = (lbl, z1, z0, out) => `${lbl} = ${rect(z1)} − ${rect(z0)} = ${rect(out)} = ${B(pol(out))}`;
const divL = (lbl, zn, zd, out, un = '') => `${lbl} = ${sig(C.abs(zn))}/${sig(C.abs(zd))} ∠ (${ang(zn).toFixed(0)}° − ${ang(zd).toFixed(0)}°) = ${B(pol(out) + un)}`;
const mulL = (lbl, z1, z2, out) => `${lbl} = ${sig(C.abs(z1))}·${sig(C.abs(z2))} ∠ (${ang(z1).toFixed(0)}° + ${ang(z2).toFixed(0)}°) = ${pol(out)} = ${rect(out)}`;

/** Bloques del desarrollo: [{id, title, html}] */
export function sections(x) {
  const mStr = (r, pl) => r.weights.map((w) => `${w.g.toFixed(1)} g ∠ ${w.deg}°`).join(' + ');
  const S = [];
  S.push({ id: 'rules', title: '0 · Reglas para operar vectores (números complejos)', html: `
    Cada lectura es un vector: <b>amplitud ∠ fase</b>. También se escribe en forma <b>rectangular</b> (x, y) con
    x = A·cos θ, y = A·sen θ.<br>
    • <b>Sumar / restar</b> → en rectangular: se suman o restan las x y las y por separado.<br>
    • <b>Multiplicar</b> → en polar: se <b>multiplican</b> las amplitudes y se <b>suman</b> los ángulos.<br>
    • <b>Dividir</b> → en polar: se <b>dividen</b> las amplitudes y se <b>restan</b> los ángulos.<br>
    • <b>Cambiar de signo</b> (−z) → misma amplitud, ángulo + 180°.<br>
    Para volver a polar: A = √(x² + y²), θ = atan2(y, x).` });
  S.push({ id: 'data', title: '1 · Datos de las tres corridas', html: `
    <table class="runs"><tr><th></th><th>Cojinete A</th><th>Cojinete B</th></tr>
    <tr><td>O (original)</td><td>${pol(x.O[0])} = ${rect(x.O[0])}</td><td>${pol(x.O[1])} = ${rect(x.O[1])}</td></tr>
    <tr><td>R₁ (prueba plano 1)</td><td>${pol(x.R1[0])} = ${rect(x.R1[0])}</td><td>${pol(x.R1[1])} = ${rect(x.R1[1])}</td></tr>
    <tr><td>R₂ (prueba plano 2)</td><td>${pol(x.R2[0])} = ${rect(x.R2[0])}</td><td>${pol(x.R2[1])} = ${rect(x.R2[1])}</td></tr></table>
    Masas de prueba: m₁ = ${mStr(x.r1)}${x.r1.weights.length > 1 ? ` = ${B(pol(x.m[0]) + ' g')}` : ''} · m₂ = ${mStr(x.r2)}${x.r2.weights.length > 1 ? ` = ${B(pol(x.m[1]) + ' g')}` : ''}
    <br><span class="note">Amplitudes en mm/s; fases en grados desde la marca de referencia.</span>` });
  S.push({ id: 'delta', title: '2 · Efecto de cada masa de prueba: Δ = R − O (resta en rectangular)', html: `
    ${sub('Δ<sub>A1</sub> = R₁<sub>A</sub> − O<sub>A</sub>', x.R1[0], x.O[0], x.d[0][0])}<br>
    ${sub('Δ<sub>B1</sub> = R₁<sub>B</sub> − O<sub>B</sub>', x.R1[1], x.O[1], x.d[1][0])}<br>
    ${sub('Δ<sub>A2</sub> = R₂<sub>A</sub> − O<sub>A</sub>', x.R2[0], x.O[0], x.d[0][1])}<br>
    ${sub('Δ<sub>B2</sub> = R₂<sub>B</sub> − O<sub>B</sub>', x.R2[1], x.O[1], x.d[1][1])}<br>
    <span class="note">Δ es lo que cambió la vibración <i>solo</i> por la masa de prueba: se elimina el desbalance original.</span>` });
  S.push({ id: 'alpha', title: '3 · Coeficientes de influencia: α = Δ / m (división en polar)', html: `
    ${divL('α<sub>A1</sub> = Δ<sub>A1</sub>/m₁', x.d[0][0], x.m[0], x.a[0][0])}<br>
    ${divL('α<sub>B1</sub> = Δ<sub>B1</sub>/m₁', x.d[1][0], x.m[0], x.a[1][0])}<br>
    ${divL('α<sub>A2</sub> = Δ<sub>A2</sub>/m₂', x.d[0][1], x.m[1], x.a[0][1])}<br>
    ${divL('α<sub>B2</sub> = Δ<sub>B2</sub>/m₂', x.d[1][1], x.m[1], x.a[1][1])}<br>
    Matriz de influencia [(mm/s)/g]:
    <table class="runs mat"><tr><th></th><th>plano 1</th><th>plano 2</th></tr>
    <tr><td>A</td><td><b>α<sub>A1</sub></b> = ${pol(x.a[0][0])}</td><td>α<sub>A2</sub> = ${pol(x.a[0][1])}</td></tr>
    <tr><td>B</td><td>α<sub>B1</sub> = ${pol(x.a[1][0])}</td><td><b>α<sub>B2</sub></b> = ${pol(x.a[1][1])}</td></tr></table>
    <span class="note">Cada prueba da una <b>columna</b>: α<sub>b,p</sub> = vibración en el cojinete b por cada gramo en el plano p.</span>` });
  S.push({ id: 'system', title: '4 · Planteamiento: dos ecuaciones, dos incógnitas', html: `
    Buscamos W₁ y W₂ tales que la vibración final sea cero en ambos cojinetes:<br>
    <div class="formula">O<sub>A</sub> + α<sub>A1</sub>·W₁ + α<sub>A2</sub>·W₂ = 0<br>O<sub>B</sub> + α<sub>B1</sub>·W₁ + α<sub>B2</sub>·W₂ = 0</div>
    En forma matricial: <b>α·W = −O</b>  →  <b>W = −α⁻¹·O</b>, con
    −O<sub>A</sub> = ${B(pol(x.nO[0]))} y −O<sub>B</sub> = ${B(pol(x.nO[1]))} (ángulo + 180°).<br>
    Para una matriz 2×2 [[a, b], [c, d]] la inversa es <b>(1/D)·[[d, −b], [−c, a]]</b> con <b>D = a·d − b·c</b>.` });
  S.push({ id: 'det', title: '5 · Determinante D = α<sub>A1</sub>·α<sub>B2</sub> − α<sub>A2</sub>·α<sub>B1</sub>', html: `
    ${mulL('α<sub>A1</sub>·α<sub>B2</sub>', x.a[0][0], x.a[1][1], x.p1)}<br>
    ${mulL('α<sub>A2</sub>·α<sub>B1</sub>', x.a[0][1], x.a[1][0], x.p2)}<br>
    D = ${rect(x.p1)} − ${rect(x.p2)} = ${rect(x.D)} = ${B(pol(x.D))}<br>
    <span class="note">Productos en polar, resta en rectangular. Los términos cruzados (α<sub>A2</sub>·α<sub>B1</sub> = ${sig(C.abs(x.p2))}) son ${(100 * C.abs(x.p2) / C.abs(x.p1)).toFixed(0)} % de los directos: si fueran casi iguales, D ≈ 0 y el sistema no tendría solución fiable.</span>` });
  S.push({ id: 'w1', title: '6 · Masa del plano 1: W₁ = (α<sub>B2</sub>·(−O<sub>A</sub>) − α<sub>A2</sub>·(−O<sub>B</sub>)) / D', html: `
    Primera fila de α⁻¹ = (1/D)·[α<sub>B2</sub>, −α<sub>A2</sub>] multiplicada por −O:<br>
    ${mulL('α<sub>B2</sub>·(−O<sub>A</sub>)', x.a[1][1], x.nO[0], x.t[0])}<br>
    ${mulL('α<sub>A2</sub>·(−O<sub>B</sub>)', x.a[0][1], x.nO[1], x.t[1])}<br>
    Numerador = ${rect(x.t[0])} − ${rect(x.t[1])} = ${rect(x.N[0])} = ${pol(x.N[0])}<br>
    ${divL('W₁ = Numerador / D', x.N[0], x.D, x.W[0], ' g')}` });
  S.push({ id: 'w2', title: '7 · Masa del plano 2: W₂ = (α<sub>A1</sub>·(−O<sub>B</sub>) − α<sub>B1</sub>·(−O<sub>A</sub>)) / D', html: `
    Segunda fila de α⁻¹ = (1/D)·[−α<sub>B1</sub>, α<sub>A1</sub>] multiplicada por −O:<br>
    ${mulL('α<sub>A1</sub>·(−O<sub>B</sub>)', x.a[0][0], x.nO[1], x.t[2])}<br>
    ${mulL('α<sub>B1</sub>·(−O<sub>A</sub>)', x.a[1][0], x.nO[0], x.t[3])}<br>
    Numerador = ${rect(x.t[2])} − ${rect(x.t[3])} = ${rect(x.N[1])} = ${pol(x.N[1])}<br>
    ${divL('W₂ = Numerador / D', x.N[1], x.D, x.W[1], ' g')}` });
  S.push({ id: 'check', title: '8 · Comprobación y reparto en los agujeros', html: `
    Vibración prevista con W: O + α·W →
    A = ${rz(x.res[0])} mm/s, B = ${rz(x.res[1])} mm/s ✔<br>
    Los discos solo tienen agujeros cada ${360 / ROTOR.holes}°: cada W se reparte entre los dos agujeros vecinos (regla de los senos):<br>
    ${splitHtml(x.W[0], 1)}<br>${splitHtml(x.W[1], 2)}<br>
    <span class="note">Antes de colocar la corrección se retiran las masas de prueba (o se suman vectorialmente a W).</span>` });
  return S;
}
