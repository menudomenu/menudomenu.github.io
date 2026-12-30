import sys, math, bmesh, bpy
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import *
from mathutils import Vector

def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def maria(padre=None):
    raiz = bpy.data.objects.new('maria', None); bpy.context.collection.objects.link(raiz)
    if padre: raiz.parent = padre
    crema = material('maria_vestido', '#f1e6d2', 0.8)
    azul = material('maria_manto', '#8daed6', 0.78)
    piel = material('carne', '#f4d3b8', 0.7); cara_m = material('piel_cara', '#f4d3b8', 0.7)
    pelo = material('pelo_maria', '#7b4a2d', 0.8)
    trazo = material('trazo', '#4a3026', 0.6)
    ceja = material('ceja', '#8a5a3e', 0.7)
    boca = material('boca', '#b0645a', 0.6)
    H = Vector((0, 0, 0.765)); rh = 0.18

    # vestido de rodillas: perfil de revolución, rodillas hacia delante
    perfil = [(0.30, 0.0), (0.335, 0.035), (0.335, 0.11), (0.30, 0.21), (0.235, 0.32), (0.185, 0.42), (0.165, 0.5), (0.145, 0.57), (0.09, 0.63)]
    def rodillas(p, a, v):
        if p.y < 0: p.y *= 1 + 0.55 * sm(0.34, 0.06, p.z)
        else: p.y *= 1 + 0.12 * sm(0.2, 0.0, p.z)
        return p
    v = torno('vestido', perfil, 24, mat=crema, padre=raiz, deform=rodillas); suave(v, 2)

    # manto con capucha: filas desde la coronilla hasta el suelo; hueco delantero variable
    filas = []
    for al, g in ((0, 0), (16, 0), (32, 0), (48, 26), (64, 38), (80, 43), (96, 45), (108, 47)):
        a = math.radians(al); filas.append((0.205 * math.sin(a), H.z + 0.205 * math.cos(a), math.radians(g)))
    filas += [(0.215, 0.62, math.radians(50)), (0.235, 0.55, math.radians(53)), (0.27, 0.45, math.radians(57)),
              (0.31, 0.34, math.radians(61)), (0.355, 0.22, math.radians(66)), (0.395, 0.11, math.radians(70)), (0.415, 0.025, math.radians(72))]
    nu = 24
    def fm(u, vv):
        k = vv * (len(filas) - 1); i = min(int(k), len(filas) - 2); t = k - i
        r = filas[i][0] * (1 - t) + filas[i + 1][0] * t; z = filas[i][1] * (1 - t) + filas[i + 1][1] * t; g = filas[i][2] * (1 - t) + filas[i + 1][2] * t
        a = g + (2 * math.pi - 2 * g) * u
        atras = 0.5 - 0.5 * math.cos(a)  # 0 delante, 1 detrás
        r *= 1 + 0.22 * atras * sm(0.42, 0.05, z)
        return Vector((r * math.sin(a), -r * math.cos(a), z))
    bm = bmesh.new(); vs = []
    nv = 18
    for j in range(nv + 1):
        vs.append([bm.verts.new(fm(i / nu, j / nv)) for i in range(nu + 1)])
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.003)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    manto = objeto('manto', bm, azul, raiz); suave(manto, 1, solid=0.022)

    # cabeza
    cab = bola('cabeza', rh, H, (1.0, 0.96, 0.97), cara_m, 2, raiz)
    mejillas = [sobre_esfera(H, rh, s * 0.58, -0.27) for s in (-1, 1)]
    def rubor(co):
        w = max(math.exp(-((co - m).length / 0.045) ** 2) for m in mejillas) * 0.65
        return (1 - w * 0.02, 1 - w * 0.26, 1 - w * 0.2)
    colorea(cab, rubor)

    # pelo: casquete delantero con raya en medio, bajo la capucha
    def fp(u, vv):
        h = -1.2 + 2.4 * u
        abajo = 0.46 - 1.05 * sm(0.32, 1.0, abs(h)) + 0.06 * math.exp(-(h / 0.12) ** 2)
        av = 0.95 - (0.95 - abajo) * vv
        hund = 1 - 0.035 * math.exp(-(h / 0.06) ** 2) * (1 - vv * 0.6)
        return sobre_esfera(H, rh * 1.02 * hund, h, av)
    pl = rejilla('pelo', fp, 16, 6, pelo, padre=raiz); suave(pl, 2, solid=0.012)

    # cara: ojos cerrados con pestaña, cejas, sonrisa y naricita
    for s in (-1, 1):
        linea('ojo', arco_cara(H, rh * 0.97, s * 0.2, s * 0.5, -0.03, -0.1, 9, 0.006), 0.0055, trazo, raiz)
        linea('pestana', [tuple(sobre_esfera(H, rh * 0.97, s * 0.5, -0.03, 0.006)), tuple(sobre_esfera(H, rh * 0.97, s * 0.56, 0.01, 0.006))], 0.004, trazo, raiz)
        linea('ceja', arco_cara(H, rh * 0.97, s * 0.22, s * 0.48, 0.2, 0.25, 7, 0.006), 0.0035, ceja, raiz)
    linea('sonrisa', arco_cara(H, rh * 0.97, -0.13, 0.13, -0.38, -0.44, 7, 0.006), 0.005, boca, raiz)
    bola('nariz', 0.02, tuple(sobre_esfera(H, rh * 0.95, 0, -0.2)), (1, 0.8, 0.9), piel, 1, raiz)

    # brazos doblados y manos juntas rezando a la altura del pecho
    for sg in (-1, 1):
        esqueleto('brazo', [((sg * 0.115, 0.0, 0.56), 0.058), ((sg * 0.15, -0.06, 0.47), 0.054), ((sg * 0.07, -0.15, 0.5), 0.047), ((sg * 0.03, -0.175, 0.52), 0.05)],
                  [(0, 1), (1, 2), (2, 3)], crema, 2, raiz)
    bola('manos', 0.044, (0, -0.205, 0.555), (0.78, 0.55, 1.3), piel, 2, raiz)
    linea('dedos', [(0, -0.231, 0.53), (0, -0.236, 0.555), (0, -0.231, 0.585)], 0.0025, material('pliegue', '#d9ad92', 0.7), raiz)
    return raiz

if __name__ == '__main__':
    limpia(); maria()
    render('/tmp/claude-0/s/017467961328/scratchpad/bl/maria.png', (0, 0, 0.5), 2.6, 0.22, -0.35)
