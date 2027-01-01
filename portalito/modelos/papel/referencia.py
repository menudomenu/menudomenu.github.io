# La hoja de referencia con los dibujos originales del belén (4 columnas x 3 filas) y cómo separar cada figura del fondo.
# La hoja no está en el repo: pon su ruta en PORTALITO_HOJA (por defecto, hoja.png junto a este archivo).
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HOJA = os.environ.get('PORTALITO_HOJA', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hoja.png'))

def celda(hoja, r, c, filas=3, cols=4, corte=0.87, margen=0):
    im = np.array(Image.open(hoja).convert('RGB'))
    cw, ch = im.shape[1] // cols, im.shape[0] // filas
    return im[r * ch:r * ch + int(ch * corte), c * cw + margen:(c + 1) * cw - margen]

def quita_fondo(cell, sombra=False):
    """fondo blanco/gris claro neutro, por relleno desde los bordes"""
    c = cell.astype(np.int16)
    mn = c.min(2); mx = c.max(2)
    cand = (mn > 140) & ((mx - mn) < 16)
    if sombra:  # la sombra de apoyo (gris cálido) de la franja de abajo
        abajo = np.zeros(cand.shape, bool); abajo[int(cand.shape[0] * 0.62):] = True
        cand |= abajo & (mn > 170) & ((mx - mn) < 30)
    lab, n = nd.label(cand)
    borde = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fg = nd.binary_opening(~np.isin(lab, list(borde)), iterations=2)
    lab, n = nd.label(fg)
    if n > 1:
        tam = nd.sum(fg, lab, range(1, n + 1)); grande = tam.max()
        fg = np.isin(lab, [i + 1 for i, t in enumerate(tam) if t > grande * 0.04])
    return nd.binary_fill_holes(fg)
