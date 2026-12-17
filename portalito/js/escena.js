// Portalito · la escena 3D: una isla de arena flotante con el portal, la estrella, los Reyes y los regalos.
// Estilo "figurita": formas suaves y redondeadas, colores tranquilos y luz de estudio.
import * as THREE from '../vendor/three.js';
import { nuevoRegalo, regaloOro, regaloIncienso, regaloMirra } from './regalos3d.js';

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const reduceMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V2 = (x, y) => new THREE.Vector2(x, y);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- paleta ----------
const C = {
  arena: '#e8d4ab', arenaLado: '#dcc297', madera: '#94704f', maderaOsc: '#7a5a3f', paja: '#dcbf86', pajaOsc: '#c9a86c',
  piel: '#efcfb2', pielOsc: '#8a5d40', crema: '#f3ecdf', azul: '#93a9c6', beis: '#d8c6a5', teja: '#b6725a', pelo: '#77533a',
  oro: '#d2ad62', buey: '#a9784f', burro: '#9c9796', lana: '#f4eee3', caraOveja: '#eee2cf', pataOveja: '#8a6b55'
};
const mats = new Map();
function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...o }));
  return mats.get(k);
}
const ORO = () => M(C.oro, { metalness: 0.55, roughness: 0.32 });
function malla(geo, m, sombra = true) { const x = new THREE.Mesh(geo, m); x.castShadow = sombra; x.receiveShadow = true; return x; }
function bola(r, m, sx = 1, sy = 1, sz = 1) { const b = malla(new THREE.SphereGeometry(r, 32, 24), m); b.scale.set(sx, sy, sz); return b; }
function caja(w, h, d, m, r = 0.06) { return malla(new THREE.RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m); }
function capsula(r, l, m) { return malla(new THREE.CapsuleGeometry(r, l, 8, 20), m); }
/** Pieza de torno a partir de un perfil suave (lista de [radio, altura]) */
function torno(pts, m, { segs = 48, ini = 0, largo = Math.PI * 2, n = 48 } = {}) {
  const c = new THREE.SplineCurve(pts.map(p => V2(p[0], p[1])));
  const g = new THREE.LatheGeometry(c.getPoints(n).map(p => V2(Math.max(0, p.x), p.y)), segs, ini, largo);
  g.computeVertexNormals();
  return malla(g, m);
}
function tubo(puntos, r, m, seg = 40) { return malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), seg, r, 10), m); }
function canvasTex(w, h, dibuja) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibuja(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const brilloTex = (r = 255, g = 236, b = 200) => canvasTex(128, 128, (x, w) => {
  const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.35, `rgba(${r},${g},${b},.35)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, w, w);
});

// ---------- la isla ----------
const R0 = 7.4;
export const PORTAL = V3(0, 0, -1.9);
const BLANCO_Y = 2.1; // la cámara mira algo por encima del suelo: la isla queda más baja y deja sitio al título
function radioBorde(t) { return R0 * (1 + 0.024 * Math.sin(3 * t + 0.5) + 0.016 * Math.sin(7 * t + 1.3) + 0.009 * Math.sin(13 * t + 2)); }
export function altura(x, z) {
  const r = Math.hypot(x, z), t = Math.atan2(z, x), Rt = radioBorde(t);
  const borde = suave(Rt, Rt - 1.6, r);
  const dx = x / 4.6, dz = (z - PORTAL.z) / 3.2, d2 = dx * dx + dz * dz;
  const colina = 1 - suave(0.5, 1.8, d2);
  const b = (cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (s * s));
  const dunas = 0.42 * b(-3.9, 2.5, 2.2) + 0.28 * b(4.1, 3.0, 2.0) + 0.24 * b(4.8, -3.4, 1.8) + 0.2 * b(-5.0, -3.6, 1.7);
  const ondas = 0.035 * Math.sin(x * 1.4 + z * 0.6) + 0.025 * Math.sin(z * 1.9 - x * 0.4);
  return 0.2 + (1.0 * colina + (dunas + ondas) * (1 - colina)) * borde;
}
const ALTO_PORTAL = 0.2 + 1.0;
function normal(x, z) {
  const e = 0.12;
  return V3(altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)).normalize();
}

function texArena() {
  const t = canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random();
      x.fillStyle = v < 0.5 ? `rgba(150,110,60,${0.05 + Math.random() * 0.07})` : `rgba(255,255,255,${0.2 + Math.random() * 0.3})`;
      x.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 1.4, 1 + Math.random() * 1.4);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 4;
  return t;
}

function isla() {
  const g = new THREE.Group();
  const tex = texArena();
  // superficie de arriba (malla polar)
  const NR = 64, NS = 200, pos = [], uv = [], idx = [];
  pos.push(0, altura(0, 0), 0); uv.push(0.5, 0.5);
  for (let i = 1; i <= NR; i++) {
    const f = i / NR;
    for (let j = 0; j < NS; j++) {
      const t = j / NS * Math.PI * 2, r = radioBorde(t) * f, x = Math.cos(t) * r, z = Math.sin(t) * r;
      pos.push(x, altura(x, z), z); uv.push(x / 16 + 0.5, z / 16 + 0.5);
    }
  }
  const P = (i, j) => i === 0 ? 0 : 1 + (i - 1) * NS + (j % NS);
  for (let j = 0; j < NS; j++) idx.push(0, P(1, j + 1), P(1, j));
  for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) {
    idx.push(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i + 1, j));
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  tg.setIndex(idx); tg.computeVertexNormals();
  const top = malla(tg, new THREE.MeshStandardMaterial({ color: C.arena, map: tex, roughness: 0.95 }), false);
  g.add(top);
  // el cuenco de abajo
  const NB = 40, bp = [], bu = [], bi = [], D = 3.3;
  for (let k = 0; k <= NB; k++) {
    const s = k / NB, a = s * Math.PI / 2;
    for (let j = 0; j < NS; j++) {
      const t = j / NS * Math.PI * 2, Rt = radioBorde(t) * (1 + 0.012 * Math.sin(9 * t + s * 5) * (1 - s));
      const r = Rt * Math.pow(Math.cos(a), 0.85), y = 0.2 - D * Math.sin(a) - 0.04 * Math.sin(s * Math.PI);
      bp.push(Math.cos(t) * r, y, Math.sin(t) * r); bu.push(j / NS * 6, s * 2);
    }
  }
  const B = (k, j) => k * NS + (j % NS);
  for (let k = 0; k < NB; k++) for (let j = 0; j < NS; j++) bi.push(B(k, j), B(k + 1, j + 1), B(k + 1, j), B(k, j), B(k, j + 1), B(k + 1, j + 1));
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2));
  bg.setIndex(bi); bg.computeVertexNormals();
  const lado = malla(bg, new THREE.MeshStandardMaterial({ color: C.arenaLado, map: tex, roughness: 0.95 }), false);
  g.add(lado);
  // piedrecitas
  for (const [x, z, s] of [[-6.1, 0.6, 0.18], [-5.8, 1.0, 0.11], [5.9, 1.1, 0.16], [2.4, 5.9, 0.14], [-2.8, 5.9, 0.12], [6.2, -2.0, 0.13], [-1.0, -6.3, 0.15]]) {
    const p = bola(s, M('#bdb5aa', { roughness: 0.9 }), 1.3, 0.6, 1);
    p.position.set(x, altura(x, z) + s * 0.2, z); g.add(p);
  }
  // sombra suave en el "suelo"
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: canvasTex(256, 256, (x, w) => {
      const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(70,55,90,.32)'); gr.addColorStop(0.45, 'rgba(70,55,90,.14)'); gr.addColorStop(1, 'rgba(70,55,90,0)');
      x.fillStyle = gr; x.fillRect(0, 0, w, w);
    })
  }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -4.2; g.add(sombra);
  return g;
}

// ---------- figuras ----------
function maria() {
  const g = new THREE.Group();
  const vestido = torno([[0, 0], [0.36, 0.0], [0.4, 0.06], [0.34, 0.26], [0.24, 0.48], [0.19, 0.6], [0, 0.63]], M(C.crema));
  vestido.scale.z = 1.2; g.add(vestido);
  const manto = torno([[0.43, 0.0], [0.45, 0.07], [0.39, 0.3], [0.28, 0.52], [0.215, 0.66], [0.205, 0.8], [0.19, 0.9], [0.12, 0.97], [0, 0.99]],
    M(C.azul, { side: THREE.DoubleSide }), { ini: 0.62, largo: Math.PI * 2 - 1.24 });
  manto.scale.z = 1.2; g.add(manto);
  const cab = bola(0.155, M(C.piel)); cab.position.set(0, 0.79, 0.02); g.add(cab);
  const manos = bola(0.065, M(C.piel), 1, 1.25, 0.9); manos.position.set(0, 0.48, 0.27); g.add(manos);
  return g;
}
function figuraDePie({ tunica, capa, piel = C.piel, alto = 1.3, pelo = C.pelo, barba = null, barbaGrande = false, corona = null, turbante = null, baston = false, farol = false, regalo = null }) {
  const g = new THREE.Group(), h = alto;
  g.add(torno([[0, 0], [0.33, 0], [0.35, 0.05], [0.27, h * 0.45], [0.22, h * 0.7], [0.2, h * 0.76], [0, h * 0.78]], M(tunica)));
  if (capa) {
    const cp = torno([[0.37, 0.02], [0.38, 0.07], [0.3, h * 0.42], [0.245, h * 0.66], [0.22, h * 0.74], [0.1, h * 0.79], [0, h * 0.8]],
      M(capa, { side: THREE.DoubleSide }), { ini: 0.5, largo: Math.PI * 2 - 1.0 });
    g.add(cp);
  }
  const yC = h * 0.78 + 0.16;
  const cab = bola(0.165, M(piel)); cab.position.y = yC; g.add(cab);
  if (pelo && !turbante) {
    const p = malla(new THREE.SphereGeometry(0.175, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), M(pelo));
    p.position.y = yC + 0.005; p.rotation.x = -0.35; g.add(p);
  }
  if (barba) { const b = bola(barbaGrande ? 0.15 : 0.12, M(barba), 1.05, barbaGrande ? 1.25 : 1, 0.75); b.position.set(0, yC - 0.1, 0.09); g.add(b); }
  if (corona) {
    const c = torno([[0.13, 0], [0.15, 0.02], [0.16, 0.12], [0.135, 0.12], [0.13, 0.02]], ORO(), { segs: 32 });
    c.position.y = yC + 0.1; g.add(c);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, pt = bola(0.025, ORO()); pt.position.set(Math.sin(a) * 0.155, yC + 0.235, Math.cos(a) * 0.155); g.add(pt); }
    const gema = bola(0.028, M(corona, { roughness: 0.2 })); gema.position.set(0, yC + 0.16, 0.155); g.add(gema);
  }
  if (turbante) {
    for (let i = 0; i < 3; i++) { const t = malla(new THREE.TorusGeometry(0.15 - i * 0.03, 0.06, 14, 32), M(turbante)); t.rotation.x = Math.PI / 2; t.position.y = yC + 0.08 + i * 0.07; g.add(t); }
    const gema = bola(0.03, ORO()); gema.position.set(0, yC + 0.12, 0.2); g.add(gema);
  }
  if (baston) {
    const b = tubo([V3(0.36, 0, 0.12), V3(0.37, h * 0.6, 0.12), V3(0.37, h * 1.12, 0.12), V3(0.33, h * 1.2, 0.12), V3(0.26, h * 1.17, 0.12), V3(0.25, h * 1.1, 0.12)], 0.025, M(C.maderaOsc));
    g.add(b);
    const mano = bola(0.06, M(piel)); mano.position.set(0.34, h * 0.55, 0.14); g.add(mano);
  }
  if (farol) {
    const f = new THREE.Group(); f.position.set(-0.3, h * 0.42, 0.2);
    f.add(caja(0.1, 0.13, 0.1, M('#ffe2a8', { emissive: '#ffbf66', emissiveIntensity: 1.4 }), 0.02));
    const tf = malla(new THREE.ConeGeometry(0.075, 0.06, 4), M('#5a4636')); tf.position.y = 0.095; tf.rotation.y = Math.PI / 4; f.add(tf);
    g.add(f);
  }
  if (regalo) {
    const rg = regalo(); rg.scale.setScalar(0.32); rg.position.set(0, h * 0.42, 0.3); g.add(rg);
    for (const s of [-1, 1]) { const m = bola(0.055, M(piel)); m.position.set(s * 0.12, h * 0.45, 0.28); g.add(m); }
  }
  return g;
}
function bebeEnPesebre() {
  const g = new THREE.Group();
  const md = M(C.madera);
  const pared = (w, d, x, z, rz, rx) => { const p = caja(w, 0.3, d, md, 0.03); p.position.set(x, 0.36, z); p.rotation.z = rz; p.rotation.x = rx; g.add(p); };
  pared(0.9, 0.06, 0, 0.2, 0, -0.25); pared(0.9, 0.06, 0, -0.2, 0, 0.25);
  const fondo = caja(0.9, 0.06, 0.32, md, 0.02); fondo.position.y = 0.23; g.add(fondo);
  for (const s of [-1, 1]) {
    const lt = caja(0.06, 0.34, 0.5, md, 0.02); lt.position.set(s * 0.45, 0.34, 0); g.add(lt);
    for (const r of [-1, 1]) { const p = caja(0.06, 0.32, 0.06, M(C.maderaOsc), 0.02); p.position.set(s * 0.4, 0.12, r * 0.16); p.rotation.x = r * 0.35; g.add(p); }
  }
  const heno = bola(0.42, M(C.paja, { roughness: 0.95 }), 1.05, 0.28, 0.55); heno.position.y = 0.46; g.add(heno);
  const manta = capsula(0.11, 0.26, M(C.crema)); manta.rotation.z = Math.PI / 2; manta.position.set(-0.04, 0.56, 0); g.add(manta);
  const cab = bola(0.1, M(C.piel)); cab.position.set(0.22, 0.58, 0); g.add(cab);
  const gorro = malla(new THREE.SphereGeometry(0.108, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), M(C.crema));
  gorro.position.copy(cab.position); gorro.rotation.z = -1.2; g.add(gorro);
  return g;
}
function buey() {
  const g = new THREE.Group(), m = M(C.buey);
  const cuerpo = bola(0.42, m, 1.35, 0.62, 0.85); cuerpo.position.y = 0.26; g.add(cuerpo);
  const cab = bola(0.2, m, 1, 0.95, 1.15); cab.position.set(0.48, 0.5, 0.12); g.add(cab);
  const hocico = bola(0.13, M('#d9a58a'), 1.1, 0.8, 0.9); hocico.position.set(0.56, 0.44, 0.3); g.add(hocico);
  for (const s of [-1, 1]) {
    const c = tubo([V3(0.48 + s * 0.12, 0.64, 0.08), V3(0.48 + s * 0.2, 0.7, 0.06), V3(0.48 + s * 0.22, 0.78, 0.02)], 0.022, M('#efe6d6'), 8); g.add(c);
    const o = bola(0.06, m, 1.6, 0.6, 0.9); o.position.set(0.48 + s * 0.2, 0.58, 0.08); g.add(o);
  }
  return g;
}
function burro() {
  const g = new THREE.Group(), m = M(C.burro);
  const cuerpo = bola(0.36, m, 1.35, 0.62, 0.8); cuerpo.position.y = 0.23; g.add(cuerpo);
  const cuello = capsula(0.1, 0.2, m); cuello.position.set(-0.34, 0.42, 0.08); cuello.rotation.z = 0.5; g.add(cuello);
  const cab = bola(0.15, m, 1, 1, 1.35); cab.position.set(-0.42, 0.6, 0.18); g.add(cab);
  const hocico = bola(0.1, M('#d8d2cc'), 1, 0.9, 1); hocico.position.set(-0.42, 0.55, 0.34); g.add(hocico);
  for (const s of [-1, 1]) { const o = capsula(0.035, 0.2, m); o.position.set(-0.42 + s * 0.08, 0.82, 0.12); o.rotation.z = s * -0.3; g.add(o); }
  return g;
}
function oveja() {
  const g = new THREE.Group(), lana = M(C.lana, { roughness: 0.95 });
  const cuerpo = new THREE.Group(); g.add(cuerpo);
  for (const [x, y, z, r] of [[0, 0.36, 0, 0.24], [0.17, 0.38, 0.04, 0.17], [-0.17, 0.37, 0.03, 0.17], [0, 0.47, 0.08, 0.16], [0.04, 0.38, -0.17, 0.17], [-0.06, 0.37, 0.18, 0.16], [0.12, 0.46, -0.08, 0.14], [-0.12, 0.45, -0.07, 0.14]]) {
    const b = bola(r, lana); b.position.set(x, y, z); cuerpo.add(b);
  }
  const cab = bola(0.12, M(C.caraOveja), 0.9, 1, 1.15); cab.position.set(0, 0.47, 0.3); g.add(cab);
  const copete = bola(0.08, lana); copete.position.set(0, 0.57, 0.27); g.add(copete);
  for (const s of [-1, 1]) { const o = bola(0.045, M(C.caraOveja), 1.7, 0.6, 0.9); o.position.set(s * 0.13, 0.5, 0.26); o.rotation.z = s * 0.3; g.add(o); }
  const patas = [];
  for (const [x, z] of [[-0.11, 0.12], [0.11, 0.12], [-0.11, -0.12], [0.11, -0.12]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.24, z);
    const p = capsula(0.035, 0.14, M(C.pataOveja)); p.position.y = -0.12; piv.add(p); g.add(piv); patas.push(piv);
  }
  g.userData = { patas, cuerpo, cab };
  return g;
}

// camello de dos jorobas, versión figurita
function camello({ pelo, manta, ribete = C.oro, tumbado = false, campana = false }) {
  const g = new THREE.Group(), m = M(pelo, { roughness: 0.85 });
  const yb = tumbado ? 0.42 : 1.02;
  const cuerpo = capsula(0.36, 0.7, m); cuerpo.rotation.z = Math.PI / 2; cuerpo.position.y = yb; cuerpo.scale.set(1, 1, 0.9); g.add(cuerpo);
  for (const x of [-0.27, 0.27]) { const j = bola(0.25, m, 1, 1.05, 0.85); j.position.set(x, yb + 0.36, 0); g.add(j); }
  // manta sobre el lomo, entre las jorobas
  const mt = malla(new THREE.CylinderGeometry(0.41, 0.41, 0.46, 32, 1, true, Math.PI / 2 - 1.0, 2.0), M(manta, { side: THREE.DoubleSide, roughness: 0.8 }));
  mt.rotation.z = Math.PI / 2; mt.position.set(0, yb + 0.01, 0); g.add(mt);
  for (const s of [-1, 1]) {
    const rb = malla(new THREE.TorusGeometry(0.412, 0.016, 8, 40, 2.0), M(ribete, { metalness: 0.45, roughness: 0.4 }));
    rb.rotation.y = Math.PI / 2; rb.rotateZ(Math.PI / 2 - 1.0); rb.position.set(s * 0.23, yb + 0.01, 0); g.add(rb);
  }
  // cuello y cabeza
  g.add(tubo([V3(0.42, yb + 0.05, 0), V3(0.66, yb + 0.25, 0), V3(0.74, yb + 0.6, 0), V3(0.8, yb + 0.86, 0)], 0.13, m, 24));
  const cab = bola(0.17, m, 1.35, 0.95, 0.95); cab.position.set(0.9, yb + 0.95, 0); cab.rotation.z = -0.15; g.add(cab);
  const hocico = bola(0.12, M(pelo, { roughness: 0.9 }), 1.1, 0.85, 0.9); hocico.position.set(1.08, yb + 0.9, 0); g.add(hocico);
  const flequillo = bola(0.09, M(pelo, { roughness: 1 })); flequillo.position.set(0.86, yb + 1.08, 0); g.add(flequillo);
  for (const s of [-1, 1]) { const o = bola(0.05, m, 0.7, 1.3, 0.7); o.position.set(0.8, yb + 1.08, s * 0.12); o.rotation.x = s * 0.6; g.add(o); }
  g.add(tubo([V3(-0.66, yb + 0.1, 0), V3(-0.76, yb - 0.1, 0), V3(-0.74, yb - 0.3, 0)], 0.03, m, 10));
  const patas = [];
  if (tumbado) {
    for (const [x, z] of [[0.35, 0.25], [-0.35, 0.25], [0.35, -0.25], [-0.35, -0.25]]) { const p = capsula(0.09, 0.36, m); p.rotation.z = Math.PI / 2; p.position.set(x + 0.05, 0.1, z); g.add(p); }
  } else {
    for (const [x, z] of [[0.38, 0.17], [0.38, -0.17], [-0.38, 0.17], [-0.38, -0.17]]) {
      const piv = new THREE.Group(); piv.position.set(x, yb - 0.12, z);
      const p = capsula(0.075, 0.72, m); p.position.y = -0.44; piv.add(p);
      const pie = bola(0.085, M('#8f7056'), 1.2, 0.6, 1.1); pie.position.set(0.02, -0.86, 0); piv.add(pie);
      g.add(piv); patas.push(piv);
    }
  }
  if (campana) { const c = malla(new THREE.ConeGeometry(0.06, 0.09, 16), ORO()); c.position.set(0.66, yb + 0.12, 0); g.add(c); }
  g.userData = { patas, yb };
  return g;
}

const REYES = {
  melchor: { tunica: '#e6dccb', capa: '#8c3b45', barba: '#f1ede6', pelo: '#f1ede6', barbaGrande: true, corona: '#5b7fb0', regalo: () => regaloOro() },
  gaspar: { tunica: '#d8cdb9', capa: '#4f5580', barba: '#8a5f3c', pelo: '#8a5f3c', corona: '#a8524a', regalo: () => regaloIncienso() },
  baltasar: { tunica: '#e7d9bf', capa: '#b98f45', piel: C.pielOsc, barba: '#2d201a', pelo: '#2d201a', turbante: '#f1ebe0', regalo: () => regaloMirra() }
};
const CAMELLOS = [
  { pelo: '#d6b088', manta: '#8e5a6a' },
  { pelo: '#c49c74', manta: '#6b7297' },
  { pelo: '#e4ccaa', manta: '#c39d4f', campana: true }
];

function portal() {
  const g = new THREE.Group();
  const md = M(C.madera), mo = M(C.maderaOsc), pj = M(C.paja, { roughness: 0.95 }), pjo = M(C.pajaOsc, { roughness: 0.95 });
  const W = 2.3, ZF = 1.05, ZB = -1.25, H = 2.6, HR = 3.75;
  for (const x of [-W, W]) for (const z of [ZF, ZB]) { const p = caja(0.24, H, 0.24, md, 0.05); p.position.set(x, H / 2, z); g.add(p); }
  for (const z of [ZF, ZB]) { const v = caja(2 * W + 0.6, 0.24, 0.26, mo, 0.05); v.position.set(0, H + 0.1, z); g.add(v); }
  for (const x of [-W, W]) { const v = caja(0.22, 0.2, ZF - ZB + 0.4, mo, 0.05); v.position.set(x, H + 0.1, (ZF + ZB) / 2); g.add(v); }
  // cerchas (pendolón y tornapuntas) delante y detrás
  for (const z of [ZF + 0.02, ZB - 0.02]) {
    const k = caja(0.18, HR - H - 0.1, 0.18, md, 0.04); k.position.set(0, (H + HR) / 2 + 0.05, z); g.add(k);
    for (const s of [-1, 1]) {
      const d = caja(0.14, 1.25, 0.14, md, 0.04); d.position.set(s * 0.7, H + 0.55, z); d.rotation.z = s * 0.95; g.add(d);
    }
  }
  // barandillas laterales y traseras
  for (const y of [0.55, 1.1]) {
    const b = caja(2 * W, 0.12, 0.12, md, 0.04); b.position.set(0, y, ZB); g.add(b);
    for (const x of [-W, W]) { const l = caja(0.12, 0.12, ZF - ZB, md, 0.04); l.position.set(x, y, (ZF + ZB) / 2); g.add(l); }
  }
  // tejado de paja por capas
  const ang = Math.atan2(HR - H - 0.2, W + 0.55), largoFaldon = Math.hypot(W + 0.55, HR - H - 0.2);
  for (const s of [-1, 1]) {
    const faldon = new THREE.Group();
    faldon.position.set(0, HR + 0.05, (ZF + ZB) / 2); faldon.rotation.z = s * -ang; g.add(faldon);
    const capas = 4;
    for (let i = 0; i < capas; i++) {
      const f = i / capas, w = largoFaldon / capas + 0.3;
      const c = caja(w, 0.28, ZF - ZB + 1.1 - (i % 2) * 0.08, i % 2 ? pjo : pj, 0.13);
      c.position.set(s * (f * largoFaldon + w / 2 - 0.1), -i * 0.03 + 0.05, 0);
      c.rotation.z = s * 0.05;
      faldon.add(c);
    }
  }
  const cumbre = capsula(0.2, ZF - ZB + 0.8, pj); cumbre.rotation.x = Math.PI / 2; cumbre.position.set(0, HR + 0.2, (ZF + ZB) / 2); g.add(cumbre);
  // guirnalda de luces en la viga delantera y en las cerchas
  const luces = new THREE.Group(); g.add(luces);
  const bombilla = new THREE.SphereGeometry(0.05, 16, 12);
  const mb = new THREE.MeshStandardMaterial({ color: '#fff0cf', emissive: '#ffcf80', emissiveIntensity: 2.2, roughness: 0.3 });
  const cable = M('#4a3a30');
  const guirnalda = (a, b, caida, n) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * caida; pts.push(p); }
    luces.add(tubo(pts, 0.008, cable, 48));
    for (let i = 1; i < n; i++) {
      const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * caida + 0.06;
      const bb = new THREE.Mesh(bombilla, mb); bb.position.copy(p); luces.add(bb);
    }
  };
  guirnalda(V3(-W, H - 0.02, ZF + 0.16), V3(W, H - 0.02, ZF + 0.16), 0.28, 14);
  guirnalda(V3(-W + 0.1, H + 0.22, ZF + 0.12), V3(0, HR - 0.05, ZF + 0.12), 0.1, 6);
  guirnalda(V3(0, HR - 0.05, ZF + 0.12), V3(W - 0.1, H + 0.22, ZF + 0.12), 0.1, 6);
  const luz = new THREE.PointLight('#ffcf8a', 3.2, 7, 1.8); luz.position.set(0, H - 0.4, 0.4); g.add(luz);
  // el nacimiento
  const pes = bebeEnPesebre(); pes.position.set(0, 0, -0.1); g.add(pes);
  const ma = maria(); ma.position.set(-0.95, 0, -0.05); ma.rotation.y = 0.55; g.add(ma);
  const jo = figuraDePie({ tunica: C.beis, capa: C.teja, barba: C.pelo, baston: true, farol: true, alto: 1.32 });
  jo.position.set(1.05, 0, -0.25); jo.rotation.y = -0.5; g.add(jo);
  const bu = buey(); bu.position.set(-0.85, 0, -0.85); bu.rotation.y = -0.15; g.add(bu);
  const bo = burro(); bo.position.set(0.95, 0, -0.85); bo.rotation.y = 0.25; g.add(bo);
  g.userData = { luz, luces: mb };
  return g;
}

function estrella() {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.26 : 0.62;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? sh.lineTo(x, y) : sh.moveTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 6 });
  geo.center();
  const e = malla(geo, new THREE.MeshStandardMaterial({ color: '#e7c36f', metalness: 0.6, roughness: 0.28, emissive: '#b8862c', emissiveIntensity: 0.45 }));
  g.add(e);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex(255, 226, 160), transparent: true, depthWrite: false, opacity: 0.85 }));
  halo.scale.set(4.2, 4.2, 1); g.add(halo);
  g.userData = { e, halo };
  return g;
}

function texHuella() {
  return canvasTex(64, 96, (x, w, h) => {
    x.fillStyle = '#fff';
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(w / 2 + s * 11, h / 2 - 6, 10, 20, s * 0.12, 0, Math.PI * 2); x.fill(); }
  });
}

/** Crea la escena. Devuelve un objeto con métodos para la app */
export function crearEscena(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.target.set(0, BLANCO_Y, 0);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minPolarAngle = 0.8; controls.maxPolarAngle = 1.45;
  controls.rotateSpeed = 0.5; controls.zoomSpeed = 0.6;
  controls.autoRotate = false; controls.autoRotateSpeed = 0.35;

  scene.add(new THREE.HemisphereLight('#ecebff', '#e6cfa3', 0.75));
  const sol = new THREE.DirectionalLight('#fff2e0', 1.7);
  sol.position.set(7, 13, 9); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03;
  scene.add(sol);
  const relleno = new THREE.DirectionalLight('#cfcfff', 0.45); relleno.position.set(-9, 6, -7); scene.add(relleno);

  const mundo = new THREE.Group(); scene.add(mundo);
  mundo.add(isla());
  const port = portal(); port.position.set(PORTAL.x, ALTO_PORTAL - 0.02, PORTAL.z); mundo.add(port);
  const est = estrella(); est.position.set(0, ALTO_PORTAL + 5.1, PORTAL.z - 0.1); mundo.add(est);

  // ovejas que pasean
  const ZONAS_OVEJA = [[-4.7, 2.7, 0.85, 0.13, 0], [4.5, 3.3, 0.7, -0.1, 2], [-2.4, 5.2, 0.45, 0.07, 4]];
  const ovejas = ZONAS_OVEJA.map(([cx, cz, r, v, f]) => { const m = oveja(); m.userData.paseo = { c: [cx, cz], r, v, f }; mundo.add(m); return m; });

  // ---------- los Reyes y su camino ----------
  const camino = new THREE.CatmullRomCurve3([
    [6.5, 3.0], [6.4, 0.2], [5.5, -3.4], [3.1, -5.6], [0, -6.4], [-3.3, -5.8], [-5.4, -3.9], [-5.9, -1.9]
  ].map(([x, z]) => V3(x, 0, z)), false, 'centripetal');
  const largoCamino = camino.getLength();
  const maxHuellas = 260;
  const huellaGeo = new THREE.PlaneGeometry(0.2, 0.3); huellaGeo.rotateX(-Math.PI / 2);
  const huellas = new THREE.InstancedMesh(huellaGeo, new THREE.MeshBasicMaterial({ map: texHuella(), color: '#a98652', transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), maxHuellas);
  huellas.count = 0; mundo.add(huellas);
  const caravana = CAMELLOS.map(c => { const k = camello(c); mundo.add(k); return k; });
  const jinetes = Object.values(REYES).map((r, i) => {
    const f = figuraDePie({ ...r, alto: 0.85, regalo: null }); f.scale.setScalar(0.85);
    f.position.set(0, caravana[i].userData.yb + 0.25, 0); f.rotation.y = Math.PI / 2; caravana[i].add(f); return f;
  });
  const reyesDePie = Object.values(REYES).map(r => { const f = figuraDePie({ ...r, alto: 1.3 }); f.visible = false; mundo.add(f); return f; });
  const tumbado = camello({ ...CAMELLOS[2], tumbado: true }); tumbado.visible = false; mundo.add(tumbado);

  let sCaravana = 0;
  function enCamino(obj, s) {
    s = Math.min(1, Math.max(0, s));
    const p = camino.getPointAt(s), t = camino.getTangentAt(s);
    obj.position.set(p.x, altura(p.x, p.z), p.z);
    obj.rotation.y = Math.atan2(-t.z, t.x);
  }
  function ponHuellas(hasta) {
    const paso = 0.32 / largoCamino, d = new THREE.Object3D(); let n = 0;
    for (let s = 0, i = 0; s < hasta && n < maxHuellas; s += paso, i++) {
      const p = camino.getPointAt(s), t = camino.getTangentAt(s);
      const l = (i % 2 ? 1 : -1) * 0.14, x = p.x - t.z * l, z = p.z + t.x * l;
      d.position.set(x, altura(x, z) + 0.015, z);
      d.quaternion.setFromUnitVectors(V3(0, 1, 0), normal(x, z));
      d.rotateY(Math.atan2(-t.z, t.x) - Math.PI / 2);
      d.updateMatrix(); huellas.setMatrixAt(n++, d.matrix);
    }
    huellas.count = n; huellas.instanceMatrix.needsUpdate = true;
  }
  /** progreso 0..1 del viaje (1 = han llegado) */
  function setViaje(s) {
    sCaravana = s;
    const llegado = s >= 1, sep = 1.9 / largoCamino;
    if (!llegado) caravana.forEach((c, i) => { enCamino(c, Math.max(0, s - i * sep)); c.visible = true; });
    jinetes.forEach(j => { j.visible = !llegado; });
    reyesDePie.forEach(r => { r.visible = llegado; });
    tumbado.visible = llegado; caravana[2].visible = !llegado;
    if (llegado) {
      const sitiosC = [[-5.2, -1.2, 0.6], [-5.6, -3.2, 1.0]];
      caravana.slice(0, 2).forEach((c, i) => { const [x, z, r] = sitiosC[i]; c.position.set(x, altura(x, z), z); c.rotation.y = r; c.visible = true; });
      tumbado.position.set(-3.9, altura(-3.9, -4.7), -4.7); tumbado.rotation.y = 0.2;
      const pie = [[-3.3, -0.1, 0.75], [-2.7, 0.75, 0.45], [3.2, 0.2, -0.65]];
      reyesDePie.forEach((r, i) => { const [x, z, ry] = pie[i]; r.position.set(x, altura(x, z), z); r.rotation.y = ry; });
    }
    ponHuellas(llegado ? 1 : Math.max(0, s - 0.01));
  }
  setViaje(0.03);

  // ---------- regalos ----------
  const grupoRegalos = new THREE.Group(); mundo.add(grupoRegalos);
  const porId = new Map(), animando = [];
  const enZonaOveja = (x, z) => ZONAS_OVEJA.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.65);
  // sitios posibles: espiral de girasol, primero los de delante del portal
  const sitios = (() => {
    const l = [], N = 420, oro = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const r = 6.3 * Math.sqrt((i + 0.5) / N), a = i * oro, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 3.0 && z < 0.15 && z > -4.6) continue;   // el portal
      if (x < -3.4 && z < 0.9 && z > -5.8) continue;               // los camellos
      if (x > 2.6 && z < 0.9 && z > -1.0) continue;                // Baltasar
      if (enZonaOveja(x, z)) continue;
      if (Math.hypot(x, z) > radioBorde(Math.atan2(z, x)) - 0.8) continue;
      if (l.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 0.62 * 0.62)) continue;
      l.push([x, z]);
    }
    l.sort((a, b) => Math.hypot(a[0], a[1] - 2.6) - Math.hypot(b[0], b[1] - 2.6));
    return l;
  })();
  function hash(n) { if (typeof n !== 'number') n = [...String(n)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100003; const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function coloca(o, i, id) {
    const [x, z] = sitios[i % sitios.length], piso = Math.floor(i / sitios.length);
    const jx = (hash(id + 1) - 0.5) * 0.12, jz = (hash(id + 7) - 0.5) * 0.12;
    o.position.set(x + jx, altura(x + jx, z + jz) + piso * 0.62, z + jz);
    o.rotation.y = (hash(id + 3) - 0.5) * 1.6;
    o.userData.base = o.position.y;
  }
  function marcaAbierto(o, abierto) {
    o.userData.abierto = abierto;
    if (o.userData.cintas) o.userData.cintas.visible = !abierto;
    if (o.userData.cuerpo) { const m = o.userData.cuerpo.material; m.transparent = abierto; m.opacity = abierto ? 0.5 : 1; }
  }
  function setRegalos(lista, abiertos = new Set()) {
    for (const o of porId.values()) grupoRegalos.remove(o);
    porId.clear();
    lista.forEach((g, i) => {
      const o = nuevoRegalo(g); o.userData.regalo = g; coloca(o, i, g.id); marcaAbierto(o, abiertos.has(g.id));
      grupoRegalos.add(o); porId.set(g.id, o);
    });
  }
  function soltarRegalo(g, i) {
    const o = nuevoRegalo(g); o.userData.regalo = g; coloca(o, i, g.id);
    grupoRegalos.add(o); porId.set(g.id, o);
    animando.push({ o, t0: tAhora, y: o.position.y, tipo: 'cae' });
    return o;
  }
  // los regalos de los Reyes, junto al pesebre
  const reyesObjs = {}, humo = [];
  const humoTex = brilloTex(255, 255, 255);
  function setReyes(visibles, abiertos = new Set(), anim = new Set()) {
    const sitiosR = { melchor: [-0.62, 0.62, 0.35], gaspar: [0.02, 0.85, 0], baltasar: [0.64, 0.6, -0.35] };
    const fab = { melchor: regaloOro, gaspar: regaloIncienso, baltasar: regaloMirra };
    let orden = 0;
    for (const id of ['melchor', 'gaspar', 'baltasar']) {
      const ya = reyesObjs[id];
      if (!visibles.has(id)) { if (ya) { port.remove(ya); delete reyesObjs[id]; } continue; }
      if (!ya) {
        const o = fab[id](); const [x, z, r] = sitiosR[id];
        o.position.set(x, 0.02, z); o.rotation.y = r; o.scale.setScalar(0.8);
        o.userData.regalo = { id, rey: true }; o.userData.escala = 0.8; o.userData.base = 0.02;
        port.add(o); reyesObjs[id] = o;
        if (anim.has(id)) { animando.push({ o, t0: tAhora + 0.4 + orden++ * 0.45, y: 0.02, tipo: 'aparece' }); o.scale.setScalar(0.001); }
      }
      reyesObjs[id].userData.abierto = abiertos.has(id);
    }
  }

  // destellos dorados
  const chispas = [], chispaTex = brilloTex(255, 214, 140);
  function destellos(pos, n = 22) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: chispaTex, transparent: true, depthWrite: false, color: i % 3 ? '#f4d08a' : '#ffffff' }));
      s.position.copy(pos);
      const v = V3((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 1.8);
      s.scale.setScalar(0.14 + Math.random() * 0.14);
      scene.add(s); chispas.push({ s, v, vida: 0.9 + Math.random() * 0.6 });
    }
  }
  const mundoPos = o => o.getWorldPosition(V3(0, 0, 0));
  function celebrar(id) {
    const o = porId.get(id) || reyesObjs[id]; if (!o) return;
    destellos(mundoPos(o).add(V3(0, 0.5, 0)), 28);
    animando.push({ o, t0: tAhora, y: o.userData.base ?? o.position.y, tipo: 'salta' });
  }
  function abrir(id) { const o = porId.get(id); celebrar(id); if (o) marcaAbierto(o, true); }

  // ---------- tocar ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let alTocar = () => {}, alPasar = () => {}, sobre = null, abajo = null, quieto = 0;
  function objetoEn(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects([...grupoRegalos.children, ...Object.values(reyesObjs)], true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.regalo) o = o.parent;
    return o;
  }
  const para = () => { quieto = 0; controls.autoRotate = false; };
  canvas.addEventListener('pointerdown', e => { abajo = { x: e.clientX, y: e.clientY }; para(); });
  canvas.addEventListener('pointerup', e => {
    if (!abajo) return;
    const mov = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y); abajo = null;
    if (mov > 8) return;
    const o = objetoEn(e); alTocar(o ? o.userData.regalo : null, e);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const o = objetoEn(e);
    if (o !== sobre) { sobre = o; canvas.style.cursor = o ? 'pointer' : 'grab'; }
    alPasar(o ? o.userData.regalo : null, e);
  });
  canvas.addEventListener('pointerleave', () => { sobre = null; alPasar(null); });
  canvas.addEventListener('wheel', para, { passive: true });

  // ---------- encuadre ----------
  let transicion = null, tAhora = 0;
  const POL = 1.12;
  function distanciaIdeal() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, a = w / h;
    camera.fov = a < 0.8 ? 38 : 30;
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * a;
    return Math.max((a < 0.8 ? 8.2 : 10.4) / th, 8.4 / tv);
  }
  function encuadre() {
    const d = distanciaIdeal();
    camera.updateProjectionMatrix();
    controls.minDistance = d * 0.5; controls.maxDistance = d * 1.35;
    const az = controls.getAzimuthalAngle();
    const ps = V3(Math.sin(az) * Math.sin(POL) * d, BLANCO_Y + Math.cos(POL) * d, Math.cos(az) * Math.sin(POL) * d);
    transicion = { t0: tAhora, d: 1.2, ps0: camera.position.clone(), ps };
  }
  function tamano() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; distanciaIdeal(); camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => { tamano(); encuadre(); });
  tamano();
  { const d = distanciaIdeal(); camera.position.set(0, BLANCO_Y + Math.cos(POL) * d, Math.sin(POL) * d); controls.minDistance = d * 0.5; controls.maxDistance = d * 1.35; }

  // ---------- bucle ----------
  const reloj = new THREE.Timer();
  function bucle() {
    reloj.update();
    const dt = Math.min(0.05, reloj.getDelta()), t = reloj.getElapsed(); tAhora = t;
    quieto += dt;
    if (!reduceMov && quieto > 6 && !transicion) controls.autoRotate = true;
    if (!reduceMov) {
      est.position.y = ALTO_PORTAL + 5.1 + Math.sin(t * 0.9) * 0.08;
      est.userData.e.rotation.y = Math.sin(t * 0.5) * 0.5;
      const pul = 1 + Math.sin(t * 1.7) * 0.07; est.userData.halo.scale.set(4.2 * pul, 4.2 * pul, 1);
      port.userData.luces.emissiveIntensity = 2.0 + Math.sin(t * 2.1) * 0.35;
      ovejas.forEach(o => {
        const p = o.userData.paseo, a = p.f + t * p.v;
        const x = p.c[0] + Math.cos(a) * p.r, z = p.c[1] + Math.sin(a) * p.r * 0.7;
        o.position.set(x, altura(x, z), z);
        const sg = Math.sign(p.v);
        o.rotation.y = Math.atan2(-Math.sin(a) * sg, Math.cos(a) * 0.7 * sg);
        const paso = t * 5 + p.f;
        o.userData.patas.forEach((q, j) => { q.rotation.x = Math.sin(paso + (j % 2 ? Math.PI : 0)) * 0.35; });
        o.userData.cuerpo.position.y = Math.abs(Math.sin(paso)) * 0.02;
        o.userData.cab.rotation.x = Math.sin(t * 0.7 + p.f) * 0.08;
      });
      const andando = sCaravana < 1;
      caravana.forEach((c, i) => {
        const f = t * 2.4 + i * 1.3;
        c.userData.patas.forEach((p, j) => { p.rotation.z = andando ? Math.sin(f + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI / 2 : 0)) * 0.22 : 0; });
      });
    }
    const inc = reyesObjs.gaspar;
    if (inc && inc.scale.x > 0.7 && Math.random() < dt * 5) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: humoTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      s.position.copy(inc.localToWorld(inc.userData.humo.clone())); s.scale.setScalar(0.15);
      scene.add(s); humo.push({ s, vida: 0 });
    }
    for (let i = humo.length - 1; i >= 0; i--) {
      const h = humo[i]; h.vida += dt;
      h.s.position.y += dt * 0.35; h.s.position.x += Math.sin(h.vida * 2 + i) * dt * 0.08;
      h.s.scale.setScalar(0.15 + h.vida * 0.16);
      h.s.material.opacity = Math.sin(Math.min(1, h.vida / 3) * Math.PI) * 0.55;
      if (h.vida > 3 || !reyesObjs.gaspar) { scene.remove(h.s); h.s.material.dispose(); humo.splice(i, 1); }
    }
    for (let i = chispas.length - 1; i >= 0; i--) {
      const c = chispas[i]; c.vida -= dt; c.v.y -= dt * 2.6; c.s.position.addScaledVector(c.v, dt);
      c.s.material.opacity = Math.max(0, Math.min(1, c.vida * 1.4));
      if (c.vida <= 0) { scene.remove(c.s); c.s.material.dispose(); chispas.splice(i, 1); }
    }
    for (let i = animando.length - 1; i >= 0; i--) {
      const a = animando[i], k = t - a.t0;
      if (k < 0) continue;
      if (a.tipo === 'cae') {
        const x = Math.min(1, k / 1.0), e = 1 - Math.pow(1 - x, 3);
        a.o.position.y = a.y + (1 - e) * 5;
        a.o.rotation.y += dt * (1 - x) * 4;
        if (x >= 1) { a.o.position.y = a.y; destellos(mundoPos(a.o).add(V3(0, 0.3, 0)), 16); animando.splice(i, 1); }
      } else if (a.tipo === 'aparece') {
        const x = Math.min(1, k / 1.3), e = 1 - Math.pow(1 - x, 3), es = a.o.userData.escala || 1;
        a.o.scale.setScalar(Math.max(0.001, es * e * (1 + Math.sin(x * Math.PI) * 0.12)));
        if (!a.chispa) { a.chispa = true; destellos(mundoPos(a.o).add(V3(0, 0.4, 0)), 26); }
        if (x >= 1) { a.o.scale.setScalar(es); animando.splice(i, 1); }
      } else if (a.tipo === 'salta') {
        const x = Math.min(1, k / 0.6);
        a.o.position.y = a.y + Math.sin(x * Math.PI) * 0.45; a.o.rotation.y += dt * 7 * (1 - x);
        if (x >= 1) { a.o.position.y = a.y; animando.splice(i, 1); }
      }
    }
    for (const o of [...grupoRegalos.children, ...Object.values(reyesObjs)]) {
      if (animando.some(a => a.o === o && a.tipo === 'aparece')) continue;
      const es = (o.userData.escala || 1) * (o === sobre ? 1.08 : 1);
      o.scale.setScalar(o.scale.x + (es - o.scale.x) * 0.2);
    }
    if (transicion) {
      const x = Math.min(1, (t - transicion.t0) / transicion.d), e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      camera.position.lerpVectors(transicion.ps0, transicion.ps, e);
      if (x >= 1) transicion = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(bucle);

  return {
    encuadre, setViaje, setRegalos, soltarRegalo, setReyes, abrir, celebrar,
    alTocar(f) { alTocar = f; }, alPasar(f) { alPasar = f; },
    pausa(si) { renderer.setAnimationLoop(si ? null : bucle); }
  };
}
