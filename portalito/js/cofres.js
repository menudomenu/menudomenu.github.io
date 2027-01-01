// Portalito · los cofres de papel (los de la gente) y los regalos de los Reyes (oro, incienso y mirra).
// Se dibujan al vuelo en un canvas, pieza a pieza, como cartulinas superpuestas: cada pieza hace una sombrita
// sobre la de debajo, tiene el filo de arriba a la izquierda iluminado y todo va recortado con un reborde blanco.
import * as THREE from '../vendor/three.js';
import { cartaPapel, cambiaDibujo } from './papel3d.js';

// las claves coinciden con las que guarda la base de datos
export const FORMAS = {
  cubo: { nombre: 'Cofre' }, alargado: { nombre: 'Baúl' }, achatado: { nombre: 'Cofrecito' },
  pelota: { nombre: 'Tesoro' }, disco: { nombre: 'Arcón' }, cono: { nombre: 'Arqueta' }
};
export const COLORES = ['#a2693f', '#c99560', '#9e3f4e', '#c86f5a', '#d8b0a4', '#e9dfcc', '#d3a04a', '#6f8a6a', '#58629b', '#7d6b88', '#3f4656'];
export const LAZOS = ['#e0b352', '#cfd3d8', '#c27a4a', '#f4eee3', '#9e4b45', '#2f3545'];
export const ESTAMPADOS = { liso: 'Liso', lunares: 'Lunares', rayas: 'Rayas', estrellas: 'Estrellas' };

// ---------- color ----------
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mezcla = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); };
const luz = h => { const [r, g, b] = hexRgb(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const TINTA = '#3b2a22';

// ---------- papel ----------
const K = 1.3;   // píxeles por unidad de dibujo
let grano = null;
function patronGrano(x) {
  if (!grano) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), d = g.createImageData(96, 96);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random(); const o = v < 0.5 ? 0 : 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = o; d.data[i + 3] = Math.random() * 16;
    }
    g.putImageData(d, 0, 0); grano = c;
  }
  return x.createPattern(grano, 'repeat');
}
function rr(x, y, w, h, r) {
  const p = new Path2D(); r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
  return p;
}
function elipse(cx, cy, rx, ry) { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); return p; }
function poli(pts) { const p = new Path2D(); pts.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); p.closePath(); return p; }
function estrella(cx, cy, r, puntas = 5, ri = 0.45) {
  const p = new Path2D();
  for (let i = 0; i < puntas * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / puntas, q = i % 2 ? r * ri : r; p.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  p.closePath(); return p;
}

/** lienzo de dibujo: piezas con sombra sobre lo de debajo, filos con luz y un reborde blanco al final */
class Hoja {
  constructor(caja) {
    const [x0, y0, x1, y1] = caja, m = 14;
    this.c = document.createElement('canvas');
    this.c.width = Math.ceil((x1 - x0 + 2 * m) * K); this.c.height = Math.ceil((y1 - y0 + 2 * m) * K);
    this.x = this.c.getContext('2d');
    this.x.setTransform(K, 0, 0, K, (m - x0) * K, (m - y0) * K);
    this.siluetas = []; this.dentro = 0;
    this.caja = [x0 - m, y0 - m, x1 + m, y1 + m];
  }
  /** pinta una pieza de papel. alto = cuánto despega (sombra). relleno: color o función (x) => void que pinta dentro */
  pieza(p, color, { alto = 1, relleno = null, filo = 1, sil = true } = {}) {
    const x = this.x;
    if (sil && !this.dentro) this.siluetas.push({ p, m: x.getTransform() });
    x.save();
    if (alto > 0) { x.shadowColor = `rgba(58,36,18,${0.2 + 0.1 * alto})`; x.shadowBlur = (2 + 3 * alto) * K; x.shadowOffsetX = 1.1 * alto * K; x.shadowOffsetY = 1.8 * alto * K; }
    x.fillStyle = color; x.fill(p);
    x.restore();
    x.save(); x.clip(p);
    if (relleno) relleno(x);
    if (filo) {
      x.lineJoin = 'round';
      x.translate(1.3, 1.8); x.lineWidth = 2.6; x.strokeStyle = `rgba(255,255,255,${0.32 * filo})`; x.stroke(p);
      x.translate(-2.6, -3.6); x.strokeStyle = `rgba(70,40,20,${0.2 * filo})`; x.stroke(p);
    }
    x.restore();
  }
  /** lo que se pinte hasta suelta() queda dentro de p (y no cuenta para el reborde) */
  recorta(p) { this.x.save(); this.x.clip(p); this.dentro++; }
  suelta() { this.x.restore(); this.dentro--; }
  linea(pts, ancho, color, alto = 0.3) {
    const p = new Path2D(); pts.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b));
    const x = this.x; x.save();
    if (alto > 0) { x.shadowColor = 'rgba(58,36,18,.25)'; x.shadowBlur = 2 * K; x.shadowOffsetX = 0.6 * K; x.shadowOffsetY = 0.9 * K; }
    x.lineCap = x.lineJoin = 'round'; x.lineWidth = ancho; x.strokeStyle = color; x.stroke(p); x.restore();
  }
  /** reborde blanco de troquel detrás de todo, el grano del papel y una luz suave de arriba a la izquierda */
  termina(reborde = 7) {
    const { c, x } = this;
    const b = document.createElement('canvas'); b.width = c.width; b.height = c.height;
    const bx = b.getContext('2d');
    bx.fillStyle = '#fbf8f1'; bx.strokeStyle = '#fbf8f1'; bx.lineJoin = 'round';
    for (const { p, m } of this.siluetas) { bx.setTransform(m); bx.lineWidth = reborde * 2 * K / Math.hypot(m.b, m.d); bx.fill(p); bx.stroke(p); }
    const f = document.createElement('canvas'); f.width = c.width; f.height = c.height;
    const fx = f.getContext('2d');
    fx.save(); fx.shadowColor = 'rgba(58,36,18,.32)'; fx.shadowBlur = 5 * K; fx.shadowOffsetX = 1.4 * K; fx.shadowOffsetY = 2.2 * K; fx.drawImage(b, 0, 0); fx.restore();
    fx.drawImage(c, 0, 0);
    fx.globalCompositeOperation = 'source-atop';
    fx.fillStyle = patronGrano(fx); fx.fillRect(0, 0, f.width, f.height);
    const g = fx.createLinearGradient(0, 0, f.width, f.height);
    g.addColorStop(0, 'rgba(255,250,240,.10)'); g.addColorStop(0.55, 'rgba(255,250,240,0)'); g.addColorStop(1, 'rgba(60,35,15,.08)');
    fx.fillStyle = g; fx.fillRect(0, 0, f.width, f.height);
    return f;
  }
}

// ---------- estampados ----------
function estampado(tipo, color) {
  if (tipo === 'liso' || !tipo) return null;
  const tinta = luz(color) > 0.62 ? mezcla(color, '#6b4a35', 0.22) : mezcla(color, '#ffffff', 0.28);
  return x => {
    x.fillStyle = tinta;
    if (tipo === 'lunares') { for (let i = 0; i < 18; i++) for (let j = 0; j < 14; j++) { x.beginPath(); x.arc(i * 18 + (j % 2) * 9, j * 18, 3.6, 0, 7); x.fill(); } }
    else if (tipo === 'rayas') { x.save(); x.rotate(-0.6); for (let i = -20; i < 30; i++) x.fillRect(i * 17, -200, 7, 700); x.restore(); }
    else if (tipo === 'estrellas') { for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) x.fill(estrella(i * 30 + (j % 2) * 15, j * 30, 6)); }
  };
}

// ---------- los cofres ----------
// cada forma: caja de dibujo, tapa (con bisagra en yb), cuerpo y adornos
function dibujaCofre(forma, color, herraje, tipoEstampado, abierto) {
  const claro = mezcla(color, '#ffffff', 0.12), oscuro = mezcla(color, '#2a1a10', 0.2), dentro = mezcla(color, '#1c120b', 0.55);
  const hLuz = mezcla(herraje, '#ffffff', 0.3), hOsc = mezcla(herraje, '#2a1a10', 0.25);
  const est = estampado(tipoEstampado, color);
  const F = FORMA[forma] || FORMA.cubo;
  const h = new Hoja(F.caja);
  const ctx = { h, color, claro, oscuro, dentro, herraje, hLuz, hOsc, est };
  F.pies?.(ctx);
  if (abierto) {
    // la tapa abierta se ve por dentro, echada hacia atrás y algo más corta
    h.x.save(); h.x.translate(0, F.yb); h.x.scale(1, 0.62); h.x.translate(0, -F.yb);
    F.tapa(ctx, true); h.x.restore();
    F.boca(ctx);
    carta(h, F.yb, (F.boca.ancho || 60));
  }
  F.cuerpo(ctx, abierto);
  if (!abierto) F.tapa(ctx, false);
  F.cierre?.(ctx, abierto);
  return h.termina();
}
/** la cartita con el sello que asoma del cofre abierto, con unos destellos */
function carta(h, y, ancho) {
  const w = Math.min(56, ancho * 0.7);
  h.pieza(poli([[128 - w / 2, y + 6], [128 - w / 2 + 3, y - 22], [128 + w / 2 - 2, y - 26], [128 + w / 2, y + 6]]), '#fbf4e4', { alto: 0.8, sil: false });
  h.linea([[128 - w / 2 + 4, y - 20], [128, y - 8], [128 + w / 2 - 4, y - 24]], 1.6, '#e6d6b8', 0);
  h.pieza(elipse(128, y - 9, 6.5, 6.5), '#b3413f', { alto: 0.5, sil: false });
  for (const [a, b, r] of [[128 - w / 2 - 12, y - 30, 6], [128 + w / 2 + 10, y - 38, 5], [128 + 4, y - 46, 4]]) h.pieza(estrella(a, b, r, 4, 0.3), '#f6d98c', { alto: 0.4 });
}
const FORMA = {
  cubo: {
    caja: [34, 40, 222, 232], yb: 130,
    pies: c => { for (const x of [52, 178]) c.h.pieza(rr(x, 214, 26, 16, 4), c.hOsc, { alto: 0.5 }); },
    cuerpo: c => {
      const { h } = c;
      h.pieza(rr(44, 126, 168, 96, 7), c.color, { relleno: c.est });
      tablas(h, rr(44, 126, 168, 96, 7), [158, 190], c.oscuro);
      for (const x of [74, 168]) h.pieza(rr(x, 128, 14, 93, 2), c.herraje, { alto: 0.5 });
      for (const [a, s] of [[44, 1], [212, -1]]) h.pieza(poli([[a, 222], [a, 200], [a + 22 * s, 222]]), c.herraje, { alto: 0.5 });
      for (const x of [81, 175]) for (const y of [146, 204]) h.pieza(elipse(x, y, 2.6, 2.6), c.hLuz, { alto: 0.3, filo: 0 });
    },
    boca: c => { c.h.pieza(rr(48, 118, 160, 16, 6), c.dentro, { alto: 0, sil: false }); resplandor(c.h, 128, 124, 80); },
    tapa: (c, dentro) => {
      const { h } = c, p = new Path2D();
      p.moveTo(40, 134); p.lineTo(40, 100); p.bezierCurveTo(40, 56, 216, 56, 216, 100); p.lineTo(216, 134); p.closePath();
      h.pieza(p, dentro ? c.dentro : c.claro, { relleno: dentro ? null : c.est });
      if (dentro) return;
      h.recorta(p);
      for (const x of [74, 168]) h.pieza(rr(x, 50, 14, 80, 2), c.herraje, { alto: 0.5 });
      h.suelta();
      h.pieza(rr(36, 122, 184, 14, 5), c.herraje, { alto: 0.7 });
    },
    cierre: (c, abierto) => {
      if (abierto) return;
      c.h.pieza(rr(113, 116, 30, 36, 7), c.herraje, { alto: 0.9 });
      c.h.pieza(elipse(128, 130, 4.2, 4.2), TINTA, { alto: 0, filo: 0, sil: false });
      c.h.pieza(poli([[125.5, 131], [130.5, 131], [131.5, 142], [124.5, 142]]), TINTA, { alto: 0, filo: 0, sil: false });
    }
  },
  alargado: {
    caja: [4, 74, 252, 232], yb: 142,
    pies: c => { for (const x of [28, 200]) c.h.pieza(rr(x, 214, 30, 16, 4), c.hOsc, { alto: 0.5 }); },
    cuerpo: c => {
      const { h } = c;
      for (const [x, s] of [[20, -1], [236, 1]]) h.linea([[x, 156], [x + 12 * s, 160], [x + 12 * s, 176], [x, 180]], 5, c.hOsc, 0.4);
      h.pieza(rr(20, 138, 216, 84, 7), c.color, { relleno: c.est });
      for (const x of [58, 182]) h.pieza(rr(x, 140, 16, 81, 2), c.herraje, { alto: 0.5 });
      h.pieza(rr(20, 200, 216, 8, 2), c.oscuro, { alto: 0.3 });
    },
    boca: c => { c.h.pieza(rr(24, 132, 208, 16, 6), c.dentro, { alto: 0, sil: false }); resplandor(c.h, 128, 138, 100); },
    tapa: (c, dentro) => {
      const { h } = c, p = rr(16, 92, 224, 52, 18);
      h.pieza(p, dentro ? c.dentro : c.claro, { relleno: dentro ? null : c.est });
      if (dentro) return;
      for (const x of [58, 182]) h.pieza(rr(x, 93, 16, 50, 2), c.herraje, { alto: 0.5 });
      h.pieza(rr(14, 134, 228, 12, 4), c.herraje, { alto: 0.7 });
    },
    cierre: (c, abierto) => {
      if (abierto) return;
      c.h.pieza(rr(114, 126, 28, 34, 6), c.herraje, { alto: 0.9 });
      c.h.pieza(elipse(128, 140, 4, 4), TINTA, { alto: 0, filo: 0, sil: false });
      c.h.pieza(poli([[125.5, 141], [130.5, 141], [131.5, 151], [124.5, 151]]), TINTA, { alto: 0, filo: 0, sil: false });
    }
  },
  achatado: {
    // cofrecito: pequeño, con la tapa muy abombada, patitas de bola y una joya
    caja: [50, 60, 206, 232], yb: 146,
    pies: c => { for (const x of [78, 178]) c.h.pieza(elipse(x, 220, 11, 10), c.herraje, { alto: 0.5 }); },
    cuerpo: c => {
      const { h } = c, p = rr(62, 142, 132, 74, 8);
      h.pieza(p, c.color, { relleno: c.est });
      tablas(h, p, [166, 190], c.oscuro);
      h.pieza(rr(120, 144, 16, 71, 2), c.herraje, { alto: 0.5 });
      for (const [a, s] of [[62, 1], [194, -1]]) { h.pieza(poli([[a, 216], [a, 196], [a + 20 * s, 216]]), c.herraje, { alto: 0.5 }); h.pieza(poli([[a, 142], [a, 160], [a + 18 * s, 142]]), c.herraje, { alto: 0.5 }); }
    },
    boca: c => { c.h.pieza(rr(66, 138, 124, 14, 6), c.dentro, { alto: 0, sil: false }); resplandor(c.h, 128, 144, 64); },
    tapa: (c, dentro) => {
      const { h } = c, p = new Path2D();
      p.moveTo(58, 150); p.lineTo(58, 126); p.bezierCurveTo(58, 66, 198, 66, 198, 126); p.lineTo(198, 150); p.closePath();
      h.pieza(p, dentro ? c.dentro : c.claro, { relleno: dentro ? null : c.est });
      if (dentro) return;
      h.recorta(p); h.pieza(rr(120, 60, 16, 90, 2), c.herraje, { alto: 0.5 }); h.suelta();
      h.pieza(rr(54, 138, 148, 13, 5), c.herraje, { alto: 0.7 });
      h.pieza(elipse(128, 100, 15, 15), c.herraje, { alto: 0.7 });
      h.pieza(poli([[128, 88], [139, 100], [128, 112], [117, 100]]), '#c65468', { alto: 0.6 });
      h.pieza(poli([[128, 91], [134, 99], [128, 99]]), '#ee9aab', { alto: 0, filo: 0, sil: false });
    },
    cierre: (c, abierto) => {
      if (abierto) return;
      c.h.pieza(elipse(128, 154, 11, 11), c.herraje, { alto: 0.9 });
      c.h.pieza(elipse(128, 152, 3, 3), TINTA, { alto: 0, filo: 0, sil: false });
      c.h.pieza(poli([[126.2, 153], [129.8, 153], [130.5, 160], [125.5, 160]]), TINTA, { alto: 0, filo: 0, sil: false });
    }
  },
  pelota: {
    // cofre del tesoro: tablas de madera, tapa de barril con flejes, clavos y un candado
    caja: [28, 36, 228, 232], yb: 128,
    pies: c => c.h.pieza(rr(38, 214, 180, 14, 4), c.oscuro, { alto: 0.5 }),
    cuerpo: c => {
      const { h } = c, p = rr(42, 124, 172, 94, 5);
      h.pieza(p, c.color, { relleno: c.est });
      tablas(h, p, [147, 171, 195], c.oscuro);
      for (const x of [58, 184]) {
        h.pieza(rr(x, 126, 14, 91, 2), c.herraje, { alto: 0.5 });
        for (const y of [140, 170, 200]) h.pieza(elipse(x + 7, y, 2.6, 2.6), c.hLuz, { alto: 0.3, filo: 0 });
      }
      h.pieza(rr(38, 206, 180, 12, 3), c.herraje, { alto: 0.5 });
    },
    boca: c => { c.h.pieza(rr(46, 120, 164, 16, 6), c.dentro, { alto: 0, sil: false }); monedas(c.h, 128, 124); resplandor(c.h, 128, 124, 84); },
    tapa: (c, dentro) => {
      const { h } = c, p = new Path2D();
      p.moveTo(38, 132); p.lineTo(38, 112); p.ellipse(128, 112, 90, 66, 0, Math.PI, 0); p.lineTo(218, 132); p.closePath();
      h.pieza(p, dentro ? c.dentro : c.claro, { relleno: dentro ? null : c.est });
      if (dentro) return;
      h.recorta(p);
      for (const x of [84, 106, 150, 172]) h.linea([[x, 40], [x, 132]], 2, c.oscuro, 0);
      for (const x of [58, 184]) h.pieza(rr(x, 40, 14, 92, 2), c.herraje, { alto: 0.5 });
      h.suelta();
      h.pieza(rr(34, 120, 188, 14, 4), c.herraje, { alto: 0.7 });
      // un brillo dorado que asoma por la rendija
      h.pieza(elipse(150, 135, 7, 3), '#f3cf6a', { alto: 0.2, sil: false });
    },
    cierre: (c, abierto) => {
      if (abierto) return;
      const a = new Path2D(); a.arc(128, 134, 10, Math.PI, 0);
      c.h.x.save(); c.h.x.lineWidth = 4.5; c.h.x.strokeStyle = c.hOsc; c.h.x.stroke(a); c.h.x.restore();
      c.h.pieza(rr(114, 132, 28, 26, 6), c.herraje, { alto: 0.9 });
      c.h.pieza(elipse(128, 142, 3.6, 3.6), TINTA, { alto: 0, filo: 0, sil: false });
      c.h.pieza(poli([[126, 143], [130, 143], [131, 151], [125, 151]]), TINTA, { alto: 0, filo: 0, sil: false });
    }
  },
  disco: {
    // arcón: grande, con tapa plana de moldura, dos cuarterones tallados y patas de garra
    caja: [20, 66, 236, 232], yb: 112,
    pies: c => { for (const x of [34, 188]) { c.h.pieza(rr(x, 208, 34, 22, 9), c.hOsc, { alto: 0.5 }); for (const d of [9, 17, 25]) c.h.linea([[x + d, 222], [x + d, 229]], 1.6, mezcla(c.hOsc, '#000000', 0.3), 0); } },
    cuerpo: c => {
      const { h } = c;
      h.pieza(rr(32, 106, 192, 108, 6), c.color, { relleno: c.est });
      for (const x of [46, 138]) {
        h.pieza(rr(x, 124, 72, 70, 10), c.oscuro, { alto: 0.35 });
        h.pieza(rr(x + 7, 131, 58, 56, 8), c.color, { alto: 0.5, relleno: c.est });
        h.pieza(estrella(x + 36, 159, 9), c.herraje, { alto: 0.4 });
      }
      h.pieza(rr(28, 200, 200, 14, 4), c.oscuro, { alto: 0.5 });
      for (const [a, s] of [[32, 1], [224, -1]]) h.pieza(poli([[a, 106], [a, 124], [a + 18 * s, 106]]), c.herraje, { alto: 0.5 });
    },
    boca: c => { c.h.pieza(rr(36, 100, 184, 16, 6), c.dentro, { alto: 0, sil: false }); resplandor(c.h, 128, 108, 96); },
    tapa: (c, dentro) => {
      const { h } = c;
      h.pieza(rr(24, 84, 208, 30, 8), dentro ? c.dentro : c.claro, { relleno: dentro ? null : c.est });
      if (dentro) return;
      h.pieza(rr(34, 74, 188, 14, 7), mezcla(c.claro, '#ffffff', 0.12), { alto: 0.5, relleno: c.est });
      h.pieza(rr(24, 106, 208, 7, 3), c.herraje, { alto: 0.5 });
    },
    cierre: (c, abierto) => {
      if (abierto) return;
      c.h.pieza(rr(117, 118, 22, 50, 10), c.herraje, { alto: 0.9 });
      c.h.pieza(elipse(128, 138, 3.8, 3.8), TINTA, { alto: 0, filo: 0, sil: false });
      c.h.pieza(poli([[125.8, 139], [130.2, 139], [131, 149], [125, 149]]), TINTA, { alto: 0, filo: 0, sil: false });
    }
  },
  cono: {
    caja: [30, 36, 226, 232], yb: 140,
    pies: c => { for (const x of [54, 182]) c.h.pieza(rr(x, 214, 22, 16, 4), c.hOsc, { alto: 0.5 }); },
    cuerpo: c => {
      const { h } = c;
      h.pieza(rr(48, 136, 160, 84, 6), c.color, { relleno: c.est });
      const arco = new Path2D(); arco.moveTo(104, 212); arco.lineTo(104, 176); arco.arc(128, 176, 24, Math.PI, 0); arco.lineTo(152, 212); arco.closePath();
      h.pieza(arco, c.oscuro, { alto: 0.4 });
      for (const x of [54, 190]) h.pieza(rr(x, 138, 12, 81, 3), c.herraje, { alto: 0.5 });
    },
    boca: c => { c.h.pieza(rr(52, 130, 152, 14, 6), c.dentro, { alto: 0, sil: false }); resplandor(c.h, 128, 136, 80); },
    tapa: (c, dentro) => {
      const { h } = c, p = poli([[40, 144], [40, 124], [128, 64], [216, 124], [216, 144]]);
      h.pieza(p, dentro ? c.dentro : c.claro, { relleno: dentro ? null : c.est });
      if (dentro) return;
      h.linea([[38, 125], [128, 63], [218, 125]], 8, c.herraje, 0.6);
      h.pieza(rr(36, 132, 184, 12, 4), c.herraje, { alto: 0.7 });
      h.pieza(estrella(128, 54, 13), c.herraje, { alto: 0.8 });
    },
    cierre: (c, abierto) => {
      if (abierto) return;
      c.h.pieza(rr(116, 128, 24, 30, 6), c.herraje, { alto: 0.9 });
      c.h.pieza(elipse(128, 140, 3.6, 3.6), TINTA, { alto: 0, filo: 0, sil: false });
    }
  }
};
FORMA.cubo.boca.ancho = 160; FORMA.alargado.boca.ancho = 208; FORMA.achatado.boca.ancho = 124;
FORMA.pelota.boca.ancho = 164; FORMA.disco.boca.ancho = 184; FORMA.cono.boca.ancho = 150;
/** juntas de tablas de madera dentro de una pieza */
function tablas(h, p, ys, color) {
  h.recorta(p);
  for (const y of ys) h.linea([[0, y], [256, y + 1.5]], 1.8, mezcla(color, '#000000', 0.08), 0);
  h.suelta();
}
/** montoncito de monedas que asoma del tesoro abierto */
function monedas(h, x, y) {
  for (const [dx, dy, r] of [[-44, 2, 9], [-24, -4, 10], [0, -8, 11], [24, -4, 10], [44, 2, 9], [-12, 2, 9], [14, 2, 9]]) {
    h.pieza(elipse(x + dx, y + dy, r, r * 0.9), '#e6b84c', { alto: 0.4, sil: false });
    h.pieza(elipse(x + dx, y + dy, r * 0.6, r * 0.54), '#f6d98a', { alto: 0.1, filo: 0.4, sil: false });
  }
}
function resplandor(h, x, y, r) {
  const g = h.x.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,214,130,.85)'); g.addColorStop(0.5, 'rgba(255,200,110,.25)'); g.addColorStop(1, 'rgba(255,200,110,0)');
  h.x.save(); h.x.globalCompositeOperation = 'lighter'; h.x.fillStyle = g; h.x.fillRect(x - r, y - r, 2 * r, 2 * r); h.x.restore();
}

// ---------- de canvas a carta 3D ----------
const cache = new Map();
function textura(clave, pinta) {
  if (!cache.has(clave)) {
    const c = pinta();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.userData = { w: c.width, h: c.height };
    cache.set(clave, t);
  }
  return cache.get(clave);
}
const ALTOS = { cubo: 0.94, alargado: 0.72, achatado: 0.8, pelota: 0.94, disco: 0.98, cono: 1.02 };
function montar(map, alto, extra = {}) {
  const ancho = alto * map.userData.w / map.userData.h;
  const c = cartaPapel(map, ancho, alto);
  c.g.userData = { carta: c.carta, mira: 1, gira: 0.55, lado: 1, ancho, alto, ...extra, _c: c };
  return c.g;
}

/** un cofre de papel. userData.abrir(true|false) lo abre o lo cierra */
export function nuevoRegalo({ forma = 'cubo', color = COLORES[0], lazo = LAZOS[0], estampado = 'liso' } = {}) {
  if (!FORMA[forma]) forma = 'cubo';
  const clave = [forma, color, lazo, estampado].join('|');
  const cerrado = textura(clave + '|0', () => dibujaCofre(forma, color, lazo, estampado, false));
  const alto = ALTOS[forma];
  const g = montar(cerrado, alto);
  g.userData.abrir = abierto => {
    const t = abierto ? textura(clave + '|1', () => dibujaCofre(forma, color, lazo, estampado, true)) : cerrado;
    cambiaDibujo(g.userData._c, t);
  };
  return g;
}

// ---------- los regalos de los Reyes ----------
const ORO = '#e6b84c', ORO_L = '#f6d98a', ORO_S = '#c4902f', ORO_F = '#a8782a';
function oroPieza(h, p, o = {}) {
  h.pieza(p, ORO, { ...o, relleno: x => {
    const g = x.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, 'rgba(255,245,200,.35)'); g.addColorStop(0.5, 'rgba(255,245,200,0)'); g.addColorStop(1, 'rgba(120,70,10,.18)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); o.relleno?.(x);
  } });
}
/** Melchor: un cofre dorado abierto, lleno de monedas */
export function regaloOro() {
  const t = textura('rey-oro', () => {
    const h = new Hoja([30, 30, 226, 232]), gran = '#8e3b4d';
    for (const x of [52, 180]) h.pieza(rr(x, 214, 24, 16, 4), ORO_F, { alto: 0.5 });
    // tapa abierta por dentro (granate, como el manto de Melchor)
    const tapa = new Path2D(); tapa.moveTo(44, 112); tapa.lineTo(44, 88); tapa.bezierCurveTo(44, 52, 212, 52, 212, 88); tapa.lineTo(212, 112); tapa.closePath();
    h.pieza(tapa, '#6d2b3a');
    h.recorta(tapa); h.pieza(rr(40, 56, 176, 10, 3), ORO_S, { alto: 0.4 }); h.suelta();
    h.linea([[44, 88], [44, 112]], 6, ORO_S, 0.3); h.linea([[212, 88], [212, 112]], 6, ORO_S, 0.3);
    resplandor(h, 128, 116, 96);
    // montón de monedas y joyas
    const mon = [[70, 118, 13], [94, 108, 14], [120, 102, 15], [146, 106, 14], [170, 112, 13], [186, 122, 12], [58, 128, 12], [108, 118, 13], [134, 116, 14], [160, 122, 13], [84, 124, 12]];
    for (const [x, y, r] of mon) { h.pieza(elipse(x, y, r, r * 0.92), ORO, { alto: 0.5 }); h.pieza(elipse(x, y, r * 0.62, r * 0.56), ORO_L, { alto: 0.15, filo: 0.5, sil: false }); }
    h.pieza(poli([[112, 92], [124, 80], [136, 92], [124, 104]]), '#c64a5e', { alto: 0.8 });
    h.pieza(elipse(162, 98, 8, 8), '#5b7fc4', { alto: 0.7 });
    h.pieza(elipse(86, 100, 7, 7), '#4f9a78', { alto: 0.7 });
    // cuerpo
    oroPieza(h, rr(44, 124, 168, 96, 8));
    h.pieza(rr(56, 138, 144, 70, 6), gran, { alto: 0.4 });
    h.pieza(estrella(128, 173, 20), ORO_L, { alto: 0.6 });
    for (const x of [44, 204]) oroPieza(h, rr(x, 124, 8, 96, 3), { alto: 0.4 });
    oroPieza(h, rr(40, 118, 176, 12, 4), { alto: 0.7 });
    for (const [x, y] of [[66, 150], [190, 150], [66, 196], [190, 196]]) h.pieza(elipse(x, y, 4, 4), ORO_L, { alto: 0.4 });
    for (const [a, b, r] of [[52, 78, 7], [204, 70, 6], [128, 52, 8], [170, 60, 5]]) h.pieza(estrella(a, b, r, 4, 0.3), '#fbe6a2', { alto: 0.5 });
    return h.termina();
  });
  return montar(t, 0.66, { rey: 'melchor' });
}
/** Gaspar: un incensario dorado (el humo lo pone la escena) */
export function regaloIncienso() {
  const caja = [54, 18, 202, 232];
  const t = textura('rey-incienso', () => {
    const h = new Hoja(caja), azul = '#5c6494';
    // cadenas
    for (const [a, b] of [[[128, 30], [78, 132]], [[128, 30], [178, 132]], [[128, 30], [128, 86]]]) h.linea([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], 3, ORO_S, 0.3);
    oroPieza(h, elipse(128, 30, 10, 10), { alto: 0.6 });
    h.pieza(elipse(128, 30, 4.5, 4.5), '#f4efe6', { alto: 0, filo: 0, sil: false });
    // pie y tallo
    oroPieza(h, poli([[96, 226], [106, 206], [150, 206], [160, 226]]));
    oroPieza(h, rr(118, 176, 20, 34, 5), { alto: 0.6 });
    oroPieza(h, elipse(128, 180, 18, 7), { alto: 0.5 });
    // cuenco
    const cuenco = new Path2D(); cuenco.moveTo(72, 132); cuenco.bezierCurveTo(72, 172, 100, 184, 128, 184); cuenco.bezierCurveTo(156, 184, 184, 172, 184, 132); cuenco.closePath();
    oroPieza(h, cuenco);
    h.recorta(cuenco); h.pieza(rr(60, 146, 140, 14, 3), azul, { alto: 0.5 }); h.suelta();
    for (const x of [92, 110, 128, 146, 164]) h.pieza(elipse(x, 153, 3, 3), ORO_L, { alto: 0.2, filo: 0, sil: false });
    // tapa con agujeritos
    const tapa = new Path2D(); tapa.moveTo(78, 132); tapa.bezierCurveTo(78, 96, 178, 96, 178, 132); tapa.closePath();
    oroPieza(h, tapa, { alto: 0.8 });
    for (const [x, y] of [[104, 120], [128, 112], [152, 120], [116, 126], [140, 126]]) h.pieza(elipse(x, y, 3.4, 3.4), '#7a5220', { alto: 0, filo: 0, sil: false });
    oroPieza(h, rr(68, 128, 120, 10, 4), { alto: 0.7 });
    oroPieza(h, elipse(128, 94, 9, 9), { alto: 0.8 });
    h.pieza(estrella(128, 94, 5, 4, 0.35), '#fff3c8', { alto: 0, filo: 0, sil: false });
    return h.termina();
  });
  const alto = 0.72, y0 = caja[1] - 14, y1 = caja[3] + 14;
  return montar(t, alto, { rey: 'gaspar', humo: new THREE.Vector3(0, alto * (y1 - 96) / (y1 - y0), 0.03) });
}
/** Baltasar: un tarro de mirra, con asas y tapa */
export function regaloMirra() {
  const t = textura('rey-mirra', () => {
    const h = new Hoja([50, 24, 206, 232]), cuerpo = '#cf8a3e', rojo = '#9b3444';
    for (const s of [-1, 1]) h.linea([[128 + s * 44, 96], [128 + s * 66, 104], [128 + s * 64, 140], [128 + s * 52, 150]], 8, ORO_S, 0.5);
    oroPieza(h, poli([[100, 228], [108, 210], [148, 210], [156, 228]]));
    const jarra = new Path2D();
    jarra.moveTo(108, 84); jarra.bezierCurveTo(108, 100, 68, 112, 68, 152); jarra.bezierCurveTo(68, 196, 100, 214, 128, 214);
    jarra.bezierCurveTo(156, 214, 188, 196, 188, 152); jarra.bezierCurveTo(188, 112, 148, 100, 148, 84); jarra.closePath();
    h.pieza(jarra, cuerpo, { relleno: x => {
      const g = x.createLinearGradient(60, 0, 200, 0); g.addColorStop(0, 'rgba(255,230,180,.22)'); g.addColorStop(0.5, 'rgba(255,230,180,0)'); g.addColorStop(1, 'rgba(90,40,10,.18)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    } });
    h.recorta(jarra);
    h.pieza(rr(50, 140, 160, 26, 2), rojo, { alto: 0.5 });
    for (let i = 0; i < 7; i++) h.pieza(poli([[76 + i * 18, 166], [85 + i * 18, 178], [94 + i * 18, 166]]), ORO, { alto: 0.3 });
    oroPieza(h, rr(50, 134, 160, 7, 2), { alto: 0.4 }); oroPieza(h, rr(50, 164, 160, 5, 2), { alto: 0.4 });
    h.suelta();
    for (let i = 0; i < 5; i++) h.pieza(elipse(92 + i * 18, 153, 3.4, 3.4), ORO_L, { alto: 0.2, filo: 0, sil: false });
    oroPieza(h, rr(102, 78, 52, 12, 5), { alto: 0.7 });
    const tapa = new Path2D(); tapa.moveTo(106, 80); tapa.bezierCurveTo(106, 56, 150, 56, 150, 80); tapa.closePath();
    h.pieza(tapa, rojo, { alto: 0.8 });
    oroPieza(h, elipse(128, 52, 9, 9), { alto: 0.8 });
    h.pieza(poli([[128, 30], [135, 44], [128, 50], [121, 44]]), '#f1c65d', { alto: 0.6 });
    for (const [a, b, r] of [[76, 70, 6], [184, 80, 5]]) h.pieza(estrella(a, b, r, 4, 0.3), '#fbe6a2', { alto: 0.5 });
    return h.termina();
  });
  return montar(t, 0.78, { rey: 'baltasar' });
}

/** imagen (canvas) de un cofre, para mostrarlo en un formulario */
export function dibujoCofre(b, abierto = false) { return dibujaCofre(FORMA[b.forma] ? b.forma : 'cubo', b.color, b.lazo, b.estampado, abierto); }

// ---------- el buzón real y los sobres de las cartas ----------
export const SOBRES = ['#f4eee3', '#efe1c4', '#f2dcd6', '#dde5ee', '#e3e9d8', '#f0e3b8'];
export const LACRES = ['#b3413f', '#8e3b4d', '#58629b', '#c99a3a', '#3f6b4f', '#2f3545'];
function lacre(h, x, y, r, color) {
  const pts = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, q = r * (1 + 0.09 * Math.sin(i * 2.7) + 0.05 * Math.cos(i * 5.1)); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  h.pieza(poli(pts), color, { alto: 0.9 });
  h.pieza(elipse(x, y, r * 0.66, r * 0.66), mezcla(color, '#000000', 0.12), { alto: 0, filo: 0.6, sil: false });
  h.pieza(estrella(x, y, r * 0.45), mezcla(color, '#ffffff', 0.3), { alto: 0.15, filo: 0.3, sil: false });
}
function dibujaSobre(color, colorLacre, tipoEstampado) {
  const h = new Hoja([30, 66, 226, 196]), est = estampado(tipoEstampado, color);
  const cuerpo = rr(34, 70, 188, 122, 6);
  h.pieza(cuerpo, color, { relleno: est });
  h.recorta(cuerpo);
  h.pieza(poli([[30, 196], [128, 126], [226, 196]]), mezcla(color, '#5a4030', 0.07), { alto: 0.5, relleno: est });
  h.pieza(poli([[30, 66], [128, 142], [226, 66]]), mezcla(color, '#ffffff', 0.12), { alto: 0.8, relleno: est });
  h.suelta();
  // sello de correos con una corona
  h.pieza(rr(184, 80, 28, 32, 2), '#fbf8f1', { alto: 0.5 });
  h.pieza(rr(188, 84, 20, 24, 1), mezcla(colorLacre, '#ffffff', 0.35), { alto: 0.1, filo: 0.3, sil: false });
  h.pieza(poli([[191, 102], [191, 92], [194.5, 96], [198, 89], [201.5, 96], [205, 92], [205, 102]]), '#e0b352', { alto: 0.15, filo: 0.3, sil: false });
  lacre(h, 128, 140, 16, colorLacre);
  return h.termina(6);
}
function dibujaBuzon(conCartas) {
  const h = new Hoja([48, 18, 208, 300]);
  const ROJO = '#a8323f', ROJO_O = '#7f2531', ROJO_C = '#bf4854';
  h.pieza(rr(117, 214, 22, 76, 4), '#6f4a2e', { alto: 0.5 });
  h.pieza(rr(94, 282, 68, 16, 6), '#5a3b24', { alto: 0.6 });
  h.pieza(rr(66, 98, 124, 122, 10), ROJO);
  const techo = new Path2D(); techo.moveTo(58, 106); techo.bezierCurveTo(58, 56, 198, 56, 198, 106); techo.closePath();
  h.pieza(techo, ROJO_C, { alto: 0.8 });
  h.recorta(techo); for (const x of [92, 128, 164]) h.linea([[x, 50], [x, 106]], 2, ROJO_O, 0); h.suelta();
  oroPieza(h, rr(54, 100, 148, 12, 5), { alto: 0.7 });
  // corona
  oroPieza(h, poli([[104, 60], [100, 34], [114, 46], [128, 26], [142, 46], [156, 34], [152, 60]]), { alto: 0.9 });
  for (const [x, y] of [[100, 32], [128, 24], [156, 32]]) oroPieza(h, elipse(x, y, 5, 5), { alto: 0.7 });
  h.pieza(poli([[128, 40], [134, 48], [128, 56], [122, 48]]), '#c64a5e', { alto: 0.5 });
  // ranura (con cartas asomando si ya hay)
  oroPieza(h, rr(82, 118, 92, 26, 9), { alto: 0.7 });
  h.pieza(rr(90, 125, 76, 11, 5), '#2a1a14', { alto: 0, sil: false });
  if (conCartas) {
    h.pieza(poli([[100, 131], [102, 108], [130, 104], [131, 131]]), '#f7f0e0', { alto: 0.6, sil: false });
    h.pieza(poli([[124, 131], [128, 110], [154, 113], [152, 131]]), '#f0dcd6', { alto: 0.6, sil: false });
    h.pieza(elipse(140, 122, 4, 4), '#b3413f', { alto: 0.3, sil: false });
    oroPieza(h, rr(86, 131, 84, 9, 4), { alto: 0.5 });
  }
  // placa
  h.pieza(rr(78, 154, 100, 50, 7), '#f7efdc', { alto: 0.7 });
  const x = h.x; x.save(); x.fillStyle = ROJO_O; x.textAlign = 'center';
  x.font = '700 17px Georgia, "Times New Roman", serif'; x.fillText('CARTAS', 128, 177);
  x.font = 'italic 13px Georgia, "Times New Roman", serif'; x.fillText('a los Reyes Magos', 128, 195); x.restore();
  for (const [a, b] of [[74, 120], [182, 120]]) h.pieza(estrella(a, b, 7), '#f1cd6a', { alto: 0.5, sil: false });
  oroPieza(h, rr(60, 212, 136, 12, 4), { alto: 0.6 });
  return h.termina();
}
/** el buzón real de la escena. userData.cartas(n) pone o quita las cartas que asoman */
export function nuevoBuzon(alto = 1.6) {
  const vacio = textura('buzon-0', () => dibujaBuzon(false));
  const g = montar(vacio, alto, { buzon: true, gira: 0.4 });
  g.userData.cartas = n => cambiaDibujo(g.userData._c, n > 0 ? textura('buzon-1', () => dibujaBuzon(true)) : vacio);
  return g;
}
/** un sobre de papel (para verlo volar hasta el buzón) */
export function nuevoSobre({ color = SOBRES[0], lazo = LACRES[0], estampado = 'liso' } = {}) {
  const t = textura(['sobre', color, lazo, estampado].join('|'), () => dibujaSobre(color, lazo, estampado));
  const g = montar(t, 0.42);
  g.children.slice(1).forEach(o => { o.visible = false; });   // volando no tiene sombra en el suelo
  return g;
}
/** imagen (canvas) de lo que se está preparando: un cofre o, si es una carta, su sobre */
export function dibujoPrevia(b) { return b.tipo === 'carta' ? dibujaSobre(b.color, b.lazo, b.estampado) : dibujoCofre(b); }
