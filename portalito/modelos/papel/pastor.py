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

if __name__ == '__main__':
    D = pastorcillo()
    D.imagen(11).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/s/017467961328/scratchpad/pastor.png')
