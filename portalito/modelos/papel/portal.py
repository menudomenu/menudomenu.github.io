# El portal, dibujado desde cero en papel por capas: fachada (postes, viga, frontón, tejado de paja) y pared del fondo.
import sys, os, json
import numpy as np
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from capas import Lamina, suave

class P:
    """lienzo en pixeles finales (x, y), supermuestreado"""
    def __init__(self, w, h, px=2.0, semilla=1):
        from dibujo import Dib
        self.D = Dib(0, 0, w, h, h, px=px, semilla=semilla)
    def __getattr__(self, k): return getattr(self.D, k)

rng = np.random.default_rng(12)
MAD, MAD_O, MAD_C, MAD_F = '#8f5c37', '#73472a', '#a8734a', '#5f3b24'
PAJA, PAJA_O, PAJA_C, PAJA_F = '#dcb569', '#c29a4d', '#ecce8a', '#ad853f'

def tablon(D, x0, y0, x1, y1, col, vetas=2, sil=True, alto=0.8):
    m = D.poli([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
    D.pieza(m, col, alto=alto, sil=sil)
    for i in range(vetas):
        if x1 - x0 > y1 - y0:
            y = y0 + (y1 - y0) * (0.3 + 0.4 * rng.random()); xa = x0 + (x1 - x0) * rng.random() * 0.3; xb = x1 - (x1 - x0) * rng.random() * 0.3
            D.pieza(D.linea([(xa, y), ((xa + xb) / 2, y + 2), (xb, y - 1)], 2.2) * m, MAD_O if col != MAD_O else MAD_F, alto=0.08, volumen=0, grad=0, sil=False)
        else:
            x = x0 + (x1 - x0) * (0.3 + 0.4 * rng.random()); ya = y0 + (y1 - y0) * rng.random() * 0.25; yb = y1 - (y1 - y0) * rng.random() * 0.25
            D.pieza(D.linea([(x, ya), (x + 2, (ya + yb) / 2), (x - 1, yb)], 2.2) * m, MAD_O if col != MAD_O else MAD_F, alto=0.08, volumen=0, grad=0, sil=False)
    return m

def viga(D, a, b, g, col=MAD, alto=0.8):
    (x1, y1), (x2, y2) = a, b
    dx, dy = x2 - x1, y2 - y1; L = np.hypot(dx, dy); nx, ny = -dy / L * g / 2, dx / L * g / 2
    m = D.poli([(x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny)])
    D.pieza(m, col, alto=alto)
    D.pieza(D.linea([(x1 + nx * 0.2 + dx * 0.1, y1 + ny * 0.2 + dy * 0.1), (x2 + nx * 0.2 - dx * 0.1, y2 + ny * 0.2 - dy * 0.1)], 2) * m, MAD_O, alto=0.08, volumen=0, grad=0, sil=False)
    return m

def fila_paja(D, p0, p1, grosor, tono, n=11, amp=16, alto=0.8, semilla=0):
    """banda de paja a lo largo de p0->p1, con el borde de abajo en flecos redondeados y briznas"""
    r = np.random.default_rng(semilla)
    (x0, y0), (x1, y1) = p0, p1
    dx, dy = x1 - x0, y1 - y0; L = np.hypot(dx, dy); ux, uy = dx / L, dy / L
    nx, ny = -uy, ux
    if ny < 0: nx, ny = -nx, -ny          # normal hacia abajo
    arriba = [(x0 - nx * grosor * 0.5, y0 - ny * grosor * 0.5), (x1 - nx * grosor * 0.5, y1 - ny * grosor * 0.5)]
    abajo = []
    for i in range(n * 4 + 1):
        t = i / (n * 4); k = (i % 4) / 4.0
        bul = np.sin(k * np.pi) * amp * (0.8 + 0.4 * r.random())
        abajo.append((x0 + dx * t + nx * (grosor * 0.5 + bul), y0 + dy * t + ny * (grosor * 0.5 + bul)))
    m = D.poli(arriba + abajo[::-1])
    D.pieza(m, tono, alto=alto)
    # briznas: trazos finos en la dirección de caída, juntados en dos piezas (claras y oscuras)
    def briznas(n):
        def f(d):
            for i in range(n):
                t = r.random(); u = r.random()
                cx = x0 + dx * t + nx * (grosor * (u - 0.45)); cy = y0 + dy * t + ny * (grosor * (u - 0.45))
                l = 10 + r.random() * 16
                d.line(D._p([(cx, cy), (cx + nx * l, cy + ny * l)]), fill=255, width=max(1, int(2.6 * D.s * D.ss)))
        return D._m(f)
    D.pieza(briznas(int(L / 12)) * m, PAJA_C, alto=0.06, volumen=0, grad=0, filo=0.3, sil=False)
    D.pieza(briznas(int(L / 14)) * m, PAJA_F, alto=0.06, volumen=0, grad=0, filo=0.3, sil=False)
    return m

def fachada():
    W, H = 1000, 880
    Pz = P(W, H, semilla=71); D = Pz.D
    SUELO = H
    # postes
    for x in (150, 786):
        tablon(D, x, 380, x + 64, SUELO - 4, MAD, vetas=3)
        D.pieza(D.poli([(x + 44, 390), (x + 60, 390), (x + 60, SUELO - 10), (x + 44, SUELO - 10)]), MAD_O, alto=0.15, volumen=0, sil=False)
        D.pieza(D.poli([(x - 6, SUELO - 30), (x + 70, SUELO - 30), (x + 70, SUELO), (x - 6, SUELO)]), MAD_O, alto=0.5)   # zapata
    # tornapuntas y viga
    viga(D, (212, 520), (300, 416), 30); viga(D, (788, 520), (700, 416), 30)
    tablon(D, 96, 384, 904, 432, MAD_C, vetas=3, alto=0.9)
    D.pieza(D.poli([(96, 426), (904, 426), (904, 434), (96, 434)]), MAD_O, alto=0.1, volumen=0, sil=False)
    for x in (120, 880): D.pieza(D.elip(x, 408, 6, 6), '#4a3020', alto=0.2, volumen=0, sil=False)
    # tejado de paja: filas de abajo arriba (cada una pisa a la de abajo y le hace sombra)
    filas = 5
    for lado in (-1, 1):
        for f in range(filas - 1, -1, -1):
            t0 = f / filas
            # cada fila es una franja paralela al faldón
            ax, ay = 500, 70 + f * 64
            bx, by = 500 + lado * (490 - f * 6), 380 + f * 20 + 38
            tono = [PAJA, PAJA_C, PAJA_O, PAJA, PAJA_C][f]
            fila_paja(D, (ax - lado * 14, ay + 40), (bx, by - 40 + f * 4), 78, tono, n=9 - f // 2, amp=18, alto=0.8, semilla=f * 7 + (lado > 0))
    # caballete: haz de paja atado
    D.pieza(D.blob([(420, 96), (460, 56), (500, 44), (540, 56), (580, 96), (540, 102), (500, 96), (460, 102)]), PAJA_O, alto=0.9)
    D.pieza(D.blob([(470, 40), (500, 22), (530, 40), (524, 92), (500, 100), (476, 92)]), PAJA, alto=0.9)
    for x in (486, 514): D.pieza(D.linea([(x, 44), (x, 92)], 2.4), PAJA_F, alto=0.05, volumen=0, grad=0, sil=False)
    D.pieza(D.poli([(474, 60), (526, 60), (526, 72), (474, 72)]), '#9c4b3a', alto=0.3)
    return D

def guirnalda():
    W, H = 1000, 880
    D = P(W, H, semilla=74).D
    luces = []
    def cat(x0, x1, y, caida, n):
        pts = [(x0 + (x1 - x0) * t, y + caida * 4 * t * (1 - t)) for t in np.linspace(0, 1, 30)]
        D.pieza(D.linea(pts, 3.2, curva=False), '#3b2a22', alto=0, volumen=0, grad=0)
        for t in np.linspace(0, 1, n + 2)[1:-1]:
            bx, by = x0 + (x1 - x0) * t, y + caida * 4 * t * (1 - t)
            D.pieza(D.linea([(bx, by), (bx, by + 8)], 4, curva=False), '#3b2a22', alto=0.1, volumen=0, grad=0)
            D.pieza(D.elip(bx, by + 17, 9.5, 11), '#ffe7a3', alto=0.35, volumen=0.3)
            D.pieza(D.elip(bx - 2.5, by + 14, 3, 3.5), '#fffbe8', alto=0.05, volumen=0, grad=0, sil=False)
            luces.append((bx / W, (by + 17) / H))
    cat(214, 500, 440, 46, 6); cat(500, 786, 440, 46, 6)
    return D, luces

def fondo():
    W, H = 900, 560
    D = P(W, H, semilla=72).D
    tonos = ['#6a4329', '#5d3a23', '#74492c', '#633f27']
    x = 0; i = 0
    while x < W:
        w = 56 + rng.integers(0, 22)
        top = 10 + rng.integers(0, 24)
        m = D.poli([(x, top), (x + w, top + rng.integers(-6, 6)), (x + w, H), (x, H)])
        D.pieza(m, tonos[i % 4], alto=0 if i == 0 else 0.3)
        for k in range(2):
            xx = x + w * (0.3 + 0.4 * rng.random())
            D.pieza(D.linea([(xx, top + 30 + rng.random() * 60), (xx + 3, top + 200 + rng.random() * 200)], 2) * m, '#4f311e', alto=0.05, volumen=0, grad=0, sil=False)
        for yy in (top + 40, H - 160):
            D.pieza(D.elip(x + w / 2, yy, 3.2, 3.2), '#3c2516', alto=0.1, volumen=0, grad=0, sil=False)
        x += w; i += 1
    # luz cálida del farol sobre la pared
    yy, xx = np.mgrid[0:D.H, 0:D.W]
    cx, cy = W * 0.55 * D.s, H * 0.58 * D.s
    g = np.exp(-(((xx - cx) / (W * 0.42 * D.s)) ** 2 + ((yy - cy) / (H * 0.55 * D.s)) ** 2))
    D.L.rgb *= (1 + 0.55 * g)[..., None]
    D.L.rgb += (np.array([40, 22, 0]) * g[..., None])
    # vallas
    for y in (300, 392):
        tablon(D, 0, y, W, y + 34, MAD, vetas=4, alto=0.8)
    for x in (120, 450, 780):
        tablon(D, x - 16, 270, x + 16, H, MAD_C, vetas=2, alto=0.9)
    # paja por el suelo y un fardo
    paja = D.blob([(0, 500), (120, 470), (300, 490), (520, 476), (720, 494), (900, 480), (900, 560), (0, 560)])
    D.pieza(paja, PAJA_O, alto=0.8)
    r = np.random.default_rng(3)
    for i in range(160):
        x0 = r.random() * W; y0 = 480 + r.random() * 70; a = -np.pi / 2 + (r.random() - 0.5) * 1.6; l = 14 + r.random() * 20
        D.pieza(D.linea_var([(x0, y0), (x0 + np.cos(a) * l, y0 + np.sin(a) * l)], 4, 1.2), PAJA_C if i % 2 else PAJA, alto=0.15, volumen=0, grad=0)
    D.pieza(D.blob([(20, 470), (40, 410), (150, 398), (200, 420), (210, 500), (30, 506)]), PAJA, alto=0.9)
    for y in (430, 470): D.pieza(D.linea([(30, y), (205, y - 6)], 4), '#9c4b3a', alto=0.2, volumen=0)
    return D

def pespunte(D, pts, color, ancho=2.2, paso=13, hueco=0.45, cerrado=True):
    """costura de fieltro: rayitas a lo largo de un contorno"""
    P = list(pts) + ([pts[0]] if cerrado else [])
    L = [0]
    for i in range(1, len(P)): L.append(L[-1] + np.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    def punto(d):
        j = max(1, min(len(P) - 1, int(np.searchsorted(L, d))))
        t = (d - L[j - 1]) / max(1e-6, L[j] - L[j - 1])
        return (P[j - 1][0] + (P[j][0] - P[j - 1][0]) * t, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * t)
    m = np.zeros((D.H, D.W), np.float32)
    d = paso * 0.3
    while d + paso * (1 - hueco) < L[-1]:
        m = np.maximum(m, D.linea([punto(d), punto(d + paso * (1 - hueco))], ancho, curva=False)); d += paso
    D.pieza(m, color, alto=0.08, volumen=0, filo=0.2, grad=0, sil=False)

def estrella_pts(cx, cy, rayos, ri, giro=0.0):
    """estrella de rayos de distinto largo (lista de radios, empezando arriba), con los valles a radio ri"""
    n = len(rayos); pts = []
    for i, R in enumerate(rayos):
        a = -np.pi / 2 + giro + i * 2 * np.pi / n
        pts.append((cx + np.cos(a) * R, cy + np.sin(a) * R))
        a2 = a + np.pi / n
        pts.append((cx + np.cos(a2) * ri, cy + np.sin(a2) * ri))
    return pts

def redondea(pts, r=0.18):
    """puntas un poco romas, como recortadas a tijera"""
    out = []
    n = len(pts)
    for i, p in enumerate(pts):
        if i % 2: out.append(p); continue
        a, c = pts[i - 1], pts[(i + 1) % n]
        out += [(p[0] + (a[0] - p[0]) * r * 0.35, p[1] + (a[1] - p[1]) * r * 0.35), p, (p[0] + (c[0] - p[0]) * r * 0.35, p[1] + (c[1] - p[1]) * r * 0.35)]
    return out

def estrella():
    """la estrella de Belén: ocho rayos (el de abajo más largo, señalando el portal) y una cola de cometa
    de tiras de papel onduladas, todo en capas planas con costuras de fieltro"""
    W, H = 760, 420
    D = P(W, H, semilla=74).D
    ORO_O, ORO, ORO_C, CREMA, COST = '#d39a35', '#ebb846', '#f5d27a', '#fbe8b4', '#b98227'
    cx, cy = 210, 200
    # cola: tres tiras onduladas que salen de detrás de la estrella hacia arriba a la derecha
    def tira(y0, grueso, col, ondas, fase, fin):
        N = 40; arriba, abajo = [], []
        for k in range(N + 1):
            t = k / N
            x = cx + t * (fin[0] - cx)
            y = cy - 10 + y0 * (1 - t * 0.2) + t * (fin[1] - cy + 10) + np.sin(t * np.pi * ondas + fase) * 10 * t
            g = grueso * min(1, t / 0.18) ** 0.6 * (1 - t) ** 0.8 + 2.5
            arriba.append((x, y - g / 2)); abajo.append((x, y + g / 2))
        return arriba, abajo
    tiras = [(-18, 56, ORO_O, 2.2, 0.4, (735, 66)), (10, 46, ORO, 2.6, 1.6, (700, 128)), (-34, 30, ORO_C, 2.0, 2.4, (660, 30))]
    for y0, g, col, on, fa, fin in tiras:
        ar, ab = tira(y0, g, col, on, fa, fin)
        D.pieza(D.blob(ar + ab[::-1], 2), col, alto=0.7)
        mid = [((x1 + x2) / 2, (y1 + y2) / 2) for (x1, y1), (x2, y2) in zip(ar, ab)][3:-6]
        pespunte(D, mid, mezcla(col, '#8a5a1a', 0.35), 2.0, 14, 0.5, cerrado=False)
    # confeti de papel en la cola
    for (x, y, r) in ((430, 92, 7), (520, 160, 5.5), (600, 86, 6), (470, 196, 4.5), (660, 150, 4.5), (560, 40, 4)):
        D.pieza(D.elip(x, y, r, r), CREMA, alto=0.4)
    # estrella: capa de atrás (oscura), capa principal y estrellita interior clara
    rayos = [128, 64, 112, 64, 178, 64, 112, 64]
    atras = redondea(estrella_pts(cx, cy, [r + 12 for r in rayos], 44))
    D.pieza(D.blob(atras, 2), ORO_O, alto=0.9)
    frente = redondea(estrella_pts(cx, cy, rayos, 36))
    D.pieza(D.blob(frente, 2), ORO, alto=0.7)
    pespunte(D, estrella_pts(cx, cy, [r - 14 for r in rayos], 28), COST, 2.2, 12, 0.45)
    D.pieza(D.blob(redondea(estrella_pts(cx, cy, [50, 26, 44, 26, 56, 26, 44, 26], 18)), 2), ORO_C, alto=0.5)
    D.pieza(D.elip(cx, cy, 13, 13), CREMA, alto=0.4)
    # destellos sueltos
    for (x, y, s_) in ((60, 62, 14), (372, 40, 12), (60, 330, 10)):
        m = D.poli([(x, y - s_), (x + s_ * 0.26, y - s_ * 0.26), (x + s_, y), (x + s_ * 0.26, y + s_ * 0.26), (x, y + s_), (x - s_ * 0.26, y + s_ * 0.26), (x - s_, y), (x - s_ * 0.26, y - s_ * 0.26)])
        D.pieza(m, ORO_C, alto=0.5)
    return D, (cx / W, cy / H)

def mezcla(a, b, t):
    ha = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; hb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * t):02x}' for x, y in zip(ha, hb))

if __name__ == '__main__':
    out = '/tmp/claude-0/s/017467961328/scratchpad/'
    Df = fachada(); Df.imagen(8).save(out + 'portal_frente.png')
    Dg, luces = guirnalda(); Dg.imagen(0).save(out + 'portal_guirnalda.png')
    fondo().imagen(0).save(out + 'portal_fondo.png')
    De, c = estrella(); De.imagen(12).save(out + 'portal_estrella.png')
    print(len(luces), c)
