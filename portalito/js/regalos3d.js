// Portalito · los regalos en 3D (los de la gente y los de los Reyes)
import * as THREE from '../vendor/three.js';

export const FORMAS = {
  cubo:     { nombre: 'Caja',      icono: '🎁' },
  alargado: { nombre: 'Alargado',  icono: '📏' },
  achatado: { nombre: 'Achatado',  icono: '📦' },
  pelota:   { nombre: 'Pelota',    icono: '⚽' },
  disco:    { nombre: 'Disco',     icono: '💿' },
  cono:     { nombre: 'Cucurucho', icono: '🍦' }
};
export const COLORES = ['#e85d75', '#f29e4c', '#f6d55c', '#7bc67e', '#4fb3bf', '#5b8def', '#9b7be0', '#f4a6c6', '#fdf6ec', '#3d4a7a'];
export const LAZOS = ['#ffd166', '#ffffff', '#e63946', '#2a9d8f', '#c77dff', '#1d3557'];
export const ESTAMPADOS = { liso: 'Liso', lunares: 'Lunares', rayas: 'Rayas', estrellas: 'Estrellas' };

const texCache = new Map();
function claro(hex) { const c = new THREE.Color(hex); const l = (c.r * 0.3 + c.g * 0.59 + c.b * 0.11); return l > 0.72; }
function texturaPapel(color, estampado) {
  const k = color + estampado;
  if (texCache.has(k)) return texCache.get(k);
  if (estampado === 'liso') { texCache.set(k, null); return null; }
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  x.fillStyle = claro(color) ? 'rgba(120,80,60,.28)' : 'rgba(255,255,255,.55)';
  if (estampado === 'lunares') {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      x.beginPath(); x.arc(32 + i * 64 + (j % 2) * 32, 32 + j * 64, 11, 0, 7); x.fill();
    }
  } else if (estampado === 'rayas') {
    x.save(); x.translate(128, 128); x.rotate(Math.PI / 4);
    for (let i = -8; i < 8; i++) x.fillRect(i * 46, -260, 18, 520);
    x.restore();
  } else if (estampado === 'estrellas') {
    const estrella = (cx, cy, r) => {
      x.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.closePath(); x.fill();
    };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) estrella(43 + i * 85 + (j % 2) * 30, 43 + j * 85, 16);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  texCache.set(k, t);
  return t;
}

function lazo(colorLazo, y) {
  // Lazo de dos lazadas con nudo
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: colorLazo, roughness: 0.35, metalness: 0.05 });
  const geo = new THREE.TorusGeometry(0.1, 0.035, 10, 20);
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(geo, m);
    l.scale.set(1, 0.75, 1.6);
    l.position.set(s * 0.09, 0.06, 0);
    l.rotation.set(0, Math.PI / 2, s * 0.6);
    l.castShadow = true;
    g.add(l);
  }
  const n = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), m);
  n.position.y = 0.03; g.add(n);
  g.position.y = y;
  return g;
}

function cinta(w, h, d, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = true; return b; }

/** Crea un regalo envuelto. Devuelve un grupo con userData.alto, userData.cintas (para quitarlas al abrir) */
export function nuevoRegalo({ forma = 'cubo', color = '#e85d75', lazo: colorLazo = '#ffd166', estampado = 'liso' } = {}) {
  const g = new THREE.Group();
  const cintas = new THREE.Group();
  const map = texturaPapel(color, estampado);
  const papel = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : color, map, roughness: 0.6 });
  const mc = new THREE.MeshStandardMaterial({ color: colorLazo, roughness: 0.35, metalness: 0.05 });
  let cuerpo, alto;
  const caja = (w, h, d) => {
    cuerpo = new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.12), papel);
    cuerpo.position.y = h / 2; alto = h;
    const a = cinta(w + 0.02, h + 0.02, 0.1, mc); a.position.y = h / 2;
    const b = cinta(0.1, h + 0.02, d + 0.02, mc); b.position.y = h / 2;
    cintas.add(a, b, lazo(colorLazo, h));
  };
  switch (forma) {
    case 'alargado': caja(0.42, 0.95, 0.42); break;
    case 'achatado': caja(0.9, 0.3, 0.72); break;
    case 'pelota': {
      const r = 0.36;
      cuerpo = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), papel);
      cuerpo.position.y = r; alto = r * 2;
      const tg = new THREE.TorusGeometry(r + 0.005, 0.035, 10, 48);
      const t1 = new THREE.Mesh(tg, mc); t1.position.y = r;
      const t2 = new THREE.Mesh(tg, mc); t2.position.y = r; t2.rotation.y = Math.PI / 2;
      cintas.add(t1, t2, lazo(colorLazo, r * 2 - 0.01));
      break;
    }
    case 'disco': {
      const r = 0.46, h = 0.22;
      cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), papel);
      cuerpo.position.y = h / 2; alto = h;
      const a = cinta(2 * r + 0.02, h + 0.02, 0.1, mc); a.position.y = h / 2;
      const b = cinta(0.1, h + 0.02, 2 * r + 0.02, mc); b.position.y = h / 2;
      cintas.add(a, b, lazo(colorLazo, h));
      break;
    }
    case 'cono': {
      const r = 0.34, h = 0.85;
      cuerpo = new THREE.Mesh(new THREE.ConeGeometry(r, h, 32), papel);
      cuerpo.position.y = h / 2; alto = h;
      for (const f of [0.22, 0.5]) {
        const rr = r * (1 - f) + 0.01;
        const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 8, 40), mc);
        t.rotation.x = Math.PI / 2; t.position.y = h * f; cintas.add(t);
      }
      const bola = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 12), mc);
      bola.position.y = h + 0.02; cintas.add(bola);
      break;
    }
    default: caja(0.6, 0.6, 0.6);
  }
  cuerpo.castShadow = true; cuerpo.receiveShadow = true;
  g.add(cuerpo, cintas);
  g.userData = { alto, cintas, cuerpo };
  return g;
}

// ---------- Los regalos de los Reyes ----------
const oroM = () => new THREE.MeshStandardMaterial({ color: '#f5c542', metalness: 0.85, roughness: 0.25, emissive: '#5a3a00', emissiveIntensity: 0.35 });

export function regaloOro() {
  // Cofre de madera con monedas de oro
  const g = new THREE.Group();
  const madera = new THREE.MeshStandardMaterial({ color: '#9a5b34', roughness: 0.8 });
  const oro = oroM();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.36, 0.46), madera); base.position.y = 0.18; base.castShadow = true; g.add(base);
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.7, 24, 1, false, 0, Math.PI), madera);
  tapa.rotation.z = Math.PI / 2; tapa.position.set(0, 0.36, 0);
  const pivote = new THREE.Group(); pivote.position.set(0, 0, -0.23); tapa.position.z = 0.23; pivote.add(tapa);
  const pv = new THREE.Group(); pv.position.y = 0; pv.add(pivote);
  pivote.rotation.x = -0.65; // entreabierto: se ve el brillo
  g.add(pv);
  for (const x of [-0.3, 0.3]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.37, 0.48), oro); b.position.set(x, 0.18, 0); g.add(b);
  }
  const cerr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.03), oro); cerr.position.set(0, 0.3, 0.24); g.add(cerr);
  const mon = new THREE.CylinderGeometry(0.06, 0.06, 0.015, 16);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(mon, oro);
    m.position.set((Math.random() - 0.5) * 0.5, 0.37 + Math.random() * 0.05, (Math.random() - 0.5) * 0.3);
    m.rotation.set(Math.random(), Math.random(), Math.random()); g.add(m);
  }
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(mon, oro);
    m.position.set(0.25 + Math.random() * 0.35, 0.01, 0.25 + Math.random() * 0.25); g.add(m);
  }
  g.userData = { alto: 0.6, rey: 'melchor' };
  return g;
}

export function regaloIncienso() {
  // Incensario dorado con humo (el humo lo anima la escena)
  const g = new THREE.Group();
  const oro = oroM();
  const pts = [[0, 0], [0.16, 0], [0.12, 0.05], [0.1, 0.12], [0.24, 0.24], [0.27, 0.36], [0.2, 0.4], [0, 0.4]].map(p => new THREE.Vector2(p[0], p[1]));
  const cuenco = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), oro); cuenco.castShadow = true; g.add(cuenco);
  const tapa = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), oro); tapa.position.y = 0.4; g.add(tapa);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), oro); pom.position.y = 0.62; g.add(pom);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.3, emissive: '#400' }));
    j.position.set(Math.cos(a) * 0.255, 0.3, Math.sin(a) * 0.255); g.add(j);
  }
  g.userData = { alto: 0.65, rey: 'gaspar', humo: new THREE.Vector3(0, 0.68, 0) };
  return g;
}

export function regaloMirra() {
  // Ánfora de mirra con banda dorada y tapón
  const g = new THREE.Group();
  const barro = new THREE.MeshStandardMaterial({ color: '#7b3f73', roughness: 0.45, metalness: 0.1 });
  const oro = oroM();
  const pts = [[0, 0], [0.12, 0], [0.2, 0.08], [0.25, 0.25], [0.22, 0.45], [0.1, 0.58], [0.08, 0.68], [0.11, 0.72], [0, 0.72]].map(p => new THREE.Vector2(p[0], p[1]));
  const anf = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), barro); anf.castShadow = true; g.add(anf);
  const banda = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.02, 8, 36), oro); banda.rotation.x = Math.PI / 2; banda.position.y = 0.3; g.add(banda);
  const banda2 = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.015, 8, 24), oro); banda2.rotation.x = Math.PI / 2; banda2.position.y = 0.66; g.add(banda2);
  const tapon = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.08, 14), new THREE.MeshStandardMaterial({ color: '#c99a6b', roughness: 1 }));
  tapon.position.y = 0.76; g.add(tapon);
  for (const s of [-1, 1]) {
    const asa = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16, Math.PI), oro);
    asa.position.set(s * 0.17, 0.52, 0); asa.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(asa);
  }
  g.userData = { alto: 0.8, rey: 'baltasar' };
  return g;
}
