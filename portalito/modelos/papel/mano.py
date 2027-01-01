# Figuras dibujadas a mano: silueta calcada de la lámina + piezas interiores dibujadas por mí.
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dibujo import Dib, clip, menos, mas, compara
from capas import suave
from referencia import quita_fondo, celda, HOJA

LIN = '#4a3328'
PIEL, PIEL_S, MEJ = '#f6d2b0', '#eab995', '#f1a493'

def band(D, outer, inner):
    return D.poli(suave(outer, 10, cerrado=False) + suave(inner, 10, cerrado=False)[::-1])

def ojos_cerrados(D, cx, cy, sep, r=10, anc=2.8, pest=True):
    for s in (-1, 1):
        D.rasgo(D.arco(cx + s * sep, cy, r, 20, 160, anc, ry=r * 0.75))
        if pest: D.rasgo(D.linea([(cx + s * sep + s * r * 0.95, cy + 1.5), (cx + s * sep + s * (r + 4.5), cy - 2.5)], anc * 0.7))

def ojos_abiertos(D, cx, cy, sep, r=6.5):
    for s in (-1, 1):
        D.rasgo(D.elip(cx + s * sep, cy, r * 0.8, r))
        D.pieza(D.elip(cx + s * sep - r * 0.28, cy - r * 0.38, r * 0.3, r * 0.3), '#fffaf0', alto=0.05, volumen=0, filo=0, grad=0, sil=False)

def ojos_entornados(D, cx, cy, sep, r=7):
    """ojos medio cerrados y tranquilos: el párpado hace un arco suave y la pupila asoma debajo"""
    for s in (-1, 1):
        x = cx + s * sep; yc = cy + r * 0.15
        ojo = D.elip(x, yc, r * 1.02, r * 0.62)
        D.rasgo(clip(D.elip(x, yc + r * 0.22, r * 0.8, r * 0.8), ojo))
        D.pieza(D.elip(x - r * 0.28, yc, r * 0.2, r * 0.2), '#fffaf0', alto=0.05, volumen=0, filo=0, grad=0, sil=False)
        D.rasgo(D.arco(x, yc, r * 1.1, 188, 352, 3.2, ry=r * 0.66))

def sonrisa(D, cx, cy, r=9, anc=2.6): D.rasgo(D.arco(cx, cy, r, 28, 152, anc, ry=r * 0.7))
def mejillas(D, pts, rx=10, ry=6.5):
    for x, y in pts: D.pieza(D.elip(x, y, rx, ry), MEJ, alto=0.1, volumen=0, filo=0.15, grad=0, sil=False)
def nariz(D, x, y, r=3.6): D.pieza(D.elip(x, y, r, r * 0.75), PIEL_S, alto=0.1, volumen=0, filo=0.2, grad=0, sil=False)

def lienzo(r, c, hoja=HOJA, rejilla=(), sombra=False, alto=560, semilla=1, margen=6):
    cell = celda(hoja, r, c, *rejilla)
    fg = quita_fondo(cell, sombra)
    ys, xs = np.where(fg)
    D = Dib(xs.min() - margen, ys.min() - margen, xs.max() + margen, ys.max() + margen, alto, semilla=semilla)
    D.S = D.silueta(fg)
    D.cell = cell
    return D

def maria(alto=560):
    D = lienzo(0, 0, alto=alto, semilla=11)
    S = D.S
    VELO, VELO_O, VELO_C = '#7fa2cf', '#6487b9', '#95b7df'
    VEST, VEST_O = '#f3e8d4', '#e4d3b6'
    PELO, PELO_O = '#8f5d3d', '#76492f'
    D.pieza(S, VELO_O, alto=0)
    vest = D.pieza(clip(D.blob([(286, 238), (332, 238), (354, 262), (374, 320), (390, 362), (404, 410), (404, 460), (382, 480), (300, 482),
                                (238, 476), (230, 430), (242, 380), (256, 320), (268, 262)]), S), VEST, alto=0.9)
    D.pieza(clip(D.blob([(352, 352), (392, 366), (408, 420), (400, 472), (364, 484), (352, 432)]), vest), VEST_O, alto=0.35)
    D.pieza(clip(D.linea([(306, 388), (300, 430), (293, 478)], 6), vest), VEST_O, alto=0.2, volumen=0)
    D.pieza(clip(D.linea([(262, 400), (258, 470)], 5), vest), VEST_O, alto=0.2, volumen=0)
    # manto que cae por el brazo izquierdo hasta el suelo
    D.pieza(clip(D.blob([(248, 240), (268, 248), (286, 300), (303, 334), (292, 348), (262, 345), (243, 384), (232, 432), (240, 480),
                         (130, 480), (140, 440), (168, 396), (184, 340), (202, 280), (222, 246)]), S), VELO, alto=1.0)
    D.pieza(clip(D.linea([(234, 300), (214, 380), (190, 456)], 5), S), VELO_O, alto=0.2, volumen=0)
    # brazo derecho bajo el manto
    D.pieza(clip(D.blob([(336, 248), (366, 262), (386, 300), (398, 346), (378, 356), (350, 344), (336, 300)]), S), VELO, alto=0.8)
    # mangas del vestido (antebrazos)
    D.pieza(D.blob([(258, 298), (286, 306), (304, 322), (306, 340), (290, 348), (262, 342), (250, 322)]), VEST, alto=0.8)
    D.pieza(D.blob([(338, 304), (360, 298), (376, 318), (370, 342), (350, 346), (340, 330)]), VEST, alto=0.8)
    # manos
    D.pieza(D.blob([(322, 262), (333, 268), (346, 300), (351, 328), (339, 339), (318, 341), (302, 333), (300, 310), (309, 280)]), PIEL, alto=0.9)
    D.rasgo(D.linea([(322, 270), (321, 334)], 2.0), '#d49c7a')
    # cuello, pelo, cara
    D.pieza(D.poli([(298, 224), (336, 224), (336, 252), (298, 252)]), PIEL_S, alto=0.3)
    D.pieza(D.blob([(262, 152), (300, 128), (345, 130), (372, 152), (377, 200), (373, 246), (356, 252), (350, 218), (272, 218),
                    (266, 252), (250, 247), (255, 200)]), PELO, alto=0.6)
    D.pieza(D.blob([(270, 180), (285, 150), (318, 143), (350, 149), (364, 178), (361, 210), (345, 231), (318, 240), (291, 232), (274, 211)]), PIEL, alto=0.9)
    D.pieza(D.blob([(319, 138), (300, 150), (283, 170), (269, 198), (262, 180), (272, 150), (296, 135)]), PELO_O, alto=0.45)
    D.pieza(D.blob([(319, 138), (340, 150), (357, 170), (368, 194), (373, 170), (361, 146), (341, 134)]), PELO_O, alto=0.45)
    # capucha: la parte de la cabeza del manto, más clara, con la abertura de la cara
    cab = clip(D.blob([(300, 60), (420, 90), (412, 240), (392, 262), (372, 272), (340, 252), (300, 250), (262, 258), (240, 278),
                       (214, 262), (200, 200), (220, 110)]), S)
    abert = D.blob([(258, 256), (252, 200), (254, 166), (266, 140), (288, 124), (314, 118), (342, 126), (362, 146), (373, 176),
                    (372, 220), (366, 256), (318, 246)])
    D.pieza(menos(cab, abert), VELO_C, alto=0.9)
    ojos_cerrados(D, 317, 188, 25)
    sonrisa(D, 318, 209)
    mejillas(D, [(287, 207), (349, 207)])
    nariz(D, 318, 199)
    return D

def jose(alto=560, ojos='sonrientes'):
    D = lienzo(0, 1, alto=alto, semilla=12)
    S = D.S
    TUN, TUN_O = '#e3cfad', '#d1b993'
    MANTO, MANTO_O = '#c0653f', '#a2512f'
    PELO, PELO_O = '#7d4a2b', '#653a21'
    MAD, MAD_O = '#8b5a35', '#6e4427'
    # bastón (detrás de todo)
    baston = mas(D.linea([(190, 196), (197, 330), (205, 472)], 11), D.linea([(190, 200), (186, 178), (174, 166), (160, 168), (151, 182), (151, 206)], 11))
    D.pieza(baston, MAD, alto=0)
    D.pieza(D.linea([(188, 210), (194, 330), (201, 465)], 3.2), '#a06d45', alto=0.1, volumen=0, grad=0, sil=False)
    cuerpo = menos(S, baston)
    # zapatos cerrados: solo asoman las puntas bajo la túnica
    for x in (248, 326):
        D.pieza(clip(D.elip(x, 474, 25, 10), S), '#6a4128', alto=0.5)
    # manto: cae por detrás de los hombros y asoma a los lados, como una capa
    D.pieza(clip(D.blob([(252, 220), (330, 220), (358, 238), (372, 286), (372, 360), (368, 430), (366, 472), (300, 470), (222, 472),
                         (214, 420), (210, 340), (208, 288), (222, 242)]), S), MANTO, alto=0.6)
    D.pieza(clip(D.linea([(356, 250), (366, 340), (362, 462)], 4), S), MANTO_O, alto=0.15, volumen=0)
    D.pieza(clip(D.linea([(222, 262), (216, 350), (222, 462)], 4), S), MANTO_O, alto=0.15, volumen=0)
    # túnica lisa por delante, hasta el suelo
    tun = clip(D.blob([(264, 222), (318, 222), (342, 242), (350, 300), (344, 360), (346, 420), (350, 470), (236, 472), (234, 420),
                       (236, 360), (230, 300), (238, 244)]), S)
    D.pieza(tun, TUN, alto=0.9)
    for pts in ([(268, 350), (264, 468)], [(300, 344), (302, 468)], [(330, 352), (334, 466)]):
        D.pieza(clip(D.linea(pts, 4), tun), TUN_O, alto=0.2, volumen=0)
    # escote redondo
    D.pieza(clip(D.arco(292, 226, 20, 20, 160, 3.2, ry=12), tun), TUN_O, alto=0.2, volumen=0)
    # cordón fino a la cintura, con el nudo y las puntas colgando
    D.pieza(clip(D.linea([(234, 320), (292, 326), (348, 320)], 4.2, curva=True), tun), '#a2784c', alto=0.35, volumen=0)
    D.pieza(clip(mas(D.linea([(304, 326), (300, 352)], 3.6), D.linea([(310, 326), (314, 348)], 3.6)), tun), '#a2784c', alto=0.35, volumen=0)
    D.pieza(D.elip(306, 326, 5, 4.5), '#8c6540', alto=0.4, volumen=0)
    # mangas
    D.pieza(clip(D.blob([(244, 240), (232, 248), (214, 258), (200, 276), (210, 292), (230, 284), (248, 266)]), S), TUN, alto=0.95)
    D.pieza(clip(D.linea([(232, 258), (214, 278)], 3.6), S), TUN_O, alto=0.2, volumen=0)
    D.pieza(clip(D.blob([(336, 240), (350, 254), (366, 274), (366, 294), (350, 296), (336, 276)]), S), TUN, alto=0.95)
    D.pieza(clip(D.linea([(346, 262), (358, 282)], 3.6), S), TUN_O, alto=0.2, volumen=0)
    # manos
    D.pieza(D.blob([(174, 258), (190, 250), (206, 256), (212, 272), (206, 292), (188, 298), (174, 288), (170, 272)]), PIEL, alto=0.9)
    D.pieza(D.blob([(354, 284), (370, 276), (386, 284), (390, 300), (382, 314), (362, 316), (352, 302)]), PIEL, alto=0.9)
    # farol
    D.pieza(D.linea([(370, 312), (370, 330)], 3.5), '#4a3a30', alto=0.3, volumen=0)
    D.pieza(D.poli([(352, 336), (388, 336), (396, 348), (344, 348)]), '#5a4434', alto=0.6)
    D.pieza(D.poli([(350, 348), (390, 348), (390, 392), (350, 392)]), '#5a4434', alto=0.6)
    D.pieza(D.poli([(357, 352), (383, 352), (383, 388), (357, 388)]), '#ffd77e', alto=0.2, volumen=0, grad=0)
    D.pieza(D.blob([(370, 358), (376, 370), (373, 382), (367, 382), (364, 370)]), '#ffb347', alto=0.1, volumen=0, grad=0)
    D.pieza(D.linea([(370, 352), (370, 388)], 2.2), '#5a4434', alto=0.1, volumen=0, grad=0)
    D.pieza(D.poli([(346, 392), (394, 392), (398, 402), (342, 402)]), '#4a3a30', alto=0.6)
    # cabeza: pelo con ondas, orejas, cara, barba con mechones
    D.pieza(clip(D.blob([(218, 120), (234, 88), (266, 72), (300, 68), (334, 76), (358, 100), (366, 136), (362, 176), (350, 196),
                         (240, 198), (222, 182), (214, 150)]), S), PELO, alto=0.6)
    for pts, a0 in (([(236, 180), (222, 160), (226, 130)], 16), ([(350, 178), (364, 156), (360, 128)], 16)):
        D.pieza(D.linea_var(pts, a0, 4), PELO_O, alto=0.35)
    for x in (232, 352): D.pieza(D.elip(x, 166, 10, 14), PIEL_S, alto=0.5)
    D.pieza(D.blob([(240, 150), (250, 120), (292, 110), (334, 118), (346, 150), (346, 190), (332, 218), (292, 228), (252, 218), (238, 190)]), PIEL, alto=0.9)
    # flequillo en ondas
    D.pieza(D.blob([(236, 126), (252, 96), (290, 86), (330, 92), (352, 112), (356, 142), (344, 124), (326, 116), (318, 124), (300, 112),
                    (284, 122), (268, 114), (254, 128), (244, 150)]), PELO, alto=0.55)
    for pts in ([(300, 92), (284, 104), (270, 118)], [(322, 96), (312, 108), (304, 116)], [(272, 90), (258, 104), (250, 124)]):
        D.pieza(D.linea_var(pts, 7, 2), '#93603a', alto=0.2, volumen=0)
    # barba
    barba = D.blob([(240, 168), (258, 186), (292, 192), (326, 186), (346, 166), (352, 196), (342, 222), (320, 238), (292, 246),
                    (264, 238), (244, 222), (234, 196)])
    D.pieza(barba, PELO, alto=0.75)
    for pts in ([(262, 214), (270, 232)], [(292, 222), (292, 242)], [(320, 214), (314, 232)], [(248, 196), (256, 214)], [(338, 196), (330, 214)]):
        D.pieza(clip(D.linea_var(pts, 6, 2), barba), PELO_O, alto=0.2, volumen=0)
    # bigote: dos rizos
    for s_ in (-1, 1):
        D.pieza(D.blob([(292, 186), (292 + s_ * 14, 182), (292 + s_ * 28, 190), (292 + s_ * 24, 198), (292 + s_ * 10, 196)]), PELO_O, alto=0.45)
    # boca: una sonrisa tranquila bajo el bigote (nada de boca abierta)
    D.pieza(menos(D.elip(292, 202, 8.5, 5), D.elip(292, 198, 10, 4.6)), '#8e3f2f', alto=0.1, volumen=0, grad=0, sil=False)
    # ojos entornados, amables, y cejas pobladas (del color del pelo), casi rectas
    if ojos == 'sonrientes':      # cerrados en arco, como quien sonríe tranquilo
        for s_ in (-1, 1): D.rasgo(D.arco(292 + s_ * 25, 162, 8.5, 198, 342, 3.2, ry=6))
    elif ojos == 'puntos':        # abiertos, pequeños y redondos
        for s_ in (-1, 1):
            D.rasgo(D.elip(292 + s_ * 25, 158, 5.2, 6))
            D.pieza(D.elip(292 + s_ * 25 - 1.6, 156, 1.7, 1.7), '#fffaf0', alto=0.05, volumen=0, filo=0, grad=0, sil=False)
    else:
        ojos_entornados(D, 292, 159, 25, 7.2)
    for s_ in (-1, 1):
        D.pieza(D.linea_var([(292 + s_ * 12, 141), (292 + s_ * 24, 138), (292 + s_ * 36, 142.5)], 7.5, 4.2), PELO_O, alto=0.25, volumen=0, grad=0, sil=False)
    nariz(D, 292, 177, 6.5)
    mejillas(D, [(258, 180), (326, 180)], 9, 5.5)
    # dedos
    for (x0, y0, x1, y1) in ((178, 266, 200, 264), (178, 276, 202, 275), (180, 286, 201, 286)):
        D.rasgo(D.linea([(x0, y0), (x1, y1)], 1.8), '#d49c7a')
    for (x0, y0, x1, y1) in ((358, 290, 382, 289), (358, 300, 382, 300)):
        D.rasgo(D.linea([(x0, y0), (x1, y1)], 1.8), '#d49c7a')
    return D

REYES = {
    'melchor': dict(col=1, manto='#8e3b4d', manto_o='#6e2a3a', capa='#a04a5d', tunica='#cf8590', ribete='#ddae4e', piel='#f4c9a7',
                    pelo='#f3eee6', barba='#f6f2ea', cabeza='corona', gorro='#8e3b4d', pelo_largo=True, regalo='cofre', ojos='feliz'),
    'gaspar': dict(col=2, manto='#5c6494', manto_o='#454b77', capa='#6b73a4', tunica='#818ab8', ribete='#d7aa4d', piel='#f1c39f',
                   pelo='#8c5a37', barba='#8a5535', cabeza='corona', gorro='#8e3b4d', pelo_largo=False, regalo='copa', ojos='feliz'),
    'baltasar': dict(col=3, manto='#c27b3b', manto_o='#a0602a', capa='#d48e48', tunica='#e3a95a', ribete='#ecc163', piel='#7c4b33',
                     pelo='#2e231c', barba='#2e231c', cabeza='turbante', gorro='#9b3444', pelo_largo=False, regalo='tarro', ojos='abiertos'),
}

def rey(nombre, alto=560):
    p = REYES[nombre]
    D = lienzo(1, p['col'], alto=alto, semilla=20 + p['col'])
    S = D.S; O = 140
    Q = lambda pts: [(x + O, y) for x, y in pts]
    RIB = p['ribete']; ORO, ORO_O = '#e2b24f', '#c2913a'
    D.pieza(S, p['manto_o'], alto=0)
    # túnica del centro
    tun = D.pieza(clip(D.poli(Q([(108, 300), (192, 300), (206, 480), (96, 480)])), S), p['tunica'], alto=0.5)
    D.pieza(clip(D.linea(Q([(150, 330), (150, 475)]), 4), tun), p['manto_o'], alto=0.15, volumen=0)
    # manto abierto por delante
    D.pieza(clip(D.blob(Q([(96, 214), (58, 240), (46, 300), (38, 380), (22, 470), (112, 478), (118, 400), (122, 322), (178, 322),
                          (186, 400), (190, 478), (262, 474), (246, 390), (238, 300), (232, 240), (202, 214)])), S), p['manto'], alto=0.9)
    for pts in ([(74, 290), (62, 380), (52, 460)], [(224, 300), (232, 380), (238, 456)], [(98, 340), (92, 420)], [(204, 340), (212, 420)]):
        D.pieza(clip(D.linea_var(Q(pts), 6, 2), S), p['manto_o'], alto=0.2, volumen=0)
    # ribetes dorados del manto
    for pts in ([(120, 325), (116, 400), (110, 476)], [(180, 325), (186, 400), (192, 476)]):
        D.pieza(clip(D.linea(Q(pts), 8), S), RIB, alto=0.4)
    D.pieza(clip(D.linea(Q([(24, 466), (70, 474), (110, 476)]), 8), S), RIB, alto=0.4)
    D.pieza(clip(D.linea(Q([(192, 476), (230, 474), (262, 468)]), 8), S), RIB, alto=0.4)
    D.pieza(clip(D.linea(Q([(112, 466), (150, 470), (190, 466)]), 6), tun), RIB, alto=0.35)
    # pies
    for x in (118, 188): D.pieza(clip(D.elip(x + O, 482, 20, 9), S), '#6e4730', alto=0.5)
    # capa corta sobre los hombros
    D.pieza(clip(D.blob(Q([(76, 232), (112, 214), (150, 210), (190, 214), (226, 232), (240, 268), (214, 262), (150, 262), (88, 262), (60, 268)])), S), p['capa'], alto=0.8)
    D.pieza(clip(D.linea(Q([(64, 266), (100, 262), (150, 263), (200, 262), (238, 266)]), 6), S), RIB, alto=0.35)
    # mangas anchas con puño dorado
    for sx in (-1, 1):
        cx = 150 + sx * 62
        D.pieza(clip(D.blob(Q([(cx - 26 * sx, 256), (cx + 14 * sx, 262), (cx + 20 * sx, 300), (cx + 4 * sx, 330), (cx - 24 * sx, 326), (cx - 34 * sx, 296)])), S), p['manto'], alto=0.7)
        D.pieza(clip(D.linea(Q([(cx - 24 * sx, 318), (cx + 6 * sx, 325)]), 9), S), RIB, alto=0.45)
    # regalo
    R = p['regalo']
    if R == 'cofre':
        D.pieza(D.poli(Q([(130, 276), (198, 276), (202, 322), (126, 322)])), ORO, alto=0.9)
        D.pieza(D.poli(Q([(126, 262), (202, 262), (198, 280), (130, 280)])), ORO_O, alto=0.6)
        D.pieza(D.blob(Q([(132, 262), (150, 248), (178, 246), (198, 260)])), '#f4d27a', alto=0.5)
        for x in (144, 164, 184): D.pieza(D.elip(x + O, 256, 7, 5), '#fbe49a', alto=0.3, volumen=0)
        D.pieza(D.linea(Q([(164, 284), (164, 320)]), 5), ORO_O, alto=0.2, volumen=0)
        D.pieza(D.elip(164 + O, 296, 5, 6), '#a9323f', alto=0.2, volumen=0)
    elif R == 'copa':
        D.pieza(D.blob(Q([(120, 290), (128, 270), (150, 262), (172, 270), (180, 290), (172, 312), (150, 318), (128, 312)])), ORO, alto=0.9)
        D.pieza(D.blob(Q([(126, 272), (150, 256), (174, 272), (150, 276)])), ORO_O, alto=0.6)
        D.pieza(D.elip(150 + O, 252, 7, 7), ORO, alto=0.5)
        D.pieza(D.linea(Q([(124, 292), (176, 292)]), 4), ORO_O, alto=0.2, volumen=0)
    else:
        D.pieza(D.blob(Q([(122, 296), (126, 278), (150, 268), (174, 278), (178, 296), (170, 318), (150, 324), (130, 318)])), ORO, alto=0.9)
        D.pieza(D.blob(Q([(128, 280), (150, 262), (172, 280), (150, 284)])), ORO_O, alto=0.6)
        D.pieza(D.elip(150 + O, 258, 6, 7), ORO, alto=0.5)
        D.pieza(D.linea(Q([(128, 300), (172, 300)]), 4), ORO_O, alto=0.2, volumen=0)
    # manos sujetando
    for sx in (-1, 1):
        cx = 150 + sx * 32
        D.pieza(D.blob(Q([(cx - 14, 298), (cx + 2 * sx, 290), (cx + 16, 300), (cx + 14, 320), (cx, 328), (cx - 14, 318)])), p['piel'], alto=0.85)
    # cabeza (detrás: el gorro rellena lo que asoma alrededor)
    D.pieza(clip(D.blob(Q([(70, 60), (230, 60), (236, 150), (222, 214), (78, 214), (64, 150)])), S), p['gorro'] if p['cabeza'] == 'corona' else p['manto_o'], alto=0.3)
    barba_col, pelo_col = p['barba'], p['pelo']
    if p['pelo_largo']:
        D.pieza(clip(D.blob(Q([(70, 150), (96, 120), (204, 120), (230, 150), (232, 226), (200, 232), (192, 184), (108, 184), (100, 232), (66, 226)])), S), pelo_col, alto=0.55)
    elif p['cabeza'] == 'corona':
        D.pieza(clip(D.blob(Q([(92, 150), (106, 124), (194, 124), (210, 150), (212, 212), (192, 206), (190, 176), (110, 176), (108, 206), (90, 212)])), S), pelo_col, alto=0.55)
    if p['cabeza'] == 'turbante':
        for sx in (-1, 1): D.pieza(D.elip(150 + sx * 44 + O, 168, 9, 13), p['piel'], alto=0.5)
    D.pieza(D.elip(150 + O, 166, 43, 44), p['piel'], alto=0.9)
    barba = D.blob(Q([(104, 176), (122, 192), (150, 198), (178, 192), (196, 176), (202, 208), (190, 236), (170, 250), (150, 254), (130, 250),
                      (110, 236), (98, 208)])) if nombre == 'melchor' else D.blob(Q([(108, 180), (126, 194), (150, 198), (174, 194), (192, 180),
                      (194, 208), (182, 232), (150, 244), (118, 232), (106, 208)]))
    D.pieza(barba, barba_col, alto=0.75)
    osc = '#d8d0c4' if nombre == 'melchor' else '#1f1713' if nombre == 'baltasar' else '#6e4226'
    for pts in ([(126, 212), (132, 232)], [(150, 218), (150, 240)], [(174, 212), (168, 232)]):
        D.pieza(clip(D.linea_var(Q(pts), 6, 2), barba), osc, alto=0.18, volumen=0)
    for sx in (-1, 1):
        D.pieza(D.blob(Q([(150, 186), (150 + sx * 14, 181), (150 + sx * 30, 188), (150 + sx * 26, 196), (150 + sx * 10, 195)])), barba_col, alto=0.5)
    D.pieza(D.blob(Q([(140, 200), (160, 200), (157, 208), (143, 208)])), '#8e3f2f', alto=0.12, volumen=0, grad=0)
    nariz(D, 150 + O, 178, 7)
    linea_ojo = '#3b2a22' if nombre != 'baltasar' else '#1c1410'
    if p['ojos'] == 'feliz':
        for sx in (-1, 1): D.rasgo(D.arco(150 + sx * 22 + O, 164, 9, 200, 340, 3.2, ry=7), linea_ojo)
    else:
        ojos_abiertos(D, 150 + O, 160, 21, 6.5)
    if nombre == 'melchor':
        for sx in (-1, 1): D.pieza(D.linea(Q([(150 + sx * 12, 142), (150 + sx * 30, 140)]), 6), pelo_col, alto=0.3, volumen=0)
    if p['cabeza'] != 'turbante' or True:
        mejillas(D, [(124 + O, 180), (176 + O, 180)], 9, 5.5) if nombre != 'baltasar' else None
    # tocado
    if p['cabeza'] == 'corona':
        D.pieza(D.blob(Q([(96, 110), (112, 80), (150, 66), (188, 80), (204, 110)])), p['gorro'], alto=0.4)
        D.pieza(D.poli(Q([(80, 100), (104, 70), (118, 96), (134, 64), (150, 92), (166, 64), (182, 96), (196, 70), (220, 100), (208, 136), (92, 136)])), ORO, alto=0.9)
        D.pieza(D.linea(Q([(90, 126), (150, 128), (210, 126)]), 7), ORO_O, alto=0.25, volumen=0)
        for x, y in ((104, 68), (134, 62), (166, 62), (196, 68), (150, 58)):
            D.pieza(D.elip(x + O, y, 6, 6), '#f0c862', alto=0.5)
        D.pieza(D.blob(Q([(150, 98), (158, 110), (150, 122), (142, 110)])), '#b0303f', alto=0.4)
    else:
        T, T_O = '#f3e9d4', '#ddcfb2'
        D.pieza(D.blob(Q([(120, 80), (150, 66), (180, 80), (178, 96), (122, 96)])), p['gorro'], alto=0.4)
        D.pieza(D.blob(Q([(86, 132), (80, 104), (100, 82), (150, 72), (200, 82), (220, 104), (214, 132), (150, 140)])), T, alto=0.9)
        for pts in ([(92, 124), (150, 96), (206, 86)], [(94, 108), (150, 84), (196, 80)], [(110, 132), (170, 110), (212, 112)]):
            D.pieza(D.linea(Q(pts), 4), T_O, alto=0.15, volumen=0)
        D.pieza(D.blob(Q([(150, 30), (160, 50), (158, 78), (150, 92), (142, 78), (140, 50)])), ORO, alto=0.6)
        D.pieza(D.linea(Q([(150, 40), (150, 88)]), 2), ORO_O, alto=0.1, volumen=0)
        D.pieza(D.elip(150 + O, 104, 14, 14), ORO, alto=0.6)
        D.pieza(D.elip(150 + O, 104, 8, 9), '#b0303f', alto=0.35)
    return D

def melchor(alto=560): return rey('melchor', alto)
def gaspar(alto=560): return rey('gaspar', alto)
def baltasar(alto=560): return rey('baltasar', alto)

CAMELLOS = {
    'melchor': dict(cuerpo='#d8aa6e', osc='#bb8b52', claro='#e8c590', manta='#9e3f4e', manta_o='#7f2f3c', ribete='#e0b352'),
    'gaspar': dict(cuerpo='#bd8953', osc='#9f6f3e', claro='#d3a46e', manta='#58629b', manta_o='#444c7c', ribete='#e0b352'),
    'baltasar': dict(cuerpo='#e3c293', osc='#c9a574', claro='#f0d8b2', manta='#dba047', manta_o='#b9522f', ribete='#f0c868'),
}

def camello(quien='melchor', alto=560):
    c = CAMELLOS[quien]
    D = lienzo(2, 0, sombra=True, alto=alto, semilla=31)
    S = D.S
    D.pieza(S, c['osc'], alto=0)
    lejos = mas(D.blob([(178, 300), (214, 300), (218, 380), (206, 452), (184, 452), (186, 380)]),
                D.blob([(276, 296), (318, 300), (316, 380), (310, 470), (286, 472), (290, 380)]))
    D.pieza(menos(S, lejos), c['cuerpo'], alto=0.7)
    # cola
    D.pieza(clip(D.linea_var([(110, 300), (96, 316), (88, 334)], 9, 12), S), c['osc'], alto=0.3)
    # pecho y cuello lanudo
    for pts in ([(334, 230), (344, 260), (338, 290)], [(352, 212), (364, 240), (360, 270)], [(368, 196), (380, 222)]):
        D.pieza(clip(D.linea_var(pts, 10, 3), S), c['claro'], alto=0.2, volumen=0)
    # cabeza: hocico claro, oreja, ojo, boca
    D.pieza(clip(D.blob([(436, 122), (470, 118), (494, 140), (496, 170), (480, 190), (446, 192), (430, 166)]), S), c['claro'], alto=0.5)
    D.pieza(D.blob([(346, 96), (356, 100), (362, 118), (350, 122), (342, 110)]), c['osc'], alto=0.4)
    D.rasgo(D.elip(407, 139, 5.5, 6.5)); D.pieza(D.elip(405, 136, 2, 2), '#fffaf0', alto=0.04, volumen=0, grad=0, sil=False)
    D.rasgo(D.linea([(456, 176), (470, 182), (486, 176)], 2.6))
    D.rasgo(D.elip(486, 150, 2.5, 3.5))
    D.pieza(D.elip(430, 168, 9, 5.5), MEJ, alto=0.1, volumen=0, grad=0, sil=False)
    # cabezada (correas)
    for pts in ([(438, 124), (444, 150), (446, 186)], [(358, 162), (400, 164), (440, 160)], [(382, 128), (400, 122), (436, 128)]):
        D.pieza(clip(D.linea(pts, 6), S), c['manta'], alto=0.35)
    D.pieza(D.elip(440, 160, 5, 5), c['ribete'], alto=0.3)
    # manta de la silla con sus dos jorobas
    manta = clip(D.blob([(150, 178), (164, 146), (188, 132), (214, 136), (236, 158), (256, 140), (282, 142), (300, 172), (320, 216),
                         (316, 264), (296, 292), (250, 298), (196, 290), (152, 276), (142, 232)]), S)
    D.pieza(manta, c['manta'], alto=0.9)
    D.pieza(clip(D.blob([(150, 178), (164, 146), (188, 132), (214, 136), (236, 158), (256, 140), (282, 142), (300, 172), (296, 190), (270, 170),
                         (240, 190), (200, 166), (168, 190)]), manta), c['manta_o'], alto=0.3)
    D.pieza(clip(D.linea([(158, 204), (166, 266), (250, 286), (306, 266), (312, 222)], 5), manta), c['ribete'], alto=0.3)
    D.pieza(clip(D.linea([(236, 294), (244, 326)], 14, curva=False), S), c['manta_o'], alto=0.4)
    # pezuñas
    for x, y in ((122, 452), (230, 452), (306, 472), (356, 458)):
        D.pieza(clip(D.elip(x, y, 18, 8), S), '#8a6448', alto=0.3)
    return D

def camello_tumbado(quien='baltasar', alto=460):
    c = CAMELLOS[quien]
    D = lienzo(2, 2, sombra=True, alto=alto, semilla=32)
    S = D.S
    D.pieza(S, c['osc'], alto=0)
    D.pieza(menos(S, D.blob([(350, 386), (420, 390), (424, 440), (356, 444)])), c['cuerpo'], alto=0.7)
    D.pieza(clip(D.linea_var([(440, 380), (470, 392), (500, 398)], 8, 12), S), c['osc'], alto=0.3)
    # patas dobladas delante
    D.pieza(clip(D.blob([(130, 422), (160, 402), (232, 404), (252, 430), (232, 450), (140, 452)]), S), c['cuerpo'], alto=0.6)
    D.pieza(clip(D.blob([(262, 422), (300, 410), (334, 428), (322, 450), (264, 450)]), S), c['cuerpo'], alto=0.6)
    D.pieza(clip(D.linea([(236, 330), (244, 396)], 14, curva=False), S), c['manta_o'], alto=0.4)
    for x in (158, 330, 396): D.pieza(clip(D.elip(x, 440, 16, 8), S), '#8a6448', alto=0.3)
    # cuello y cabeza
    for pts in ([(150, 280), (164, 320), (160, 360)], [(176, 290), (186, 330)]):
        D.pieza(clip(D.linea_var(pts, 10, 3), S), c['claro'], alto=0.2, volumen=0)
    D.pieza(clip(D.blob([(90, 232), (96, 206), (124, 196), (150, 206), (156, 236), (140, 258), (108, 262)]), S), c['claro'], alto=0.5)
    D.pieza(D.blob([(232, 170), (248, 164), (256, 184), (244, 196)]), c['osc'], alto=0.4)
    D.rasgo(D.arco(184, 210, 10, 20, 160, 2.8, ry=6))
    D.rasgo(D.linea([(106, 240), (122, 248), (138, 242)], 2.6))
    D.pieza(D.elip(178, 232, 10, 6), MEJ, alto=0.1, volumen=0, grad=0, sil=False)
    # collar con cascabel
    D.pieza(clip(D.linea([(150, 330), (170, 360), (210, 360), (236, 330)], 6), S), c['manta_o'], alto=0.35)
    D.pieza(D.blob([(158, 372), (172, 364), (186, 374), (190, 398), (154, 398)]), '#e2b24f', alto=0.6)
    # manta
    manta = clip(D.blob([(236, 272), (262, 228), (292, 216), (320, 236), (344, 216), (376, 220), (402, 256), (426, 330), (420, 380),
                         (330, 392), (262, 376), (238, 330)]), S)
    D.pieza(manta, c['manta'], alto=0.9)
    D.pieza(clip(D.blob([(236, 272), (262, 228), (292, 216), (320, 236), (344, 216), (376, 220), (402, 256), (380, 262), (350, 244),
                         (320, 262), (290, 246), (258, 280)]), manta), '#c98a35' if quien == 'baltasar' else c['manta_o'], alto=0.3)
    D.pieza(clip(D.linea([(246, 300), (260, 366), (330, 382), (414, 372), (412, 320)], 7), manta), c['manta_o'], alto=0.3)
    return D

def oveja(alto=420):
    D = lienzo(2, 3, alto=alto, semilla=41)
    S = D.S
    LANA, LANA_O, CARA = '#f8f3e9', '#e9e0d0', '#f4dcc6'
    D.pieza(S, LANA_O, alto=0)
    for x0, y0 in ((206, 392), (260, 398), (316, 388), (372, 380)):
        D.pieza(clip(D.blob([(x0, y0), (x0 + 28, y0), (x0 + 30, y0 + 62), (x0 - 2, y0 + 64)]), S), '#efe4d4', alto=0.4)
        D.pieza(clip(D.poli([(x0 - 4, y0 + 52), (x0 + 32, y0 + 52), (x0 + 32, y0 + 72), (x0 - 4, y0 + 72)]), S), '#7a5a45', alto=0.4)
    # lana en bucles (capas de círculos)
    lana = np.zeros_like(S)
    rng = np.random.default_rng(3)
    for (cx, cy, r) in ((300, 230, 40), (350, 250, 40), (396, 280, 38), (410, 330, 36), (370, 370, 40), (310, 380, 42), (250, 370, 40),
                        (200, 340, 38), (170, 300, 34), (230, 300, 44), (300, 310, 48), (360, 320, 44), (270, 220, 34), (230, 250, 30)):
        lana = np.maximum(lana, D.elip(cx, cy, r, r * 0.92))
    D.pieza(clip(lana, S), LANA, alto=0.8)
    for (cx, cy, r) in ((316, 262, 20), (370, 286, 18), (286, 340, 20), (342, 352, 18), (394, 338, 16), (240, 330, 18), (260, 280, 16)):
        D.pieza(clip(D.arco(cx, cy, r, 200, 340, 3.2), S), LANA_O, alto=0.12, volumen=0)
    # cabeza
    D.pieza(D.blob([(112, 222), (136, 214), (150, 224), (140, 240), (118, 240)]), '#efc3b4', alto=0.5)
    D.pieza(D.blob([(270, 232), (300, 228), (318, 246), (300, 260), (276, 252)]), '#efc3b4', alto=0.5)
    D.pieza(D.blob([(140, 220), (170, 196), (220, 192), (262, 208), (280, 240), (272, 280), (240, 300), (196, 304), (158, 290), (138, 258)]), CARA, alto=0.9)
    D.pieza(D.blob([(150, 200), (176, 168), (214, 160), (254, 172), (272, 206), (240, 198), (214, 206), (184, 200), (160, 214)]), LANA, alto=0.7)
    for (cx, cy, r) in ((170, 186, 18), (200, 170, 20), (234, 172, 19), (258, 192, 16)):
        D.pieza(D.elip(cx, cy, r, r * 0.9), LANA, alto=0.5)
    ojos_abiertos(D, 191, 246, 27, 6.5)
    D.pieza(D.elip(178, 268, 5, 4), '#e39a97', alto=0.15, volumen=0, grad=0)
    D.rasgo(D.linea([(168, 280), (178, 286), (188, 280)], 2.4))
    D.rasgo(D.linea([(178, 272), (178, 284)], 2.2))
    mejillas(D, [(150, 270), (232, 270)], 9, 5.5)
    return D

def oveja_tumbada(alto=330):
    D = lienzo(2, 3, alto=alto, semilla=42)
    LANA, LANA_O, CARA = '#f8f3e9', '#e9e0d0', '#f4dcc6'
    base = np.zeros((D.H, D.W), np.float32)
    for (cx, cy, r) in ((300, 330, 50), (360, 350, 48), (410, 380, 40), (250, 360, 46), (190, 390, 40), (300, 390, 52), (370, 400, 44), (240, 410, 40)):
        base = np.maximum(base, D.elip(cx, cy, r, r * 0.86))
    base = menos(base, D.poli([(0, 445), (600, 445), (600, 600), (0, 600)]))
    D.pieza(base, LANA_O, alto=0)
    D.pieza(D.blob([(200, 430), (240, 424), (252, 440), (210, 446)]), '#7a5a45', alto=0.3)
    D.pieza(D.blob([(360, 430), (400, 426), (410, 440), (366, 446)]), '#7a5a45', alto=0.3)
    lana = np.zeros_like(base)
    for (cx, cy, r) in ((300, 330, 44), (356, 348, 42), (404, 378, 34), (252, 356, 40), (194, 388, 34), (300, 388, 46), (366, 396, 38), (240, 404, 36)):
        lana = np.maximum(lana, D.elip(cx, cy, r, r * 0.86))
    D.pieza(clip(lana, base), LANA, alto=0.8)
    for (cx, cy, r) in ((316, 352, 18), (368, 370, 16), (270, 380, 18), (330, 404, 16)):
        D.pieza(clip(D.arco(cx, cy, r, 200, 340, 3.0), base), LANA_O, alto=0.12, volumen=0)
    dy = 96
    D.pieza(D.blob([(112, 222 + dy), (136, 214 + dy), (150, 224 + dy), (140, 240 + dy), (118, 240 + dy)]), '#efc3b4', alto=0.5)
    D.pieza(D.blob([(140, 220 + dy), (170, 196 + dy), (220, 192 + dy), (262, 208 + dy), (280, 240 + dy), (272, 280 + dy), (240, 300 + dy), (196, 304 + dy), (158, 290 + dy), (138, 258 + dy)]), CARA, alto=0.9)
    for (cx, cy, r) in ((170, 186 + dy, 18), (200, 170 + dy, 20), (234, 172 + dy, 19), (258, 192 + dy, 16)):
        D.pieza(D.elip(cx, cy, r, r * 0.9), LANA, alto=0.5)
    for sx in (-1, 1): D.rasgo(D.arco(191 + sx * 27, 246 + dy, 8, 20, 160, 2.8, ry=5))
    D.pieza(D.elip(178, 268 + dy, 5, 4), '#e39a97', alto=0.15, volumen=0, grad=0)
    D.rasgo(D.linea([(168, 280 + dy), (178, 286 + dy), (188, 280 + dy)], 2.4))
    mejillas(D, [(150, 270 + dy), (232, 270 + dy)], 9, 5.5)
    return D

def buey(alto=480):
    D = lienzo(0, 3, alto=alto, semilla=51)
    S = D.S
    PIEL_B, OSC, CLARO = '#a0633a', '#84502d', '#b87a4c'
    D.pieza(S, OSC, alto=0)
    D.pieza(menos(S, D.blob([(300, 400), (380, 410), (470, 420), (470, 445), (300, 445)])), PIEL_B, alto=0.6)
    D.pieza(clip(D.blob([(140, 390), (220, 384), (300, 392), (310, 430), (150, 440)]), S), CLARO, alto=0.6)
    D.pieza(clip(D.linea_var([(470, 340), (492, 380), (486, 420)], 9, 7), S), OSC, alto=0.3)
    for x, y in ((180, 430), (296, 432), (436, 428)): D.pieza(clip(D.elip(x, y, 18, 9), S), '#5c3c2a', alto=0.3)
    # cabeza
    for sx, pts in ((-1, [(134, 196), (110, 176), (106, 152)]), (1, [(236, 196), (258, 176), (262, 152)])):
        D.pieza(D.linea_var(pts, 16, 7), '#efe3c8', alto=0.5)
    D.pieza(D.blob([(76, 212), (110, 204), (140, 222), (116, 240), (84, 236)]), PIEL_B, alto=0.5)
    D.pieza(D.blob([(240, 222), (270, 208), (292, 218), (280, 240), (248, 240)]), PIEL_B, alto=0.5)
    D.pieza(D.blob([(122, 210), (150, 190), (200, 186), (244, 198), (264, 240), (262, 290), (240, 330), (190, 344), (140, 330), (118, 290), (114, 246)]), CLARO, alto=0.85)
    D.pieza(D.blob([(144, 196), (170, 178), (200, 176), (234, 184), (246, 204), (222, 198), (200, 204), (176, 198), (156, 210)]), OSC, alto=0.5)
    D.pieza(D.blob([(116, 286), (140, 266), (190, 262), (214, 280), (210, 318), (180, 334), (134, 330), (112, 310)]), '#efbfa2', alto=0.7)
    for x in (140, 186): D.rasgo(D.elip(x, 296, 6, 8), '#8a4f3a')
    ojos_abiertos(D, 221, 250, 35, 6.5)
    return D

def mula(alto=480):
    D = lienzo(1, 0, alto=alto, semilla=52)
    S = D.S
    GRIS, OSC, CLARO = '#8e8a88', '#73706f', '#a29e9b'
    D.pieza(S, OSC, alto=0)
    D.pieza(menos(S, D.blob([(110, 380), (160, 360), (200, 400), (170, 446), (110, 446)])), GRIS, alto=0.6)
    D.pieza(clip(D.blob([(200, 400), (300, 392), (380, 400), (400, 430), (210, 444)]), S), CLARO, alto=0.6)
    for x, y in ((228, 432), (388, 430)): D.pieza(clip(D.elip(x, y, 18, 9), S), '#4f4440', alto=0.3)
    # orejas
    for pts in ([(350, 212), (344, 160), (356, 122), (378, 160), (376, 212)], [(420, 212), (424, 160), (446, 120), (462, 160), (440, 214)]):
        D.pieza(D.blob(pts), GRIS, alto=0.5)
    D.pieza(D.blob([(354, 196), (354, 160), (362, 140), (370, 164), (368, 198)]), '#e6b4ad', alto=0.2)
    D.pieza(D.blob([(428, 198), (432, 160), (444, 138), (452, 164), (440, 200)]), '#e6b4ad', alto=0.2)
    # cabeza y hocico
    D.pieza(clip(D.blob([(312, 240), (340, 200), (392, 190), (440, 204), (470, 240), (482, 290), (470, 330), (430, 342), (380, 330), (330, 300)]), S), CLARO, alto=0.8)
    D.pieza(D.blob([(414, 282), (444, 262), (476, 272), (486, 306), (470, 334), (434, 340), (412, 316)]), '#ddd6cf', alto=0.7)
    for x in (440, 470): D.rasgo(D.elip(x, 306, 4, 6), '#6e6260')
    D.rasgo(D.linea([(434, 324), (450, 330), (468, 324)], 2.4))
    D.rasgo(D.elip(398, 246, 6, 7.5)); D.pieza(D.elip(396, 243, 2, 2), '#fffaf0', alto=0.04, volumen=0, grad=0, sil=False)
    # crin
    D.pieza(D.blob([(300, 272), (304, 236), (322, 206), (350, 188), (364, 194), (344, 214), (326, 240), (318, 272)]), '#5a5250', alto=0.45)
    for pts in ([(340, 196), (330, 216)], [(360, 186), (350, 204)], [(380, 184), (372, 196)]):
        D.pieza(D.linea_var(pts, 7, 2), '#6e6664', alto=0.15, volumen=0)
    D.pieza(clip(D.linea_var([(110, 376), (104, 410), (112, 440)], 9, 12), S), '#4c4442', alto=0.3)
    return D

def nino(alto=400):
    D = lienzo(0, 2, alto=alto, semilla=61)
    S = D.S
    MAD, MAD_O, MAD_C = '#946040', '#774a2f', '#a9714b'
    PAJA, PAJA_O, PAJA_C = '#dcb766', '#c49a4a', '#ecd088'
    # pesebre: patas en X y caja
    for pts in ([(196, 400), (146, 474)], [(150, 400), (182, 474)], [(372, 400), (420, 474)], [(418, 400), (384, 474)]):
        D.pieza(D.linea(pts, 18, curva=False), MAD_O, alto=0.3)
    D.pieza(D.poli([(116, 298), (452, 298), (412, 424), (158, 424)]), MAD, alto=0.7)
    for y, a, b in ((338, 132, 438), (380, 146, 424)): D.pieza(D.linea([(a, y), (b, y)], 3, curva=False), MAD_O, alto=0.15, volumen=0)
    D.pieza(D.poli([(116, 298), (452, 298), (447, 314), (121, 314)]), MAD_C, alto=0.3)
    # paja
    paja = clip(D.blob([(104, 300), (140, 262), (200, 246), (280, 240), (370, 244), (440, 262), (464, 300), (430, 312), (280, 318), (140, 314)]), S)
    D.pieza(paja, PAJA, alto=0.7)
    rng = np.random.default_rng(5)
    for i in range(34):
        x = 110 + rng.random() * 350; y = 262 + rng.random() * 46; a = (rng.random() - 0.5) * 1.6; L = 18 + rng.random() * 22
        D.pieza(clip(D.linea_var([(x, y), (x + np.cos(a) * L, y + np.sin(a) * L * 0.5)], 4, 1.5), S), PAJA_C if i % 2 else PAJA_O, alto=0.15, volumen=0)
    # flecos de paja por el borde
    for i in range(46):
        t = i / 45; x = 104 + t * 360; y = 300 - np.sin(t * np.pi) * 50
        a = np.arctan2(y - 330, x - 284) + (rng.random() - 0.5) * 0.5; L = 16 + rng.random() * 16
        D.pieza(D.linea_var([(x - np.cos(a) * 6, y - np.sin(a) * 6), (x + np.cos(a) * L, y + np.sin(a) * L)], 6, 1.5), PAJA if i % 3 else PAJA_C, alto=0.35, volumen=0)
    # niño envuelto
    D.pieza(D.blob([(168, 262), (200, 226), (270, 212), (340, 200), (380, 210), (396, 248), (370, 290), (300, 298), (200, 294)]), '#f6ecdc', alto=0.9)
    for pts in ([(220, 240), (260, 280)], [(260, 226), (300, 290)], [(300, 220), (336, 286)]):
        D.pieza(D.linea(pts, 3), '#e6d7bd', alto=0.12, volumen=0)
    D.pieza(D.blob([(262, 200), (282, 170), (322, 158), (366, 170), (392, 204), (384, 246), (350, 266), (300, 266), (266, 244)]), '#f1e4cc', alto=0.85)
    D.pieza(D.elip(310, 222, 37, 33), PIEL, alto=0.9)
    D.pieza(D.blob([(280, 204), (296, 190), (322, 188), (306, 200)]), '#b77a52', alto=0.3)
    for sx in (-1, 1): D.rasgo(D.arco(310 + sx * 15, 222, 7.5, 20, 160, 2.4, ry=4.5))
    D.rasgo(D.arco(310, 236, 6, 30, 150, 2.2, ry=4))
    mejillas(D, [(288, 236), (334, 236)], 7.5, 5)
    return D

def camello_melchor(alto=560): return camello('melchor', alto)
def camello_gaspar(alto=560): return camello('gaspar', alto)
def camello_baltasar(alto=460): return camello_tumbado('baltasar', alto)

if __name__ == '__main__':
    quien = sys.argv[1]
    D = globals()[quien]()
    img = D.imagen(0)
    ref = Image.fromarray(D.cell)
    compara(img, ref, (D.ox, D.oy, D.ox + D.W / D.s, D.oy + D.H / D.s), sys.argv[2])
    D.imagen(11).save(sys.argv[2].replace('.png', '_r.png'))
