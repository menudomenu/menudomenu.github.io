# Dibujo a mano (por coordenadas) de piezas de papel, sobre el motor de capas.
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from capas import Lamina, suave, hex2rgb

class Dib:
    """coordenadas en el espacio de la lámina de referencia (ox, oy = esquina), escala s -> pixeles finales"""
    def __init__(self, x0, y0, x1, y1, alto_final=560, px=2.0, ss=2, semilla=1):
        self.ox, self.oy = x0, y0
        self.s = alto_final / (y1 - y0) * px
        self.W, self.H = int(round((x1 - x0) * self.s)), int(round((y1 - y0) * self.s))
        self.px, self.ss = px, ss
        self.L = Lamina(self.H, self.W, px, semilla=semilla)
        self.sil = np.zeros((self.H, self.W), np.float32)

    def silueta(self, mask_cell, suav=1.2):
        """máscara de la figura de la lámina (coords de celda) llevada al lienzo"""
        h, w = mask_cell.shape
        x0, y0 = self.ox, self.oy
        im = Image.fromarray((mask_cell * 255).astype(np.uint8))
        im = im.transform((self.W, self.H), Image.AFFINE, (1 / self.s, 0, x0, 0, 1 / self.s, y0), resample=Image.BILINEAR)
        m = np.asarray(im, np.float32) / 255
        m = nd.gaussian_filter(m, suav * self.px * 1.5) > 0.5
        m = nd.binary_fill_holes(m)
        return nd.gaussian_filter(m.astype(np.float32), 0.6 * self.px)
    def _p(self, pts): return [((x - self.ox) * self.s * self.ss, (y - self.oy) * self.s * self.ss) for x, y in pts]
    def _m(self, f):
        im = Image.new('L', (self.W * self.ss, self.H * self.ss), 0); f(ImageDraw.Draw(im))
        return np.asarray(im.resize((self.W, self.H), Image.LANCZOS), np.float32) / 255.0

    # ---- formas ----
    def blob(self, pts, n=10): return self._m(lambda d: d.polygon(self._p(suave(pts, n)), fill=255))
    def poli(self, pts): return self._m(lambda d: d.polygon(self._p(pts), fill=255))
    def elip(self, cx, cy, rx, ry, ang=0):
        t = np.linspace(0, 2 * np.pi, 72, endpoint=False); c, s = np.cos(ang), np.sin(ang)
        pts = [(cx + rx * np.cos(a) * c - ry * np.sin(a) * s, cy + rx * np.cos(a) * s + ry * np.sin(a) * c) for a in t]
        return self.poli(pts)
    def linea(self, pts, ancho, curva=True, n=10):
        q = self._p(suave(pts, n, cerrado=False) if curva and len(pts) > 2 else pts); w = ancho * self.s * self.ss
        def f(d):
            d.line(q, fill=255, width=max(1, int(round(w))), joint='curve')
            for x, y in (q[0], q[-1]): d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)
        return self._m(f)
    def linea_var(self, pts, a0, a1, n=10):
        """trazo que se afina de a0 a a1 (pelo, cuernos, colas)"""
        P = suave(pts, n, cerrado=False); m = np.zeros((self.H, self.W), np.float32)
        N = len(P)
        izq, der = [], []
        for i, (x, y) in enumerate(P):
            j0, j1 = max(0, i - 1), min(N - 1, i + 1)
            dx, dy = P[j1][0] - P[j0][0], P[j1][1] - P[j0][1]; L = np.hypot(dx, dy) + 1e-9
            a = (a0 + (a1 - a0) * i / (N - 1)) / 2
            izq.append((x - dy / L * a, y + dx / L * a)); der.append((x + dy / L * a, y - dx / L * a))
        return self.poli(izq + der[::-1])
    def arco(self, cx, cy, r, a0, a1, ancho, ry=None):
        ry = ry or r; t = np.radians(np.linspace(a0, a1, 24))
        return self.linea([(cx + r * np.cos(a), cy + ry * np.sin(a)) for a in t], ancho, curva=False)

    # ---- piezas ----
    def pieza(self, m, color, alto=1.0, sil=True, **kw):
        self.L.capa(m, color, alto=alto, **kw)
        if sil: self.sil = np.maximum(self.sil, m)
        return m
    def rasgo(self, m, color='#3b2a22', alto=0.18):
        self.L.capa(m, color, alto=alto, volumen=0, filo=0.3)
    def imagen(self, reborde=10, **kw): return self.L.imagen(reborde=reborde, **kw)

def clip(m, por): return m * por
def menos(m, q): return np.clip(m - q, 0, 1)
def mas(*ms): return np.maximum.reduce(ms)

def compara(dib_img, ref, caja, salida, alto=480):
    """referencia | dibujo | superpuestos"""
    r = ref.crop(caja).convert('RGBA'); k = alto / r.height
    r = r.resize((int(r.width * k), alto))
    d = dib_img.copy(); d = d.resize((int(d.width * alto / d.height), alto))
    W = r.width * 2 + d.width + 40
    out = Image.new('RGB', (W, alto + 20), (228, 214, 190))
    out.paste(r, (10, 10)); out.paste(d, (r.width + 20, 10), d)
    sup = r.copy(); dd = d.resize(r.size); dd.putalpha(Image.fromarray((np.asarray(dd)[..., 3] * 0.55).astype(np.uint8)))
    sup.alpha_composite(dd); out.paste(sup, (r.width + d.width + 30, 10))
    out.save(salida)
