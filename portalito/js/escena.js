// Portalito · la escena 3D: un cuenco de arena flotante con el portal, la estrella fugaz, los Reyes y los regalos.
// Estilo figurita de arcilla mate: formas orgánicas suavizadas (perfiles de torno, tubos cónicos, extrusiones redondeadas).
import * as THREE from '../vendor/three.js';
import { nuevoRegalo, regaloOro, regaloIncienso, regaloMirra } from './regalos3d.js';

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const reduceMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V2 = (x, y) => new THREE.Vector2(x, y);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- paleta (arcilla mate, cálida) ----------
const C = {
  arena: '#e4cfaf', arenaLado: '#d9c29d', piedra: '#a9a6a1', piedra2: '#c3beb6',
  madera: '#8f5c37', maderaOsc: '#6f4528', paja: '#dcb767', pajaOsc: '#c49748', pajaClara: '#ecd28e',
  piel: '#f3c6a0', pielOsc: '#7b4d33', mejillas: '#ec9c90', ojos: '#3b2a22',
  crema: '#f4ead7', azul: '#6b90c6', beis: '#ead8b7', teja: '#b5533e', pelo: '#74472b',
  oro: '#e2b552', buey: '#93603c', hocicoBuey: '#eac2a3', burro: '#928c88', hocicoBurro: '#e6ded6',
  lana: '#fbf6ee', caraOveja: '#f5dcc6', pataOveja: '#6c4a36', pezuna: '#4a3326'
};
const mats = new Map();
function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0, ...o }));
  return mats.get(k);
}
const ORO = () => M(C.oro, { metalness: 0.3, roughness: 0.42 });
function malla(geo, m, sombra = true) { const x = new THREE.Mesh(geo, m); x.castShadow = sombra; x.receiveShadow = true; return x; }
const esferaGeo = new Map();
function bola(r, m, sx = 1, sy = 1, sz = 1) {
  const seg = r > 0.15 ? 36 : 22;
  if (!esferaGeo.has(seg)) esferaGeo.set(seg, new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
  const b = malla(esferaGeo.get(seg), m); b.scale.set(r * sx, r * sy, r * sz); return b;
}
function caja(w, h, d, m, r = 0.06) { return malla(new THREE.RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m); }
function capsula(r, l, m) { return malla(new THREE.CapsuleGeometry(r, l, 8, 18), m); }
/** perfil suave a partir de puntos [radio, altura] */
function perfil(pts, n = 48) { return new THREE.SplineCurve(pts.map(p => V2(p[0], p[1]))).getPoints(n).map(p => V2(Math.max(0, p.x), p.y)); }
/** pieza de torno (opcionalmente abierta por delante) */
function torno(pts, m, { segs = 56, ini = 0, largo = Math.PI * 2, n = 48 } = {}) {
  const g = new THREE.LatheGeometry(perfil(pts, n), segs, ini, largo);
  g.computeVertexNormals();
  return malla(g, m);
}
/** tubo que se estrecha de r0 a r1, con las puntas redondeadas */
function tuboC(puntos, r0, r1, m, seg = 32, puntas = true) {
  const curva = new THREE.CatmullRomCurve3(puntos);
  const geo = new THREE.TubeGeometry(curva, seg, 1, 14, false);
  const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, r = r0 + (r1 - r0) * t;
    curva.getPointAt(t, c);
    for (let j = 0; j <= 14; j++) {
      const k = i * 15 + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const g = new THREE.Group(); g.add(malla(geo, m));
  if (puntas) {
    const a = bola(r0, m); a.position.copy(puntos[0]); g.add(a);
    const b = bola(r1, m); b.position.copy(puntos[puntos.length - 1]); g.add(b);
  }
  return g;
}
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
// pseudoazar determinista, para que todo salga igual cada vez
let semilla = 7;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };

// ---------- el cuenco de arena ----------
const R0 = 7.4;
export const PORTAL = V3(0, 0, -1.9);
const BLANCO_Y = 1.0; // la cámara mira algo por encima del suelo: deja sitio al título
const HONDO = 5.1;
function radioBorde(t) { return R0 * (1 + 0.024 * Math.sin(3 * t + 0.5) + 0.016 * Math.sin(7 * t + 1.3) + 0.009 * Math.sin(13 * t + 2)); }
export function altura(x, z) {
  const r = Math.hypot(x, z), t = Math.atan2(z, x), Rt = radioBorde(t);
  const borde = suave(Rt, Rt - 1.4, r);
  const dx = x / 4.6, dz = (z - PORTAL.z) / 3.2, d2 = dx * dx + dz * dz;
  const colina = 1 - suave(0.5, 1.8, d2);
  const b = (cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (s * s));
  const dunas = 0.46 * b(-3.9, 2.5, 2.2) + 0.32 * b(4.1, 3.0, 2.0) + 0.26 * b(4.8, -3.4, 1.8) + 0.22 * b(-5.0, -3.6, 1.7) + 0.16 * b(0.6, 5.0, 1.6);
  const ondas = 0.06 * Math.sin(x * 1.25 + z * 0.55) + 0.04 * Math.sin(z * 1.7 - x * 0.45) + 0.02 * Math.sin(x * 2.9 - z * 2.1);
  return 0.2 + (1.0 * colina + (dunas + ondas) * (1 - colina)) * borde + 0.05 * (1 - borde);
}
const ALTO_PORTAL = 0.2 + 1.0;
function normal(x, z) {
  const e = 0.12;
  return V3(altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)).normalize();
}
function texArena() {
  const t = canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 2400; i++) {
      const v = Math.random();
      x.fillStyle = v < 0.5 ? `rgba(140,100,55,${0.04 + Math.random() * 0.06})` : `rgba(255,255,255,${0.18 + Math.random() * 0.25})`;
      x.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 1.3, 1 + Math.random() * 1.3);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 4;
  return t;
}
function isla() {
  const g = new THREE.Group();
  const tex = texArena();
  const NR = 70, NS = 220, pos = [], uv = [], idx = [];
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
  for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) idx.push(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i + 1, j));
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  tg.setIndex(idx); tg.computeVertexNormals();
  g.add(malla(tg, new THREE.MeshStandardMaterial({ color: C.arena, map: tex, roughness: 0.97 }), false));
  // semiesfera de abajo, con un borde un poco irregular y suaves ondulaciones
  const NB = 48, bp = [], bu = [], bi = [];
  const yBorde = t => { const Rt = radioBorde(t); return altura(Math.cos(t) * Rt, Math.sin(t) * Rt); };
  for (let k = 0; k <= NB; k++) {
    const s = k / NB, a = s * Math.PI / 2;
    for (let j = 0; j < NS; j++) {
      const t = j / NS * Math.PI * 2, Rt = radioBorde(t);
      const ond = 1 + (0.018 * Math.sin(5 * t + s * 4) + 0.011 * Math.sin(11 * t - s * 9) + 0.006 * Math.sin(23 * t + s * 13)) * Math.sin(s * Math.PI * 0.9 + 0.2);
      const r = Rt * Math.pow(Math.cos(a), 0.6) * ond * (1 + 0.025 * Math.sin(s * Math.PI));
      const y = yBorde(t) * (1 - s) + 0.2 - HONDO * Math.pow(Math.sin(a), 1.15) - 0.2 * s;
      bp.push(Math.cos(t) * r, y, Math.sin(t) * r); bu.push(j / NS * 6, s * 2.2);
    }
  }
  const B = (k, j) => k * NS + (j % NS);
  for (let k = 0; k < NB; k++) for (let j = 0; j < NS; j++) bi.push(B(k, j), B(k + 1, j + 1), B(k + 1, j), B(k, j), B(k, j + 1), B(k + 1, j + 1));
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2));
  bg.setIndex(bi); bg.computeVertexNormals();
  g.add(malla(bg, new THREE.MeshStandardMaterial({ color: C.arenaLado, map: tex, roughness: 0.97 }), false));
  // piedrecitas lisas
  for (const [x, z, s, c] of [[-6.1, 0.6, 0.2, 0], [-5.75, 1.05, 0.12, 1], [5.9, 1.1, 0.17, 0], [2.4, 5.9, 0.15, 1], [-2.8, 5.95, 0.13, 0], [-2.45, 6.2, 0.08, 1],
    [6.2, -2.0, 0.14, 1], [-1.0, -6.3, 0.16, 0], [4.6, 4.7, 0.1, 0], [-6.4, -1.3, 0.1, 1]]) {
    const p = bola(s, M(c ? C.piedra2 : C.piedra, { roughness: 0.8 }), 1.35, 0.62, 1.05);
    p.position.set(x, altura(x, z) + s * 0.15, z); p.rotation.y = x; g.add(p);
  }
  // sombra de contacto muy difusa
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: canvasTex(256, 256, (x, w) => {
      const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(80,66,96,.30)'); gr.addColorStop(0.4, 'rgba(80,66,96,.13)'); gr.addColorStop(1, 'rgba(80,66,96,0)');
      x.fillStyle = gr; x.fillRect(0, 0, w, w);
    })
  }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -HONDO - 0.9; g.add(sombra);
  return g;
}

// ---------- caras y detalles ----------
/** ojos, mejillas y nariz sobre una cabeza esférica de radio rh centrada en c (mirando a +z) */
function cara(g, c, rh, { cerrados = false, piel = C.piel, nariz = true, mejillas = true, sonrisa = false } = {}) {
  const zs = (x, dy) => c.z + Math.sqrt(Math.max(0, rh * rh - x * x - dy * dy));
  const mo = M(C.ojos, { roughness: 0.5 });
  for (const s of [-1, 1]) {
    const x = s * rh * 0.36, dy = -rh * 0.04;
    if (cerrados) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 4 - 1, px = x + t * rh * 0.14, py = dy + (t * t - 1) * rh * 0.06;
        pts.push(V3(c.x + px, c.y + py, zs(px, py) + rh * 0.004));
      }
      g.add(tuboC(pts, rh * 0.022, rh * 0.022, mo, 12));
    } else {
      const o = bola(rh * 0.085, mo, 0.85, 1.15, 0.45);
      o.position.set(c.x + x, c.y + dy, zs(x, dy) - rh * 0.012); o.rotation.y = s * 0.38; g.add(o);
    }
    if (mejillas) {
      const m = bola(rh * 0.14, M(C.mejillas, { roughness: 0.95 }), 1.15, 0.75, 0.3);
      const mx = s * rh * 0.56, my = -rh * 0.28;
      m.position.set(c.x + mx, c.y + my, zs(mx, my) - rh * 0.03); m.rotation.y = s * 0.62; g.add(m);
    }
  }
  if (nariz) { const n = bola(rh * 0.075, M(piel), 1.1, 0.9, 0.8); n.position.set(c.x, c.y - rh * 0.2, zs(0, -rh * 0.2) - rh * 0.01); g.add(n); }
  if (sonrisa) {
    const pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 3 - 1, px = t * rh * 0.1, py = -rh * 0.38 + (t * t - 1) * rh * 0.04; pts.push(V3(c.x + px, c.y + py, zs(px, py) + rh * 0.004)); }
    g.add(tuboC(pts, rh * 0.018, rh * 0.018, M('#8a4b3e'), 10));
  }
}
/** pelo: casquete de arriba y nuca */
function pelo(g, c, rh, color, { flequillo = true } = {}) {
  const m = M(color, { roughness: 0.9 });
  const cap = malla(new THREE.SphereGeometry(rh * 1.06, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.43), m);
  cap.position.copy(c); cap.rotation.x = -0.28; g.add(cap);
  const nuca = malla(new THREE.SphereGeometry(rh * 1.05, 36, 18, Math.PI, Math.PI, 0, Math.PI * 0.74), m);
  nuca.position.copy(c); g.add(nuca);
  if (flequillo) for (const s of [-1, 0, 1]) {
    const f = bola(rh * 0.22, m, 1.3, 0.7, 0.8); f.position.set(c.x + s * rh * 0.42, c.y + rh * 0.68, c.z + rh * 0.62 - Math.abs(s) * rh * 0.1); f.rotation.z = s * 0.4; g.add(f);
  }
}
function barbaDe(g, c, rh, color, larga = false) {
  const m = M(color, { roughness: 0.92 });
  const b = bola(rh * 0.64, m, 1.12, larga ? 1.4 : 1.02, 0.82); b.position.set(c.x, c.y - rh * (larga ? 0.62 : 0.5), c.z + rh * 0.42); g.add(b);
  for (const s of [-1, 1]) {
    const p = bola(rh * 0.27, m, 1, 1.4, 1); p.position.set(c.x + s * rh * 0.8, c.y - rh * 0.22, c.z + rh * 0.3); g.add(p);
    const bi = capsula(rh * 0.075, rh * 0.22, m); bi.position.set(c.x + s * rh * 0.15, c.y - rh * 0.33, c.z + rh * 0.93); bi.rotation.z = s * 1.2; g.add(bi);
  }
  if (larga) { const p = bola(rh * 0.3, m, 1, 1.2, 0.8); p.position.set(c.x, c.y - rh * 1.25, c.z + rh * 0.5); g.add(p); }
}
function coronaDe(g, c, rh, cap, joya) {
  const y0 = c.y + rh * 0.52;
  if (cap) { const d = malla(new THREE.SphereGeometry(rh * 0.86, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(cap, { roughness: 0.9 })); d.position.set(c.x, y0 + rh * 0.1, c.z); d.scale.y = 1.1; g.add(d); }
  const banda = torno([[rh * 0.86, 0], [rh * 0.94, 0.005], [rh * 0.97, rh * 0.3], [rh * 0.91, rh * 0.32], [rh * 0.86, rh * 0.05]], ORO(), { segs: 40, n: 20 });
  banda.position.set(c.x, y0, c.z); g.add(banda);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + Math.PI / 6;
    const p = capsula(rh * 0.07, rh * 0.16, ORO());
    p.position.set(c.x + Math.sin(a) * rh * 0.95, y0 + rh * 0.42, c.z + Math.cos(a) * rh * 0.95);
    p.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); g.add(p);
    const b = bola(rh * 0.075, ORO()); b.position.set(c.x + Math.sin(a) * rh * 1.0, y0 + rh * 0.6, c.z + Math.cos(a) * rh * 1.0); g.add(b);
  }
  const j = bola(rh * 0.09, M(joya, { roughness: 0.35 })); j.position.set(c.x, y0 + rh * 0.16, c.z + rh * 0.97); g.add(j);
}
function gorroDe(g, c, rh, color, joya) {
  const y0 = c.y + rh * 0.42;
  const gr = torno([[rh * 0.93, 0], [rh * 0.97, rh * 0.22], [rh * 0.86, rh * 0.7], [rh * 0.55, rh * 1.02], [rh * 0.12, rh * 1.14], [0, rh * 1.15]], M(color, { roughness: 0.9 }));
  gr.position.set(c.x, y0, c.z); g.add(gr);
  const b = malla(new THREE.TorusGeometry(rh * 0.95, rh * 0.11, 12, 48), ORO()); b.rotation.x = Math.PI / 2; b.position.set(c.x, y0 + rh * 0.08, c.z); g.add(b);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2, pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, r = rh * (0.97 - 0.85 * t * t), y = rh * (0.15 + 0.98 * t); pts.push(V3(c.x + Math.sin(a) * r, y0 + y, c.z + Math.cos(a) * r)); }
    g.add(tuboC(pts, rh * 0.05, rh * 0.04, ORO(), 16));
  }
  const top = bola(rh * 0.14, ORO()); top.position.set(c.x, y0 + rh * 1.2, c.z); g.add(top);
  const j = bola(rh * 0.1, M(joya, { roughness: 0.35 })); j.position.set(c.x, y0 + rh * 0.12, c.z + rh * 1.04); g.add(j);
}
function turbanteDe(g, c, rh, color) {
  const m = M(color, { roughness: 0.9 }), y0 = c.y + rh * 0.4;
  for (let i = 0; i < 3; i++) {
    const t = malla(new THREE.TorusGeometry(rh * (0.82 - i * 0.16), rh * (0.3 - i * 0.04), 16, 40), m);
    t.rotation.x = Math.PI / 2 + (i - 1) * 0.08; t.position.set(c.x, y0 + i * rh * 0.27, c.z - i * rh * 0.02); g.add(t);
  }
  const d = bola(rh * 0.5, m, 1, 0.8, 1); d.position.set(c.x, y0 + rh * 0.6, c.z); g.add(d);
  const j = bola(rh * 0.13, ORO()); j.position.set(c.x, y0 + rh * 0.3, c.z + rh * 1.08); g.add(j);
  const jr = bola(rh * 0.07, M('#b23b3b', { roughness: 0.35 })); jr.position.set(c.x, y0 + rh * 0.3, c.z + rh * 1.19); g.add(jr);
  const pl = tuboC([V3(c.x, y0 + rh * 0.45, c.z + rh * 1.08), V3(c.x + rh * 0.05, y0 + rh * 0.8, c.z + rh * 1.12), V3(c.x + rh * 0.2, y0 + rh * 1.05, c.z + rh * 1.0)], rh * 0.07, rh * 0.03, M('#f6f0e4'), 12);
  g.add(pl);
}
/** borde (ribete) a lo largo de un perfil de torno, a un ángulo dado */
function bordePerfil(pts, ang, r, m, sz = 1) {
  const p = perfil(pts, 24).filter(v => v.x > 0.02).map(v => V3(v.x * Math.sin(ang) * 1.01, v.y, v.x * Math.cos(ang) * 1.01 * sz));
  return tuboC(p, r, r, m, 40);
}
function anillo(radio, y, r, m, { ini = 0, largo = Math.PI * 2, sz = 1 } = {}) {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const a = ini + largo * i / 40; pts.push(V3(Math.sin(a) * radio, y, Math.cos(a) * radio * sz)); }
  return tuboC(pts, r, r, m, 60, largo < Math.PI * 2 - 0.01);
}

// ---------- figuras ----------
/** figura de pie, tipo figurita de belén: túnica, manto abierto, brazos, cabeza grande */
function figura(o) {
  const { alto = 1.6, tunica, manto = null, ribete = null, piel = C.piel, colorPelo = C.pelo, barba = null, barbaLarga = false,
    tocado = 'pelo', colorTocado = null, joya = '#3f63a8', manos = 'nada', regalo = null, cerrados = false } = o;
  const g = new THREE.Group(), k = alto / 1.6, hb = alto * 0.6, rh = alto * 0.16;
  const R = r => r * k;
  const pT = [[0, 0], [R(0.34), 0], [R(0.37), R(0.035)], [R(0.35), R(0.09)], [R(0.3), hb * 0.42], [R(0.245), hb * 0.74], [R(0.205), hb * 0.93], [R(0.13), hb * 1.0], [0, hb * 1.02]];
  const tun = torno(pT, M(tunica)); tun.scale.z = 0.88; g.add(tun);
  for (const s of [-1, 1]) { const p = bola(R(0.085), M('#6d4a33'), 1, 0.6, 1.5); p.position.set(s * R(0.11), R(0.04), R(0.3)); g.add(p); }
  if (ribete) { const a = anillo(R(0.365), R(0.05), R(0.022), ORO(), { sz: 0.88 }); g.add(a); }
  const colorBrazo = manto || tunica;
  if (manto) {
    const ab = 1.25, pM = [[R(0.395), 0], [R(0.405), R(0.05)], [R(0.335), hb * 0.42], [R(0.272), hb * 0.75], [R(0.235), hb * 0.93], [R(0.17), hb * 1.01], [R(0.06), hb * 1.05], [0, hb * 1.06]];
    const mt = torno(pM, M(manto, { side: THREE.DoubleSide }), { ini: ab / 2, largo: Math.PI * 2 - ab }); mt.scale.z = 0.9; g.add(mt);
    if (ribete) {
      g.add(anillo(R(0.4), R(0.03), R(0.024), ORO(), { ini: ab / 2, largo: Math.PI * 2 - ab, sz: 0.9 }));
      for (const a of [ab / 2, -ab / 2]) g.add(bordePerfil(pM.slice(0, 6), a, R(0.022), ORO(), 0.9));
    }
  }
  if (ribete) g.add(anillo(R(0.16), hb * 0.99, R(0.03), ORO()));
  // brazos y manos
  const mb = M(colorBrazo), mp = M(piel);
  const brazo = (s, codo, muneca) => {
    g.add(tuboC([V3(s * R(0.19), hb * 0.94, -R(0.02)), codo, muneca], R(0.08), R(0.105), mb, 24));
    const mano = bola(R(0.068), mp, 1, 1.05, 0.95); mano.position.copy(muneca).add(V3(-s * R(0.01), 0, R(0.06))); g.add(mano);
    return mano;
  };
  if (manos === 'regalo') {
    for (const s of [-1, 1]) brazo(s, V3(s * R(0.3), hb * 0.66, R(0.08)), V3(s * R(0.15), hb * 0.6, R(0.3)));
    if (regalo) { const rg = regalo(); rg.scale.setScalar(0.44 * k); rg.position.set(0, hb * 0.47, R(0.42)); g.add(rg); }
  } else if (manos === 'baston') {
    brazo(1, V3(R(0.33), hb * 0.66, R(0.05)), V3(R(0.32), hb * 0.68, R(0.2)));
    brazo(-1, V3(-R(0.3), hb * 0.6, R(0.04)), V3(-R(0.26), hb * 0.52, R(0.2)));
  } else {
    for (const s of [-1, 1]) brazo(s, V3(s * R(0.29), hb * 0.62, R(0.08)), V3(s * R(0.07), hb * 0.56, R(0.28)));
  }
  // cabeza
  const c = V3(0, hb + rh * 0.86, R(0.02));
  const cab = bola(rh, mp); cab.position.copy(c); g.add(cab);
  for (const s of [-1, 1]) { const o2 = bola(rh * 0.2, mp, 0.6, 1, 0.8); o2.position.set(s * rh * 0.98, c.y - rh * 0.05, c.z - rh * 0.05); g.add(o2); }
  cara(g, c, rh, { cerrados, piel });
  if (tocado !== 'turbante') pelo(g, c, rh, colorPelo, { flequillo: tocado === 'pelo' });
  if (barba) barbaDe(g, c, rh, barba, barbaLarga);
  if (tocado === 'corona') coronaDe(g, c, rh, colorTocado, joya);
  if (tocado === 'gorro') gorroDe(g, c, rh, colorTocado, joya);
  if (tocado === 'turbante') turbanteDe(g, c, rh, colorTocado);
  g.userData = { hb, rh, k };
  return g;
}
function jose() {
  const g = figura({ alto: 1.65, tunica: C.beis, manto: C.teja, barba: C.pelo, colorPelo: C.pelo, manos: 'baston' });
  const { hb, k } = g.userData, R = r => r * k;
  // cayado
  g.add(tuboC([V3(R(0.34), 0.02, R(0.22)), V3(R(0.345), hb * 0.9, R(0.22)), V3(R(0.35), hb * 1.55, R(0.22)), V3(R(0.32), hb * 1.72, R(0.22)),
    V3(R(0.22), hb * 1.74, R(0.22)), V3(R(0.17), hb * 1.62, R(0.22))], R(0.03), R(0.028), M(C.maderaOsc), 40));
  // farolillo
  const f = new THREE.Group(); f.position.set(-R(0.27), hb * 0.27, R(0.27)); g.add(f);
  f.add(torno([[0, 0], [R(0.075), 0], [R(0.08), R(0.02)], [R(0.07), R(0.13)], [R(0.04), R(0.16)], [0, R(0.165)]], M('#ffe3ad', { emissive: '#ffb956', emissiveIntensity: 1.6, roughness: 0.6 })));
  const tapa = torno([[0, 0], [R(0.085), 0], [R(0.06), R(0.05)], [R(0.02), R(0.08)], [0, R(0.085)]], M('#6b4a33')); tapa.position.y = R(0.15); f.add(tapa);
  const base = torno([[0, 0], [R(0.088), 0], [R(0.088), R(0.025)], [0, R(0.03)]], M('#6b4a33')); base.position.y = -R(0.01); f.add(base);
  f.add(tuboC([V3(0, R(0.2), 0), V3(0.01, hb * 0.25, -0.01)], R(0.01), R(0.01), M('#5a4030'), 6));
  return g;
}
function maria() {
  const g = new THREE.Group(), rh = 0.24;
  const vestido = torno([[0, 0], [0.4, 0], [0.43, 0.05], [0.38, 0.2], [0.29, 0.38], [0.21, 0.5], [0.12, 0.56], [0, 0.57]], M(C.crema));
  vestido.scale.z = 1.18; g.add(vestido);
  const ab = 1.35;
  const pM = [[0.47, 0], [0.48, 0.06], [0.42, 0.24], [0.32, 0.43], [0.25, 0.56], [0.2, 0.64], [0, 0.66]];
  const manto = torno(pM, M(C.azul, { side: THREE.DoubleSide }), { ini: ab / 2, largo: Math.PI * 2 - ab }); manto.scale.z = 1.12; g.add(manto);
  const c = V3(0, 0.82, 0.03);
  const cab = bola(rh, M(C.piel)); cab.position.copy(c); g.add(cab);
  cara(g, c, rh, { cerrados: true, sonrisa: true });
  // pelo con raya en medio, asomando bajo el manto
  const pl = malla(new THREE.SphereGeometry(rh * 1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.36), M('#6a4128', { roughness: 0.9 }));
  pl.position.copy(c); pl.rotation.x = 0.22; g.add(pl);
  for (const s of [-1, 1]) { const m = bola(rh * 0.32, M('#6a4128', { roughness: 0.9 }), 0.7, 1.4, 0.8); m.position.set(s * rh * 0.82, c.y - rh * 0.4, c.z + rh * 0.2); g.add(m); }
  // capucha del manto, abierta por delante
  const cap = malla(new THREE.SphereGeometry(rh * 1.2, 40, 24, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.8), M(C.azul, { side: THREE.DoubleSide }));
  cap.position.set(c.x, c.y + 0.02, c.z - 0.02); g.add(cap);
  // borde de la capucha
  const bp = [];
  for (let i = 0; i <= 24; i++) {
    const th = Math.PI * 0.8 * (1 - Math.abs(i / 12 - 1)), sgn = i < 12 ? 1 : -1, ph = Math.PI / 2 + sgn * 0.95;
    bp.push(V3(-rh * 1.2 * Math.cos(ph) * Math.sin(th), c.y + 0.02 + rh * 1.2 * Math.cos(th), c.z - 0.02 + rh * 1.2 * Math.sin(ph) * Math.sin(th)));
  }
  g.add(tuboC(bp, 0.028, 0.028, M('#5d82b8'), 48));
  // manos rezando
  for (const s of [-1, 1]) g.add(tuboC([V3(s * 0.2, 0.55, 0.02), V3(s * 0.25, 0.38, 0.18), V3(s * 0.06, 0.45, 0.36)], 0.075, 0.095, M(C.azul), 20));
  const m = bola(0.07, M(C.piel), 0.9, 1.45, 0.75); m.position.set(0, 0.5, 0.42); m.rotation.x = -0.25; g.add(m);
  return g;
}
function bebeEnPesebre() {
  const g = new THREE.Group();
  const md = M(C.madera), mo = M(C.maderaOsc);
  // cuna en forma de artesa
  for (const s of [-1, 1]) {
    const p = caja(0.92, 0.3, 0.07, md, 0.03); p.position.set(0, 0.42, s * 0.2); p.rotation.x = s * 0.28; g.add(p);
    const l = caja(0.07, 0.36, 0.56, md, 0.03); l.position.set(s * 0.47, 0.4, 0); g.add(l);
    for (const r of [-1, 1]) { const pt = caja(0.07, 0.42, 0.07, mo, 0.03); pt.position.set(s * 0.4, 0.16, r * 0.15); pt.rotation.x = r * 0.4; g.add(pt); }
  }
  const fondo = caja(0.92, 0.06, 0.3, md, 0.02); fondo.position.y = 0.3; g.add(fondo);
  // heno con pajitas que cuelgan
  const heno = bola(0.46, M(C.paja, { roughness: 0.95 }), 1.04, 0.24, 0.58); heno.position.y = 0.53; g.add(heno);
  const paja = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.018, 0.14, 3, 6), M('#ffffff', { roughness: 0.95 }), 44);
  const d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < 44; i++) {
    const t = i / 44 * Math.PI * 2, x = Math.cos(t) * 0.47, z = Math.sin(t) * 0.27;
    d.position.set(x, 0.53, z); d.rotation.set(Math.sin(t) * 1.1 + (azar() - 0.5) * 0.4, 0, -Math.cos(t) * 1.1 + (azar() - 0.5) * 0.4);
    d.scale.setScalar(0.8 + azar() * 0.5); d.updateMatrix(); paja.setMatrixAt(i, d.matrix);
    paja.setColorAt(i, col.set(azar() < 0.5 ? C.paja : C.pajaClara));
  }
  paja.castShadow = true; g.add(paja);
  // el niño envuelto
  const manta = capsula(0.13, 0.3, M(C.crema)); manta.rotation.z = Math.PI / 2; manta.position.set(-0.06, 0.66, 0.01); manta.scale.set(1, 1, 0.9); g.add(manta);
  for (const x of [-0.14, 0.02]) { const p = anillo(0.128, 0, 0.013, M('#e7dac3'), { sz: 0.9 }); p.rotation.z = Math.PI / 2; p.position.set(x, 0.66, 0.01); g.add(p); }
  const cabG = new THREE.Group(); cabG.position.set(0.24, 0.7, 0.03); cabG.rotation.set(-0.95, 0, 0.25); g.add(cabG);
  const rh = 0.13, c = V3(0, 0, 0);
  cabG.add(bola(rh, M(C.piel)));
  cara(cabG, c, rh, { cerrados: true, nariz: false });
  const rizo = bola(rh * 0.3, M('#8a5a36'), 1.2, 0.7, 1); rizo.position.set(0, rh * 0.88, rh * 0.25); cabG.add(rizo);
  return g;
}
function buey() {
  const g = new THREE.Group(), m = M(C.buey);
  const cuerpo = bola(0.5, m, 1.25, 0.66, 0.78); cuerpo.position.set(-0.1, 0.32, 0); g.add(cuerpo);
  for (const [x, z] of [[0.3, 0.33], [-0.45, 0.33]]) { const p = capsula(0.1, 0.32, m); p.rotation.z = Math.PI / 2; p.position.set(x, 0.1, z); g.add(p); const pz = bola(0.08, M('#5a3b26'), 1, 0.8, 1); pz.position.set(x + 0.22, 0.09, z); g.add(pz); }
  g.add(tuboC([V3(-0.68, 0.42, 0), V3(-0.8, 0.28, 0.05), V3(-0.76, 0.12, 0.12)], 0.03, 0.025, m, 10));
  const c = V3(0.42, 0.62, 0.22);
  const cab = bola(0.25, m, 1.05, 0.95, 1); cab.position.copy(c); g.add(cab);
  const hoc = bola(0.16, M(C.hocicoBuey), 1.25, 0.85, 0.85); hoc.position.set(c.x, c.y - 0.12, c.z + 0.2); g.add(hoc);
  for (const s of [-1, 1]) {
    const n = bola(0.025, M('#7a4a3a'), 1, 1.3, 0.6); n.position.set(c.x + s * 0.07, c.y - 0.1, c.z + 0.335); g.add(n);
    const o = bola(0.034, M(C.ojos), 0.85, 1.1, 0.5); o.position.set(c.x + s * 0.12, c.y + 0.06, c.z + 0.215); o.rotation.y = s * 0.5; g.add(o);
    const or = bola(0.09, m, 1.6, 0.55, 0.9); or.position.set(c.x + s * 0.3, c.y + 0.06, c.z - 0.02); or.rotation.z = s * -0.3; g.add(or);
    g.add(tuboC([V3(c.x + s * 0.17, c.y + 0.17, c.z - 0.03), V3(c.x + s * 0.3, c.y + 0.24, c.z - 0.02), V3(c.x + s * 0.33, c.y + 0.37, c.z)], 0.045, 0.02, M('#f1e7d6'), 14));
  }
  const tupe = bola(0.09, M('#7d4f30'), 1.4, 0.7, 1); tupe.position.set(c.x, c.y + 0.22, c.z + 0.06); g.add(tupe);
  return g;
}
function burro() {
  const g = new THREE.Group(), m = M(C.burro);
  const cuerpo = bola(0.4, m, 1.3, 0.68, 0.76); cuerpo.position.set(0, 0.62, -0.05); g.add(cuerpo);
  for (const [x, z] of [[0.3, 0.14], [0.3, -0.22], [-0.32, 0.14], [-0.32, -0.22]]) {
    g.add(tuboC([V3(x, 0.55, z), V3(x, 0.05, z)], 0.075, 0.055, m, 6));
    const p = bola(0.06, M('#4a4240'), 1.1, 0.6, 1.1); p.position.set(x, 0.03, z); g.add(p);
  }
  g.add(tuboC([V3(0.3, 0.75, 0.02), V3(0.42, 0.95, 0.1), V3(0.46, 1.1, 0.18)], 0.16, 0.12, m, 16));
  const c = V3(0.46, 1.2, 0.3);
  const cab = bola(0.18, m, 0.92, 0.95, 1.3); cab.position.copy(c); g.add(cab);
  const hoc = bola(0.13, M(C.hocicoBurro), 1, 0.9, 0.95); hoc.position.set(c.x, c.y - 0.08, c.z + 0.18); g.add(hoc);
  for (const s of [-1, 1]) {
    const o = bola(0.03, M(C.ojos), 0.85, 1.1, 0.5); o.position.set(c.x + s * 0.11, c.y + 0.05, c.z + 0.12); o.rotation.y = s * 0.6; g.add(o);
    const or = capsula(0.05, 0.22, m); or.position.set(c.x + s * 0.1, c.y + 0.27, c.z - 0.06); or.rotation.set(-0.25, 0, s * -0.32); or.scale.z = 0.6; g.add(or);
    const ori = capsula(0.028, 0.16, M('#d6cdc6')); ori.position.set(c.x + s * 0.1, c.y + 0.27, c.z - 0.03); ori.rotation.set(-0.25, 0, s * -0.32); ori.scale.z = 0.5; g.add(ori);
  }
  for (let i = 0; i < 5; i++) { const t = i / 4, cr = bola(0.06, M('#5b5552'), 1, 1.2, 0.8); cr.position.set(0.3 + t * 0.14, 0.88 + t * 0.32, 0.0 + t * 0.12); g.add(cr); }
  g.add(tuboC([V3(-0.5, 0.75, -0.05), V3(-0.6, 0.55, -0.02), V3(-0.6, 0.4, 0)], 0.025, 0.02, m, 8));
  return g;
}
function oveja() {
  const g = new THREE.Group(), lana = M(C.lana, { roughness: 0.97 });
  const cuerpo = new THREE.Group(); g.add(cuerpo);
  const core = bola(0.27, lana, 1, 0.86, 1.18); core.position.y = 0.4; cuerpo.add(core);
  // bucles de lana repartidos por la superficie
  const N = 34, oro = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 1.6, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * oro;
    const b = bola(0.085 + 0.03 * ((i * 7) % 5) / 4, lana);
    b.position.set(Math.cos(a) * r * 0.27, 0.4 + y * 0.23, Math.sin(a) * r * 0.32); cuerpo.add(b);
  }
  const cab = new THREE.Group(); cab.position.set(0, 0.5, 0.33); g.add(cab);
  const rh = 0.13, mc = M(C.caraOveja);
  cab.add(bola(rh, mc, 0.9, 1, 1.12));
  cara(cab, V3(0, 0, 0.02), rh, { nariz: false, mejillas: true });
  const hoc = bola(rh * 0.5, M('#f0cfb6'), 1.1, 0.8, 0.8); hoc.position.set(0, -rh * 0.45, rh * 0.85); cab.add(hoc);
  for (const s of [-1, 1]) { const o = bola(0.06, mc, 1.7, 0.55, 0.9); o.position.set(s * 0.14, 0.03, -0.01); o.rotation.z = s * 0.35; cab.add(o); }
  for (const [x, z] of [[-0.05, 0.02], [0.05, 0.03], [0, -0.04]]) { const t = bola(0.06, lana); t.position.set(x, rh * 0.9, z); cab.add(t); }
  const patas = [];
  for (const [x, z] of [[-0.12, 0.15], [0.12, 0.15], [-0.12, -0.15], [0.12, -0.15]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.26, z);
    const p = capsula(0.038, 0.14, M(C.pataOveja)); p.position.y = -0.12; piv.add(p);
    const pz = bola(0.045, M(C.pezuna), 1, 0.7, 1.15); pz.position.set(0, -0.22, 0.01); piv.add(pz);
    g.add(piv); patas.push(piv);
  }
  g.userData = { patas, cuerpo, cab };
  return g;
}

// camello bactriano (dos jorobas), versión figurita; mira hacia +x
function camello({ pelo, oscuro, manta, ribete = C.oro, borla = '#c8413a', tumbado = false, campana = false }) {
  const g = new THREE.Group(), m = M(pelo, { roughness: 0.9 }), mo = M(oscuro, { roughness: 0.95 });
  const yb = tumbado ? 0.48 : 1.02;
  const cuerpo = bola(0.5, m, 1.36, 0.8, 0.82); cuerpo.position.y = yb; g.add(cuerpo);
  for (const x of [-0.33, 0.3]) {
    const j = bola(0.27, m, 0.95, 1.08, 0.8); j.position.set(x, yb + 0.4, 0); j.rotation.z = -x * 0.3; g.add(j);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, t = bola(0.075, mo); t.position.set(x + Math.cos(a) * 0.09, yb + 0.66, Math.sin(a) * 0.07); g.add(t); }
  }
  // manta colgando a los lados, con ribete y borlas
  const TH = 1.3, L = 0.62, RM = 0.46;
  const mt = malla(new THREE.CylinderGeometry(RM, RM, L, 40, 1, true, Math.PI / 2 - TH, 2 * TH), M(manta, { side: THREE.DoubleSide }));
  mt.rotation.z = Math.PI / 2; mt.scale.set(0.98, 1, 0.96); mt.position.y = yb + 0.02; g.add(mt);
  const mr = M(ribete, { metalness: 0.25, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const th = Math.PI / 2 - TH + 2 * TH * i / 20; pts.push(V3(s * L / 2, yb + 0.02 + RM * 0.98 * Math.sin(th) + 0.005, RM * 0.96 * Math.cos(th))); }
    g.add(tuboC(pts, 0.022, 0.022, mr, 30));
    const th = Math.PI / 2 + s * TH, z = RM * 0.96 * Math.cos(th), y = yb + 0.02 + RM * 0.98 * Math.sin(th);
    g.add(tuboC([V3(-L / 2, y, z), V3(L / 2, y, z)], 0.022, 0.022, mr, 8));
    for (let i = 0; i < 5; i++) { const b = bola(0.035, M(borla), 1, 1.3, 1); b.position.set(-L / 2 + 0.06 + i * (L - 0.12) / 4, y - 0.06, z * 1.02); g.add(b); }
  }
  // cuello, cabeza y barba de pelo
  g.add(tuboC([V3(0.52, yb + 0.06, 0), V3(0.82, yb - 0.02, 0), V3(1.02, yb + 0.28, 0), V3(1.05, yb + 0.68, 0), V3(1.02, yb + 0.9, 0)], 0.2, 0.13, m, 32));
  for (let i = 0; i < 6; i++) { const t = i / 5, b = bola(0.09 - t * 0.02, mo); b.position.set(0.83 + t * 0.2, yb - 0.1 + t * 0.55, 0); g.add(b); }
  const c = V3(1.12, yb + 1.0, 0);
  const cab = bola(0.19, m, 1.3, 0.92, 0.9); cab.position.copy(c); cab.rotation.z = -0.12; g.add(cab);
  const hoc = bola(0.14, M(pelo, { roughness: 0.92 }), 1.05, 0.86, 0.86); hoc.position.set(c.x + 0.24, c.y - 0.06, 0); g.add(hoc);
  const flq = bola(0.1, mo, 1.2, 0.8, 1.1); flq.position.set(c.x - 0.06, c.y + 0.16, 0); g.add(flq);
  for (const s of [-1, 1]) {
    const o = bola(0.03, M(C.ojos), 0.9, 1.1, 0.5); o.position.set(c.x + 0.07, c.y + 0.05, s * 0.155); o.rotation.y = s > 0 ? 0.2 : Math.PI - 0.2; g.add(o);
    const ce = bola(0.045, m, 1.3, 0.5, 0.6); ce.position.set(c.x + 0.07, c.y + 0.095, s * 0.15); g.add(ce);
    const or = bola(0.05, m, 0.7, 1.3, 0.6); or.position.set(c.x - 0.12, c.y + 0.13, s * 0.13); or.rotation.x = s * 0.6; g.add(or);
    const n = bola(0.018, M('#6a4a38'), 1, 1.5, 0.7); n.position.set(c.x + 0.37, c.y - 0.03, s * 0.05); g.add(n);
  }
  g.add(tuboC([V3(-0.66, yb + 0.12, 0), V3(-0.76, yb - 0.08, 0), V3(-0.74, yb - 0.3, 0)], 0.035, 0.03, m, 10));
  const cola = bola(0.06, mo, 1, 1.5, 1); cola.position.set(-0.74, yb - 0.36, 0); g.add(cola);
  const patas = [];
  if (tumbado) {
    for (const [x, z] of [[0.36, 0.3], [-0.36, 0.3], [0.36, -0.3], [-0.36, -0.3]]) {
      const p = capsula(0.1, 0.36, m); p.rotation.z = Math.PI / 2; p.position.set(x + 0.06, 0.11, z); g.add(p);
      const pz = bola(0.1, M('#8a6a52'), 1.1, 0.6, 1.1); pz.position.set(x + 0.32, 0.08, z); g.add(pz);
    }
  } else {
    for (const [x, z] of [[0.4, 0.18], [0.4, -0.18], [-0.4, 0.18], [-0.4, -0.18]]) {
      const piv = new THREE.Group(); piv.position.set(x, yb - 0.18, z);
      piv.add(tuboC([V3(0, 0.05, 0), V3(0, -0.4, 0)], 0.13, 0.08, m, 8));
      const rod = bola(0.085, m); rod.position.y = -0.45; piv.add(rod);
      piv.add(tuboC([V3(0, -0.45, 0), V3(0.01, -0.78, 0)], 0.075, 0.07, m, 8, false));
      const pie = bola(0.1, M('#8a6a52'), 1.25, 0.55, 1.15); pie.position.set(0.03, -0.81, 0); piv.add(pie);
      g.add(piv); patas.push(piv);
    }
  }
  if (campana) {
    const col = anillo(0.15, 0, 0.03, M('#b8463a')); col.position.set(1.05, yb + 0.42, 0); g.add(col);
    const cb = torno([[0, 0], [0.07, 0], [0.075, 0.015], [0.055, 0.06], [0.035, 0.1], [0, 0.11]], ORO(), { segs: 24, n: 16 });
    cb.position.set(1.19, yb + 0.2, 0); g.add(cb);
    const bd = bola(0.022, M('#7a5a30')); bd.position.set(1.19, yb + 0.19, 0); g.add(bd);
  }
  g.userData = { patas, yb };
  return g;
}

const REYES = {
  melchor: { tunica: '#9e3b4b', manto: '#7c2a3c', ribete: true, barba: '#f6f2ea', barbaLarga: true, colorPelo: '#f6f2ea', tocado: 'gorro', colorTocado: '#8a3044', joya: '#3f63a8', regalo: () => regaloOro() },
  gaspar: { tunica: '#5d5ca3', manto: '#46468a', ribete: true, barba: '#7a4a2b', colorPelo: '#7a4a2b', tocado: 'corona', colorTocado: '#5b4c9c', joya: '#b8403a', regalo: () => regaloIncienso() },
  baltasar: { tunica: '#e0b04e', manto: '#a9432f', ribete: true, piel: C.pielOsc, barba: '#2a1d17', colorPelo: '#2a1d17', tocado: 'turbante', colorTocado: '#f5eee2', regalo: () => regaloMirra() }
};
const CAMELLOS = [
  { pelo: '#d4ab7e', oscuro: '#b88a5e', manta: '#8e2f43' },
  { pelo: '#c79c70', oscuro: '#a77a50', manta: '#4c4c94' },
  { pelo: '#e2c39c', oscuro: '#c6a077', manta: '#c99a3e', borla: '#4c4c94', campana: true }
];

// ---------- el portal ----------
function texPaja() {
  const t = canvasTex(128, 128, (x, w) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {
      x.strokeStyle = Math.random() < 0.5 ? `rgba(150,105,40,${0.12 + Math.random() * 0.14})` : `rgba(255,248,220,${0.3 + Math.random() * 0.3})`;
      x.lineWidth = 1 + Math.random() * 1.4; const px = Math.random() * w, py = Math.random() * w, l = 12 + Math.random() * 26;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py + (Math.random() - 0.5) * 3); x.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function techo(g, W, ZF, ZB, H, HR) {
  const tp = texPaja();
  const pj = new THREE.MeshStandardMaterial({ color: C.paja, map: tp, roughness: 0.95 }), pjo = new THREE.MeshStandardMaterial({ color: C.pajaOsc, map: tp, roughness: 0.95 });
  const ang = Math.atan2(HR - H - 0.2, W + 0.6), L = Math.hypot(W + 0.6, HR - H - 0.2), D = ZF - ZB + 1.15, FILAS = 5;
  const tuftGeo = new THREE.CapsuleGeometry(0.055, 0.2, 3, 8);
  const N = 1500, tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }), N);
  tufts.castShadow = true; tufts.receiveShadow = true;
  let n = 0; const d = new THREE.Object3D(), col = new THREE.Color(), tonos = [C.paja, C.pajaClara, C.pajaOsc, '#e3c178'];
  const pon = (padre, x, y, z, rx, rz, l) => {
    if (n >= N) return;
    d.position.set(x, y, z); d.rotation.set(rx, (azar() - 0.5) * 0.5, rz); d.scale.set(1, l, 0.55);
    d.updateMatrix(); d.matrix.premultiply(padre.matrix);
    tufts.setMatrixAt(n, d.matrix); tufts.setColorAt(n, col.set(tonos[Math.floor(azar() * tonos.length)])); n++;
  };
  for (const s of [-1, 1]) {
    const f = new THREE.Group();
    f.position.set(0, HR + 0.05, (ZF + ZB) / 2); f.rotation.z = s * -ang; f.updateMatrix(); g.add(f);
    for (let i = 0; i < FILAS; i++) {
      const w = L / FILAS + 0.32, x0 = i * L / FILAS - 0.12, y = (FILAS - i) * 0.05;
      const c = caja(w, 0.24, D - (i % 2) * 0.06, i % 2 ? pjo : pj, 0.11);
      c.position.set(s * (x0 + w / 2), y, 0); f.add(c);
      // flecos del borde de abajo de cada fila
      const xe = s * (x0 + w - 0.06);
      for (let z = -D / 2 + 0.04; z <= D / 2 - 0.02; z += 0.085) {
        const dr = 0.35 + azar() * 0.25;
        pon(f, xe + s * 0.06, y - 0.06 + (azar() - 0.5) * 0.05, z + (azar() - 0.5) * 0.04, (azar() - 0.5) * 0.3, -s * (Math.PI / 2 + dr), 0.8 + azar() * 0.6);
      }
      // flecos de los hastiales (delante y detrás)
      for (let x = x0 + 0.05; x < x0 + w; x += 0.1) for (const sz of [-1, 1]) {
        const dr = 0.3 + azar() * 0.3;
        pon(f, s * x, y - 0.04, sz * (D / 2 + 0.05), sz * (Math.PI / 2 + dr), (azar() - 0.5) * 0.3, 0.7 + azar() * 0.5);
      }
    }
  }
  tufts.count = n; tufts.instanceMatrix.needsUpdate = true; g.add(tufts);
  // caballete
  const cum = capsula(0.22, D - 0.3, pj); cum.rotation.x = Math.PI / 2; cum.position.set(0, HR + 0.3, (ZF + ZB) / 2); g.add(cum);
}
function portal() {
  const g = new THREE.Group();
  const md = M(C.madera), mo = M(C.maderaOsc);
  const W = 2.3, ZF = 1.05, ZB = -1.25, H = 2.6, HR = 3.75;
  for (const x of [-W, W]) for (const z of [ZF, ZB]) { const p = caja(0.26, H, 0.26, md, 0.06); p.position.set(x, H / 2, z); g.add(p); }
  for (const z of [ZF, ZB]) { const v = caja(2 * W + 0.7, 0.26, 0.28, mo, 0.06); v.position.set(0, H + 0.1, z); g.add(v); }
  for (const x of [-W, W]) { const v = caja(0.24, 0.22, ZF - ZB + 0.5, mo, 0.06); v.position.set(x, H + 0.1, (ZF + ZB) / 2); g.add(v); }
  // cerchas: pendolón, pares y tornapuntas, delante y detrás
  const ang = Math.atan2(HR - H - 0.2, W + 0.6);
  for (const z of [ZF + 0.03, ZB - 0.03]) {
    const k = caja(0.2, HR - H, 0.2, md, 0.05); k.position.set(0, (H + HR) / 2 + 0.1, z); g.add(k);
    for (const s of [-1, 1]) {
      const par = caja(W + 0.4, 0.2, 0.2, md, 0.05); par.position.set(s * (W + 0.4) / 2, (H + HR) / 2 + 0.2, z); par.rotation.z = s * -ang; g.add(par);
      const d = caja(0.15, 0.95, 0.15, md, 0.05); d.position.set(s * 0.55, H + 0.5, z); d.rotation.z = s * 0.85; g.add(d);
      for (const zz of [0]) { const esq = caja(0.13, 0.7, 0.13, md, 0.04); esq.position.set(s * (W - 0.32), H - 0.24 + zz, z); esq.rotation.z = s * -0.75; g.add(esq); }
    }
  }
  // barandillas
  for (const y of [0.55, 1.1]) {
    const b = caja(2 * W, 0.13, 0.13, md, 0.05); b.position.set(0, y, ZB); g.add(b);
    for (const x of [-W, W]) { const l = caja(0.13, 0.13, ZF - ZB, md, 0.05); l.position.set(x, y, (ZF + ZB) / 2); g.add(l); }
  }
  techo(g, W, ZF, ZB, H, HR);
  // guirnaldas de luces
  const luces = new THREE.Group(); g.add(luces);
  const bombilla = new THREE.SphereGeometry(0.055, 16, 12);
  const mb = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf80', emissiveIntensity: 2.2, roughness: 0.4 });
  const cable = M('#4a3a30');
  const guirnalda = (a, b, caida, nb) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * caida; pts.push(p); }
    luces.add(tuboC(pts, 0.009, 0.009, cable, 48, false));
    for (let i = 1; i < nb; i++) {
      const t = i / nb, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * caida + 0.06;
      const bb = new THREE.Mesh(bombilla, mb); bb.position.copy(p); luces.add(bb);
    }
  };
  guirnalda(V3(-W, H - 0.04, ZF + 0.17), V3(W, H - 0.04, ZF + 0.17), 0.3, 14);
  guirnalda(V3(-W + 0.1, H + 0.3, ZF + 0.16), V3(0, HR - 0.05, ZF + 0.16), 0.12, 6);
  guirnalda(V3(0, HR - 0.05, ZF + 0.16), V3(W - 0.1, H + 0.3, ZF + 0.16), 0.12, 6);
  const luz = new THREE.PointLight('#ffcf8a', 2.6, 7, 1.8); luz.position.set(0, H - 0.4, 0.4); g.add(luz);
  // el nacimiento
  const pes = bebeEnPesebre(); pes.position.set(0, 0, 0.05); g.add(pes);
  const ma = maria(); ma.position.set(-1.1, 0, 0.05); ma.rotation.y = 0.5; g.add(ma);
  const jo = jose(); jo.position.set(1.12, 0, -0.05); jo.rotation.y = -0.45; g.add(jo);
  const bu = buey(); bu.position.set(-0.55, 0, -0.75); bu.rotation.y = 0.15; g.add(bu);
  const bo = burro(); bo.position.set(0.45, 0, -0.85); bo.rotation.y = -0.35; g.add(bo);
  g.userData = { luz, luces: mb };
  return g;
}

// ---------- estrella fugaz ----------
function estrella() {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.3 : 0.64;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? sh.lineTo(x, y) : sh.moveTo(x, y);
  }
  const mat = new THREE.MeshStandardMaterial({ color: '#efc45a', metalness: 0.2, roughness: 0.45, emissive: '#d49a2c', emissiveIntensity: 0.5 });
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.1, bevelSegments: 8 });
  geo.center(); geo.computeVertexNormals();
  const e = malla(geo, mat); g.add(e);
  // cola: tres cintas curvas que se afinan
  const cola = new THREE.Group(); g.add(cola);
  const tiras = [[0.24, [0.35, 0.18], [1.4, 0.5], [2.55, 1.3]], [0.19, [0.36, 0.0], [1.5, 0.22], [2.7, 0.85]], [0.15, [0.3, -0.16], [1.45, -0.06], [2.55, 0.38]]];
  for (const [w0, a, b, c] of tiras) {
    const cur = new THREE.QuadraticBezierCurve(V2(...a), V2(...b), V2(...c));
    const izq = [], der = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30, p = cur.getPoint(t), tg = cur.getTangent(t), nn = V2(-tg.y, tg.x);
      const w = w0 * Math.pow(1 - t, 0.85) * (0.6 + 0.4 * Math.sin(Math.min(1, t * 4) * Math.PI / 2)) + 0.012;
      izq.push(p.clone().addScaledVector(nn, w / 2)); der.push(p.clone().addScaledVector(nn, -w / 2));
    }
    const s2 = new THREE.Shape([...izq, ...der.reverse()]);
    const gc = new THREE.ExtrudeGeometry(s2, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 4, curveSegments: 4 });
    gc.translate(0, 0, -0.06);
    cola.add(malla(gc, mat));
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex(255, 226, 160), transparent: true, depthWrite: false, opacity: 0.75 }));
  halo.scale.set(3.2, 3.2, 1); g.add(halo);
  g.userData = { e, halo, cola };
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
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.target.set(0, BLANCO_Y, 0);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minPolarAngle = 0.8; controls.maxPolarAngle = 1.45;
  controls.rotateSpeed = 0.5; controls.zoomSpeed = 0.6;
  controls.autoRotate = false; controls.autoRotateSpeed = 0.35;

  scene.add(new THREE.HemisphereLight('#f4f1ff', '#d9c3a0', 1.25));
  const sol = new THREE.DirectionalLight('#fff3e2', 1.55);
  sol.position.set(7, 13, 9); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03;
  scene.add(sol);
  const relleno = new THREE.DirectionalLight('#dcdcff', 0.5); relleno.position.set(-9, 6, -7); scene.add(relleno);

  const mundo = new THREE.Group(); scene.add(mundo);
  mundo.add(isla());
  const port = portal(); port.position.set(PORTAL.x, ALTO_PORTAL - 0.02, PORTAL.z); mundo.add(port);
  const ALTO_ESTRELLA = ALTO_PORTAL + 4.75;
  const est = estrella(); est.position.set(0, ALTO_ESTRELLA, PORTAL.z - 0.1); mundo.add(est);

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
    const f = figura({ ...r, alto: 1.0, manos: 'nada', regalo: null }); f.scale.setScalar(0.85);
    f.position.set(0, caravana[i].userData.yb + 0.36, 0); f.rotation.y = Math.PI / 2; caravana[i].add(f); return f;
  });
  const reyesDePie = Object.values(REYES).map(r => { const f = figura({ ...r, alto: 1.6, manos: 'regalo' }); f.visible = false; mundo.add(f); return f; });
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
  const POL = 1.25;
  function distanciaIdeal() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, a = w / h;
    camera.fov = a < 0.8 ? 38 : 30;
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * a;
    return Math.max((a < 0.8 ? 8.2 : 11.0) / th, 10.4 / tv);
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
      est.position.y = ALTO_ESTRELLA + Math.sin(t * 0.9) * 0.07;
      est.rotation.z = Math.sin(t * 0.6) * 0.04;
      const pul = 1 + Math.sin(t * 1.7) * 0.07; est.userData.halo.scale.set(3.2 * pul, 3.2 * pul, 1);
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
    est.rotation.y = Math.atan2(camera.position.x - est.position.x, camera.position.z - est.position.z);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(bucle);

  return {
    encuadre, setViaje, setRegalos, soltarRegalo, setReyes, abrir, celebrar,
    alTocar(f) { alTocar = f; }, alPasar(f) { alPasar = f; },
    pausa(si) { renderer.setAnimationLoop(si ? null : bucle); }
  };
}
