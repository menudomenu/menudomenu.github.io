// Portalito · lienzo para dibujar y utilidades de imagen
const FONDO = '#fffaf0';
export const PINTURAS = ['#2f2d38', '#8a3b3b', '#c0794f', '#d2ac5a', '#6f8a6a', '#5a7393', '#7d6b92', '#d6a4a0', '#7a5c48', '#fffaf0'];

export function lienzo(canvas) {
  const x = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  let color = PINTURAS[0], grosor = 8, pintando = false, ultimo = null, trazos = 0, tinta = 0;
  const historia = [];
  const limpia = () => { x.fillStyle = FONDO; x.fillRect(0, 0, W, H); };
  limpia();
  const punto = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    if (historia.length > 25) historia.shift();
    historia.push(x.getImageData(0, 0, W, H));
    pintando = true; ultimo = punto(e);
    x.fillStyle = color; x.beginPath(); x.arc(ultimo.x, ultimo.y, grosor / 2, 0, 7); x.fill();
    trazos++;
  });
  canvas.addEventListener('pointermove', e => {
    if (!pintando) return;
    const p = punto(e);
    x.strokeStyle = color; x.lineWidth = grosor; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(ultimo.x, ultimo.y);
    const m = { x: (ultimo.x + p.x) / 2, y: (ultimo.y + p.y) / 2 };
    x.quadraticCurveTo(ultimo.x, ultimo.y, m.x, m.y); x.lineTo(p.x, p.y); x.stroke();
    tinta += Math.hypot(p.x - ultimo.x, p.y - ultimo.y);
    ultimo = p;
  });
  const fin = () => { pintando = false; };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  return {
    color(c) { color = c; }, grosor(g) { grosor = g; },
    deshacer() { const h = historia.pop(); if (h) { x.putImageData(h, 0, 0); trazos = Math.max(0, trazos - 1); } },
    borrar() { historia.push(x.getImageData(0, 0, W, H)); limpia(); trazos = 0; tinta = 0; },
    vacio() { return trazos === 0; },
    /** cuánto se ha dibujado (px de trazo): una firma de verdad, no un puntito */
    tinta() { return trazos ? tinta : 0; },
    exporta(max = 520) { return comprime(canvas, max); }
  };
}

/** Pasa un canvas/imagen a JPEG pequeño (data URL) que quepa en la base de datos */
export function comprime(fuente, max = 640, limite = 150000) {
  const w0 = fuente.naturalWidth || fuente.width, h0 = fuente.naturalHeight || fuente.height;
  let s = Math.min(1, max / Math.max(w0, h0));
  for (let intento = 0; intento < 6; intento++) {
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
    const x = c.getContext('2d'); x.fillStyle = FONDO; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(fuente, 0, 0, c.width, c.height);
    for (const q of [0.82, 0.72, 0.6]) {
      const d = c.toDataURL('image/jpeg', q);
      if (d.length < limite) return d;
    }
    s *= 0.78;
  }
  throw new Error('La imagen es demasiado grande');
}

export function leeFoto(file) {
  return new Promise((ok, mal) => {
    if (!file || !/^image\//.test(file.type)) return mal(new Error('Eso no parece una imagen'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { try { ok(comprime(img, 680, 110000)); } catch (e) { mal(e); } URL.revokeObjectURL(url); };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No he podido leer esa foto (prueba con JPG o PNG)')); };
    img.src = url;
  });
}

/** recuadro para firmar a mano: tinta oscura sobre fondo transparente, exporta un PNG recortado */
export function firma(canvas) {
  const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  let pintando = false, ultimo = null, tinta = 0, grosor = 0;
  const punto = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, t: performance.now() }; };
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    pintando = true; ultimo = punto(e); grosor = 4.2;
    x.fillStyle = '#1f2440'; x.beginPath(); x.arc(ultimo.x, ultimo.y, 2, 0, 7); x.fill();
    canvas.dispatchEvent(new Event('firma'));
  });
  canvas.addEventListener('pointermove', e => {
    if (!pintando) return;
    const p = punto(e), d = Math.hypot(p.x - ultimo.x, p.y - ultimo.y);
    if (d < 1) return;
    // trazo de pluma: más fino cuanto más rápido
    const v = d / Math.max(1, p.t - ultimo.t), g = Math.max(1.8, Math.min(5, 5.2 - v * 1.6));
    grosor += (g - grosor) * 0.35;
    x.strokeStyle = '#1f2440'; x.lineWidth = grosor; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(ultimo.x, ultimo.y); x.lineTo(p.x, p.y); x.stroke();
    tinta += d; ultimo = p;
  });
  const fin = () => { pintando = false; };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  return {
    borrar() { x.clearRect(0, 0, W, H); tinta = 0; },
    tinta: () => tinta,
    /** PNG (data URL) recortado al trazo, con un poco de margen */
    exporta() {
      const d = x.getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
      if (x1 <= x0) return null;
      const m = 10; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
      const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
      c.getContext('2d').drawImage(canvas, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
      return c.toDataURL('image/png');
    }
  };
}
