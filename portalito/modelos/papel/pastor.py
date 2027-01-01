# El pastorcillo: niño con cayado, zamarra de borrego y un corderito en brazos. Dibujado a mano, sin lámina.
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dibujo import Dib, clip, menos, mas
from mano import ojos_abiertos, ojos_cerrados, sonrisa, mejillas, nariz, PIEL, PIEL_S, LIN

def pastorcillo(alto=520):
    D = Dib(96, 40, 420, 486, alto, semilla=71)
    TUN, TUN_O, TUN_C = '#6f8fa8', '#5a7890', '#86a5bc'
    ZAM, ZAM_O = '#f3eadb', '#e2d5bf'
    PANO, PANO_O, RAYA = '#eadfc6', '#d8c9aa', '#b4553f'
    MAD, MAD_C = '#8b5a35', '#a9744a'
    # cayado (detrás de todo)
    cay = mas(D.linea([(158, 474), (156, 300), (160, 118)], 10),
              D.linea([(160, 122), (158, 92), (170, 70), (192, 64), (210, 76), (212, 100)], 10))
    D.pieza(cay, MAD, alto=0.2)
    D.pieza(D.linea([(156, 466), (155, 300), (158, 130)], 3), MAD_C, alto=0.05, volumen=0, grad=0, sil=False)
    # pañuelo que cae por la espalda
    D.pieza(D.blob([(206, 128), (232, 98), (290, 92), (318, 126), (326, 190), (322, 244), (296, 252), (250, 250), (206, 246), (196, 190)]), PANO_O, alto=0.5)
    # piernas y sandalias
    for x in (238, 282):
        D.pieza(D.poli([(x - 10, 398), (x + 10, 398), (x + 9, 462), (x - 9, 462)]), PIEL_S, alto=0.4)
        D.pieza(D.elip(x + 2, 466, 19, 8), '#7a5236', alto=0.5)
        D.pieza(D.linea([(x - 9, 452), (x + 9, 452)], 3.5, curva=False), '#7a5236', alto=0.2, volumen=0)
    # túnica
    tun = D.pieza(D.blob([(228, 204), (292, 204), (314, 232), (322, 300), (332, 372), (338, 410), (290, 418), (230, 418), (182, 410),
                          (190, 372), (198, 300), (206, 232)]), TUN, alto=0.9)
    for pts in ([(236, 340), (228, 414)], [(262, 350), (262, 416)], [(292, 340), (300, 414)]):
        D.pieza(clip(D.linea(pts, 5), tun), TUN_O, alto=0.2, volumen=0)
    D.pieza(clip(D.poli([(170, 398), (350, 398), (350, 420), (170, 420)]), tun), TUN_C, alto=0.3)
    # zamarra de borrego (chaleco de lana) con el borde en bucles
    zam = D.blob([(220, 208), (246, 214), (242, 268), (236, 330), (212, 338), (196, 330), (200, 270), (206, 224)])
    zam2 = D.blob([(300, 208), (276, 214), (282, 268), (288, 330), (312, 338), (326, 330), (320, 270), (314, 224)])
    for z in (zam, zam2):
        D.pieza(z, ZAM, alto=0.8)
    for (cx, cy) in ((242, 236), (240, 262), (238, 290), (236, 318), (280, 236), (282, 262), (284, 290), (286, 318), (204, 334), (224, 338), (304, 338), (322, 334)):
        D.pieza(D.elip(cx, cy, 8, 7), ZAM, alto=0.35, sil=False)
        D.pieza(D.arco(cx, cy, 5, 200, 340, 1.8), ZAM_O, alto=0.05, volumen=0, sil=False)
    # cinturón de cuerda
    D.pieza(D.linea([(240, 322), (262, 326), (284, 322)], 5), '#8b5a35', alto=0.3, volumen=0)
    D.pieza(D.linea([(268, 326), (272, 350), (266, 362)], 3.5), '#8b5a35', alto=0.2, volumen=0)
    # brazo derecho (a la izquierda) agarrando el cayado
    D.pieza(D.blob([(206, 214), (224, 226), (214, 262), (196, 294), (176, 300), (170, 286), (186, 252)]), TUN, alto=0.85)
    D.pieza(D.blob([(170, 282), (180, 290), (184, 304), (174, 314), (162, 312), (160, 300), (148, 296), (150, 286)]), TUN_C, alto=0.3, sil=False)
    D.pieza(D.blob([(146, 272), (162, 266), (172, 272), (174, 288), (166, 298), (150, 298), (142, 288)]), PIEL, alto=0.9)
    D.pieza(D.linea([(148, 280), (170, 279)], 1.7), '#d49c7a', alto=0.03, volumen=0, grad=0, sil=False)
    D.pieza(D.linea([(148, 289), (169, 289)], 1.7), '#d49c7a', alto=0.03, volumen=0, grad=0, sil=False)
    # el corderito en brazos
    LANA, LANA_O = '#fbf7ef', '#ece3d3'
    lana = np.zeros((D.H, D.W), np.float32)
    for cx, cy, r in ((296, 262, 24), (322, 256, 22), (340, 270, 20), (330, 292, 22), (304, 292, 24), (282, 282, 20), (316, 276, 24)):
        lana = np.maximum(lana, D.elip(cx, cy, r, r * 0.92))
    D.pieza(lana, LANA, alto=0.9)
    for cx, cy, r in ((304, 270, 11), (328, 276, 10), (312, 292, 10)):
        D.pieza(clip(D.arco(cx, cy, r, 200, 340, 2.4), lana), LANA_O, alto=0.08, volumen=0)
    for x in (300, 324):   # patitas colgando
        D.pieza(D.linea([(x, 304), (x + 2, 322)], 7), '#efe4d4', alto=0.4)
        D.pieza(D.linea([(x + 1, 318), (x + 2, 324)], 7), '#7a5a45', alto=0.2)
    D.pieza(D.blob([(360, 226), (374, 222), (380, 232), (370, 238)]), '#efc3b4', alto=0.4)
    cab = D.pieza(D.blob([(336, 236), (350, 222), (370, 222), (384, 236), (384, 256), (368, 268), (348, 266), (336, 252)]), '#f4dcc6', alto=0.8)
    D.pieza(D.blob([(338, 232), (350, 216), (368, 214), (380, 226), (366, 228), (352, 230), (342, 240)]), LANA, alto=0.5)
    D.pieza(D.blob([(328, 240), (338, 234), (344, 244), (334, 250)]), '#efc3b4', alto=0.4)
    for s_ in (-1, 1): D.rasgo(D.arco(360 + s_ * 9, 244, 4, 20, 160, 1.9, ry=3))
    D.pieza(D.elip(360, 256, 3.2, 2.4), '#e39a97', alto=0.08, volumen=0, grad=0)
    # brazo izquierdo (a la derecha) rodeando al cordero
    D.pieza(D.blob([(298, 212), (314, 226), (312, 256), (300, 280), (282, 292), (264, 296), (258, 284), (276, 270), (294, 246)]), TUN, alto=0.95)
    D.pieza(D.blob([(252, 280), (266, 276), (276, 284), (274, 298), (262, 304), (250, 298)]), PIEL, alto=0.95)
    # cuello
    D.pieza(D.poli([(244, 190), (276, 190), (276, 212), (244, 212)]), PIEL_S, alto=0.3)
    # cabeza: cara, pañuelo con raya y cordón en la frente
    D.pieza(D.elip(216, 158, 9, 12), PIEL_S, alto=0.5)
    D.pieza(D.elip(304, 158, 9, 12), PIEL_S, alto=0.5)
    D.pieza(D.blob([(218, 150), (222, 122), (244, 108), (276, 108), (298, 122), (302, 150), (298, 180), (284, 198), (260, 204), (236, 198), (222, 180)]), PIEL, alto=0.9)
    pano = D.blob([(206, 140), (212, 104), (236, 82), (262, 76), (288, 82), (312, 104), (316, 140), (304, 136), (298, 120), (276, 110), (244, 110), (224, 120), (218, 136)])
    D.pieza(pano, PANO, alto=0.8)
    D.pieza(clip(D.linea([(212, 118), (236, 96), (262, 90), (288, 96), (312, 118)], 5), pano), RAYA, alto=0.15, volumen=0)
    D.pieza(D.blob([(204, 134), (218, 128), (226, 166), (222, 204), (208, 200), (200, 166)]), PANO, alto=0.7)
    D.pieza(D.blob([(316, 134), (302, 128), (294, 166), (298, 204), (312, 200), (320, 166)]), PANO, alto=0.7)
    D.pieza(D.linea([(210, 132), (236, 118), (262, 114), (288, 118), (312, 132)], 7), '#7a4a2e', alto=0.45, volumen=0)
    # mechoncitos de pelo bajo el pañuelo
    for pts in ([(236, 120), (240, 134)], [(252, 118), (254, 132)], [(284, 120), (280, 134)]):
        D.pieza(D.linea_var(pts, 7, 2), '#7d4a2b', alto=0.3, volumen=0)
    ojos_abiertos(D, 260, 158, 20, 6)
    for s_ in (-1, 1): D.rasgo(D.linea([(260 + s_ * 13, 144), (260 + s_ * 21, 142), (260 + s_ * 28, 145)], 2.6), '#7d4a2b')
    nariz(D, 260, 172, 4.5)
    sonrisa(D, 260, 180, 8, 2.4)
    mejillas(D, [(234, 178), (286, 178)], 8, 5)
    return D

def pastorcilla(alto=520):
    """niña con trenzas y pañuelo, delantal y una cesta con pan y huevos para el Niño"""
    D = Dib(150, 56, 372, 476, alto, semilla=83)
    SAY, SAY_O, SAY_C = '#c27860', '#a8604b', '#d4907a'
    COR, COR_O = '#4c5a80', '#3c4868'
    CAM, CAM_O = '#f5ede0', '#e4d8c4'
    DEL, DEL_O, RAYA = '#f1e6cf', '#ddcfb2', '#6f8a6a'
    PANO, PANO_O, PUNTO = '#e9c66f', '#d2ac52', '#fff4d6'
    PELO, PELO_O = '#74442a', '#5e3520'
    MIM, MIM_O, MIM_C = '#c8955a', '#a8773f', '#ddb276'
    # zapatitos asomando
    for x in (240, 282):
        D.pieza(D.elip(x, 458, 17, 8), '#6e4a33', alto=0.5)
    # saya larga
    say = D.pieza(D.blob([(230, 206), (290, 206), (306, 232), (314, 300), (330, 380), (346, 448), (296, 456), (224, 456), (174, 448),
                          (190, 380), (206, 300), (214, 232)]), SAY, alto=0.9)
    for pts in ([(214, 380), (196, 450)], [(306, 380), (324, 450)]):
        D.pieza(clip(D.linea(pts, 5), say), SAY_O, alto=0.2, volumen=0)
    D.pieza(clip(D.poli([(160, 436), (360, 436), (360, 460), (160, 460)]), say), SAY_C, alto=0.3)
    # delantal con una franja verde
    dl = D.pieza(D.blob([(222, 300), (298, 300), (310, 360), (318, 428), (260, 434), (202, 428), (210, 360)]), DEL, alto=0.75)
    D.pieza(clip(D.poli([(190, 408), (330, 408), (330, 418), (190, 418)]), dl), RAYA, alto=0.15, volumen=0)
    for pts in ([(240, 330), (234, 426)], [(282, 330), (288, 426)]):
        D.pieza(clip(D.linea(pts, 3), dl), DEL_O, alto=0.08, volumen=0, grad=0)
    # blusa y corpiño con cordones
    D.pieza(D.blob([(226, 206), (294, 206), (300, 236), (296, 304), (224, 304), (220, 236)]), CAM, alto=0.5)
    cor = D.pieza(D.blob([(230, 236), (290, 236), (296, 304), (224, 304)]), COR, alto=0.8)
    for y in (252, 270, 288):
        D.pieza(D.linea([(252, y), (268, y + 8)], 2.4, curva=False), CAM, alto=0.1, volumen=0, grad=0, sil=False)
        D.pieza(D.linea([(268, y), (252, y + 8)], 2.4, curva=False), CAM, alto=0.1, volumen=0, grad=0, sil=False)
    D.pieza(D.linea([(226, 302), (294, 302)], 7, curva=False), DEL_O, alto=0.3, volumen=0)      # cintas del delantal
    # brazos: manguitas abullonadas y antebrazos hacia la cesta
    for s_ in (-1, 1):
        D.pieza(D.elip(260 + s_ * 40, 222, 20, 18), CAM, alto=0.85)
        D.pieza(D.arco(260 + s_ * 40, 222, 12, 20, 160, 2), CAM_O, alto=0.05, volumen=0, grad=0, sil=False)
        D.pieza(D.linea([(260 + s_ * 46, 236), (260 + s_ * 58, 284), (260 + s_ * 50, 322)], 17), '#f0c9a8', alto=0.8)
    # trenzas por delante del corpiño, con lazo rojo
    for s_ in (-1, 1):
        x0 = 260 + s_ * 29
        for i, y in enumerate(range(196, 262, 12)):
            D.pieza(D.elip(x0 + s_ * (1.5 if i % 2 else -1.5), y, 8.5, 7.5), PELO if i % 2 else PELO_O, alto=0.55)
        D.pieza(D.blob([(x0 - 11, 266), (x0, 261), (x0 + 11, 266), (x0 + 9, 274), (x0, 270), (x0 - 9, 274)]), '#b4463d', alto=0.4)
        D.pieza(D.linea_var([(x0, 272), (x0 + s_ * 2, 286)], 7, 2), PELO, alto=0.3)
    # la cesta de mimbre, con un paño de cuadros, un pan redondo y huevos
    D.pieza(D.linea([(206, 340), (214, 290), (260, 272), (306, 290), (314, 340)], 7), MIM_O, alto=0.4)
    D.pieza(D.blob([(214, 320), (262, 314), (306, 320), (310, 330), (210, 330)]), '#eddcc0', alto=0.5)                       # paño
    for x in range(222, 306, 14):
        D.pieza(D.linea([(x, 318), (x + 4, 330)], 4, curva=False), '#c2544a', alto=0.05, volumen=0, grad=0, sil=False)
    D.pieza(D.elip(244, 312, 26, 16), '#c98a45', alto=0.7)                                                                   # pan
    D.pieza(D.linea([(228, 306), (238, 312), (250, 306), (260, 312)], 3), '#e8b870', alto=0.05, volumen=0, grad=0, sil=False)
    for cx, cy in ((276, 316), (292, 314)):
        D.pieza(D.elip(cx, cy, 9, 11), '#fbf3e3', alto=0.6)
    cesta = D.pieza(D.blob([(200, 326), (320, 326), (314, 352), (298, 366), (222, 366), (206, 352)]), MIM, alto=0.9)
    for y in (336, 348, 360):
        D.pieza(clip(D.linea([(200, y), (320, y)], 2.6, curva=False), cesta), MIM_O, alto=0.06, volumen=0, grad=0)
    for x in range(212, 316, 12):
        D.pieza(clip(D.linea([(x, 328), (x - 2, 366)], 2, curva=False), cesta), MIM_C, alto=0.05, volumen=0, grad=0, sil=False)
    D.pieza(D.linea([(200, 328), (320, 328)], 6, curva=False), MIM_O, alto=0.3, volumen=0)
    # manos sobre el borde de la cesta
    for x in (212, 308):
        D.pieza(D.elip(x, 330, 11, 10), PIEL, alto=0.95)
    # cuello y cabeza, con el pelo asomando por los lados hacia las trenzas
    D.pieza(D.blob([(214, 132), (232, 126), (240, 170), (236, 200), (222, 204), (212, 170)]), PELO_O, alto=0.5)
    D.pieza(D.blob([(306, 132), (288, 126), (280, 170), (284, 200), (298, 204), (308, 170)]), PELO_O, alto=0.5)
    D.pieza(D.poli([(246, 188), (274, 188), (274, 210), (246, 210)]), PIEL_S, alto=0.3)
    D.pieza(D.blob([(220, 150), (224, 122), (246, 108), (274, 108), (296, 122), (300, 150), (296, 178), (282, 196), (260, 202), (238, 196), (224, 178)]), PIEL, alto=0.9)
    # flequillo
    D.pieza(D.blob([(226, 132), (240, 112), (262, 106), (284, 112), (296, 132), (282, 126), (268, 132), (256, 124), (242, 132)]), PELO, alto=0.5)
    # pañuelo amarillo de lunares, anudado a un lado
    pano = D.blob([(210, 142), (214, 106), (236, 84), (262, 78), (288, 84), (308, 106), (312, 142), (300, 136), (294, 118), (274, 108),
                   (246, 108), (228, 118), (222, 136)])
    D.pieza(pano, PANO, alto=0.8)
    for cx, cy in ((236, 98), (258, 90), (282, 94), (302, 116), (222, 122), (270, 104)):
        D.pieza(clip(D.elip(cx, cy, 3.4, 3.4), pano), PUNTO, alto=0.05, volumen=0, grad=0, sil=False)
    D.pieza(D.linea([(212, 130), (236, 114), (262, 110), (288, 114), (310, 130)], 4), PANO_O, alto=0.2, volumen=0)
    D.pieza(D.blob([(302, 132), (318, 124), (330, 132), (322, 144), (308, 144)]), PANO_O, alto=0.6)
    D.pieza(D.blob([(318, 140), (334, 146), (340, 168), (328, 166), (318, 152)]), PANO, alto=0.5)
    D.pieza(D.blob([(310, 142), (318, 148), (316, 172), (306, 168)]), PANO, alto=0.5)
    # cara
    ojos_cerrados(D, 260, 156, 19, 7, anc=2.6)
    nariz(D, 260, 170, 4.2)
    sonrisa(D, 260, 178, 8, 2.4)
    mejillas(D, [(235, 174), (285, 174)], 8, 5)
    return D

if __name__ == '__main__':
    D = pastorcilla() if 'pastorcilla' in sys.argv else pastorcillo()
    D.imagen(11).save(sys.argv[-1] if len(sys.argv) > 1 and sys.argv[-1].endswith('.png') else '/tmp/claude-0/s/017467961328/scratchpad/pastor.png')
