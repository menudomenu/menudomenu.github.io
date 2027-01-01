# Fondo "noche de Reyes" en papel recortado: cielo azul noche por capas que se calienta hacia el horizonte,
# luna, estrellas recortadas, montes lejanos, Belén dormido con ventanas encendidas, palmeras y dunas.
# Uso: noche.py ancho alto salida.png   (una versión apaisada y otra vertical para el móvil)
import sys, os
import numpy as np
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dibujo import Dib

def onda(W, y, amp, fases, x0=None, x1=None, n=110, periodos=(260, 110, 47)):
    x0 = -30 if x0 is None else x0; x1 = W + 30 if x1 is None else x1
    xs = np.linspace(x0, x1, n)
    ys = y + sum(a * np.sin(xs / p + f) for a, p, f in zip(amp, periodos, fases))
    return list(zip(xs, ys))

def estrella5(D, x, y, r, col, alto=0.45, ri=0.48, giro=0.0):
    pts = []
    for i in range(10):
        a = -np.pi / 2 + giro + i * np.pi / 5; q = r if i % 2 == 0 else r * ri
        pts.append((x + np.cos(a) * q, y + np.sin(a) * q))
    D.pieza(D.blob(pts, 3), col, alto=alto, sil=False, volumen=0.4, grad=0.12, filo=0.6)

def destello(D, x, y, s, col, alto=0.35):
    q = 0.24
    pts = [(x, y - s), (x + s * q, y - s * q), (x + s, y), (x + s * q, y + s * q), (x, y + s), (x - s * q, y + s * q), (x - s, y), (x - s * q, y - s * q)]
    D.pieza(D.poli(pts), col, alto=alto, sil=False, volumen=0, grad=0.15)

def luna(D, x, y, r):
    halo = D.elip(x, y, r * 2.3, r * 2.3)
    D.pieza(nd.gaussian_filter(halo, r * 0.9 * D.s) * 0.22, '#f3e7c4', alto=0, sil=False, volumen=0, filo=0, grad=0)
    disco = D.elip(x, y, r, r)
    mordisco = D.elip(x + r * 0.42, y - r * 0.2, r * 0.88, r * 0.9)
    m = np.clip(disco - mordisco, 0, 1)
    D.pieza(m, '#f6ebcb', alto=0.9, sil=False, grad=0.18)
    brillo = np.clip(D.elip(x - r * 0.12, y + r * 0.05, r * 0.78, r * 0.86) - D.elip(x + r * 0.32, y - r * 0.24, r * 0.84, r * 0.9), 0, 1)
    D.pieza(brillo * m, '#fdf6e2', alto=0.15, sil=False, filo=0.3, volumen=0.3)

def casas(D, rng, x0, x1, base, alto_max, col, ventana, cupula_col, densas=1.0, torre=None):
    """una fila de casitas de tejado plano con cúpulas; devuelve la máscara para el contorno"""
    piezas = []
    x = x0
    while x < x1:
        w = rng.uniform(34, 70); h = rng.uniform(0.45, 1.0) * alto_max
        piezas.append((x, w, h)); x += w * rng.uniform(0.72, 0.95)
    m = np.zeros((D.H, D.W), np.float32); vent = []
    for i, (x, w, h) in enumerate(piezas):
        m = np.maximum(m, D.poli([(x, base + 4), (x, base - h), (x + w, base - h), (x + w, base + 4)]))
        if rng.random() < 0.6:   # pretil del tejado
            m = np.maximum(m, D.poli([(x - 2, base - h + 5), (x - 2, base - h - 3), (x + w + 2, base - h - 3), (x + w + 2, base - h + 5)]))
        if rng.random() < 0.22 and w > 44:   # cúpula
            m = np.maximum(m, D.elip(x + w / 2, base - h, w * 0.32, w * 0.3))
            m = np.maximum(m, D.poli([(x + w / 2 - 1.5, base - h - w * 0.3 - 9), (x + w / 2 + 1.5, base - h - w * 0.3 - 9), (x + w / 2 + 1.5, base - h - w * 0.25), (x + w / 2 - 1.5, base - h - w * 0.25)]))
        for _ in range(int(rng.integers(0, 3) * densas + 0.5)):
            if rng.random() < 0.55:
                vx, vy = x + rng.uniform(8, w - 16), base - h + rng.uniform(12, max(14, h - 16))
                vent.append((vx, vy, rng.random() < 0.35))
    if torre:
        tx, tw, th = torre
        m = np.maximum(m, D.poli([(tx, base + 4), (tx, base - th), (tx + tw, base - th), (tx + tw, base + 4)]))
        m = np.maximum(m, D.poli([(tx - 4, base - th), (tx + tw / 2, base - th - tw * 1.2), (tx + tw + 4, base - th)]))
        vent.append((tx + tw / 2 - 4, base - th + 18, True))
    D.pieza(m, col, alto=0.8, sil=False, grad=0.06)
    for vx, vy, arco in vent:
        vm = D.poli([(vx, vy + 11), (vx, vy), (vx + 8, vy), (vx + 8, vy + 11)])
        if arco: vm = np.maximum(vm, D.elip(vx + 4, vy, 4, 4))
        D.pieza(nd.gaussian_filter(vm, 5 * D.s) * 0.55, ventana, alto=0, sil=False, volumen=0, filo=0, grad=0)
        D.pieza(vm, ventana, alto=0.25, sil=False, volumen=0.2, filo=0.4, grad=0.2)
    return m

def hoja_palma(D, p0, p1, p2, ancho):
    """hoja de palmera: nervio curvo (bezier) con foliolos en dientes de sierra"""
    n = 22; izq, der = [], []
    P = [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in np.linspace(0, 1, n)]
    for i, (x, y) in enumerate(P):
        j0, j1 = max(0, i - 1), min(n - 1, i + 1)
        dx, dy = P[j1][0] - P[j0][0], P[j1][1] - P[j0][1]; L = np.hypot(dx, dy) + 1e-9
        t = i / (n - 1)
        w = ancho * np.sin(np.pi * min(1, t * 1.15)) ** 0.7 * (0.55 if i % 2 else 1.0) * (0.25 if i == 0 else 1)
        izq.append((x - dy / L * w, y + dx / L * w)); der.append((x + dy / L * w * 0.8, y - dx / L * w * 0.8))
    return D.poli(izq + der[::-1])

def palmera(D, x, base, h, col, incl=0.0, s=1.0):
    top = (x + incl * h, base - h)
    tronco = D.linea_var([(x, base + 6), (x + incl * h * 0.55, base - h * 0.5), top], 10 * s, 5.5 * s)
    m = tronco
    L = h * 0.6 * s
    for dirx, sube, largo in ((-1, 0.55, 1.0), (-0.55, 0.9, 0.8), (1, 0.5, 1.0), (0.6, 0.85, 0.82), (-0.9, 0.05, 0.85), (0.95, 0.0, 0.85), (0.05, 1.0, 0.6)):
        l = L * largo
        p1 = (top[0] + dirx * l * 0.55, top[1] - l * sube * 0.75)
        p2 = (top[0] + dirx * l, top[1] - l * sube * 0.2 + l * 0.38)
        m = np.maximum(m, hoja_palma(D, top, p1, p2, 8.5 * s))
    D.pieza(m, col, alto=0.7, sil=False, grad=0.05)
    for dx in (-4, 4):
        D.pieza(D.elip(top[0] + dx * s, top[1] + 7 * s, 4 * s, 4 * s), col, alto=0.25, sil=False)

def noche(W, H, semilla=5):
    D = Dib(0, 0, W, H, H, px=1.25, semilla=semilla)
    rng = np.random.default_rng(semilla)
    vertical = H > W
    hz = H * (0.6 if vertical else 0.63)          # línea del horizonte
    D.pieza(D.poli([(0, 0), (W, 0), (W, H), (0, H)]), '#1d2344', alto=0, sil=False, volumen=0)
    # cielo: capas colgadas desde arriba, de la más baja (cálida) a la más alta (noche)
    bandas = ['#e8b48d', '#c99493', '#9a7f9f', '#6f6b98', '#4d5285', '#363d6c', '#272e58']
    ys = np.linspace(hz + 10, H * 0.07, len(bandas))
    for i, (y, col) in enumerate(zip(ys, bandas)):
        D.pieza(D.poli([(-30, -30), (W + 30, -30)] + onda(W, y, (12, 5, 2), (i * 1.9, i * 0.7, i * 2.2))[::-1]), col, alto=0.85, sil=False, grad=0.05)
    # estrellas recortadas
    titulo = (W * 0.5, H * (0.12 if vertical else 0.13), W * (0.42 if vertical else 0.26), H * 0.075)
    sitios = []
    n = int(W * H / 26000)
    intentos = 0
    while len(sitios) < n and intentos < 20000:
        intentos += 1
        x, y = rng.random() * W, 10 + rng.random() ** 1.35 * (hz * 0.78)
        if abs(x - titulo[0]) < titulo[2] and abs(y - titulo[1]) < titulo[3]: continue
        if y < H * 0.075 and (x < W * (0.42 if vertical else 0.16) or x > W * (0.6 if vertical else 0.84)): continue   # logo y botones
        if any((x - a) ** 2 + (y - b) ** 2 < 46 ** 2 for a, b in sitios): continue
        sitios.append((x, y))
    for x, y in sitios:
        k = 1 - y / hz
        r = rng.random()
        if r < 0.42: D.pieza(D.elip(x, y, 1.6 + k * 1.6, 1.6 + k * 1.6), '#fbf2d6', alto=0.2, sil=False, volumen=0)
        elif r < 0.8: destello(D, x, y, 4 + k * 6 * rng.random() + 2, '#fbf1d2' if rng.random() < 0.7 else '#f4d88f', alto=0.3)
        else: estrella5(D, x, y, 5 + k * 6, '#f6dc94' if rng.random() < 0.6 else '#fbf1d2', alto=0.45, giro=rng.uniform(-0.3, 0.3))
    # luna
    if vertical: luna(D, W * 0.2, H * 0.27, 40)
    else: luna(D, W * 0.115, H * 0.2, 46)
    # montes lejanos
    D.pieza(D.poli(onda(W, hz - 26, (22, 9, 3), (0.5, 1.2, 2), periodos=(210, 90, 40)) + [(W + 30, H + 30), (-30, H + 30)]), '#8a7497', alto=0.55, sil=False, grad=0.05)
    D.pieza(D.poli(onda(W, hz - 8, (14, 7, 2), (2.2, 0.3, 1), periodos=(170, 70, 33)) + [(W + 30, H + 30), (-30, H + 30)]), '#766789', alto=0.6, sil=False, grad=0.05)
    # Belén a lo lejos, a los dos lados (el centro queda para la isla)
    lado = W * (0.3 if vertical else 0.31)
    casas(D, rng, -20, lado, hz + 8, H * (0.055 if vertical else 0.085), '#5c5079', '#f7cf7a', '#5c5079', 0.8, torre=(lado * 0.42, 24, H * (0.12 if vertical else 0.16)))
    casas(D, rng, W - lado, W + 20, hz + 10, H * (0.05 if vertical else 0.08), '#5c5079', '#f7cf7a', '#5c5079', 0.8)
    casas(D, rng, -20, lado * 0.62, hz + 24, H * (0.045 if vertical else 0.062), '#4a4066', '#f9d488', '#4a4066', 1.2)
    casas(D, rng, W - lado * 0.7, W + 20, hz + 26, H * (0.045 if vertical else 0.06), '#4a4066', '#f9d488', '#4a4066', 1.2)
    # dunas: de la lejana (en sombra) a la cercana (cálida)
    dunas = [(hz + 30, '#a9839a', 1.0), (hz + (60 if vertical else 80), '#c99d8e', 2.3), (hz + (130 if vertical else 170), '#ddb597', 0.7), (hz + (230 if vertical else 280), '#eacaa6', 3.1)]
    for i, (y, col, f) in enumerate(dunas):
        D.pieza(D.poli(onda(W, y, (20 + i * 4, 8, 2.5), (f, f * 1.7, f * 0.4), periodos=(300 + i * 60, 120, 50)) + [(W + 30, H + 30), (-30, H + 30)]), col, alto=0.8, sil=False, grad=0.07)
        if i == 1:   # palmeras entre la primera y la segunda duna
            for px_, h, inc, s in ((W * 0.06, 120, 0.12, 1.0), (W * 0.11, 90, -0.1, 0.85), (W * 0.9, 130, -0.12, 1.05), (W * 0.955, 95, 0.1, 0.85)):
                if vertical: h *= 0.8
                palmera(D, px_, y + 14, h, '#4e4262', inc, s)
    return D

if __name__ == '__main__':
    W, H = int(sys.argv[1]), int(sys.argv[2])
    out = sys.argv[3]
    img = noche(W, H).imagen(0).convert('RGB').resize((W, H))
    img.save(out, quality=88) if out.endswith('.jpg') else img.save(out)
    print(img.size, out)
