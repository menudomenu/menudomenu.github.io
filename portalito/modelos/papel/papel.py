# Recortables de papel con reborde blanco a partir de las láminas del usuario.
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

UP = '/root/.claude/uploads/a7a4aeae-8134-5f35-8ff6-658441cdc011/'
ARTE = '/tmp/claude-0/s/017467961328/scratchpad/arte/'
SAL = sys.argv[1] if len(sys.argv) > 1 and __name__ == '__main__' else '/tmp/claude-0/s/017467961328/scratchpad/papel_prev/'
os.makedirs(SAL, exist_ok=True)
meta = {}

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
    fondo = np.isin(lab, list(borde))
    fg = ~fondo
    fg = nd.binary_opening(fg, iterations=2)
    # quedarse con las piezas grandes
    lab, n = nd.label(fg)
    if n > 1:
        tam = nd.sum(fg, lab, range(1, n + 1)); grande = tam.max()
        fg = np.isin(lab, [i + 1 for i, t in enumerate(tam) if t > grande * 0.04])
    fg = nd.binary_fill_holes(fg)
    return fg

def con_reborde(rgb, mask, r, sin_abajo=None, fundido=0):
    """añade reborde blanco de radio r (px) alrededor de la máscara, con un filo gris suave"""
    pad = r + 4
    rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
    mask = np.pad(mask, pad)
    dist = nd.distance_transform_edt(~mask)
    borde = dist <= r
    if sin_abajo is not None:
        sa = np.pad(sin_abajo, pad, mode='edge')
        borde &= ~sa
    a = np.clip(r + 0.8 - dist, 0, 1)
    a[mask] = 1.0
    if sin_abajo is not None: a[sa & ~mask] = 0
    out = rgb.astype(np.float32).copy()
    blanco = np.array([253, 251, 246], np.float32)
    filo = np.array([222, 214, 200], np.float32)
    w = (~mask)[:, :, None]
    t = np.clip((dist - (r - 1.6)) / 1.6, 0, 1)[:, :, None]
    out = np.where(w, blanco * (1 - t) + filo * t, out)
    # suaviza el contorno interior (antialias entre dibujo y reborde)
    soft = ndimage_soft(mask)
    out = np.where(w, out, out * soft[:, :, None] + blanco * (1 - soft[:, :, None]))
    if fundido:
        pass
    alpha = (a * 255).astype(np.uint8)
    img = np.dstack([out.clip(0, 255).astype(np.uint8), alpha])
    ys, xs = np.where(alpha > 0)
    return img[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def ndimage_soft(mask):
    f = nd.gaussian_filter(mask.astype(np.float32), 0.8)
    return np.clip(f * 1.6 - 0.3, 0, 1)

def guarda(nombre, img, alto_max=620, ancho_max=None):
    im = Image.fromarray(img, 'RGBA')
    k = min(1.0, alto_max / im.height, (ancho_max or 10 ** 6) / im.width)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(SAL + nombre + '.webp', 'WEBP', quality=90, method=6)
    meta[nombre] = {'w': im.width, 'h': im.height}
    print(nombre, im.size)

def figura(nombre, cell, r_rel=0.024, alto_max=620):
    fg = quita_fondo(cell)
    ys, xs = np.where(fg)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgb = cell[y0:y1, x0:x1]; m = fg[y0:y1, x0:x1]
    r = int(np.clip(max(m.shape) * r_rel, 8, 26))
    guarda(nombre, con_reborde(rgb, m, r), alto_max)

def principal():
    # 1) hoja de 12 figuras (4x3) — ya la teníamos recortada, pero se rehace con reborde
    hoja = np.array(Image.open(UP + 'dbda3a50-image.png').convert('RGB'))
    nombres = [['maria', 'jose', 'nino', 'buey'], ['mula', 'melchor', 'gaspar', 'baltasar'], ['camello-melchor', 'camello-gaspar', 'camello-baltasar', 'oveja']]
    cw = hoja.shape[1] // 4; ch = hoja.shape[0] // 3
    for r in range(3):
        for c in range(4):
            if nombres[r][c] in ('maria', 'jose', 'nino', 'buey', 'mula'): continue  # van dentro del portal
            figura(nombres[r][c], hoja[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw][:int(ch * 0.87)])

    # 2) Reyes montados (3 paneles)
    h2 = np.array(Image.open(UP + 'c9513ef5-image.png').convert('RGB'))
    pw = h2.shape[1] // 3
    for i, n in enumerate(['jinete-melchor', 'jinete-gaspar', 'jinete-baltasar']):
        figura(n, h2[:int(h2.shape[0] * 0.87), i * pw + 12:(i + 1) * pw - 12])

    # 3) ovejas (fila de abajo, tres primeras celdas)
    h3 = np.array(Image.open(UP + '7e0dfaad-image.png').convert('RGB'))
    fila = h3[h3.shape[0] // 2 + 8:, :]
    cw3 = h3.shape[1] // 6
    for i, n in enumerate(['oveja-tumbada', 'oveja-pie', 'oveja-atras']):
        figura(n, fila[:int(fila.shape[0] * 0.86), i * cw3 + 10:(i + 1) * cw3 - 10], alto_max=420)

    # 4) el portal con la Sagrada Familia, del diorama limpio
    base = np.array(Image.open(ARTE + 'belen-base.png').convert('RGBA'))
    H, W = base.shape[:2]
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    s = 1.3333; ox = 740
    px = (X - ox) / s
    ycut = np.where((px > 160) & (px < 662), 700, np.where((px > 95) & (px <= 160), 652, 540)) * s
    m = (base[:, :, 3] > 128) & (Y < ycut) & (px > 20) & (px < 730)
    m = nd.binary_opening(m, iterations=1)
    abajo = (Y >= ycut - 1)
    x0, x1 = int(ox + 20 * s), int(ox + 730 * s); y0, y1 = 0, int(705 * s)
    rgb = base[y0:y1, x0:x1, :3]; mm = m[y0:y1, x0:x1]; ab = abajo[y0:y1, x0:x1]
    img = con_reborde(rgb, mm, 18, sin_abajo=ab)
    # fundido suave del suelo de arena en el borde de abajo
    hh = img.shape[0]; fade = np.clip((hh - np.arange(hh)) / 22.0, 0, 1)
    img[:, :, 3] = (img[:, :, 3] * fade[:, None]).astype(np.uint8)
    guarda('portal', img, 1100, 1300)

    json.dump(meta, open(SAL + 'medidas.json', 'w'), indent=1)

if __name__ == '__main__':
    principal()
