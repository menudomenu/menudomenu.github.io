// Portalito · lienzo para dibujar y utilidades de imagen
const FONDO = '#fffaf0';
export const PINTURAS = ['#2f2d38', '#8a3b3b', '#c0794f', '#d2ac5a', '#6f8a6a', '#5a7393', '#7d6b92', '#d6a4a0', '#7a5c48', '#fffaf0'];

export function lienzo(canvas) {
  const x = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  let color = PINTURAS[0], grosor = 8, pintando = false, ultimo = null, trazos = 0;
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
    ultimo = p;
  });
  const fin = () => { pintando = false; };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  return {
    color(c) { color = c; }, grosor(g) { grosor = g; },
    deshacer() { const h = historia.pop(); if (h) { x.putImageData(h, 0, 0); trazos = Math.max(0, trazos - 1); } },
    borrar() { historia.push(x.getImageData(0, 0, W, H)); limpia(); trazos = 0; },
    vacio() { return trazos === 0; },
    exporta() { return comprime(canvas, 520); }
  };
}

/** Pasa un canvas/imagen a JPEG pequeño (data URL) que quepa en la base de datos */
export function comprime(fuente, max = 640) {
  const w0 = fuente.naturalWidth || fuente.width, h0 = fuente.naturalHeight || fuente.height;
  let s = Math.min(1, max / Math.max(w0, h0));
  for (let intento = 0; intento < 6; intento++) {
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
    const x = c.getContext('2d'); x.fillStyle = FONDO; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(fuente, 0, 0, c.width, c.height);
    for (const q of [0.82, 0.72, 0.6]) {
      const d = c.toDataURL('image/jpeg', q);
      if (d.length < 180000) return d;
    }
    s *= 0.78;
  }
  throw new Error('La imagen es demasiado grande');
}

export function leeFoto(file) {
  return new Promise((ok, mal) => {
    if (!file || !/^image\//.test(file.type)) return mal(new Error('Eso no parece una imagen'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { try { ok(comprime(img, 720)); } catch (e) { mal(e); } URL.revokeObjectURL(url); };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No he podido leer esa foto (prueba con JPG o PNG)')); };
    img.src = url;
  });
}
