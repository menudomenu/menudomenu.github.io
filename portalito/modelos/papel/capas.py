# Motor de "papel recortado por capas": cada capa es una pieza de cartulina de color plano.
# Sombra suave de cada pieza sobre las de debajo (luz arriba-izquierda), filo de luz/sombra en el canto,
# un poco de volumen cerca de los bordes, grano de papel y, al final, el reborde blanco troquelado.
import numpy as np
from scipy import ndimage as nd
from PIL import Image

LUZ = np.array([-1.0, -1.35]); LUZ /= np.hypot(*LUZ)   # de dónde viene la luz (x, y en imagen)
rng = np.random.default_rng(7)

def _mueve(a, dx, dy):
    return nd.shift(a, (dy, dx), order=1, mode='constant', cval=0.0)

def grano(shape, escala=1.0, fuerza=0.035, semilla=0):
    r = np.random.default_rng(semilla)
    g = nd.gaussian_filter(r.standard_normal(shape), 0.6 * escala) * 0.5
    g += nd.gaussian_filter(r.standard_normal(shape), 2.0 * escala) * 1.0
    g += nd.gaussian_filter(r.standard_normal(shape), 9 * escala) * 2.2
    g /= (g.std() + 1e-6)
    return 1.0 + g * fuerza

def hex2rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)

class Lamina:
    """Lienzo de trabajo. px = tamaño de un 'pixel final' en pixeles de trabajo (supermuestreo)."""
    def __init__(self, h, w, px=2.0, sombra=1.0, semilla=1):
        self.h, self.w, self.px = h, w, px
        self.rgb = np.zeros((h, w, 3), np.float32)
        self.a = np.zeros((h, w), np.float32)
        self.sombra = sombra
        self.g = grano((h, w), px, 0.012, semilla)
        self.n = 0

    def capa(self, m, color, alto=1.0, sombra=None, volumen=1.0, filo=1.0, textura=None, encima=None, grad=0.1):
        """m: máscara 0..1. color: '#hex', rgb (3,) o imagen (h,w,3). alto: cuánto 'despega' del papel de abajo.
        Trabaja solo en el recuadro de la pieza (más el margen de su sombra)."""
        px = self.px
        m = m.astype(np.float32)
        ys, xs = np.nonzero(m > 0.002)
        if len(xs) == 0: return
        mg = int((2.6 * alto + 3 * (1.6 + 1.6 * alto) + 8) * px) + 4
        y0, y1 = max(0, ys.min() - mg), min(self.h, ys.max() + mg + 1)
        x0, x1 = max(0, xs.min() - mg), min(self.w, xs.max() + mg + 1)
        sl = (slice(y0, y1), slice(x0, x1))
        mm = np.clip(m[sl], 0, 1)
        A = self.a[sl]; RGB = self.rgb[sl]
        k = (self.sombra if sombra is None else sombra) * alto
        if k > 0 and A.max() > 0:
            off = 2.6 * px * alto
            sh = _mueve(mm, -LUZ[0] * off, -LUZ[1] * off)
            sh = nd.gaussian_filter(sh, (1.6 + 1.6 * alto) * px)
            sh2 = nd.gaussian_filter(mm, 0.9 * px)
            fuerza = np.clip(sh * 0.46 * k + sh2 * 0.12 * k, 0, 0.65) * A
            if encima is not None: fuerza *= encima[sl]
            RGB *= (1 - fuerza)[..., None]
        c = hex2rgb(color) if isinstance(color, str) else np.asarray(color, np.float32)
        hh, ww = mm.shape
        col = np.broadcast_to(c, (hh, ww, 3)).astype(np.float32).copy() if c.ndim == 1 else c[sl].astype(np.float32).copy()
        if textura is not None: col *= (textura[sl][..., None] if textura.ndim == 2 else textura[sl])
        if grad:
            yy, xx = np.mgrid[y0:y1, x0:x1]
            q = -((xs) * LUZ[0] + (ys) * LUZ[1]); lo, hi = q.min(), q.max() + 1e-6
            t = np.clip((-(xx * LUZ[0] + yy * LUZ[1]) - lo) / (hi - lo), 0, 1)
            col *= (1 + grad * (0.45 - t))[..., None]
        if volumen > 0:
            dentro = nd.distance_transform_edt(mm > 0.5)
            cerca = np.exp(-dentro / (5.0 * px))
            luzlado = np.clip(mm - _mueve(mm, -LUZ[0] * 3 * px, -LUZ[1] * 3 * px), 0, 1)
            col *= (1 - 0.07 * volumen * cerca * (1 - luzlado))[..., None]
            col *= (1 + 0.05 * volumen * cerca * luzlado)[..., None]
        if filo > 0:
            e1 = np.clip(mm - _mueve(mm, -LUZ[0] * 1.3 * px, -LUZ[1] * 1.3 * px), 0, 1)
            e2 = np.clip(mm - _mueve(mm, LUZ[0] * 1.3 * px, LUZ[1] * 1.3 * px), 0, 1)
            col = col * (1 + 0.16 * filo * e1)[..., None] + 10 * filo * e1[..., None]
            col *= (1 - 0.13 * filo * e2)[..., None]
        col *= self.g[sl][..., None]
        self.rgb[sl] = RGB * (1 - mm[..., None]) + col * mm[..., None]
        self.a[sl] = np.maximum(A, mm)
        self.n += 1

    def imagen(self, reborde=0, final=None, fondo=None, recorta=True, pad=None):
        """devuelve RGBA uint8; reborde en pixeles finales (0 = sin troquel)"""
        rgb, a = self.rgb.copy(), self.a.copy()
        if reborde:
            px = self.px; r = reborde * px
            pad = int(r + 6 * px) if pad is None else int(pad * px)
            rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0))); a = np.pad(a, pad)
            fuera = nd.distance_transform_edt(a < 0.5)
            blanco = np.clip(r + 0.7 * px - fuera, 0, px) / px
            borde = np.clip(blanco - a, 0, 1)
            # el papel blanco del troquel, con su propio canto y una sombra suave del dibujo encima
            sh = _mueve(a, -LUZ[0] * 2.2 * px, -LUZ[1] * 2.2 * px); sh = nd.gaussian_filter(sh, 2.2 * px)
            papel = np.array([251, 248, 241], np.float32) * (1 - 0.16 * sh * (1 - a))[..., None]
            ext = blanco > 0.5
            e2 = np.clip(ext.astype(np.float32) - _mueve(ext.astype(np.float32), LUZ[0] * 1.5 * px, LUZ[1] * 1.5 * px), 0, 1)
            papel *= (1 - 0.12 * e2)[..., None]
            g = grano(a.shape, px, 0.008, 99)
            papel *= g[..., None]
            rgb = rgb * a[..., None] + papel * (1 - a[..., None])
            a = np.maximum(a, blanco)
            if recorta:
                ys, xs = np.where(a > 0.02)
                rgb = rgb[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        elif pad:
            q = int(pad * self.px)
            rgb = np.pad(rgb, ((q, q), (q, q), (0, 0))); a = np.pad(a, q)
        if fondo is not None:
            rgb = rgb * a[..., None] + hex2rgb(fondo) * (1 - a[..., None]); a = np.ones_like(a)
        img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8), 'RGBA')
        if final:
            k = final / img.height
            img = img.resize((max(1, round(img.width * k)), final), Image.LANCZOS)
        elif self.px != 1:
            img = img.resize((round(img.width / self.px), round(img.height / self.px)), Image.LANCZOS)
        return img

# ---------- utilidades de dibujo (máscaras suaves por supermuestreo) ----------
from PIL import ImageDraw

def lienzo_mascara(h, w, dibuja, ss=3):
    im = Image.new('L', (w * ss, h * ss), 0); d = ImageDraw.Draw(im)
    dibuja(d, ss)
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255.0

def bezier(pts, n=24):
    """curva por puntos de control estilo 'M x,y C ...': lista de segmentos cúbicos [(p0,p1,p2,p3),...]"""
    out = []
    for p0, p1, p2, p3 in pts:
        for t in np.linspace(0, 1, n, endpoint=False):
            u = 1 - t
            out.append(tuple(u ** 3 * np.array(p0) + 3 * u * u * t * np.array(p1) + 3 * u * t * t * np.array(p2) + t ** 3 * np.array(p3)))
    out.append(pts[-1][3])
    return out

def suave(pts, n=10, cerrado=True):
    """curva Catmull-Rom suave por los puntos dados"""
    P = np.array(pts, np.float64)
    if cerrado: P = np.vstack([P[-1], P, P[0], P[1]])
    else: P = np.vstack([P[0], P, P[-1]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    if not cerrado: out.append(P[-2])
    return [tuple(p) for p in out]

def poli(h, w, pts, ss=3):
    return lienzo_mascara(h, w, lambda d, s: d.polygon([(x * s, y * s) for x, y in pts], fill=255), ss)

def elipse(h, w, cx, cy, rx, ry, ss=3):
    return lienzo_mascara(h, w, lambda d, s: d.ellipse([(cx - rx) * s, (cy - ry) * s, (cx + rx) * s, (cy + ry) * s], fill=255), ss)

def trazo(h, w, pts, ancho, ss=3):
    def f(d, s):
        q = [(x * s, y * s) for x, y in pts]
        d.line(q, fill=255, width=max(1, int(ancho * s)), joint='curve')
        r = ancho * s / 2
        for x, y in (q[0], q[-1]): d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return lienzo_mascara(h, w, f, ss)
