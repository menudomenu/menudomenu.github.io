# Cielo de papel recortado: franjas colgadas desde arriba (cada una hace sombra sobre la de abajo),
# nubes de papel, estrellitas recortadas y dunas lejanas muy pálidas en el horizonte.
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dibujo import Dib

W, H = 1600, 1000

def onda(y, amp, fases, x0=-20, x1=W + 20, n=90):
    xs = np.linspace(x0, x1, n)
    ys = y + sum(a * np.sin(xs / p + f) for a, p, f in zip(amp, (230, 97, 41), fases))
    return list(zip(xs, ys))

def nube(D, cx, cy, s, tonos, alto=0.9):
    """nube de tres capas: sombra lila abajo, cuerpo blanco y brillo"""
    bultos = [(-1.0, 0.18, 0.55), (-0.45, -0.18, 0.72), (0.25, -0.32, 0.85), (0.9, -0.02, 0.6), (1.35, 0.22, 0.42)]
    def forma(dy, k):
        m = np.zeros((D.H, D.W), np.float32)
        for bx, by, r in bultos:
            m = np.maximum(m, D.elip(cx + bx * s, cy + (by + dy) * s, r * s * k, r * s * k * 0.86))
        base = D.poli([(cx - 1.55 * s, cy + (0.12 + dy) * s), (cx + 1.75 * s, cy + (0.12 + dy) * s), (cx + 1.75 * s, cy + (0.42 + dy) * s), (cx - 1.55 * s, cy + (0.42 + dy) * s)])
        cuerpo = np.maximum(m, base * (D.elip(cx + 0.1 * s, cy + (0.2 + dy) * s, 1.7 * s, 0.5 * s)))
        return cuerpo
    D.pieza(forma(0.16, 0.98), tonos[0], alto=alto, sil=False)
    D.pieza(forma(0.0, 0.94), tonos[1], alto=alto * 0.8, sil=False)
    brillo = np.zeros((D.H, D.W), np.float32)
    for bx, by, r in bultos[1:4]:
        brillo = np.maximum(brillo, D.elip(cx + (bx - 0.08) * s, cy + (by - 0.1) * s, r * s * 0.62, r * s * 0.5))
    D.pieza(brillo * forma(0.0, 0.94), tonos[2], alto=alto * 0.3, sil=False, filo=0.5)

def estrellita(D, x, y, s, col, alto=0.5):
    q = 0.26
    pts = [(x, y - s), (x + s * q, y - s * q), (x + s, y), (x + s * q, y + s * q), (x, y + s), (x - s * q, y + s * q), (x - s, y), (x - s * q, y - s * q)]
    D.pieza(D.poli(pts), col, alto=alto, sil=False, volumen=0, grad=0.15)

def cielo():
    D = Dib(0, 0, W, H, H, px=1.4, semilla=81)
    rng = np.random.default_rng(8)
    D.pieza(D.poli([(0, 0), (W, 0), (W, H), (0, H)]), '#f4f1ec', alto=0, sil=False, volumen=0)
    # dunas lejanas, muy pálidas, sobre el horizonte
    for y, col, fase in ((650, '#ece5db', 0.3), (700, '#efe9e0', 2.1)):
        D.pieza(D.poli(onda(y, (26, 10, 3), (fase, fase * 2, 1)) + [(W + 20, H + 20), (-20, H + 20)]), col, alto=0.45, sil=False, grad=0.06, filo=0.35)
    # franjas del cielo, de la más baja (clara) a la más alta (oscura)
    franjas = [(560, '#f2e6e2'), (455, '#e2dcea'), (352, '#cecce4'), (252, '#b8b7d8'), (160, '#a2a1ca'), (74, '#8b8ab9')]
    for i, (y, col) in enumerate(franjas):
        D.pieza(D.poli([(-20, -20), (W + 20, -20)] + onda(y, (14, 6, 2.5), (i * 1.7, i * 0.9, i * 2.3))[::-1]), col, alto=0.9, sil=False, grad=0.05)
    # estrellitas recortadas en lo alto
    sitios = []
    while len(sitios) < 34:
        x, y = rng.random() * W, 14 + rng.random() ** 1.5 * 300
        if 520 < x < 1080 and 70 < y < 200: continue          # deja limpio el sitio del título
        if any((x - a) ** 2 + (y - b) ** 2 < 70 ** 2 for a, b in sitios): continue
        sitios.append((x, y))
    for x, y in sitios:
        s = 4 + rng.random() * 6 * (1 - y / 360)
        estrellita(D, x, y, s, '#fbf4de' if rng.random() < 0.7 else '#f3dc9c', alto=0.35)
    for x, y, s in ((228, 96, 15), (1390, 70, 13), (1490, 236, 10), (110, 250, 9)):
        estrellita(D, x, y, s, '#f6dd95', alto=0.6)
    # nubes de papel a los lados (lejos del título)
    nube(D, 250, 420, 92, ('#cfcbe0', '#f8f6f4', '#ffffff'))
    nube(D, 1370, 360, 104, ('#c8c5de', '#f6f4f3', '#ffffff'))
    nube(D, 1120, 520, 52, ('#d8d4e4', '#faf8f5', '#ffffff'), alto=0.7)
    nube(D, 470, 560, 44, ('#dcd8e6', '#faf8f5', '#ffffff'), alto=0.6)
    return D

if __name__ == '__main__':
    img = cielo().imagen(0)
    out = sys.argv[1] if len(sys.argv) > 1 else 'cielo.png'
    img = img.convert('RGB').resize((W, H))
    img.save(out)
    print(img.size)
