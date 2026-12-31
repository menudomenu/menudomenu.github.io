# Escultura por campos de distancia (SDF): las piezas se funden con uniones suaves, como una figura de una sola pieza.
import numpy as np

F = np.float32

def V(*a): return np.array(a, dtype=F)

def elip(P, c, r):
    q = (P - V(*c)) / V(*r)
    k0 = np.linalg.norm(q, axis=1)
    k1 = np.linalg.norm(q / V(*r), axis=1)
    return (k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)).astype(F)

def esfera(P, c, r):
    return (np.linalg.norm(P - V(*c), axis=1) - r).astype(F)

def capsula(P, a, b, r):
    a = V(*a); b = V(*b); pa = P - a; ba = b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return (np.linalg.norm(pa - h[:, None] * ba, axis=1) - r).astype(F)

def cono_r(P, a, b, r1, r2):
    """cono redondeado entre a (radio r1) y b (radio r2) — Inigo Quilez"""
    a = V(*a); b = V(*b)
    ba = b - a; l2 = ba @ ba; rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1.0 / l2
    pa = P - a
    y = pa @ ba; z = y - l2
    xv = pa * l2 - y[:, None] * ba
    x2 = np.sum(xv * xv, axis=1); y2 = y * y * l2; z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d1 = np.sqrt(x2 + z2) * il2 - r2
    d2 = np.sqrt(x2 + y2) * il2 - r1
    d3 = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1
    out = np.where(np.sign(z) * a2 * z2 > k, d1, np.where(np.sign(y) * a2 * y2 < k, d2, d3))
    return out.astype(F)

def tubo(P, pts, radios):
    """tubo que cambia de grosor siguiendo una polilínea"""
    d = None
    for i in range(len(pts) - 1):
        di = cono_r(P, pts[i], pts[i + 1], radios[i], radios[i + 1])
        d = di if d is None else np.minimum(d, di)
    return d

def toro_z(P, c, R, r, esc=(1, 1)):
    q = P - V(*c)
    rxy = np.sqrt((q[:, 0] / esc[0]) ** 2 + (q[:, 1] / esc[1]) ** 2)
    return (np.sqrt((rxy - R) ** 2 + q[:, 2] ** 2) - r).astype(F)

def caja(P, c, h, r=0.0):
    q = np.abs(P - V(*c)) - V(*h) + r
    return (np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(np.max(q, axis=1), 0) - r).astype(F)

def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return (b * (1 - h) + a * h - k * h * (1 - h)).astype(F)

def smax(a, b, k):
    return -smin(-a, -b, k)

class Figura:
    """acumula piezas con etiqueta (material) y uniones suaves"""
    def __init__(self, P):
        self.P = P; self.d = np.full(len(P), 1e3, F); self.l = np.zeros(len(P), np.int16)
    def suma(self, d, etiqueta, k=0.0):
        nd = smin(self.d, d, k)
        self.l = np.where(d < self.d, np.int16(etiqueta), self.l)
        self.d = nd
    def pinta(self, d, etiqueta, k=0.0, margen=0.0):
        """suma una pieza que gana el color en su zona aunque se funda en forma"""
        nd = smin(self.d, d, k)
        self.l = np.where(d < margen, np.int16(etiqueta), np.where(d < self.d, np.int16(etiqueta), self.l))
        self.d = nd
    def resta(self, d, k=0.0):
        self.d = smax(self.d, -d, k)

def malla(construye, lo, hi, h, trozo=1_500_000):
    """evalúa la figura en una rejilla y extrae la superficie (marching cubes)"""
    from skimage.measure import marching_cubes
    lo = np.array(lo, F); hi = np.array(hi, F)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    xs = lo[0] + np.arange(n[0], dtype=F) * h; ys = lo[1] + np.arange(n[1], dtype=F) * h; zs = lo[2] + np.arange(n[2], dtype=F) * h
    vol = np.empty(n, F)
    # por láminas en x para no gastar demasiada memoria
    por = max(1, trozo // (n[1] * n[2]))
    Y, Z = np.meshgrid(ys, zs, indexing='ij')
    for i0 in range(0, n[0], por):
        i1 = min(n[0], i0 + por)
        X = np.repeat(xs[i0:i1], n[1] * n[2])
        P = np.stack([X, np.tile(Y.ravel(), i1 - i0), np.tile(Z.ravel(), i1 - i0)], axis=1).astype(F)
        f = construye(P)
        vol[i0:i1] = f.d.reshape(i1 - i0, n[1], n[2])
    verts, caras, normales, _ = marching_cubes(vol, 0.0, spacing=(h, h, h))
    verts = verts.astype(F) + lo
    f = construye(verts)
    return verts, caras, normales, f.l
