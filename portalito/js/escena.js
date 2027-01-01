// Portalito · la escena 3D: un cuenco de arena flotante con el portal, la estrella fugaz, los Reyes y los regalos.
// Estilo belén de papel: figuras dibujadas en plano, recortadas con reborde blanco, de pie sobre la arena.
import * as THREE from '../vendor/three.js';
import { nuevoRegalo, regaloOro, regaloIncienso, regaloMirra } from './regalos3d.js';
import { MEDIDAS, LUCES } from './papel.js';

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
function malla(geo, m, sombra = true) { const x = new THREE.Mesh(geo, m); x.castShadow = sombra; x.receiveShadow = true; return x; }
const esferaGeo = new Map();
function bola(r, m, sx = 1, sy = 1, sz = 1) {
  const seg = r > 0.15 ? 36 : 22;
  if (!esferaGeo.has(seg)) esferaGeo.set(seg, new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
  const b = malla(esferaGeo.get(seg), m); b.scale.set(r * sx, r * sy, r * sz); return b;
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

// ---------- recortables de papel ----------
// Cada figura es un dibujo plano recortado con reborde blanco, de pie sobre la arena:
// cara con el dibujo, un canto de cartulina y el dorso blanco; la sombra respeta la silueta.
const cargador = new THREE.TextureLoader();
const texturas = new Map();
function texPapel(n) {
  if (!texturas.has(n)) {
    const t = cargador.load(new URL(`../img/papel/${n}.webp`, import.meta.url).href);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    texturas.set(n, t);
  }
  return texturas.get(n);
}
const papeles = [];
let texSombra = null;
const sombraTex = () => texSombra || (texSombra = canvasTex(128, 128, (x, w) => {
  const gr = x.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, w, w);
}));
/** recortable de pie: origen en la base, mirando a +z. mira = 1 si el dibujo mira a la derecha */
function recortable(n, alto, { mira = 1, sombra = true, gira = 0.5 } = {}) {
  const [w, h] = MEDIDAS[n], ancho = alto * w / h, map = texPapel(n);
  const geo = new THREE.PlaneGeometry(ancho, alto); geo.translate(0, alto / 2, 0);
  const cara = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 }));
  cara.castShadow = sombra; cara.receiveShadow = true;
  cara.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  const canto = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, color: '#b9ad9c', side: THREE.DoubleSide }));
  canto.position.z = -0.014;
  const dm = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, color: '#f4efe6' });
  dm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D( map, vMapUv ).a;'); };
  dm.customProgramCacheKey = () => 'dorsoPapel';
  const dorso = new THREE.Mesh(geo, dm); dorso.rotation.y = Math.PI; dorso.position.z = -0.028;
  const carta = new THREE.Group(); carta.add(cara, canto, dorso);
  const g = new THREE.Group(); g.add(carta);
  if (sombra) {  // sombra de contacto en la arena
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    const so = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: sombraTex(), color: '#6b5236', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    so.scale.set(ancho * 0.92, 1, Math.min(0.75, 0.28 + ancho * 0.12)); so.position.set(-0.06, 0.025, -0.1); so.renderOrder = -1;
    g.add(so);
  }
  g.userData = { carta, mira, ancho, alto, gira, lado: 1, n };
  papeles.push(g);
  return g;
}
function bomb() {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex(255, 222, 150), color: '#ffd68a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  return s;
}
/** la cabaña con la Sagrada Familia, el buey y la mula delante (capas de papel) */
function portal() {
  const g = new THREE.Group();
  const cab = recortable('cabana', 4.75, { gira: 0.22 }); cab.position.set(0, 0, -0.95); g.add(cab);
  const luces = [];
  for (const [u, v] of LUCES) {
    const s = bomb(); s.position.set((u - 0.5) * cab.userData.ancho, (1 - v) * cab.userData.alto, 0.05);
    s.userData.fase = azar() * 6.28; s.scale.setScalar(0.34); cab.userData.carta.add(s); luces.push(s);
  }
  const pon = (n, alto, x, z, o = {}) => { const f = recortable(n, alto, o); f.position.set(x, 0, z); g.add(f); return f; };
  pon('buey', 1.12, -0.78, -0.48, { mira: -1 });
  pon('mula', 1.12, 0.82, -0.55, { mira: 1 });
  pon('maria', 1.28, -1.32, 0.08);
  pon('jose', 1.72, 1.36, 0.02);
  pon('nino', 0.78, 0.02, 0.3);
  const luz = new THREE.PointLight('#ffcf8a', 2.2, 7, 1.8); luz.position.set(0, 2.3, 0.6); g.add(luz);
  g.userData = { luz, luces };
  return g;
}
function estrella() {
  const g = new THREE.Group();
  const e = recortable('estrella', 1.2, { gira: 0.85, sombra: false }); const a = e.userData.ancho;
  e.position.set(-(0.27 - 0.5) * a, -0.6, 0); g.add(e);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex(255, 226, 160), transparent: true, depthWrite: false, opacity: 0.7 }));
  halo.scale.set(2.6, 2.6, 1); halo.position.z = -0.1; g.add(halo);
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
  controls.minAzimuthAngle = -0.62; controls.maxAzimuthAngle = 0.62;
  controls.rotateSpeed = 0.5; controls.zoomSpeed = 0.6;
  controls.autoRotate = false; controls.autoRotateSpeed = 0.3;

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
  const ALTO_ESTRELLA = ALTO_PORTAL + 5.3;
  const est = estrella(); est.position.set(0, ALTO_ESTRELLA, PORTAL.z - 1.05); mundo.add(est);

  // ovejas que pasean (y una tumbada que no se mueve)
  const ZONAS_OVEJA = [[-4.7, 2.7, 0.85, 0.13, 0, 'oveja-pie', 1], [4.5, 3.3, 0.7, -0.1, 2, 'oveja', -1], [-2.4, 5.2, 0.45, 0.07, 4, 'oveja-atras', -1], [4.7, 0.9, 0, 0, 0, 'oveja-tumbada', 1]];
  const ovejas = ZONAS_OVEJA.map(([cx, cz, r, v, f, n, mira]) => {
    const o = recortable(n, n === 'oveja-tumbada' ? 0.62 : 0.86, { mira });
    o.userData.paseo = { c: [cx, cz], r, v, f }; o.position.set(cx, altura(cx, cz), cz); mundo.add(o); return o;
  });

  // ---------- los Reyes y su camino ----------
  const camino = new THREE.CatmullRomCurve3([
    [6.5, 3.0], [6.4, 0.2], [5.5, -3.4], [3.1, -5.6], [0, -6.4], [-3.3, -5.8], [-5.4, -3.9], [-5.9, -1.9]
  ].map(([x, z]) => V3(x, 0, z)), false, 'centripetal');
  const largoCamino = camino.getLength();
  const maxHuellas = 260;
  const huellaGeo = new THREE.PlaneGeometry(0.2, 0.3); huellaGeo.rotateX(-Math.PI / 2);
  const huellas = new THREE.InstancedMesh(huellaGeo, new THREE.MeshBasicMaterial({ map: texHuella(), color: '#a98652', transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), maxHuellas);
  huellas.count = 0; mundo.add(huellas);
  const NOMBRES = ['melchor', 'gaspar', 'baltasar'];
  const caravana = NOMBRES.map(r => { const k = recortable('jinete-' + r, 2.25, { mira: r === 'baltasar' ? -1 : 1 }); mundo.add(k); return k; });
  const camellosPie = [recortable('camello-melchor', 1.85), recortable('camello-gaspar', 1.85)];
  const tumbado = recortable('camello-baltasar', 1.3, { mira: -1 });
  const reyesDePie = NOMBRES.map(r => recortable(r, 1.7));
  for (const o of [...camellosPie, tumbado, ...reyesDePie]) { o.visible = false; mundo.add(o); }

  let sCaravana = 0;
  function enCamino(obj, s) {
    s = Math.min(1, Math.max(0, s));
    const p = camino.getPointAt(s), t = camino.getTangentAt(s);
    obj.position.set(p.x, altura(p.x, p.z), p.z);
    obj.userData.tan = t;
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
    caravana.forEach((c, i) => { c.visible = !llegado; if (!llegado) enCamino(c, Math.max(0, s - i * sep)); });
    for (const o of [...camellosPie, tumbado, ...reyesDePie]) o.visible = llegado;
    if (llegado) {
      const sitiosC = [[-5.3, -1.3], [-5.5, -3.3]];
      camellosPie.forEach((c, i) => { const [x, z] = sitiosC[i]; c.position.set(x, altura(x, z), z); });
      tumbado.position.set(-3.9, altura(-3.9, -4.7), -4.7);
      const pie = [[-3.3, -0.1], [-2.6, 0.8], [3.2, 0.2]];
      reyesDePie.forEach((r, i) => { const [x, z] = pie[i]; r.position.set(x, altura(x, z), z); });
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
      est.rotation.z = Math.sin(t * 0.6) * 0.05;
      const pul = 1 + Math.sin(t * 1.7) * 0.08; est.userData.halo.scale.set(2.6 * pul, 2.6 * pul, 1);
      for (const l of port.userData.luces) {
        const k = 0.5 + 0.5 * Math.sin(t * 1.9 + l.userData.fase);
        l.material.opacity = 0.45 + k * 0.5; l.scale.setScalar(0.28 + k * 0.12);
      }
      ovejas.forEach(o => {
        const p = o.userData.paseo; if (!p.r) return;
        const a = p.f + t * p.v, x = p.c[0] + Math.cos(a) * p.r, z = p.c[1] + Math.sin(a) * p.r * 0.7;
        const paso = t * 5.5 + p.f;
        o.position.set(x, altura(x, z), z); o.userData.carta.position.y = Math.abs(Math.sin(paso)) * 0.05;
        o.userData.tan = V3(-Math.sin(a) * Math.sign(p.v), 0, Math.cos(a) * 0.7 * Math.sign(p.v));
        o.userData.carta.rotation.z = Math.sin(paso) * 0.035;
      });
      const andando = sCaravana < 1;
      caravana.forEach((c, i) => {
        const f = t * 4.2 + i * 1.3;
        c.userData.carta.position.y = andando ? Math.abs(Math.sin(f)) * 0.06 : 0;
        c.userData.carta.rotation.z = andando ? Math.sin(f) * 0.025 : 0;
      });
    }
    // los recortables se orientan un poco hacia la cámara y se dan la vuelta (como una carta) al cambiar de sentido
    const az = controls.getAzimuthalAngle(), der = V3(Math.cos(az), 0, -Math.sin(az));
    for (const o of papeles) {
      const u = o.userData;
      if (u.tan) { const d = u.tan.dot(der); if (Math.abs(d) > 0.18) u.lado = Math.sign(d) * u.mira; }
      u.carta.rotation.y = az * u.gira;
      u.carta.scale.x += (u.lado - u.carta.scale.x) * Math.min(1, dt * 7);
    }
    if (controls.autoRotate) {
      if (az > 0.38) controls.autoRotateSpeed = 0.3; else if (az < -0.38) controls.autoRotateSpeed = -0.3;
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
