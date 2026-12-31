import sys, math, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from sdf import *

# etiquetas de material
PIEL, TUNICA, MANTO, PELO, CUERO, MADERA, CUERDA, HIERRO, CRISTAL, BOCA = range(1, 11)
COLOR = {PIEL: '#f0bb93', TUNICA: '#d5bd92', MANTO: '#ad4f2d', PELO: '#7a4628', CUERO: '#6e3f22', MADERA: '#6e4124',
         CUERDA: '#8f6236', HIERRO: '#4a3426', CRISTAL: '#ffbe55', BOCA: '#7d2f27'}

def jose(P):
    f = Figura(P)
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    # cuerpo ancho de una pieza: túnica con hombros redondos
    Pb = P * V(1, 1 / 0.78, 1)
    cuerpo = cono_r(Pb, (0, 0, 0.1), (0, 0, 0.5), 0.15, 0.135) * 0.78
    cuerpo = smin(cuerpo, capsula(P, (-0.1, 0.0, 0.555), (0.1, 0.0, 0.555), 0.088), 0.08)
    cuerpo = smax(cuerpo, 0.05 - z, 0.02)
    f.suma(cuerpo, TUNICA)
    # brazo derecho (izquierda de la imagen): sube a sujetar el cayado
    br = tubo(P, [(-0.13, 0.0, 0.56), (-0.19, -0.02, 0.44), (-0.205, -0.085, 0.47)], [0.06, 0.056, 0.066])
    f.suma(br, TUNICA, 0.05)
    # brazo izquierdo: baja con el farol
    bi = tubo(P, [(0.13, 0.0, 0.56), (0.19, -0.02, 0.45), (0.185, -0.09, 0.42)], [0.06, 0.056, 0.064])
    f.suma(bi, TUNICA, 0.05)
    # manto terracota cruzado en diagonal (hombro izquierdo -> cadera derecha) y caído hasta la rodilla
    bsup = tubo(P, [(0.13, 0.0, 0.56), (0.19, -0.02, 0.45), (0.19, -0.05, 0.43)], [0.06, 0.056, 0.05])
    base = smin(cuerpo, bsup, 0.06) - 0.014
    base = base - 0.005 * np.sin(42 * (0.55 * x - 0.83 * z)) * np.clip((0.5 - z) / 0.2, 0, 1)
    z_up = 0.36 + (x + 0.13) * (0.25 / 0.19)
    z_lo = 0.36 - (x + 0.13) * (0.2 / 0.31)
    frente = np.maximum(z - z_up, z_lo - z)
    detras = np.maximum(z - 0.63, 0.14 - z)
    t = np.clip((y + 0.02) / 0.1, 0, 1)
    region = frente * (1 - t) + detras * t
    m = smax(base, region, 0.018)
    # rollo del manto a lo largo de la diagonal
    rollo = tubo(P, [(0.11, -0.085, 0.6), (0.02, -0.135, 0.5), (-0.08, -0.13, 0.41), (-0.15, -0.09, 0.355)], [0.024, 0.026, 0.026, 0.022])
    m = smin(m, rollo, 0.02)
    f.suma(m, MANTO, 0.006)
    # cordón visible en la cintura
    cin = toro_z(P, (0, 0, 0.375), 0.143, 0.01, (1, 0.8))
    cin = smax(cin, x + 0.02, 0.0)
    f.suma(cin, CUERDA, 0.004)
    # pies con sandalia
    for s in (-1, 1):
        pie = elip(P, (s * 0.06, -0.09, 0.033), (0.048, 0.07, 0.032))
        f.suma(pie, PIEL, 0.025)
        suela = elip(P, (s * 0.06, -0.085, 0.012), (0.056, 0.08, 0.014))
        f.suma(suela, CUERO, 0.005)
        tira = smax(elip(P, (s * 0.06, -0.09, 0.033), (0.052, 0.074, 0.036)), np.minimum(np.abs(y + 0.115) - 0.009, np.abs(y + 0.06) - 0.009), 0.0)
        f.pinta(tira, CUERO, 0.0)
    # cabeza grande: cara ancha y algo plana
    f.suma(capsula(P, (0, 0.0, 0.58), (0, 0.0, 0.68), 0.065), PIEL, 0.03)
    cab = elip(P, (0, -0.005, 0.795), (0.15, 0.132, 0.158))
    cab = smin(cab, elip(P, (0, -0.138, 0.772), (0.024, 0.02, 0.021)), 0.025)
    for s in (-1, 1):
        cab = smin(cab, elip(P, (s * 0.147, 0.01, 0.775), (0.022, 0.032, 0.036)), 0.012)
    f.suma(cab, PIEL, 0.03)
    # pelo: volumen suave con raya al lado y ondas anchas
    pelo = elip(P, (0, 0.012, 0.82), (0.168, 0.158, 0.172))
    ang = np.arctan2(x, -y)
    pelo = pelo - 0.007 * np.sin(5 * ang + 9 * z + 1.0) * np.clip((z - 0.7) / 0.08, 0, 1) * np.clip(np.sqrt(x * x + y * y) / 0.1, 0, 1)
    hueco = np.maximum((np.sqrt((x / 0.132) ** 2 + ((z - 0.775) / 0.14) ** 2) - 1) * 0.13, y + 0.03)
    pelo = smax(pelo, -hueco, 0.025)
    pelo = smax(pelo, 0.7 - z - 0.25 * np.maximum(-y, 0), 0.03)
    for s in (-1, 1):
        pelo = smax(pelo, -elip(P, (s * 0.165, -0.0, 0.772), (0.04, 0.046, 0.05)), 0.012)
    f.suma(pelo, PELO, 0.012)
    # barba redonda de oreja a oreja y bigote curvado
    barba = elip(P, (0, -0.05, 0.69), (0.152, 0.118, 0.112))
    barba = barba - 0.004 * np.sin(50 * x + 5 * np.sin(25 * z)) * np.clip((0.74 - z) / 0.05, 0, 1)
    barba = smax(barba, z - (0.742 + 3.0 * x * x), 0.02)
    barba = smax(barba, y - 0.035, 0.03)
    barba = smax(barba, -elip(P, (0, -0.158, 0.712), (0.036, 0.04, 0.0145)), 0.008)
    f.suma(barba, PELO, 0.015)
    for s in (-1, 1):
        big = tubo(P, [(s * 0.004, -0.156, 0.735), (s * 0.035, -0.152, 0.73), (s * 0.062, -0.135, 0.722)], [0.019, 0.017, 0.011])
        f.suma(big, PELO, 0.008)
    boca = elip(P, (0, -0.152, 0.71), (0.03, 0.03, 0.0105))
    f.pinta(boca, BOCA, 0.0)
    # cayado con la curva hacia fuera
    cay = capsula(P, (-0.215, -0.1, 0.015), (-0.215, -0.1, 0.87), 0.016)
    q = P - V(-0.258, -0.1, 0.87)
    arco = np.sqrt((np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2) - 0.043) ** 2 + q[:, 1] ** 2) - 0.016
    arco = smax(arco, -(z - 0.87), 0.0)
    cay = np.minimum(cay, arco)
    cay = np.minimum(cay, capsula(P, (-0.301, -0.1, 0.87), (-0.298, -0.1, 0.835), 0.016))
    f.suma(cay, MADERA)
    # manos grandes y redondas
    f.suma(elip(P, (-0.212, -0.105, 0.475), (0.045, 0.043, 0.048)), PIEL, 0.012)
    f.suma(elip(P, (0.185, -0.118, 0.41), (0.044, 0.042, 0.046)), PIEL, 0.012)
    # farol colgando de la mano izquierda
    fx, fy = 0.185, -0.12
    f.suma(toro_z(P[:, [0, 2, 1]], (fx, 0.355, fy), 0.02, 0.0045), HIERRO)
    f.suma(caja(P, (fx, fy, 0.265), (0.04, 0.04, 0.058), 0.008), CRISTAL)
    for sx in (-1, 1):
        for sy in (-1, 1):
            f.suma(capsula(P, (fx + sx * 0.04, fy + sy * 0.04, 0.205), (fx + sx * 0.04, fy + sy * 0.04, 0.325), 0.0075), HIERRO)
    f.suma(caja(P, (fx, fy, 0.2), (0.048, 0.048, 0.009), 0.005), HIERRO)
    f.suma(cono_r(P, (fx, fy, 0.325), (fx, fy, 0.352), 0.054, 0.01), HIERRO)
    return f

def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def pintar(v, l, n):
    def rgb(h):
        h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
    col = np.zeros((len(v), 3), np.float32)
    for k, h in COLOR.items(): col[l == k] = rgb(h)
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    def mezcla(mask_w, c):
        nonlocal col
        w = mask_w[:, None]; col = col * (1 - w) + rgb(c) * w
    cara = ((y < -0.09) & (l == PIEL)).astype(np.float32)
    for s in (-1, 1):
        ex, ez = s * 0.06, 0.8
        ojo = np.sqrt(((x - ex) / 0.0155) ** 2 + ((z - ez) / 0.02) ** 2)
        mezcla(cara * ss(1.08, 0.92, ojo), '#2a1c15')
        br = np.sqrt(((x - ex + s * 0.0 - 0.005) / 0.005) ** 2 + ((z - ez - 0.007) / 0.005) ** 2)
        mezcla(cara * ss(1.1, 0.8, br), '#fffaf2')
        u = (x - ex) / 0.03
        cz = ez + 0.045 + 0.008 * (1 - u * u) - s * 0.0
        mezcla(cara * ss(1.0, 0.85, np.abs(u)) * ss(0.0065, 0.004, np.abs(z - cz)), '#6a3f24')
        mej = np.exp(-(((x - s * 0.1) ** 2 + (z - 0.762) ** 2) / 0.032 ** 2))
        mezcla(cara * mej * 0.42, '#ee8a78')
    nariz = np.exp(-((x ** 2 + (z - 0.775) ** 2) / 0.022 ** 2)) * ((l == PIEL) & (y < -0.14))
    mezcla(nariz * 0.2, '#ee8a78')
    # dientes en la parte de arriba de la boca
    mezcla(((l == BOCA) & (z > 0.712)).astype(np.float32), '#fbf4ea')
    return col

LIMITES = ((-0.33, -0.22, 0.0), (0.26, 0.2, 1.01))
CONSTRUYE = jose
BRILLO = CRISTAL
CENTRO = (-0.02, 0, 0.5)
DIST = 2.05
REF = ('/root/.claude/uploads/a7a4aeae-8134-5f35-8ff6-658441cdc011/7e0dfaad-image.png', (1075, 40, 1612, 700))
