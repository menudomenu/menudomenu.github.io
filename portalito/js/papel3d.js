// Portalito · una carta de papel de pie: la cara con el dibujo, un canto de cartulina y el dorso blanco.
// La sombra que proyecta respeta la silueta recortada (alphaTest también en la pasada de sombras).
import * as THREE from '../vendor/three.js';

let texSombra = null;
function sombraTex() {
  if (texSombra) return texSombra;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  texSombra = new THREE.CanvasTexture(c); texSombra.colorSpace = THREE.SRGBColorSpace;
  return texSombra;
}
// textura de fieltro (fibras cortas en todas direcciones, muy suave), repetible, para dar un toque de tela a las figuras
let texFieltro = null;
function fieltroTex() {
  if (texFieltro) return texFieltro;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, N, N);
  let s = 12345; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const px = r() * N, py = r() * N, a = r() * Math.PI * 2, L = 6 + r() * 22, v = r() < 0.5 ? 255 : 0;
    x.strokeStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.09})`; x.lineWidth = 0.7 + r() * 1.1;
    const cx = Math.cos(a) * L / 2, cy = Math.sin(a) * L / 2, b = (r() - 0.5) * L * 0.5;
    for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) {   // repetible por los bordes
      x.beginPath(); x.moveTo(px - cx + ox, py - cy + oy); x.quadraticCurveTo(px + b + ox, py - b + oy, px + cx + ox, py + cy + oy); x.stroke();
    }
  }
  // manchitas grandes muy suaves (el fieltro nunca es del todo uniforme)
  for (let i = 0; i < 90; i++) {
    const px = r() * N, py = r() * N, R = 20 + r() * 60, v = r() < 0.5 ? 255 : 0;
    const g = x.createRadialGradient(px, py, 0, px, py, R);
    g.addColorStop(0, `rgba(${v},${v},${v},0.06)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2);
  }
  texFieltro = new THREE.CanvasTexture(c);
  texFieltro.wrapS = texFieltro.wrapT = THREE.RepeatWrapping;
  texFieltro.anisotropy = 4;
  return texFieltro;
}
/** la cara dibujada, con un toque de fieltro (fuerza 0 = papel liso) */
function materialCara(map, ancho, alto, fuerza) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 });
  if (!fuerza) return m;
  const u = { fieltro: { value: fieltroTex() }, escalaF: { value: new THREE.Vector2(ancho * 1.5, alto * 1.5) }, fuerzaF: { value: fuerza } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform sampler2D fieltro; uniform vec2 escalaF; uniform float fuerzaF;\n' + s.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n  { float f = texture2D( fieltro, vMapUv * escalaF ).r; float g = texture2D( fieltro, vMapUv * escalaF * 0.37 + 0.31 ).r;\n' +
      '    diffuseColor.rgb *= 1.0 + ( f - 0.5 ) * fuerzaF * 1.6 + ( g - 0.5 ) * fuerzaF * 0.6; }');
  };
  m.customProgramCacheKey = () => 'caraFieltro';
  return m;
}
function materialDorso(map) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, color: '#f4efe6' });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D( map, vMapUv ).a;'); };
  m.customProgramCacheKey = () => 'dorsoPapel';
  return m;
}

/** devuelve { g, carta, cara }: g tiene el origen en la base; carta es lo que gira y se da la vuelta */
export function cartaPapel(map, ancho, alto, { sombra = true, suelo = true, fieltro = 0.5 } = {}) {
  const geo = new THREE.PlaneGeometry(ancho, alto); geo.translate(0, alto / 2, 0);
  const cara = new THREE.Mesh(geo, materialCara(map, ancho, alto, fieltro));
  cara.castShadow = sombra; cara.receiveShadow = true;
  cara.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  const canto = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, color: '#b9ad9c', side: THREE.DoubleSide }));
  canto.position.z = -0.014;
  const dorso = new THREE.Mesh(geo, materialDorso(map)); dorso.rotation.y = Math.PI; dorso.position.z = -0.028;
  cara.userData.cara = dorso.userData.cara = true;
  const carta = new THREE.Group(); carta.add(cara, canto, dorso);
  const g = new THREE.Group(); g.add(carta);
  if (suelo) {  // sombra de contacto en el suelo
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    const so = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: sombraTex(), color: '#5a412b', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    so.scale.set(ancho * 0.92, 1, Math.min(0.75, 0.28 + ancho * 0.12)); so.position.set(0.06, 0.025, -0.1); so.renderOrder = -1;
    g.add(so);
  }
  return { g, carta, cara, canto, dorso };
}
/** cambia el dibujo de una carta (por ejemplo, el cofre abierto) */
export function cambiaDibujo(c, map) {
  for (const m of [c.cara, c.canto, c.dorso]) { m.material.map = map; m.material.needsUpdate = true; }
  c.cara.customDepthMaterial.map = map; c.cara.customDepthMaterial.needsUpdate = true;
}
