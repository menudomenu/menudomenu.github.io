// Portalito · la escena 3D: dunas de noche, la estrella, el portal, los Reyes en camino y los regalos
import * as THREE from '../vendor/three.js';
import { nuevoRegalo, regaloOro, regaloIncienso, regaloMirra } from './regalos3d.js';

const lerp = THREE.MathUtils.lerp;
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const reduceMov = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Altura de las dunas (llano alrededor del portal)
export function altura(x, z) {
  const r = Math.hypot(x, z * 1.15);
  const f = suave(10, 22, r);
  const h = Math.sin(x * 0.07 + Math.sin(z * 0.045) * 2.2) * 2.6
          + Math.sin(z * 0.1 + x * 0.035) * 1.8
          + Math.sin((x + z) * 0.19) * 0.45
          + Math.max(0, -z - 40) * 0.05;
  return (h + 1.2) * f;
}
function normal(x, z) {
  const e = 0.3;
  return new THREE.Vector3(altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)).normalize();
}

function canvasTex(w, h, dibuja) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibuja(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const brillo = () => canvasTex(128, 128, (x, w) => {
  const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,240,200,.6)'); g.addColorStop(1, 'rgba(255,220,160,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function malla(geo, m, sombra = true) { const x = new THREE.Mesh(geo, m); x.castShadow = sombra; x.receiveShadow = true; return x; }

// Carita kawaii: ojitos y coloretes
function cara(cabeza, r, dir = 1) {
  const negro = new THREE.MeshBasicMaterial({ color: '#2b1d1a' });
  const rosa = new THREE.MeshBasicMaterial({ color: '#f29a9a', transparent: true, opacity: 0.75 });
  const ojo = new THREE.SphereGeometry(r * 0.1, 8, 8);
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(ojo, negro); o.position.set(s * r * 0.33, r * 0.08, r * 0.92 * dir); o.scale.z = 0.5; cabeza.add(o);
    const c = new THREE.Mesh(new THREE.CircleGeometry(r * 0.13, 12), rosa);
    c.position.set(s * r * 0.55, -r * 0.18, r * 0.83 * dir); c.rotation.y = s * 0.55 * dir; if (dir < 0) c.rotation.y += Math.PI; cabeza.add(c);
  }
}

function persona({ capa, piel = '#f6cfa8', alto = 1.1, pelo = null, velo = null, barba = null, corona = null, baston = false }) {
  const g = new THREE.Group();
  const cuerpo = malla(new THREE.ConeGeometry(alto * 0.36, alto * 0.85, 20), mat(capa));
  cuerpo.position.y = alto * 0.42; g.add(cuerpo);
  const rc = alto * 0.2;
  const cab = malla(new THREE.SphereGeometry(rc, 24, 18), mat(piel, { roughness: 0.7 }));
  cab.position.y = alto * 0.86 + rc * 0.6; g.add(cab);
  cara(cab, rc);
  if (pelo) { const p = malla(new THREE.SphereGeometry(rc * 1.06, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(pelo)); p.rotation.x = -0.35; cab.add(p); }
  if (velo) {
    const v = malla(new THREE.SphereGeometry(rc * 1.15, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(velo));
    v.rotation.x = -0.5; v.position.z = -rc * 0.05; cab.add(v);
  }
  if (barba) { const b = malla(new THREE.SphereGeometry(rc * 0.62, 16, 12), mat(barba)); b.position.set(0, -rc * 0.6, rc * 0.5); b.scale.set(1.15, 1, 0.7); cab.add(b); }
  if (corona) {
    const oro = mat('#f5c542', { metalness: 0.8, roughness: 0.3, emissive: '#4a3000', emissiveIntensity: 0.4 });
    const c = malla(new THREE.CylinderGeometry(rc * 0.7, rc * 0.62, rc * 0.45, 12, 1, true), oro);
    c.position.y = rc * 0.95; cab.add(c);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, pico = malla(new THREE.ConeGeometry(rc * 0.12, rc * 0.3, 6), oro);
      pico.position.set(Math.cos(a) * rc * 0.66, rc * 1.3, Math.sin(a) * rc * 0.66); cab.add(pico);
    }
    const gema = new THREE.Mesh(new THREE.SphereGeometry(rc * 0.09, 8, 8), new THREE.MeshStandardMaterial({ color: corona, emissive: corona, emissiveIntensity: 0.6 }));
    gema.position.set(0, rc * 0.95, rc * 0.7); cab.add(gema);
  }
  if (baston) {
    const b = malla(new THREE.CylinderGeometry(0.03, 0.03, alto * 1.35, 8), mat('#7a4b2a'));
    b.position.set(alto * 0.32, alto * 0.62, alto * 0.12); b.rotation.z = -0.08; g.add(b);
  }
  g.userData.cabeza = cab;
  return g;
}

function oveja() {
  const g = new THREE.Group();
  const lana = mat('#fbf6ee', { roughness: 1 });
  for (const [x, y, z, r] of [[0, 0.32, 0, 0.26], [0.18, 0.36, 0.05, 0.2], [-0.18, 0.35, 0.04, 0.2], [0, 0.44, 0.1, 0.2], [0.05, 0.35, -0.18, 0.2], [-0.05, 0.34, 0.2, 0.19]]) {
    const b = malla(new THREE.SphereGeometry(r, 14, 12), lana); b.position.set(x, y, z); g.add(b);
  }
  const cab = malla(new THREE.SphereGeometry(0.13, 16, 12), mat('#4a3a35')); cab.position.set(0, 0.42, 0.33); cab.scale.set(0.95, 1, 1.15); g.add(cab);
  cara(cab, 0.13);
  for (const s of [-1, 1]) {
    const o = malla(new THREE.SphereGeometry(0.05, 8, 6), mat('#4a3a35')); o.scale.set(1.6, 0.6, 0.8); o.position.set(s * 0.14, 0.05, -0.02); cab.add(o);
  }
  for (const [x, z] of [[-0.12, 0.12], [0.12, 0.12], [-0.12, -0.12], [0.12, -0.12]]) {
    const p = malla(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 6), mat('#4a3a35')); p.position.set(x, 0.09, z); g.add(p);
  }
  return g;
}

function palmera(alto = 5, curva = 0.6) {
  const g = new THREE.Group();
  const tronco = mat('#a0703f', { flatShading: true });
  const n = 9; let x = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const s = malla(new THREE.CylinderGeometry(0.17 - i * 0.008, 0.22 - i * 0.008, alto / n * 1.05, 7), tronco);
    const t = i / n; x = curva * t * t * 1.6; y = (i + 0.5) * alto / n;
    s.position.set(x, y, 0); s.rotation.z = -curva * t * 0.5; g.add(s);
  }
  const copa = new THREE.Group(); copa.position.set(x, alto, 0); g.add(copa);
  const hoja = mat('#4f9a62', { flatShading: true, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const hj = malla(new THREE.SphereGeometry(0.5, 8, 5), hoja);
    hj.scale.set(2.4, 0.12, 0.55);
    const p = new THREE.Group(); p.rotation.y = a; hj.position.x = 1.0; hj.rotation.z = -0.45; p.add(hj); copa.add(p);
  }
  for (let i = 0; i < 4; i++) {
    const c = malla(new THREE.SphereGeometry(0.13, 10, 8), mat('#6b4423'));
    c.position.set(Math.cos(i * 1.6) * 0.18, -0.15, Math.sin(i * 1.6) * 0.18); copa.add(c);
  }
  g.userData.copa = copa;
  return g;
}

function camello(rey) {
  const g = new THREE.Group();
  const pelo = mat('#d29a5e', { roughness: 0.95 });
  const cuerpo = malla(new THREE.SphereGeometry(0.75, 20, 14), pelo); cuerpo.scale.set(1.45, 0.75, 0.8); cuerpo.position.y = 1.75; g.add(cuerpo);
  const joroba = malla(new THREE.SphereGeometry(0.48, 16, 12), pelo); joroba.position.set(-0.15, 2.25, 0); joroba.scale.set(1.2, 0.9, 0.9); g.add(joroba);
  const cuello = malla(new THREE.CylinderGeometry(0.18, 0.26, 1.2, 10), pelo); cuello.position.set(1.15, 2.25, 0); cuello.rotation.z = -0.55; g.add(cuello);
  const cab = malla(new THREE.SphereGeometry(0.3, 16, 12), pelo); cab.scale.set(1.5, 0.85, 0.85); cab.position.set(1.62, 2.8, 0); g.add(cab);
  const ojoM = new THREE.MeshBasicMaterial({ color: '#2b1d1a' });
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), ojoM); o.position.set(1.62, 2.9, s * 0.24); g.add(o);
    const orj = malla(new THREE.SphereGeometry(0.07, 8, 6), pelo); orj.scale.set(0.6, 1.4, 0.6); orj.position.set(1.4, 3.05, s * 0.16); g.add(orj);
  }
  // manta de colores
  const manta = malla(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 18, 1, true, 0, Math.PI), mat(rey.capa, { side: THREE.DoubleSide }));
  manta.rotation.x = Math.PI / 2; manta.rotation.z = Math.PI / 2; manta.rotation.y = 0; manta.position.set(0.35, 2.05, 0); manta.scale.set(1, 1, 0.75);
  g.add(manta);
  const patas = [];
  for (const [x, z] of [[0.65, 0.3], [0.65, -0.3], [-0.6, 0.3], [-0.6, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(x, 1.5, z);
    const p = malla(new THREE.CylinderGeometry(0.09, 0.07, 1.5, 8), pelo); p.position.y = -0.75; piv.add(p);
    g.add(piv); patas.push(piv);
  }
  // el Rey montado
  const r = persona({ capa: rey.capa, piel: rey.piel, alto: 1.0, barba: rey.barba, pelo: rey.pelo, corona: rey.gema });
  r.position.set(0.35, 2.2, 0); r.rotation.y = Math.PI / 2; g.add(r);
  g.userData = { patas, rey: r };
  g.scale.setScalar(0.9);
  return g;
}

const REYES = [
  { id: 'melchor', capa: '#c0392b', piel: '#f6d2b5', barba: '#f4f1ea', pelo: '#f4f1ea', gema: '#2e86de' },
  { id: 'gaspar', capa: '#2e8b57', piel: '#f3cba5', barba: '#b0753e', pelo: '#b0753e', gema: '#e74c3c' },
  { id: 'baltasar', capa: '#7d3c98', piel: '#6b4226', barba: '#241612', pelo: '#241612', gema: '#27ae60' }
];

function textoCartel(nombre) {
  return canvasTex(1024, 300, (x, w, h) => {
    // tablón de madera con letras
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b07a4a'); g.addColorStop(1, '#8b5a33');
    x.fillStyle = g;
    const r = 60; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, r); x.fill();
    x.strokeStyle = '#6e4325'; x.lineWidth = 10; x.stroke();
    x.strokeStyle = 'rgba(80,45,20,.25)'; x.lineWidth = 3;
    for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(40, i * h / 5); x.bezierCurveTo(w / 3, i * h / 5 + 8, 2 * w / 3, i * h / 5 - 8, w - 40, i * h / 5); x.stroke(); }
    let fs = 120; const t = nombre;
    x.font = `700 ${fs}px Fredoka, Nunito, system-ui, sans-serif`;
    while (x.measureText(t).width > w - 120 && fs > 40) { fs -= 4; x.font = `700 ${fs}px Fredoka, Nunito, system-ui, sans-serif`; }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(60,30,10,.45)'; x.fillText(t, w / 2 + 4, h / 2 + 8);
    x.fillStyle = '#fff4dc'; x.fillText(t, w / 2, h / 2 + 4);
  });
}

function portal() {
  const g = new THREE.Group();
  const madera = mat('#7a4e34'), maderaC = mat('#96643f'), paja = mat('#e4b768', { flatShading: true, roughness: 1 });
  // suelo de paja
  const suelo = malla(new THREE.CylinderGeometry(3.4, 3.6, 0.12, 24), mat('#d9ad62', { flatShading: true, roughness: 1 }), false);
  suelo.position.set(0, 0.03, -0.25); suelo.scale.z = 0.7; g.add(suelo);
  // postes
  for (const [x, z] of [[-2.4, 1.1], [2.4, 1.1], [-2.4, -1.6], [2.4, -1.6]]) {
    const p = malla(new THREE.CylinderGeometry(0.14, 0.17, 2.9, 8), madera); p.position.set(x, 1.45, z); g.add(p);
  }
  // vigas
  for (const z of [1.1, -1.6]) { const v = malla(new THREE.BoxGeometry(5.2, 0.22, 0.24), maderaC); v.position.set(0, 2.9, z); g.add(v); }
  // pared de tablones al fondo (con un hueco simpático)
  for (let i = 0; i < 11; i++) {
    const h = 2.6 - (i === 7 ? 0.9 : 0) - Math.abs(Math.sin(i * 7.1)) * 0.25;
    const t = malla(new THREE.BoxGeometry(0.42, h, 0.12), i % 2 ? madera : maderaC);
    t.position.set(-2.15 + i * 0.43, h / 2 + 0.05, -1.72); t.rotation.z = Math.sin(i * 3.3) * 0.02; g.add(t);
  }
  // paredes laterales a media altura
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const t = malla(new THREE.BoxGeometry(0.12, 0.3, 2.6), maderaC); t.position.set(s * 2.42, 0.4 + i * 0.45, -0.25); g.add(t);
    }
  }
  // tejado de paja a dos aguas
  for (const s of [-1, 1]) {
    const t = malla(new THREE.BoxGeometry(3.2, 0.32, 3.6), paja);
    t.position.set(s * 1.38, 3.55, -0.25); t.rotation.z = -s * 0.5; g.add(t);
  }
  const cumbre = malla(new THREE.CylinderGeometry(0.2, 0.2, 3.7, 8), paja); cumbre.rotation.x = Math.PI / 2; cumbre.position.set(0, 4.25, -0.25); g.add(cumbre);
  // farolillo
  const farol = new THREE.Group(); farol.position.set(1.4, 2.45, 0.9);
  const cuerda = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 4), mat('#3a2a20')); cuerda.position.y = 0.3; farol.add(cuerda);
  const vidrio = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), new THREE.MeshStandardMaterial({ color: '#ffd38a', emissive: '#ffb347', emissiveIntensity: 2.2 }));
  farol.add(vidrio);
  const techoF = malla(new THREE.ConeGeometry(0.2, 0.15, 4), mat('#3a2a20')); techoF.position.y = 0.21; techoF.rotation.y = Math.PI / 4; farol.add(techoF);
  const luz = new THREE.PointLight('#ffb15c', 9, 13, 1.6); luz.position.set(0, -0.1, 0.1); luz.castShadow = true;
  luz.shadow.mapSize.set(512, 512); luz.shadow.bias = -0.004; farol.add(luz);
  g.add(farol);
  // cartel "Portal de ..."
  const cartel = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.88), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8 }));
  cartel.position.set(0, 3.3, 1.38); cartel.rotation.x = -0.08; g.add(cartel);
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 4), mat('#3a2a20')); c.position.set(s * 1.2, 3.12 + 0.48, 1.3); g.add(c);
  }
  // pesebre
  const pes = new THREE.Group(); pes.position.set(0, 0.1, -0.35);
  const caja = malla(new THREE.BoxGeometry(1.1, 0.4, 0.6), maderaC); caja.position.y = 0.45; pes.add(caja);
  for (const s of [-1, 1]) for (const r of [-1, 1]) {
    const pt = malla(new THREE.BoxGeometry(0.08, 0.6, 0.08), madera); pt.position.set(s * 0.45, 0.22, r * 0.2); pt.rotation.x = r * 0.25; pes.add(pt);
  }
  const heno = malla(new THREE.SphereGeometry(0.55, 10, 6), paja); heno.scale.set(1, 0.3, 0.55); heno.position.y = 0.67; pes.add(heno);
  const bebe = new THREE.Group(); bebe.position.set(0, 0.78, 0);
  const manta = malla(new THREE.CapsuleGeometry(0.16, 0.36, 6, 14), mat('#fff6e8')); manta.rotation.z = Math.PI / 2; bebe.add(manta);
  const cb = malla(new THREE.SphereGeometry(0.16, 20, 14), mat('#f8d6b6', { roughness: 0.7 })); cb.position.set(0.32, 0.06, 0.02); cb.rotation.y = Math.PI / 2; bebe.add(cb);
  const cbx = new THREE.Group(); cbx.position.copy(cb.position); bebe.add(cbx);
  // la cara del bebé mira hacia arriba-delante
  cb.rotation.set(-0.9, 0, 0); cara(cb, 0.16);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 32), new THREE.MeshStandardMaterial({ color: '#ffe28a', emissive: '#ffd34d', emissiveIntensity: 1.6 }));
  halo.position.set(0.42, 0.12, -0.02); halo.rotation.y = Math.PI / 2; halo.rotation.x = 0.3; bebe.add(halo);
  pes.add(bebe);
  g.add(pes);
  const maria = persona({ capa: '#7fa7dc', velo: '#f3f0ff', alto: 1.05 });
  maria.position.set(-1.05, 0.1, -0.45); maria.rotation.y = 0.55; g.add(maria);
  const jose = persona({ capa: '#8a6d4a', pelo: '#5a3b24', barba: '#5a3b24', alto: 1.25, baston: true });
  jose.position.set(1.15, 0.1, -0.55); jose.rotation.y = -0.5; g.add(jose);
  // buey y mula, versión cute: dos cabecitas asomando
  const buey = new THREE.Group(); buey.position.set(-1.6, 0.85, -1.35);
  const bc = malla(new THREE.SphereGeometry(0.3, 18, 14), mat('#c9a27e')); bc.scale.set(1, 0.9, 1.1); buey.add(bc); cara(bc, 0.3);
  const hocico = malla(new THREE.SphereGeometry(0.17, 14, 10), mat('#f0d6c0')); hocico.position.set(0, -0.1, 0.25); hocico.scale.set(1.2, 0.8, 0.8); buey.add(hocico);
  for (const s of [-1, 1]) { const c = malla(new THREE.ConeGeometry(0.05, 0.25, 8), mat('#fff3df')); c.position.set(s * 0.26, 0.25, 0); c.rotation.z = -s * 0.7; buey.add(c); }
  g.add(buey);
  const mula = new THREE.Group(); mula.position.set(1.75, 0.8, -1.3);
  const mc = malla(new THREE.SphereGeometry(0.27, 18, 14), mat('#8e8a8f')); mc.scale.set(0.95, 1, 1.15); mula.add(mc); cara(mc, 0.27);
  for (const s of [-1, 1]) { const o = malla(new THREE.SphereGeometry(0.08, 8, 8), mat('#8e8a8f')); o.scale.set(0.6, 2.4, 0.6); o.position.set(s * 0.16, 0.38, -0.02); o.rotation.z = -s * 0.25; mula.add(o); }
  g.add(mula);
  g.userData = { cartel, luz, vidrio, bebe: halo };
  return g;
}

function cieloMat() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { arriba: { value: new THREE.Color('#0d0b2b') }, medio: { value: new THREE.Color('#2a2163') }, horizonte: { value: new THREE.Color('#c97a8a') }, abajo: { value: new THREE.Color('#f2b27c') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 arriba, medio, horizonte, abajo; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = mix(horizonte, medio, smoothstep(0.02, 0.28, h)); c = mix(c, arriba, smoothstep(0.28, 0.85, h)); c = mix(abajo, c, smoothstep(-0.05, 0.06, h));
      gl_FragColor = vec4(c,1.0);
      #include <colorspace_fragment>
      }`
  });
}

function estrellas(n = 1400) {
  const pos = new Float32Array(n * 3), tam = new Float32Array(n), fase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(1 - Math.random() * 0.95);
    const r = 380;
    pos[i * 3] = r * Math.sin(v) * Math.cos(u); pos[i * 3 + 1] = r * Math.cos(v) + 8; pos[i * 3 + 2] = r * Math.sin(v) * Math.sin(u);
    tam[i] = Math.random() < 0.06 ? 4 + Math.random() * 3 : 1.4 + Math.random() * 2;
    fase[i] = Math.random() * 10;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
  g.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, px: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: `attribute float tam; attribute float fase; uniform float t; uniform float px; varying float a;
      void main(){ a = 0.55 + 0.45*sin(t*1.3 + fase*3.0); vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = tam*px*(0.8+0.3*a); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float a; void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); float s = smoothstep(0.5,0.0,d); gl_FragColor = vec4(vec3(1.0,0.96,0.88), s*a); }`
  });
  return new THREE.Points(g, m);
}

function texEstrella() {
  return canvasTex(512, 512, (x, w) => {
    const c = w / 2;
    const g = x.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.08, 'rgba(255,248,220,.95)'); g.addColorStop(0.3, 'rgba(255,214,140,.25)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.globalCompositeOperation = 'lighter';
    const rayo = (ang, largo, ancho) => {
      x.save(); x.translate(c, c); x.rotate(ang);
      const lg = x.createLinearGradient(0, 0, 0, largo); lg.addColorStop(0, 'rgba(255,250,230,.95)'); lg.addColorStop(1, 'rgba(255,230,180,0)');
      x.fillStyle = lg; x.beginPath(); x.moveTo(-ancho, 0); x.lineTo(0, largo); x.lineTo(ancho, 0); x.closePath(); x.fill();
      x.restore();
    };
    rayo(0, c * 0.98, 16); rayo(Math.PI, c * 0.7, 16); rayo(Math.PI / 2, c * 0.72, 14); rayo(-Math.PI / 2, c * 0.72, 14);
    for (let i = 0; i < 4; i++) rayo(Math.PI / 4 + i * Math.PI / 2, c * 0.38, 8);
  });
}

function texHuella() {
  return canvasTex(64, 96, (x, w, h) => {
    x.fillStyle = 'rgba(255,255,255,1)';
    for (const s of [-1, 1]) {
      x.beginPath(); x.ellipse(w / 2 + s * 12, h / 2 - 8, 11, 22, s * 0.12, 0, Math.PI * 2); x.fill();
    }
    x.beginPath(); x.ellipse(w / 2, h / 2 + 22, 18, 13, 0, 0, Math.PI * 2); x.fill();
  });
}

/** Crea la escena. Devuelve un objeto con métodos para la app */
export function crearEscena(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#5e4a85', 45, 170);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  camera.position.set(0, 3.6, 13);

  const controls = new THREE.OrbitControls(camera, canvas);
  controls.target.set(0, 1.4, 0);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 5; controls.maxDistance = 26;
  controls.minPolarAngle = 0.9; controls.maxPolarAngle = 1.5;
  controls.minAzimuthAngle = -1.0; controls.maxAzimuthAngle = 1.0;
  controls.rotateSpeed = 0.55; controls.zoomSpeed = 0.7;

  scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), cieloMat()));
  const cielo = estrellas(); scene.add(cielo);

  // luces
  scene.add(new THREE.HemisphereLight('#8e96ff', '#d08a5a', 0.95));
  const luna = new THREE.DirectionalLight('#cdd6ff', 1.5);
  luna.position.set(-18, 26, 14); luna.castShadow = true;
  luna.shadow.mapSize.set(2048, 2048);
  Object.assign(luna.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 });
  luna.shadow.bias = -0.0008; luna.shadow.normalBias = 0.02;
  scene.add(luna);

  // dunas
  const seg = 170, tam = 340;
  const geo = new THREE.PlaneGeometry(tam, tam, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, colores = new Float32Array(p.count * 3);
  const cA = new THREE.Color('#e9b77c'), cB = new THREE.Color('#f7d4a0'), cC = new THREE.Color('#c98d5a'), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = altura(x, z);
    p.setY(i, y);
    tmp.copy(cA).lerp(cB, suave(0, 4, y)).lerp(cC, suave(0, -2.5, y) * 0.6);
    tmp.offsetHSL(0, 0, (Math.random() - 0.5) * 0.03);
    colores.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  const arena = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  arena.receiveShadow = true; scene.add(arena);

  // la estrella de Belén
  const estrella = new THREE.Group(); estrella.position.set(16, 22, -95); scene.add(estrella);
  const sEst = new THREE.Sprite(new THREE.SpriteMaterial({ map: texEstrella(), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
  sEst.scale.set(26, 26, 1); estrella.add(sEst);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.35, color: '#ffd9a0' }));
  halo.scale.set(70, 70, 1); estrella.add(halo);
  // estela suave de la estrella hacia el portal
  {
    const desde = estrella.position.clone(), hasta = new THREE.Vector3(0, 4.3, -0.3);
    const largo = desde.distanceTo(hasta);
    const cg = new THREE.CylinderGeometry(0.15, 3.8, largo, 24, 1, true);
    cg.translate(0, -largo / 2, 0);
    const cm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float a = (1.0-vU.y); a = pow(vU.y, 1.5)*0.05 + smoothstep(0.0,0.5,vU.y)*0.02; float e = 1.0 - abs(vU.x*2.0-1.0); gl_FragColor = vec4(1.0,0.9,0.7, a*(0.75+0.25*sin(t*0.8))); }'
    });
    const haz = new THREE.Mesh(cg, cm);
    haz.position.copy(desde);
    haz.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), hasta.clone().sub(desde).normalize());
    scene.add(haz); estrella.userData.haz = cm;
  }

  // portal
  const port = portal(); scene.add(port);
  // palmeras y ovejitas
  const palmeras = [];
  for (const [x, z, a, c, ry] of [[-5.6, -3.2, 5.2, 0.7, 0.4], [-7.4, -1.2, 3.8, 0.5, 2.6], [6.3, -3.8, 5.8, 0.8, 2.9], [16, -22, 6, 0.6, 1], [-20, -30, 7, 0.7, 2]]) {
    const pm = palmera(a, c); pm.position.set(x, altura(x, z) - 0.05, z); pm.rotation.y = ry; scene.add(pm); palmeras.push(pm);
  }
  const ovejas = [];
  for (const [x, z, r] of [[3.9, -0.6, -0.9], [4.6, 0.6, -1.6], [-4.2, 0.1, 1.2]]) {
    const o = oveja(); o.position.set(x, 0, z); o.rotation.y = r; scene.add(o); ovejas.push(o);
  }
  // piedras y matojos
  for (let i = 0, puestas = 0; puestas < 24 && i < 200; i++) {
    const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 30;
    const x = Math.cos(a) * r, z = Math.sin(a) * r - 4;
    if (z > 2 && Math.abs(x) < 14) continue; // nada delante de la cámara
    puestas++;
    const s = 0.2 + Math.random() * 0.5;
    const m = malla(new THREE.DodecahedronGeometry(s, 0), mat(i % 3 ? '#b98a64' : '#6f8f5a', { flatShading: true }));
    m.position.set(x, altura(x, z) + s * 0.3, z); m.scale.y = 0.6; m.rotation.y = a; scene.add(m);
  }

  // luciérnagas / motas de luz
  const nm = 40, mp = new Float32Array(nm * 3), mBase = [];
  for (let i = 0; i < nm; i++) { mBase.push([(Math.random() - 0.5) * 9, 0.3 + Math.random() * 2.8, (Math.random() - 0.3) * 6, Math.random() * 10]); }
  const motasG = new THREE.BufferGeometry(); motasG.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motas = new THREE.Points(motasG, new THREE.PointsMaterial({ size: 0.12, map: brillo(), color: '#ffd28a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }));
  scene.add(motas);

  // camino de los Reyes con sus huellas
  const camino = new THREE.CatmullRomCurve3([
    [38, -150], [26, -112], [8, -80], [-10, -58], [-20, -38], [-17, -20], [-12, -9], [-9.5, -3.6]
  ].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const largoCamino = camino.getLength();
  const maxHuellas = 520;
  const huellaGeo = new THREE.PlaneGeometry(0.34, 0.5); huellaGeo.rotateX(-Math.PI / 2);
  const huellas = new THREE.InstancedMesh(huellaGeo, new THREE.MeshBasicMaterial({ map: texHuella(), color: '#8a5a37', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), maxHuellas);
  huellas.count = 0; scene.add(huellas);
  const caravana = REYES.map(r => { const c = camello(r); scene.add(c); return c; });

  function colocaEnCamino(obj, s, mirando = true) {
    s = Math.min(1, Math.max(0, s));
    const pt = camino.getPointAt(s), tg = camino.getTangentAt(s);
    obj.position.set(pt.x, altura(pt.x, pt.z), pt.z);
    if (mirando) obj.rotation.y = Math.atan2(-tg.z, tg.x);
  }
  let sCaravana = 0;
  function ponHuellas(sHasta) {
    const paso = 0.62 / largoCamino, dummy = new THREE.Object3D();
    let n = 0;
    for (let s = 0, i = 0; s < sHasta && n < maxHuellas; s += paso, i++) {
      const pt = camino.getPointAt(s), tg = camino.getTangentAt(s);
      const lado = new THREE.Vector3(-tg.z, 0, tg.x).multiplyScalar((i % 2 ? 1 : -1) * 0.3);
      // dos camellos más en paralelo (huellas más anchas en el centro)
      for (const des of [0]) {
        const x = pt.x + lado.x, z = pt.z + lado.z;
        dummy.position.set(x, altura(x, z) + 0.04, z);
        const nn = normal(x, z);
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nn);
        dummy.rotateY(Math.atan2(-tg.z, tg.x) - Math.PI / 2);
        dummy.updateMatrix(); huellas.setMatrixAt(n++, dummy.matrix);
      }
    }
    huellas.count = n; huellas.instanceMatrix.needsUpdate = true;
  }
  /** progreso 0..1 del viaje de los Reyes (1 = han llegado y descansan junto al portal) */
  function setViaje(s) {
    sCaravana = s;
    const sep = 4.6 / largoCamino;
    caravana.forEach((c, i) => {
      colocaEnCamino(c, s - i * sep);
      c.visible = s - i * sep > 0.001 || s === 0;
    });
    if (s >= 1) {
      // descansando junto al portal, mirando al pesebre
      const sitios = [[-7.2, -2.6, -0.4], [-9.6, -4.6, -0.2], [-11.8, -6.8, 0.1]];
      caravana.forEach((c, i) => { const [x, z, r] = sitios[i]; c.position.set(x, altura(x, z), z); c.rotation.y = r; c.visible = true; });
    }
    ponHuellas(Math.max(0, s - 0.004));
  }

  setViaje(0.04);

  // ---------- regalos ----------
  const grupoRegalos = new THREE.Group(); scene.add(grupoRegalos);
  const porId = new Map();
  const animando = [];
  function sitio(i) {
    // anillos alrededor de la entrada, dejando libre el pasillo central
    let k = 0, resto = i, r, n;
    for (;;) { r = 3.3 + k * 0.92; n = Math.floor((r * Math.PI * 1.15) / 0.9); if (resto < n) break; resto -= n; k++; }
    // la mitad a cada lado, dejando libre el pasillo hacia el pesebre
    const lado = resto % 2 ? 1 : -1, j = Math.floor(resto / 2), mitad = Math.ceil(n / 2);
    const amin = k < 2 ? 0.36 : 0.12;
    let a = lado * lerp(amin, 1.75, (j + 0.5 + (k % 2 ? 0.5 : 0)) / (mitad + 0.5));
    const x = Math.sin(a) * r * 1.12, z = Math.cos(a) * r * 0.78 - 0.1;
    return new THREE.Vector3(x, 0, z);
  }
  function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

  function colocaRegalo(obj, i, id) {
    const v = sitio(i);
    v.x += (hash(id + 1) - 0.5) * 0.25; v.z += (hash(id + 7) - 0.5) * 0.25;
    obj.position.set(v.x, altura(v.x, v.z), v.z);
    obj.rotation.y = (hash(id + 3) - 0.5) * 1.4;
  }

  function quitaTodos() {
    for (const o of porId.values()) grupoRegalos.remove(o);
    porId.clear();
  }

  function marcaAbierto(o, abierto) {
    o.userData.abierto = abierto;
    if (o.userData.cintas) o.userData.cintas.visible = !abierto;
    if (o.userData.cuerpo) { o.userData.cuerpo.material.transparent = abierto; o.userData.cuerpo.material.opacity = abierto ? 0.55 : 1; }
  }

  /** Pone los regalos. lista: [{id, forma, color, lazo, estampado, de}], abiertos: Set de ids */
  function setRegalos(lista, abiertos = new Set()) {
    quitaTodos();
    lista.forEach((g, i) => {
      const o = nuevoRegalo(g);
      o.userData.regalo = g; colocaRegalo(o, i, g.id);
      marcaAbierto(o, abiertos.has(g.id));
      grupoRegalos.add(o); porId.set(g.id, o);
    });
  }
  /** Añade un regalo con animación de caída */
  function soltarRegalo(g, i) {
    const o = nuevoRegalo(g);
    o.userData.regalo = g; colocaRegalo(o, i, g.id);
    grupoRegalos.add(o); porId.set(g.id, o);
    animando.push({ o, t0: tAhora, y: o.position.y, tipo: 'cae' });
    return o;
  }

  // regalos de los Reyes (junto al pesebre)
  const reyesObjs = {};
  const humo = [];
  const humoTex = canvasTex(64, 64, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
  function setReyes(visibles, abiertos = new Set(), anim = new Set()) {
    const sitios = { melchor: [-0.62, 0.5, 0.35], gaspar: [0.02, 0.78, 0], baltasar: [0.66, 0.48, -0.35] };
    const fab = { melchor: regaloOro, gaspar: regaloIncienso, baltasar: regaloMirra };
    for (const id of ['melchor', 'gaspar', 'baltasar']) {
      const ya = reyesObjs[id];
      if (!visibles.has(id)) { if (ya) { scene.remove(ya); delete reyesObjs[id]; } continue; }
      if (!ya) {
        const o = fab[id](); const [x, z, r] = sitios[id];
        o.position.set(x, 0.09, z); o.rotation.y = r;
        o.userData.regalo = { id, rey: true };
        o.traverse(m => { if (m.isMesh) m.castShadow = true; });
        scene.add(o); reyesObjs[id] = o;
        if (anim.has(id)) { animando.push({ o, t0: tAhora + Object.keys(reyesObjs).length * 0.35, y: o.position.y, tipo: 'aparece' }); o.scale.setScalar(0.001); }
      }
      reyesObjs[id].userData.abierto = abiertos.has(id);
    }
  }

  // chispas
  const chispas = [];
  const chispaMat = new THREE.SpriteMaterial({ map: brillo(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: '#ffe3a3' });
  function chisporroteo(pos, n = 26, colores = ['#ffe3a3', '#ffd166', '#ffffff', '#f4a6c6']) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(chispaMat.clone());
      s.material.color.set(colores[i % colores.length]);
      s.position.copy(pos);
      const v = new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2.4);
      s.scale.setScalar(0.2 + Math.random() * 0.2);
      scene.add(s); chispas.push({ s, v, vida: 1.1 + Math.random() * 0.7 });
    }
  }
  function celebrar(id) {
    const o = porId.get(id) || reyesObjs[id];
    if (!o) return;
    const p = o.position.clone(); p.y += 0.5;
    chisporroteo(p, 40);
    animando.push({ o, t0: tAhora, y: o.position.y, tipo: 'salta' });
  }
  function abrir(id) {
    const o = porId.get(id) || reyesObjs[id];
    if (!o) return;
    celebrar(id);
    if (porId.get(id)) marcaAbierto(o, true);
  }

  // ---------- selección con el dedo / ratón ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let alTocar = () => {}, alPasar = () => {};
  let sobre = null;
  function objetoEn(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const cands = [...grupoRegalos.children, ...Object.values(reyesObjs)];
    const hit = ray.intersectObjects(cands, true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.regalo) o = o.parent;
    return o;
  }
  let abajo = null;
  canvas.addEventListener('pointerdown', e => { abajo = { x: e.clientX, y: e.clientY }; parado = 0; });
  canvas.addEventListener('pointerup', e => {
    if (!abajo) return;
    const mov = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y); abajo = null;
    if (mov > 8) return;
    const o = objetoEn(e);
    alTocar(o ? o.userData.regalo : null, e);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const o = objetoEn(e);
    if (o !== sobre) { sobre = o; canvas.style.cursor = o ? 'pointer' : 'grab'; alPasar(o ? o.userData.regalo : null, e); }
    else if (o) alPasar(o.userData.regalo, e);
  });
  canvas.addEventListener('pointerleave', () => { sobre = null; alPasar(null); });

  // ---------- bucle ----------
  const reloj = new THREE.Timer(); let tAhora = 0;
  let parado = 0;
  controls.addEventListener('start', () => { parado = 0; });
  function tamano() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // en móvil vertical, alejamos un poco la cámara para que quepa el portal
    camera.fov = w / h < 0.8 ? 58 : 45;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', tamano); tamano();

  const v3 = new THREE.Vector3();
  let transicion = null;
  function encuadre(modo) {
    const w = canvas.clientWidth, h = canvas.clientHeight, vertical = w / h < 0.8;
    let tg, ps;
    if (modo === 'inicio') {
      if (vertical) { tg = [0, -2.6, 0]; ps = [0, 3.6, 19]; }
      else { tg = [-3.6, 1.6, 0]; ps = [-3.6, 3.8, 13]; }
    } else {
      if (vertical) { tg = [0, 0.9, 1.0]; ps = [0, 5.0, 15.5]; }
      else { tg = [0, 1.5, 0.6]; ps = [0, 3.7, 12.2]; }
    }
    transicion = { t0: tAhora, d: 1.6, tg0: controls.target.clone(), ps0: camera.position.clone(), tg: new THREE.Vector3(...tg), ps: new THREE.Vector3(...ps) };
  }
  function bucle() {
    reloj.update(); const dt = Math.min(0.05, reloj.getDelta()), t = reloj.getElapsed(); tAhora = t;
    parado += dt;
    cielo.material.uniforms.t.value = t;
    estrella.userData.haz.uniforms.t.value = t;
    if (!reduceMov) {
      const pul = 1 + Math.sin(t * 1.6) * 0.06;
      sEst.scale.set(26 * pul, 26 * pul, 1); sEst.material.rotation = Math.sin(t * 0.3) * 0.05;
      halo.material.opacity = 0.3 + Math.sin(t * 0.9) * 0.06;
      port.userData.luz.intensity = 9 + Math.sin(t * 7) * 0.6 + Math.sin(t * 13.7) * 0.4;
      palmeras.forEach((pm, i) => { pm.userData.copa.rotation.z = Math.sin(t * 0.7 + i) * 0.04; pm.userData.copa.rotation.x = Math.cos(t * 0.5 + i) * 0.03; });
      ovejas.forEach((o, i) => { o.children[6].rotation.x = Math.sin(t * 0.8 + i * 2) * 0.12; });
      // camellos al paso
      caravana.forEach((c, i) => {
        const andando = sCaravana < 1;
        const f = t * 2.2 + i * 1.3;
        c.userData.patas.forEach((p, j) => { p.rotation.z = andando ? Math.sin(f + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI / 2 : 0)) * 0.28 : 0; });
        c.userData.rey.position.y = 2.2 + (andando ? Math.abs(Math.sin(f)) * 0.06 : 0);
      });
      // motas
      for (let i = 0; i < nm; i++) {
        const [x, y, z, ph] = mBase[i];
        mp[i * 3] = x + Math.sin(t * 0.3 + ph) * 0.6; mp[i * 3 + 1] = y + Math.sin(t * 0.5 + ph * 2) * 0.3; mp[i * 3 + 2] = z + Math.cos(t * 0.25 + ph) * 0.6;
      }
      motasG.attributes.position.needsUpdate = true;
      // la cámara se mece suave cuando nadie la toca
      if (parado > 6) {
        const az = controls.getAzimuthalAngle();
        const objetivo = Math.sin(t * 0.07) * 0.35;
        const pos = camera.position.clone().sub(controls.target);
        const nuevo = az + (objetivo - az) * 0.002;
        pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), nuevo - az);
        camera.position.copy(controls.target).add(pos);
      }
    }
    // humo del incienso
    const inc = reyesObjs.gaspar;
    if (inc && inc.scale.x > 0.9 && Math.random() < dt * 6) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: humoTex, color: '#e8e0ff', transparent: true, opacity: 0.0, depthWrite: false }));
      inc.localToWorld(v3.copy(inc.userData.humo));
      s.position.copy(v3); s.scale.setScalar(0.25); scene.add(s); humo.push({ s, vida: 0 });
    }
    for (let i = humo.length - 1; i >= 0; i--) {
      const h = humo[i]; h.vida += dt;
      h.s.position.y += dt * 0.45; h.s.position.x += Math.sin(h.vida * 2 + i) * dt * 0.12;
      h.s.scale.setScalar(0.18 + h.vida * 0.22);
      h.s.material.opacity = Math.sin(Math.min(1, h.vida / 3.5) * Math.PI) * 0.22;
      if (h.vida > 3.5 || !reyesObjs.gaspar) { scene.remove(h.s); h.s.material.dispose(); humo.splice(i, 1); }
    }
    // chispas
    for (let i = chispas.length - 1; i >= 0; i--) {
      const c = chispas[i]; c.vida -= dt;
      c.v.y -= dt * 3.2; c.s.position.addScaledVector(c.v, dt);
      c.s.material.opacity = Math.max(0, Math.min(1, c.vida));
      if (c.vida <= 0) { scene.remove(c.s); c.s.material.dispose(); chispas.splice(i, 1); }
    }
    // animaciones de regalos
    for (let i = animando.length - 1; i >= 0; i--) {
      const a = animando[i], k = t - a.t0;
      if (k < 0) continue;
      if (a.tipo === 'cae') {
        const d = 1.1, x = Math.min(1, k / d);
        const bote = x < 1 ? (1 - x) * (1 - x) * 7 : 0;
        a.o.position.y = a.y + bote + (x > 0.8 ? Math.sin((x - 0.8) / 0.2 * Math.PI) * 0.12 : 0);
        a.o.rotation.y += dt * (1 - x) * 6;
        if (x >= 1) { a.o.position.y = a.y; chisporroteo(a.o.position.clone().setY(a.y + 0.3), 22); animando.splice(i, 1); }
      } else if (a.tipo === 'aparece') {
        const x = Math.min(1, k / 1.2);
        const e = 1 - Math.pow(1 - x, 3);
        a.o.scale.setScalar(Math.max(0.001, e * (1 + Math.sin(x * Math.PI) * 0.15)));
        if (k < 0.05) chisporroteo(a.o.position.clone().setY(0.5), 30, ['#ffe3a3', '#ffd166', '#ffffff']);
        if (x >= 1) { a.o.scale.setScalar(1); animando.splice(i, 1); }
      } else if (a.tipo === 'salta') {
        const x = Math.min(1, k / 0.6);
        a.o.position.y = a.y + Math.sin(x * Math.PI) * 0.5;
        a.o.rotation.y += dt * 8 * (1 - x);
        if (x >= 1) { a.o.position.y = a.y; animando.splice(i, 1); }
      }
    }
    // el regalo bajo el ratón se levanta un poquito
    for (const o of [...grupoRegalos.children, ...Object.values(reyesObjs)]) {
      const obj = o === sobre ? 1.08 : 1;
      if (!animando.some(a => a.o === o && a.tipo === 'aparece')) o.scale.setScalar(lerp(o.scale.x, obj, 0.2));
    }
    if (transicion) {
      const x = Math.min(1, (t - transicion.t0) / transicion.d), e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      controls.target.lerpVectors(transicion.tg0, transicion.tg, e); camera.position.lerpVectors(transicion.ps0, transicion.ps, e);
      parado = 0;
      if (x >= 1) transicion = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(bucle);

  let cartelTex = null;
  return {
    setNombre(nombre) {
      if (cartelTex) cartelTex.dispose();
      cartelTex = textoCartel(nombre);
      port.userData.cartel.material.map = cartelTex; port.userData.cartel.material.needsUpdate = true;
      port.userData.cartel.visible = !!nombre;
    },
    encuadre, setViaje, setRegalos, soltarRegalo, setReyes, abrir, celebrar,
    alTocar(f) { alTocar = f; }, alPasar(f) { alPasar = f; },
    /** posición en pantalla de un regalo (para globos) */
    enPantalla(id) {
      const o = porId.get(id) || reyesObjs[id]; if (!o) return null;
      const v = o.position.clone(); v.y += (o.userData.alto || 0.6) + 0.2; v.project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    pausa(si) { renderer.setAnimationLoop(si ? null : bucle); }
  };
}
