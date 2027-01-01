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
function materialDorso(map) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, color: '#f4efe6' });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D( map, vMapUv ).a;'); };
  m.customProgramCacheKey = () => 'dorsoPapel';
  return m;
}

/** devuelve { g, carta, cara }: g tiene el origen en la base; carta es lo que gira y se da la vuelta */
export function cartaPapel(map, ancho, alto, { sombra = true, suelo = true } = {}) {
  const geo = new THREE.PlaneGeometry(ancho, alto); geo.translate(0, alto / 2, 0);
  const cara = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 }));
  cara.castShadow = sombra; cara.receiveShadow = true;
  cara.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  const canto = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, color: '#b9ad9c', side: THREE.DoubleSide }));
  canto.position.z = -0.014;
  const dorso = new THREE.Mesh(geo, materialDorso(map)); dorso.rotation.y = Math.PI; dorso.position.z = -0.028;
  const carta = new THREE.Group(); carta.add(cara, canto, dorso);
  const g = new THREE.Group(); g.add(carta);
  if (suelo) {  // sombra de contacto en el suelo
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    const so = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: sombraTex(), color: '#6b5236', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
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
