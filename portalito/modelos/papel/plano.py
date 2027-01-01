# De figura "3D" a dibujo plano de papel recortado: tintas planas -> vector por capas -> sombra entre capas -> reborde.
import io, os, sys, json, subprocess
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from scipy.cluster.vq import kmeans2
from skimage import color as skc
from skimage.filters.rank import modal
from skimage.morphology import disk
import vtracer
sys.path.insert(0, os.path.dirname(__file__))
from papel import quita_fondo, con_reborde  # noqa  (papel.py no ejecuta nada al importar si se llama como módulo)

def tintas(rgb, mask, k=10, semilla=3, suav=7):
    """reduce a k tintas planas (k-means en Lab) y limpia manchitas"""
    lab = skc.rgb2lab(rgb / 255.0)
    for ch_ in range(3): lab[:, :, ch_] = nd.gaussian_filter(lab[:, :, ch_], 3.6)
    datos = lab[mask].astype(np.float64)
    # pesa más la luminosidad baja (ojos, contornos oscuros) para no perderlos
    np.random.seed(semilla)
    cent, et = kmeans2(datos, k, minit='++', seed=semilla, iter=30)
    lbl = np.full(mask.shape, 255, np.uint8); lbl[mask] = et.astype(np.uint8)
    lbl = modal(lbl, disk(suav), mask=mask)
    lbl[~mask] = 255
    out = np.zeros(rgb.shape, np.float64)
    c_rgb = (skc.lab2rgb(cent[None, :, :])[0] * 255)
    for i in range(k): out[lbl == i] = c_rgb[i]
    return out.clip(0, 255).astype(np.uint8), lbl

def a_svg(rgba, speckle=6):
    buf = io.BytesIO(); Image.fromarray(rgba, 'RGBA').save(buf, 'PNG')
    c = vtracer.Config()
    for k, v in dict(hierarchical='stacked', mode='spline', filter_speckle=speckle, color_precision=7, layer_difference=10,
                     corner_threshold=70, length_threshold=4.0, max_iterations=10, splice_threshold=45, path_precision=2).items():
        try: setattr(c, k, v)
        except Exception as e: print('config', k, e)
    return c.convert_bytes(buf.getvalue())

FUNDE_C, FUNDE_L = 7.0, 10.0

def sin_manchas(lbl, mask, area):
    """funde las zonas pequeñas con la zona vecina más cercana"""
    malo = np.zeros(lbl.shape, bool)
    for v in np.unique(lbl[mask]):
        cc, n = nd.label(lbl == v)
        if n == 0: continue
        tam = np.bincount(cc.ravel()); chico = tam < area; chico[0] = False
        malo |= chico[cc]
    malo &= mask
    if malo.any():
        _, (iy, ix) = nd.distance_transform_edt(malo | ~mask, return_indices=True)
        # el vecino más cercano que sea bueno y dentro de la figura
        bueno = ~malo & mask
        _, (iy, ix) = nd.distance_transform_edt(~bueno, return_indices=True)
        lbl = lbl.copy(); lbl[malo] = lbl[iy[malo], ix[malo]]
    return lbl

def plano(rgb, mask, escala=2, k=10, grosor=2.2):
    im = Image.fromarray(rgb).resize((rgb.shape[1] * escala, rgb.shape[0] * escala), Image.LANCZOS)
    m = np.array(Image.fromarray((mask * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)) > 127
    m = nd.binary_fill_holes(nd.binary_opening(m, iterations=2))
    orig = np.array(im)
    rgbp = np.array(im.filter(ImageFilter.MedianFilter(7)))
    _, lbl = tintas(rgbp, m, k)
    # menos sombras: funde tintas parecidas (misma tinta con luz y sombra)
    cents = {v: skc.rgb2lab(rgbp[(lbl == v) & m].mean(0)[None, None] / 255.0)[0, 0] for v in np.unique(lbl[m])}
    vs = sorted(cents, key=lambda v: -((lbl == v) & m).sum())
    destino = {}
    for v in vs:
        for w in vs:
            if w == v: break
            if destino.get(w, w) != w: continue
            a, b = cents[v], cents[w]
            if np.hypot(a[1] - b[1], a[2] - b[2]) < FUNDE_C and abs(a[0] - b[0]) < FUNDE_L:
                destino[v] = w; break
    for v, w in destino.items(): lbl[lbl == v] = w
    area = (m.sum() * 0.002)
    lbl = sin_manchas(lbl, m, area)
    # color de cada tinta = media del original en su zona (más fiel que el centro del k-means)
    pal = {}
    flat = np.zeros_like(orig)
    for v in np.unique(lbl[m]):
        z = (lbl == v) & m; pal[v] = rgbp[z].mean(0); flat[z] = pal[v]
    # rasgos finos y oscuros del original (ojos, boca, cejas) como tinta
    from skimage.morphology import closing
    L = skc.rgb2lab(orig / 255.0)[:, :, 0]
    th = closing(L, disk(5 * escala // 2)) - L
    tinta = (th > 12) & m & (L < 62)
    tinta = nd.binary_opening(tinta, iterations=1)
    lab_o = nd.label(tinta)[0]
    tam = np.bincount(lab_o.ravel()); quita = tam < 18 * escala; quita[0] = False
    tinta &= ~quita[lab_o]
    TINTA = np.array([58, 38, 30], np.float32)
    # líneas interiores solo entre zonas de distinto color (no entre luz y sombra del mismo)
    labp = {v: skc.rgb2lab(np.array(c, np.float64)[None, None] / 255.0)[0, 0] for v, c in pal.items()}
    def lejos(u, w):
        a, b = labp[u], labp[w]
        return np.hypot(a[1] - b[1], a[2] - b[2]) > 14 or abs(a[0] - b[0]) > 34
    borde = np.zeros(m.shape, bool)
    for dy, dx in ((0, 1), (1, 0)):
        b = np.roll(np.roll(lbl, dy, 0), dx, 1)
        dif = (lbl != b) & m & np.roll(np.roll(m, dy, 0), dx, 1)
        ys, xs = np.where(dif)
        par = {}
        for u, w in set(zip(lbl[ys, xs].tolist(), b[ys, xs].tolist())): par[(u, w)] = lejos(u, w)
        ok = np.array([par[(u, w)] for u, w in zip(lbl[ys, xs].tolist(), b[ys, xs].tolist())], bool)
        borde[ys[ok], xs[ok]] = True
    din = nd.distance_transform_edt(~borde)
    linea_i = din <= grosor * escala * 0.55
    dsil = nd.distance_transform_edt(m)
    linea_s = dsil <= grosor * escala
    flat = flat.astype(np.float32)
    flat = np.where(tinta[:, :, None], flat * 0.35 + TINTA * 0.65, flat)
    flat = np.where((linea_i & m)[:, :, None], flat * 0.3 + TINTA * 0.7, flat)
    flat = np.where((linea_s & m)[:, :, None], TINTA, flat)
    rgba = np.dstack([flat.clip(0, 255).astype(np.uint8), (m * 255).astype(np.uint8)])
    return a_svg(rgba), im.size
