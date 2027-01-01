// Portalito · la escena 3D: una isla flotante de cartulinas apiladas con el portal, la estrella, los Reyes y los cofres.
// Estilo belén de papel: todo son recortables dibujados en plano, con reborde blanco, de pie sobre el papel.
import * as THREE from '../vendor/three.js';
import { nuevoRegalo, regaloOro, regaloIncienso, regaloMirra, nuevoBuzon, nuevoSobre } from './cofres.js';
import { MEDIDAS, LUCES, CENTRO_ESTRELLA } from './papel.js';
import { cartaPapel } from './papel3d.js';

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const reduceMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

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

// ---------- la isla: cartulinas apiladas, como una maqueta topográfica de papel ----------
const R0 = 7.4;
export const PORTAL = V3(0, 0, -1.9);
const BLANCO_Y = 2.75; // la cámara mira algo por encima del suelo: deja sitio al título
const BLANCO_MOVIL = 3.5; // en vertical, la isla baja un poco hacia los botones
const HONDO = 5.1;
const E = 0.2;        // grosor de cada cartulina del relieve
function radioBorde(t) { return R0 * (1 + 0.024 * Math.sin(3 * t + 0.5) + 0.016 * Math.sin(7 * t + 1.3) + 0.009 * Math.sin(13 * t + 2)); }
// capas del relieve: [cx, cz, rx, rz, nivel, exponente (más alto = más cuadrada), semilla]
const RELIEVE = [
  [0.35, -2.2, 5.6, 3.7, 1, 2.2, 1], [-0.4, -2.55, 4.85, 3.0, 2, 2.4, 2], [0.3, -2.3, 4.2, 2.65, 3, 2.6, 3],
  [-0.15, -2.25, 3.75, 2.35, 4, 2.8, 4], [0.0, -2.15, 3.3, 2.05, 5, 3.0, 5],
  [-3.9, 2.5, 2.0, 1.4, 1, 2, 6], [-3.75, 2.4, 1.2, 0.85, 2, 2, 7],
  [4.1, 3.0, 1.8, 1.25, 1, 2, 8], [4.2, 2.95, 0.95, 0.7, 2, 2, 9],
  [4.9, -3.6, 1.4, 1.0, 1, 2, 10], [-5.0, -3.7, 1.3, 0.95, 1, 2, 11], [0.6, 5.0, 1.5, 0.9, 1, 2, 12]
];
function radioCapa(c, t) {
  const [, , rx, rz, , n, s] = c, ct = Math.abs(Math.cos(t)), st = Math.abs(Math.sin(t));
  const r = Math.pow(Math.pow(ct / rx, n) + Math.pow(st / rz, n), -1 / n);
  const k = c[4] === 5 ? 0.5 : 1;
  return r * (1 + k * (0.05 * Math.sin(2 * t + s * 1.7) + 0.03 * Math.sin(5 * t + s * 2.9) + 0.014 * Math.sin(9 * t + s)));
}
export function altura(x, z) {
  let h = 0;
  for (const c of RELIEVE) {
    const dx = x - c[0], dz = z - c[1], r = Math.hypot(dx, dz);
    if (r > Math.max(c[2], c[3]) * 1.12) continue;
    const q = r / radioCapa(c, Math.atan2(dz, dx));
    if (q < 1) h = Math.max(h, c[4] - 1 + suave(1, 0.965, q));
  }
  return 0.2 + E * h;
}
const ALTO_PORTAL = 0.2 + 5 * E;
function normal() { return V3(0, 1, 0); }
/** textura de papel: fibras finas y un moteado muy suave (se multiplica por el color) */
function texFibra(rep = 0.32) {
  const t = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 90; i++) {
      const r = 20 + Math.random() * 60, px = Math.random() * w, py = Math.random() * w;
      const g = x.createRadialGradient(px, py, 0, px, py, r), c = Math.random() < 0.5 ? '120,90,60' : '255,255,255';
      g.addColorStop(0, `rgba(${c},${0.025 + Math.random() * 0.03})`); g.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
    x.lineCap = 'round';
    for (let i = 0; i < 1400; i++) {
      const px = Math.random() * w, py = Math.random() * w, a = Math.random() * 6.28, l = 3 + Math.random() * 9;
      x.strokeStyle = Math.random() < 0.55 ? `rgba(110,80,50,${0.05 + Math.random() * 0.07})` : `rgba(255,255,255,${0.25 + Math.random() * 0.3})`;
      x.lineWidth = 0.6 + Math.random() * 0.7;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  return t;
}
/** una cartulina recortada: forma (x, z) por ángulo, de y0 a y0+grosor, con el filo un poco redondeado */
function losa(cx, cz, radio, y0, grosor, tapa, canto, n = 180) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, r = radio(t), x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r;
    i ? s.lineTo(x, -z) : s.moveTo(x, -z);
  }
  s.closePath();
  const b = Math.min(0.03, grosor * 0.2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: grosor - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, y0 + b, 0);
  const m = new THREE.Mesh(geo, [tapa, canto]); m.castShadow = true; m.receiveShadow = true;
  return m;
}
const mezclaHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const papelMat = (color, map) => new THREE.MeshLambertMaterial({ color, map });
function isla() {
  const g = new THREE.Group(), fibra = texFibra();
  // el suelo y, debajo, cartulinas cada vez más pequeñas (una isla flotante de papel)
  const N = 14, tonos = ['#e3cba3', '#d9bf96', '#d2b68c', '#cbad83', '#c4a47a', '#bd9b72', '#b5936b', '#ad8a64', '#a5825e', '#9d7a58', '#957353', '#8d6c4e', '#866649', '#7f6045'];
  g.add(losa(0, 0, radioBorde, 0.2 - 0.3, 0.3, papelMat('#e6cfa8', fibra), papelMat('#dcc39b', fibra)));
  for (let i = 1; i < N; i++) {
    const a = (i / N) * Math.PI / 2 * 0.94, f = Math.pow(Math.cos(a), 0.62), gr = (HONDO - 0.3) / (N - 1);
    const rad = t => radioBorde(t) * f * (1 + 0.02 * Math.sin(4 * t + i * 1.3) + 0.012 * Math.sin(9 * t - i));
    const c = i % 2 ? tonos[i] : mezclaHex(tonos[i], '#ffffff', 0.06);
    g.add(losa(0, 0, rad, 0.2 - 0.3 - i * gr, gr, papelMat(c, fibra), papelMat(c, fibra)));
  }
  // relieve: capas de cartulina arena, un poco más claras cuanto más arriba
  const tapas = ['#e6cfa8', '#ead5b0', '#eddab8', '#f0dfc0', '#f2e4c8', '#f4e8cf'].map(c => papelMat(c, fibra));
  const cantos = ['#dcc39b', '#dfc8a1', '#e2cca7', '#e5d1ae', '#e8d6b5', '#ebdabb'].map(c => papelMat(c, fibra));
  for (const c of RELIEVE) g.add(losa(c[0], c[1], t => radioCapa(c, t), 0.2 + (c[4] - 1) * E, E, tapas[c[4]], cantos[c[4]], 150));
  // piedrecitas de papel gris
  const gris = [papelMat('#b3aea6', fibra), papelMat('#c9c3b9', fibra)];
  for (const [x, z, s, c] of [[-6.1, 0.6, 0.2, 0], [-5.75, 1.05, 0.12, 1], [5.9, 1.1, 0.17, 0], [2.4, 5.9, 0.15, 1], [-2.8, 5.95, 0.13, 0], [-2.45, 6.2, 0.08, 1],
    [6.2, -2.0, 0.14, 1], [-1.0, -6.3, 0.16, 0], [4.6, 4.7, 0.1, 0], [-6.4, -1.3, 0.1, 1]]) {
    g.add(losa(x, z, t => s * 1.3 * (1 + 0.12 * Math.sin(2 * t + x) + 0.06 * Math.sin(3 * t + z)), altura(x, z), 0.06, gris[c], gris[c], 24));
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
/** recortable de pie: origen en la base, mirando a +z. mira = 1 si el dibujo mira a la derecha */
function recortable(n, alto, { mira = 1, sombra = true, gira = 0.5, fieltro = 0.5 } = {}) {
  const [w, h] = MEDIDAS[n], ancho = alto * w / h;
  const c = cartaPapel(texPapel(n), ancho, alto, { sombra, suelo: sombra, fieltro });
  c.g.userData = { carta: c.carta, mira, ancho, alto, gira, lado: 1, n };
  papeles.push(c.g);
  return c.g;
}
function bomb() {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex(255, 222, 150), color: '#ffd68a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  return s;
}
/** el portal: pared del fondo, la Sagrada Familia con el buey y la mula, y la fachada con el tejado de paja delante */
function portal() {
  const g = new THREE.Group();
  const fondo = recortable('portal-fondo', 2.75, { gira: 0.12, sombra: false }); fondo.position.set(0, 0, -1.25); g.add(fondo);
  fondo.userData.carta.children[0].castShadow = false;
  const pon = (n, alto, x, z, o = {}) => { const f = recortable(n, alto, o); f.position.set(x, 0, z); g.add(f); return f; };
  // el buey y la mula, del revés: con la cabeza hacia el centro, asomando junto al Niño (si no, María y José se la tapan)
  const voltea = f => { f.userData.lado = -1; f.userData.carta.scale.x = -1; return f; };
  voltea(pon('buey', 1.18, -0.95, -0.72, { mira: -1 }));
  voltea(pon('mula', 1.18, 0.98, -0.78, { mira: 1 }));
  pon('maria', 1.32, -1.2, -0.05);
  pon('jose', 1.78, 1.3, -0.12);
  pon('nino', 0.86, 0.02, 0.12);
  const ALTO_FRENTE = 4.71; // mismo tamaño de papel que antes, pero el portal es más bajito
  const frente = recortable('portal-frente', ALTO_FRENTE, { gira: 0.12, sombra: true }); frente.position.set(0, -0.06, 0.55); g.add(frente);
  const gu = recortable('portal-guirnalda', ALTO_FRENTE, { gira: 0.12, sombra: false }); gu.position.set(0, -0.06, 0.62); g.add(gu);
  const luces = [];
  for (const [u, v] of LUCES) {
    const s = bomb(); s.position.set((u - 0.5) * gu.userData.ancho, (1 - v) * gu.userData.alto, 0.04);
    s.userData.fase = azar() * 6.28; s.scale.setScalar(0.3); gu.userData.carta.add(s); luces.push(s);
  }
  const luz = new THREE.PointLight('#ffcf8a', 2.4, 6, 1.8); luz.position.set(0.9, 1.2, -0.3); g.add(luz); g.userData.luz = luz;
  g.userData = { luz, luces };
  return g;
}
function estrella() {
  const g = new THREE.Group();
  const e = recortable('estrella', 1.65, { gira: 0.85, sombra: false, fieltro: 0.3 }); const a = e.userData.ancho, h = e.userData.alto;
  e.position.set(-(CENTRO_ESTRELLA[0] - 0.5) * a, -(1 - CENTRO_ESTRELLA[1]) * h, 0); g.add(e);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex(255, 226, 160), transparent: true, depthWrite: false, opacity: 0.7 }));
  halo.scale.set(2.6, 2.6, 1); halo.position.z = -0.1; g.add(halo);
  g.userData = { e, halo };
  return g;
}
/** un Rey montado: el camello delante y el Rey detrás, asomando por encima de la silla (como en un teatrillo) */
function jinete(rey) {
  const g = new THREE.Group(), carta = new THREE.Group(); g.add(carta);
  const cam = recortable('camello-' + rey + (rey === 'baltasar' ? '-pie' : ''), 2.05);
  const r = recortable(rey, 1.42);
  for (const o of [cam, r]) { papeles.splice(papeles.indexOf(o), 1); carta.add(o); }
  r.position.set(-0.12 * cam.userData.ancho, 1.2, -0.05);
  r.children.filter(c => !c.userData.carta && c !== r.userData.carta).forEach(c => { c.visible = false; });
  g.userData = { carta, mira: 1, gira: 0.5, lado: 1, n: 'jinete-' + rey, ancho: cam.userData.ancho, alto: 2.6 };
  papeles.push(g);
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
  scene.environmentIntensity = 0.24;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.target.set(0, BLANCO_Y, 0);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minPolarAngle = 0.8; controls.maxPolarAngle = 1.45;
  controls.minAzimuthAngle = -0.62; controls.maxAzimuthAngle = 0.62;
  controls.rotateSpeed = 0.5; controls.enableZoom = false;   // el zoom lo llevamos nosotros (ver «zoom» más abajo)
  controls.autoRotate = false; controls.autoRotateSpeed = 0.3;

  // luz de "lámpara de mesa" desde atrás a la izquierda: las sombras de las cartulinas caen hacia delante
  // y a la derecha, donde se ven. Una luz suave de frente (sin sombras) ilumina las caras de los dibujos.
  const cielo = new THREE.HemisphereLight('#eef0ff', '#d9c3a0', 0.5); scene.add(cielo);
  const frente = new THREE.DirectionalLight('#fff6ea', 1.45); frente.position.set(-2, 5, 12); scene.add(frente);
  const sol = new THREE.DirectionalLight('#fff0dc', 2.25);
  sol.position.set(-7, 10.5, -7.5); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03;
  scene.add(sol);
  const relleno = new THREE.DirectionalLight('#d6d8ff', 0.35); relleno.position.set(9, 6, -7); scene.add(relleno);

  const mundo = new THREE.Group(); scene.add(mundo);
  mundo.add(isla());
  const port = portal(); port.position.set(PORTAL.x, ALTO_PORTAL - 0.02, PORTAL.z); mundo.add(port);
  const ALTO_ESTRELLA = ALTO_PORTAL + 4.68;
  // la cola pesa a la derecha: la estrella se corre un poco a la izquierda para que el conjunto quede centrado sobre el tejado
  const est = estrella(); est.position.set(PORTAL.x - 0.42, ALTO_ESTRELLA, PORTAL.z + 0.35); mundo.add(est);

  // ovejas que pasean (y una tumbada que no se mueve)
  const ZONAS_OVEJA = [[-4.7, 2.7, 0.85, 0.13, 0, 'oveja', -1], [4.5, 3.3, 0.7, -0.1, 2, 'oveja', -1], [-2.4, 5.2, 0.45, 0.07, 4, 'oveja', -1], [4.7, 0.9, 0, 0, 0, 'oveja-tumbada', -1]];
  const ovejas = ZONAS_OVEJA.map(([cx, cz, r, v, f, n, mira]) => {
    const o = recortable(n, n === 'oveja-tumbada' ? 0.6 : 0.82, { mira });
    o.userData.paseo = { c: [cx, cz], r, v, f }; o.position.set(cx, altura(cx, cz), cz); mundo.add(o); return o;
  });
  // el pastorcillo, cuidando de la oveja de delante
  const PASTOR = [-1.55, 4.55];
  const pastor = recortable('pastorcillo', 1.3, { mira: -1 });
  pastor.position.set(PASTOR[0], altura(...PASTOR), PASTOR[1]); mundo.add(pastor);
  // y la pastorcilla, que lleva pan y huevos al portal
  const PASTORA = [3.15, 4.25];
  const pastora = recortable('pastorcilla', 1.22, { mira: -1 });
  pastora.position.set(PASTORA[0], altura(...PASTORA), PASTORA[1]); mundo.add(pastora);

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
  const caravana = NOMBRES.map(r => { const k = jinete(r); mundo.add(k); return k; });
  const camellosPie = [recortable('camello-melchor', 1.9), recortable('camello-gaspar', 1.9)];
  const tumbado = recortable('camello-baltasar', 1.35, { mira: -1 });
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

  // ---------- el buzón real (para las cartas) ----------
  const BUZON = [2.05, 0.85];
  const buzon = nuevoBuzon(2.3); buzon.position.set(BUZON[0], altura(...BUZON), BUZON[1]); buzon.rotation.y = -0.2;
  buzon.userData.regalo = { buzon: true, n: 0 }; buzon.userData.base = buzon.position.y;
  mundo.add(buzon);
  const bocaBuzon = () => buzon.localToWorld(V3(0, 2.3 * 0.6, 0.06));

  // ---------- regalos ----------
  const grupoRegalos = new THREE.Group(); mundo.add(grupoRegalos);
  const porId = new Map(), animando = [];
  const enZonaOveja = (x, z) => ZONAS_OVEJA.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.65);
  // sitios posibles: espiral de girasol, primero los de delante del portal
  const sitios = (() => {
    const l = [], N = 900, oro = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const r = 6.3 * Math.sqrt((i + 0.5) / N), a = i * oro, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 3.0 && z < 0.15 && z > -4.6) continue;   // el portal
      if (x < -3.4 && z < 0.9 && z > -5.8) continue;               // los camellos
      if (x > 2.6 && z < 0.9 && z > -1.0) continue;                // Baltasar
      if (Math.hypot(x - BUZON[0], z - BUZON[1]) < 1.1) continue;  // el buzón
      if (Math.hypot(x - PASTOR[0], z - PASTOR[1]) < 0.9) continue; // el pastorcillo
      if (Math.hypot(x - PASTORA[0], z - PASTORA[1]) < 0.9) continue; // la pastorcilla
      if (enZonaOveja(x, z)) continue;
      const h0 = altura(x, z);                                      // que no caiga en el borde de una cartulina
      if ([[0.38, 0], [-0.38, 0], [0, 0.38], [0, -0.38]].some(([a, b]) => Math.abs(altura(x + a, z + b) - h0) > 0.01)) continue;
      if (Math.hypot(x, z) > radioBorde(Math.atan2(z, x)) - 0.8) continue;
      if (l.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 1.02 * 1.02)) continue;
      l.push([x, z]);
    }
    l.sort((a, b) => Math.hypot(a[0], a[1] - 2.6) - Math.hypot(b[0], b[1] - 2.6));
    return l;
  })();
  function hash(n) { if (typeof n !== 'number') n = [...String(n)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100003; const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function coloca(o, i, id) {
    const [x, z] = sitios[i % sitios.length], piso = Math.floor(i / sitios.length);
    const jx = (hash(id + 1) - 0.5) * 0.12, jz = (hash(id + 7) - 0.5) * 0.12;
    o.position.set(x + jx, altura(x + jx, z + jz) + piso * 1.0, z + jz);
    o.rotation.y = (hash(id + 3) - 0.5) * 0.5;
    o.userData.base = o.position.y;
  }
  function marcaAbierto(o, abierto) {
    o.userData.abierto = abierto;
    o.userData.abrir?.(abierto);
  }
  const esCarta = g => g.tipo === 'carta';
  function ponCartas(n) { buzon.userData.regalo.n = n; buzon.userData.cartas(n); }
  function setRegalos(lista, abiertos = new Set()) {
    for (const o of porId.values()) grupoRegalos.remove(o);
    porId.clear();
    lista.filter(g => !esCarta(g)).forEach((g, i) => {
      const o = nuevoRegalo(g); o.userData.regalo = g; coloca(o, i, g.id); marcaAbierto(o, abiertos.has(g.id));
      grupoRegalos.add(o); porId.set(g.id, o);
    });
    ponCartas(lista.filter(esCarta).length);
  }
  function soltarRegalo(g) {
    if (esCarta(g)) {   // el sobre vuela hasta la ranura del buzón
      const s = nuevoSobre(g); scene.add(s);
      const desde = camera.localToWorld(V3(0.4, -1.2, -5)), hasta = bocaBuzon();
      animando.push({ o: s, t0: tAhora, tipo: 'vuela', desde, hasta, n: buzon.userData.regalo.n + 1 });
      return s;
    }
    const o = nuevoRegalo(g); o.userData.regalo = g; coloca(o, grupoRegalos.children.length, g.id);
    grupoRegalos.add(o); porId.set(g.id, o);
    animando.push({ o, t0: tAhora, y: o.position.y, tipo: 'cae' });
    return o;
  }
  // los regalos de los Reyes, junto al pesebre
  const reyesObjs = {}, humo = [];
  const humoTex = brilloTex(255, 255, 255);
  function setReyes(visibles, abiertos = new Set(), anim = new Set()) {
    const sitiosR = { melchor: [-1.05, 1.1, 0.12], gaspar: [0.05, 1.35, 0], baltasar: [1.08, 1.1, -0.12] };
    const fab = { melchor: regaloOro, gaspar: regaloIncienso, baltasar: regaloMirra };
    let orden = 0;
    for (const id of ['melchor', 'gaspar', 'baltasar']) {
      const ya = reyesObjs[id];
      if (!visibles.has(id)) { if (ya) { port.remove(ya); delete reyesObjs[id]; } continue; }
      if (!ya) {
        const o = fab[id](); const [x, z, r] = sitiosR[id];
        o.position.set(x, 0.02, z); o.rotation.y = r; o.scale.setScalar(1.35);
        o.userData.regalo = { id, rey: true }; o.userData.escala = 1.35; o.userData.base = 0.02;
        port.add(o); reyesObjs[id] = o;
        if (anim.has(id)) { animando.push({ o, t0: tAhora + 0.4 + orden++ * 0.45, y: 0.02, tipo: 'aparece' }); o.scale.setScalar(0.001); }
      }
      reyesObjs[id].userData.abierto = abiertos.has(id);
    }
  }

  // destellos dorados
  const chispas = [], chispaTex = brilloTex(255, 214, 140);
  function destellos(pos, n = 22, { colores = ['#ffffff', '#f4d08a', '#f4d08a'], suave = false } = {}) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: chispaTex, transparent: true, depthWrite: false, color: colores[i % colores.length] }));
      s.position.copy(pos);
      const v = suave ? V3((Math.random() - 0.5) * 0.7, 0.35 + Math.random() * 0.5, (Math.random() - 0.5) * 0.7)
        : V3((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 1.8);
      s.scale.setScalar(suave ? 0.1 + Math.random() * 0.1 : 0.14 + Math.random() * 0.14);
      scene.add(s); chispas.push({ s, v, vida: (suave ? 1.3 : 0.9) + Math.random() * 0.6, g: suave ? 0.15 : 2.6 });
    }
  }
  const haciaCamara = (p, d) => p.clone().add(camera.position.clone().sub(p).normalize().multiplyScalar(d));
  // un resplandor cálido que se abre y se apaga (María, José y el Niño)
  const halos = [], haloTex = brilloTex(255, 222, 160);
  function resplandor(pos, escala = 2.2) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, opacity: 0 }));
    s.position.copy(pos); s.scale.setScalar(0.4); scene.add(s); halos.push({ s, t: 0, escala });
  }
  const mundoPos = o => o.getWorldPosition(V3(0, 0, 0));
  function celebrar(id) {
    if (id === 'buzon') { empuja(buzon, 1); destellos(bocaBuzon(), 22); return; }
    const o = porId.get(id) || reyesObjs[id]; if (!o) return;
    destellos(mundoPos(o).add(V3(0, 0.5, 0)), 28);
    animando.push({ o, t0: tAhora, y: o.userData.base ?? o.position.y, tipo: 'salta' });
  }
  function abrir(id) { const o = porId.get(id); celebrar(id); if (o) marcaAbierto(o, true); }

  // ---------- tocar ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let alTocar = () => {}, alPasar = () => {}, alFigura = () => {}, sobre = null, abajo = null, quieto = 0;
  /** la figura de papel (recortable) que hay bajo el dedo, si la hay */
  function figuraEn(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const caras = [];
    for (const o of papeles) {
      if (/^portal-/.test(o.userData.n)) continue;
      let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
      if (vis) o.traverse(m => { if (m.userData.cara) caras.push(m); });
    }
    for (const h of ray.intersectObjects(caras, false)) {
      const uv = h.uv, m = h.object.material.map;
      if (uv && m?.image && !opaco(m, uv)) continue;      // por el hueco del recorte se pasa
      let o = h.object; while (o && !papeles.includes(o)) o = o.parent;
      if (o) return o;
    }
    return null;
  }
  // mira si el punto del dibujo es papel o aire (para no empujar tocando el hueco)
  const lectores = new Map();
  function opaco(map, uv) {
    let l = lectores.get(map);
    if (!l) {
      const im = map.image, c = document.createElement('canvas'), k = Math.min(1, 256 / Math.max(im.width, im.height));
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
      l = { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; lectores.set(map, l);
    }
    const px = Math.min(l.w - 1, Math.max(0, Math.floor(uv.x * l.w))), py = Math.min(l.h - 1, Math.max(0, Math.floor((1 - uv.y) * l.h)));
    return l.d[(py * l.w + px) * 4 + 3] > 120;
  }
  /** un empujoncito: la cartulina se va hacia atrás y vuelve, bamboleándose */
  function empuja(o, fuerza = 1) {
    const u = o.userData; u.empuje = { t0: tAhora, f: fuerza * (0.9 + Math.random() * 0.2), lado: Math.random() < 0.5 ? -1 : 1 };
    if (/^oveja/.test(u.n) && u.paseo) u.brinco = tAhora;
    const en = f => haciaCamara(mundoPos(o).add(V3(0, (u.alto || 1) * f, 0)), 0.35);      // delante de la cartulina
    if (u.n === 'estrella') destellos(mundoPos(o).add(V3(0, 0.6, 0)), 30);
    else if (u.n === 'maria' || u.n === 'jose' || u.n === 'nino') {
      resplandor(en(u.n === 'nino' ? 0.4 : 0.55), u.n === 'nino' ? 1.7 : 2.2);
      destellos(en(0.75), 9, { colores: ['#ffe9bd', '#ffffff'], suave: true });
    }
    else if (u.n === 'melchor' || u.n === 'gaspar' || u.n === 'baltasar') destellos(en(0.6), 22, { colores: ['#ffffff', '#fffaf0', '#fff3dc'] });
    else if (u.n === 'pastorcilla') destellos(en(0.5), 12, { colores: ['#f4d08a', '#ffffff'], suave: true });
    else destellos(en(0.9), 6);
  }
  function objetoEn(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects([...grupoRegalos.children, ...Object.values(reyesObjs), buzon], true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.regalo) o = o.parent;
    return o;
  }
  const para = () => { quieto = 0; controls.autoRotate = false; };
  const dedos = new Map(); let pellizco = null;
  const medirDedos = () => {
    const [a, b] = [...dedos.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  canvas.addEventListener('pointerdown', e => {
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    abajo = dedos.size === 1 ? { x: e.clientX, y: e.clientY } : null;   // con dos dedos no es un toque
    if (dedos.size === 2) pellizco = medirDedos();
    para();
  });
  const sueltaDedo = e => { dedos.delete(e.pointerId); if (dedos.size < 2) pellizco = null; };
  canvas.addEventListener('pointercancel', e => { sueltaDedo(e); abajo = null; });
  canvas.addEventListener('pointerup', e => {
    sueltaDedo(e);
    if (!abajo) return;
    const mov = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y); abajo = null;
    if (mov > 8) return;
    const o = objetoEn(e);
    if (o) { if (o === buzon) empuja(buzon, 0.7); alTocar(o.userData.regalo, e); return; }
    const f = figuraEn(e);
    if (f) { empuja(f); alFigura(f.userData.n, e); } else alTocar(null, e);
  });
  canvas.addEventListener('pointermove', e => {
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pellizco && dedos.size === 2) {
      const m = medirDedos();
      if (m.d > 0 && pellizco.d > 0) zoomA(zoom.z + Math.log(m.d / pellizco.d) * 1.35, m.x, m.y);
      pellizco = m;
    }
    if (e.pointerType !== 'mouse') return;
    const o = objetoEn(e);
    if (o !== sobre) { sobre = o; canvas.style.cursor = o ? 'pointer' : 'grab'; }
    alPasar(o ? o.userData.regalo : null, e);
  });
  canvas.addEventListener('pointerleave', () => { sobre = null; alPasar(null); });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    zoomA(zoom.z - px * (e.ctrlKey ? 0.01 : 0.0016), e.clientX, e.clientY);   // ctrl+rueda = pellizco en el trackpad
  }, { passive: false });

  // ---------- zoom ----------
  // Al acercarte, lo que tienes bajo el dedo (o el ratón) se queda ahí y crece; al alejarte, la cámara vuelve
  // poco a poco al encuadre de siempre. Sin inercia: la cámara va suave hacia donde toca y se para.
  const Z_MIN = -0.12, Z_MAX = 1;
  const zoom = { z: 0, base: V3(0, BLANCO_Y, 0), dist: 10, tg: V3(0, BLANCO_Y, 0), d: 10 };   // tg y d: adónde va la cámara
  const distZ = z => zoom.dist * Math.exp(-0.75 * z);
  function zoomA(zNuevo, cx, cy) {
    zNuevo = Math.min(Z_MAX, Math.max(Z_MIN, zNuevo));
    const z0 = zoom.z;
    if (Math.abs(zNuevo - z0) < 1e-4) return;
    const dir = camera.position.clone().sub(controls.target).normalize();
    const d0 = zoom.d, d1 = distZ(zNuevo);
    if (zNuevo > z0 && zNuevo > 0 && cx != null) {
      // acercarse: todo se escala alrededor del punto que hay bajo el dedo, así que ese punto no se mueve
      const c = camera.clone(); c.position.copy(zoom.tg).addScaledVector(dir, d0); c.lookAt(zoom.tg); c.updateMatrixWorld();
      const r = canvas.getBoundingClientRect();
      ptr.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, c);
      const q = V3(0, 0, 0);
      if (ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(dir, zoom.tg), q)) zoom.tg.sub(q).multiplyScalar(d1 / d0).add(q);
    } else if (zNuevo < z0) {
      // alejarse: el centro vuelve hacia el de siempre, y llega justo cuando se ve todo otra vez
      const f = z0 > 0 ? Math.max(0, zNuevo) / z0 : 0;
      zoom.tg.sub(zoom.base).multiplyScalar(f).add(zoom.base);
    }
    const off = zoom.tg.clone().sub(zoom.base), h = Math.hypot(off.x, off.z);   // que no se salga de la isla
    if (h > 4.2) { off.x *= 4.2 / h; off.z *= 4.2 / h; }
    off.y = Math.min(1.2, Math.max(0.6 - zoom.base.y, off.y));
    zoom.tg.copy(zoom.base).add(off);
    zoom.z = zNuevo; zoom.d = d1;
    document.documentElement.classList.toggle('con-zoom', zNuevo > 0.2);   // el título se aparta mientras miras de cerca
    para();
  }

  // ---------- encuadre ----------
  let transicion = null, tAhora = 0;
  const POL = 1.25;
  function distanciaIdeal() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, a = w / h;
    camera.fov = a < 0.8 ? 38 : 30;
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * a;
    return Math.max((a < 0.8 ? 7.0 : 9.4) / th, 8.9 / tv);
  }
  // dónde cae (en píxeles desde arriba) la punta de la estrella con la cámara a distancia d mirando a altura by
  let techo = null;
  function puntaEstrella(d, by, az) {
    const c = camera.clone();
    c.position.set(Math.sin(az) * Math.sin(POL) * d, by + Math.cos(POL) * d, Math.cos(az) * Math.sin(POL) * d);
    c.lookAt(0, by, 0); c.updateMatrixWorld();
    mundo.updateMatrixWorld();
    const p = est.localToWorld(V3(0, 0.85, 0)).project(c);
    return (1 - p.y) / 2 * (canvas.clientHeight || innerHeight);
  }
  function encuadre() {
    let d = distanciaIdeal();
    camera.updateProjectionMatrix();
    const az = controls.getAzimuthalAngle();
    let by = blancoY();
    // si el título es alto para esta pantalla, la escena se aleja y baja un poco para que la estrella no lo pise
    const limite = techo ? techo() : 0;
    for (let i = 0; i < 10 && limite > 0 && puntaEstrella(d, by, az) < limite + 8; i++) { d *= 1.03; by += 0.1; }
    controls.minDistance = d * 0.4; controls.maxDistance = d * 1.4;
    zoom.base.set(0, by, 0); zoom.dist = d; zoom.z = 0; zoom.tg.copy(zoom.base); zoom.d = d;
    document.documentElement.classList.remove('con-zoom');
    const ps = V3(Math.sin(az) * Math.sin(POL) * d, by + Math.cos(POL) * d, Math.cos(az) * Math.sin(POL) * d);
    transicion = { t0: tAhora, d: 1.2, ps0: camera.position.clone(), ps, tg0: controls.target.clone() };
  }
  function tamano() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; distanciaIdeal(); camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => { tamano(); encuadre(); });
  tamano();
  function blancoY() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; return w / h < 0.8 ? BLANCO_MOVIL : BLANCO_Y; }
  { const d = distanciaIdeal(), by = blancoY(); controls.target.set(0, by, 0); camera.position.set(0, by + Math.cos(POL) * d, Math.sin(POL) * d); controls.minDistance = d * 0.4; controls.maxDistance = d * 1.4;
    zoom.base.set(0, by, 0); zoom.dist = d; zoom.tg.copy(zoom.base); zoom.d = d; }

  // ---------- bucle ----------
  const reloj = new THREE.Timer();
  function bucle() {
    reloj.update();
    const dt = Math.min(0.05, reloj.getDelta()), t = reloj.getElapsed(); tAhora = t;
    quieto += dt;
    if (!reduceMov && quieto > 6 && !transicion && zoom.z < 0.05) controls.autoRotate = true;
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
        const br = o.userData.brinco != null ? t - o.userData.brinco : 9, salto = br < 0.55 ? Math.sin(br / 0.55 * Math.PI) * 0.4 : 0;
        o.position.set(x, altura(x, z), z); o.userData.carta.position.y = Math.abs(Math.sin(paso)) * 0.05 + salto;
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
    for (const o of [...papeles, ...grupoRegalos.children, ...Object.values(reyesObjs), buzon]) {
      const u = o.userData; if (!u.carta) continue;
      if (u.tan) { const d = u.tan.dot(der); if (Math.abs(d) > 0.18) u.lado = Math.sign(d) * u.mira; }
      u.carta.rotation.y = az * u.gira;
      u.carta.scale.x += (u.lado - u.carta.scale.x) * Math.min(1, dt * 7);
      if (u.empuje) {   // la cartulina cae un poco hacia atrás, rebota y se queda quieta
        const k = t - u.empuje.t0, a = Math.exp(-3.2 * k);
        u.carta.rotation.order = 'YXZ';
        u.carta.rotation.x = -0.42 * u.empuje.f * a * Math.sin(k * 11 + 0.35) / Math.sin(0.35 + Math.PI / 2);
        if (k > 2.2) { u.carta.rotation.x = 0; u.empuje = null; }
      }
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
    for (let i = halos.length - 1; i >= 0; i--) {
      const h = halos[i]; h.t += dt; const x = Math.min(1, h.t / 1.4);
      h.s.scale.setScalar(0.4 + (h.escala - 0.4) * (1 - Math.pow(1 - x, 3)));
      h.s.material.opacity = Math.sin(x * Math.PI) * 0.55;
      if (x >= 1) { scene.remove(h.s); h.s.material.dispose(); halos.splice(i, 1); }
    }
    for (let i = chispas.length - 1; i >= 0; i--) {
      const c = chispas[i]; c.vida -= dt; c.v.y -= dt * (c.g ?? 2.6); c.s.position.addScaledVector(c.v, dt);
      c.s.material.opacity = Math.max(0, Math.min(1, c.vida * 1.4));
      if (c.vida <= 0) { scene.remove(c.s); c.s.material.dispose(); chispas.splice(i, 1); }
    }
    for (let i = animando.length - 1; i >= 0; i--) {
      const a = animando[i], k = t - a.t0;
      if (k < 0) continue;
      if (a.tipo === 'cae') {
        const x = Math.min(1, k / 1.0), e = 1 - Math.pow(1 - x, 3);
        a.o.position.y = a.y + (1 - e) * 5;
        a.r0 ??= a.o.rotation.y; a.o.rotation.y = a.r0 - (1 - e) * Math.PI * 2;
        if (x >= 1) { a.o.position.y = a.y; destellos(mundoPos(a.o).add(V3(0, 0.3, 0)), 16); animando.splice(i, 1); }
      } else if (a.tipo === 'aparece') {
        const x = Math.min(1, k / 1.3), e = 1 - Math.pow(1 - x, 3), es = a.o.userData.escala || 1;
        a.o.scale.setScalar(Math.max(0.001, es * e * (1 + Math.sin(x * Math.PI) * 0.12)));
        if (!a.chispa) { a.chispa = true; destellos(mundoPos(a.o).add(V3(0, 0.4, 0)), 26); }
        if (x >= 1) { a.o.scale.setScalar(es); animando.splice(i, 1); }
      } else if (a.tipo === 'vuela') {
        const x = Math.min(1, k / 1.25), e = x * x * (3 - 2 * x);
        a.o.position.lerpVectors(a.desde, a.hasta, e); a.o.position.y += Math.sin(x * Math.PI) * 1.4;
        a.o.rotation.y = (1 - e) * Math.PI * 3; a.o.scale.setScalar(1 - 0.55 * e);
        if (x >= 1) {
          scene.remove(a.o); animando.splice(i, 1);
          ponCartas(a.n); empuja(buzon, 0.8); destellos(a.hasta.clone(), 18);
        }
        continue;
      } else if (a.tipo === 'salta') {
        const x = Math.min(1, k / 0.6);
        a.r0 ??= a.o.rotation.y;
        a.o.position.y = a.y + Math.sin(x * Math.PI) * 0.45; a.o.rotation.y = a.r0 + (1 - Math.pow(1 - x, 3)) * Math.PI * 2;
        if (x >= 1) { a.o.position.y = a.y; a.o.rotation.y = a.r0; animando.splice(i, 1); }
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
      controls.target.lerpVectors(transicion.tg0, zoom.base, e);
      if (x >= 1) transicion = null;
    } else {
      const a = reduceMov ? 1 : 1 - Math.exp(-dt * 11);
      const rel = camera.position.clone().sub(controls.target), dAct = rel.length();
      controls.target.lerp(zoom.tg, a);
      camera.position.copy(controls.target).addScaledVector(rel.divideScalar(dAct), dAct + (zoom.d - dAct) * a);
    }
    controls.update();
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(bucle);

  return {
    encuadre, setViaje, setRegalos, soltarRegalo, setReyes, abrir, celebrar,
    alTocar(f) { alTocar = f; }, alPasar(f) { alPasar = f; }, alFigura(f) { alFigura = f; }, techo(f) { techo = f; },
    /** (para pruebas) dónde se ve en pantalla una figura por su nombre, o el buzón */
    _donde(n) {
      const o = n === 'buzon' ? buzon : (n.startsWith('regalo-') ? reyesObjs[n.slice(7)] : papeles.find(p => p.userData.n === n) || porId.get(n)); if (!o) return null;
      const alto = (o.userData.alto || 1) * 0.45, v = o.localToWorld(V3(0, alto / (o.scale.y || 1), 0)).project(camera), r = canvas.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    /** luz según la hora: { dia, tarde, noche } (suman 1). De noche, más azul y el portal brilla más */
    setMomento({ dia, tarde, noche }) {
      const mix = (a, b, c) => new THREE.Color(a).multiplyScalar(dia).add(new THREE.Color(b).multiplyScalar(tarde)).add(new THREE.Color(c).multiplyScalar(noche));
      cielo.color.copy(mix('#f2f6ff', '#ffe3d2', '#c9d0ff'));
      frente.color.copy(mix('#fffaf0', '#ffe6cc', '#e6e6ff'));
      sol.color.copy(mix('#fff6e6', '#ffd9b0', '#f0eaff'));
      renderer.toneMappingExposure = 1.04 * dia + 1.0 * tarde + 0.94 * noche;
      if (port.userData.luz) port.userData.luz.intensity = 2.2 + 1.6 * noche + 0.8 * tarde;
    },
    pausa(si) { renderer.setAnimationLoop(si ? null : bucle); }
  };
}
