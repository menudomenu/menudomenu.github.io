# Cabaña y estrella dibujadas en vector, con el mismo estilo plano + contorno que las figuras.
import math, json, random
random.seed(4)
T = '#3b271f'   # tinta
SW = 6
D = '/tmp/claude-0/s/017467961328/scratchpad/todo_svg/'

def P(d, fill, sw=SW, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{T}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'

def rect(x, y, w, h, fill, luz=None, sombra=None, r=6):
    s = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{T}" stroke-width="{SW}"/>']
    if luz: s.append(f'<rect x="{x + 6}" y="{y + 6}" width="{max(4, w * 0.22)}" height="{h - 12}" rx="3" fill="{luz}"/>')
    if sombra: s.append(f'<rect x="{x + w - 6 - w * 0.2}" y="{y + 6}" width="{w * 0.2}" height="{h - 12}" rx="3" fill="{sombra}"/>')
    return ''.join(s)

def viga(x1, y1, x2, y2, g, fill, luz):
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); nx, ny = -dy / L * g / 2, dx / L * g / 2
    d = f'M{x1 + nx:.1f},{y1 + ny:.1f} L{x2 + nx:.1f},{y2 + ny:.1f} L{x2 - nx:.1f},{y2 - ny:.1f} L{x1 - nx:.1f},{y1 - ny:.1f} Z'
    l = f'<path d="M{x1 + nx * 0.6:.1f},{y1 + ny * 0.6:.1f} L{x2 + nx * 0.6:.1f},{y2 + ny * 0.6:.1f}" stroke="{luz}" stroke-width="{g * 0.22:.1f}" stroke-linecap="round"/>'
    return P(d, fill) + l

W, H = 1000, 800
MAD, MAD_L, MAD_S, MAD_F = '#9b6437', '#b98150', '#7c4c2a', '#6e4327'
s = []
# valla del fondo (se ve por dentro)
for y in (520, 618):
    s.append(rect(160, y, 680, 34, MAD_F, '#87573a'))
for x in (330, 500, 670):
    s.append(rect(x - 14, 500, 28, 300, MAD_F, '#87573a'))
# postes
s.append(rect(118, 330, 66, 470, MAD, MAD_L, MAD_S))
s.append(rect(816, 330, 66, 470, MAD, MAD_L, MAD_S))
for x in (118, 816):
    for yv in (430, 560, 690):
        s.append(f'<path d="M{x + 30},{yv} q8,22 2,48" stroke="{MAD_S}" stroke-width="4" fill="none" stroke-linecap="round"/>')
# tornapuntas
s.append(viga(184, 470, 262, 372, 30, MAD, MAD_L))
s.append(viga(816, 470, 738, 372, 30, MAD, MAD_L))
# viga horizontal
s.append(rect(70, 330, 860, 50, MAD, None, None, 8))
s.append('<rect x="80" y="338" width="840" height="10" rx="4" fill="#b98150"/>')
# cercha en A + pendolón
s.append(viga(500, 150, 150, 340, 40, MAD, MAD_L))
s.append(viga(500, 150, 850, 340, 40, MAD, MAD_L))
s.append(rect(482, 150, 36, 185, MAD, MAD_L, MAD_S))
s.append(viga(500, 250, 330, 332, 24, MAD, MAD_L))
s.append(viga(500, 250, 670, 332, 24, MAD, MAD_L))

# tejado de paja: banda gruesa con flecos
PAJA, PAJA_L, PAJA_S = '#d7b064', '#ead08a', '#b48a45'
def borde_flecos(x0, y0, x1, y1, n, amp):
    pts = []
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
        pts.append((x, y))
    d = ''
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[i + 1]
        mx, my = (ax + bx) / 2, (ay + by) / 2 + amp * (0.8 + random.random() * 0.5)
        d += f' Q{mx:.1f},{my:.1f} {bx:.1f},{by:.1f}'
    return d
top = 'M500,52 L978,352'
flec = borde_flecos(978, 352, 500, 196, 9, 34)[0:]
flec2 = borde_flecos(500, 196, 22, 352, 9, 34)
s.append(P(top + flec + flec2 + ' Z', PAJA, 7))
# mechones: capas de flecos claros y trazos
for k, (a, b) in enumerate(((0.22, 0.35), (0.47, 0.6), (0.72, 0.85))):
    for lado in (1, -1):
        x0, y0 = 500, 52 + (196 - 52) * a
        x1, y1 = 500 + lado * 478 * (1 - 0.05 * k), 352 - 0 * a
        yy0 = 52 + 144 * b
        d = f'M{500:.1f},{yy0:.1f}' + borde_flecos(500, yy0, 500 + lado * (478 - 40 * (2 - k)), 352 - (300 - 300 * b) * 0.0 + (-120 + 120 * b) * 0 - (1 - b) * 20, 7, 18)
    # trazos de paja
for i in range(70):
    lado = random.choice((1, -1)); t = random.random() * 0.92 + 0.04
    u = random.random() * 0.8 + 0.1
    # punto dentro de la banda: entre el borde de arriba y el de abajo
    xt, yt = 500 + lado * 478 * t, 52 + 300 * t
    xb, yb = 500 + lado * 478 * t, 196 + 156 * t
    x, y = xt + (xb - xt) * u, yt + (yb - yt) * u
    ang = math.atan2(300, lado * 478) + (random.random() - 0.5) * 0.25
    L = 20 + random.random() * 26
    c = PAJA_L if random.random() < 0.55 else PAJA_S
    s.append(f'<path d="M{x:.1f},{y:.1f} l{math.cos(ang) * L * lado * 0 + 0.0:.1f},{0:.1f}" />')
    dx, dy = math.cos(ang) * L, math.sin(ang) * L
    if lado < 0: dx, dy = -dx, dy  # mismo sentido de caída
    s.append(f'<path d="M{x:.1f},{y:.1f} l{dx * 0.5:.1f},{abs(dy) * 0.5:.1f}" stroke="{c}" stroke-width="5" stroke-linecap="round"/>')
for lado in (1, -1):
    x0, y0, x1, y1 = 500, 118, 500 + lado * 380, 300
    d = f'M{x0},{y0 - 40} L{x1 + lado * 40:.1f},{y1 - 28:.1f}' + borde_flecos(x1 + lado * 40, y1 - 28, x0, y0 + 10, 7, 26) + ' Z'
    s.append(P(d, PAJA_L, 5))
# caballete
s.append(P('M470,60 Q500,40 530,60 L540,110 Q500,128 460,110 Z', PAJA_S, 6))

# guirnalda de luces bajo la viga
bombillas = []
def guirnalda(x0, x1, y, caida, n):
    d = f'M{x0},{y}'
    seg = (x1 - x0) / n
    for i in range(n):
        a = x0 + seg * i; b = a + seg
        d += f' Q{(a + b) / 2:.1f},{y + caida:.1f} {b:.1f},{y}'
        for t in (0.25, 0.5, 0.75):
            bx = a + seg * t; by = y + caida * 2 * t * (1 - t)
            bombillas.append((bx, by))
    return d
g = guirnalda(150, 850, 384, 42, 4)
s.append(f'<path d="{g}" fill="none" stroke="{T}" stroke-width="4"/>')
luces = []
for bx, by in bombillas:
    luces.append((bx, by + 11))
    s.append(f'<path d="M{bx:.1f},{by - 1:.1f} l0,6" stroke="{T}" stroke-width="5"/>')
    s.append(f'<circle cx="{bx:.1f}" cy="{by + 13:.1f}" r="10" fill="#ffe9a6" stroke="{T}" stroke-width="4"/>')
    s.append(f'<circle cx="{bx - 3:.1f}" cy="{by + 10:.1f}" r="3.5" fill="#fffbe9"/>')

svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">' + ''.join(s) + '</svg>'
open(D + 'cabana.svg', 'w').write(svg)

# estrella fugaz
S = []
ORO, ORO_L, ORO_S = '#e3b64a', '#f6d987', '#c0902f'
cola = [('M250,150 C420,60 600,40 760,70 C600,90 440,130 300,200 Z', ORO),
        ('M270,110 C430,20 600,0 740,20 C600,40 450,80 300,150 Z', ORO_L),
        ('M280,190 C420,130 560,120 700,135 C560,150 440,180 320,240 Z', ORO_S)]
for d, c in cola: S.append(P(d, c, 6))
pts = []
for i in range(10):
    r = 150 if i % 2 == 0 else 66; a = -math.pi / 2 + i * math.pi / 5
    pts.append((220 + math.cos(a) * r, 190 + math.sin(a) * r))
d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ' Z'
S.append(P(d, ORO, 7))
# facetas: luz a la izquierda-arriba
cx, cy = 220, 190
for i in range(0, 10, 2):
    x1, y1 = pts[i]; x2, y2 = pts[(i + 1) % 10]; x0, y0 = pts[(i - 1) % 10]
    if i in (0, 8):
        S.append(f'<path d="M{cx},{cy} L{x0:.1f},{y0:.1f} L{x1:.1f},{y1:.1f} Z" fill="{ORO_L}"/>')
    if i in (4, 6):
        S.append(f'<path d="M{cx},{cy} L{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f} Z" fill="{ORO_S}"/>')
S.append(P(d, 'none', 7))
S.append(f'<circle cx="180" cy="140" r="14" fill="#fff6d6"/>')
svg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="380" viewBox="0 0 800 380">' + ''.join(S) + '</svg>'
open(D + 'estrella.svg', 'w').write(svg)
json.dump({'luces': [[x / W, y / H] for x, y in luces]}, open(D + 'cabana_luces.json', 'w'))
pz = json.load(open(D + 'piezas.json')); pz['cabana'] = {'alto': 800}; pz['estrella'] = {'alto': 380}
json.dump(pz, open(D + 'piezas.json', 'w'))
