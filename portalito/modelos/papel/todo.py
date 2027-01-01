# Genera todos los recortables en estilo 2D plano con contorno.
# Paso 1 (python): recorte + tintas planas -> SVG   |  paso 2 (node): SVG -> PNG  |  paso 3 (python): reborde -> WebP
import sys, os, json, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papel import quita_fondo, con_reborde, UP, ARTE
from plano import plano

TMP = '/tmp/claude-0/s/017467961328/scratchpad/todo_svg/'
SAL = '/home/user/menudomenu.github.io/portalito/img/papel/'
os.makedirs(TMP, exist_ok=True); os.makedirs(SAL, exist_ok=True)
piezas = {}

def recorta(cell, sombra=False):
    fg = quita_fondo(cell, sombra)
    ys, xs = np.where(fg); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return cell[y0:y1, x0:x1], fg[y0:y1, x0:x1]

def pieza(nombre, rgb, m, alto=560, k=10, escala=2, grosor=2.2):
    svg, tam = plano(rgb, m, escala, k, grosor)
    open(TMP + nombre + '.svg', 'w').write(svg)
    piezas[nombre] = {'alto': alto}

def paso1():
    hoja = np.array(Image.open(UP + 'dbda3a50-image.png').convert('RGB'))
    cw, ch = hoja.shape[1] // 4, hoja.shape[0] // 3
    nombres = [['maria', 'jose', 'nino', 'buey'], ['mula', 'melchor', 'gaspar', 'baltasar'],
               ['camello-melchor', 'camello-gaspar', 'camello-baltasar', 'oveja']]
    for r in range(3):
        for c in range(4):
            rgb, m = recorta(hoja[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw][:int(ch * 0.87)], 'camello' in nombres[r][c])
            pieza(nombres[r][c], rgb, m, 440 if nombres[r][c] in ('nino', 'oveja') else 560)
    h2 = np.array(Image.open(UP + 'c9513ef5-image.png').convert('RGB'))
    pw = h2.shape[1] // 3
    for i, n in enumerate(['jinete-melchor', 'jinete-gaspar', 'jinete-baltasar']):
        rgb, m = recorta(h2[:int(h2.shape[0] * 0.87), i * pw + 12:(i + 1) * pw - 12], True)
        pieza(n, rgb, m, 600, escala=2)
    h3 = np.array(Image.open(UP + '7e0dfaad-image.png').convert('RGB'))
    fila = h3[h3.shape[0] // 2 + 8:, :]; cw3 = h3.shape[1] // 6
    for i, n in enumerate(['oveja-tumbada', 'oveja-pie', 'oveja-atras']):
        rgb, m = recorta(fila[:int(fila.shape[0] * 0.86), i * cw3 + 10:(i + 1) * cw3 - 10])
        pieza(n, rgb, m, 400, escala=3)
    # la cabaña, sin la familia (hueco rellenado: quedan las vallas del fondo)
    base = np.array(Image.open(ARTE + 'belen-base.png').convert('RGBA'))
    H, W = base.shape[:2]; s = 1.3333; ox = 740
    X, Y = np.meshgrid(np.arange(W), np.arange(H)); px = (X - ox) / s; py = Y / s
    hueco = (px > 141) & (px < 586) & (py > 432) & (py < 700)
    # los postes se quedan
    rgb = base[:, :, :3].copy()
    hu = hueco.astype(np.uint8) * 255
    rgb = cv2.inpaint(rgb, hu, 9, cv2.INPAINT_TELEA)
    ycut = np.where((px > 100) & (px < 648), 652, 548)
    m = (base[:, :, 3] > 128) & (py < ycut) & (px > 20) & (px < 730)
    m = nd.binary_fill_holes(nd.binary_opening(m, iterations=2))
    x0, x1, y1 = int(ox + 20 * s), int(ox + 730 * s), int(655 * s)
    pieza('cabana', rgb[:y1, x0:x1], m[:y1, x0:x1], 1000, k=13, escala=1, grosor=3.0)

def paso3():
    meta = {}
    for n, d in json.load(open(TMP + 'piezas.json')).items():
        a = np.array(Image.open(TMP + n + '.png').convert('RGBA'))
        m = a[:, :, 3] > 110
        r = int(np.clip(max(m.shape) * 0.022, 12, 30))
        img = Image.fromarray(con_reborde(a[:, :, :3], m, r), 'RGBA')
        k = min(1.0, d['alto'] / img.height)
        if k < 1: img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
        img.save(SAL + n + '.webp', 'WEBP', quality=88, method=6)
        meta[n] = [img.width, img.height]
        print(n, img.size, os.path.getsize(SAL + n + '.webp') // 1024, 'KB')
    json.dump(meta, open(SAL + 'medidas.json', 'w'))

if __name__ == '__main__':
    if sys.argv[1] == '1':
        paso1(); json.dump(piezas, open(TMP + 'piezas.json', 'w'))
    else:
        paso3()
