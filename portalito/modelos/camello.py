import sys, math, bmesh, bpy
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import *
from mathutils import Vector

def g(x, c, s): return math.exp(-((x - c) / s) ** 2)
def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def camello(nombre='camello', pelo='#d9b88c', pelo2='#b98f62', manta='#9b3f3c', ribete='#e2b552', correa='#6e3b2a', tumbado=False, padre=None):
    raiz = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(raiz)
    if padre: raiz.parent = padre
    P = material(nombre + '_pelo', pelo, 0.82); P2 = material(nombre + '_pelo2', pelo2, 0.9)
    M = material(nombre + '_manta', manta, 0.8); O = material('oro', ribete, 0.42, 0.3)
    K = material(nombre + '_correa', correa, 0.7); T = material('trazo', '#4a3026', 0.6)
    hb = 0.3 if tumbado else 0.52  # altura del cuerpo
    def dc(co):
        x, y, z = co.x, co.y, co.z - hb
        arriba = sm(0.0, 0.17, z); lado = g(y, 0, 0.21)
        z += (0.17 * g(x, -0.17, 0.12) + 0.17 * g(x, 0.15, 0.12)) * arriba * lado
        z -= 0.035 * sm(0.0, -0.16, z) * g(x, 0, 0.3)
        return Vector((x, y, z + hb))
    cuerpo = masa('cuerpo', (0, 0, hb), (0.37, 0.23, 0.215), dc, P, 4, 2, raiz)
    cad = [((0.26, 0, hb + 0.07), 0.16, 0.15), ((0.42, 0, hb + 0.04), 0.125, 0.12), ((0.53, 0, hb + 0.16), 0.11, 0.105), ((0.56, 0, hb + 0.31), 0.1, 0.098),
           ((0.585, 0, hb + 0.41), 0.118, 0.112), ((0.69, 0, hb + 0.405), 0.1, 0.092), ((0.77, 0, hb + 0.38), 0.078, 0.072)]
    cuello = esqueleto('cuello', cad, [(i, i + 1) for i in range(len(cad) - 1)], P, 2, raiz)
    for s in (-1, 1):
        oj = pega(cuello, (0.65, s * 0.3, hb + 0.44), 0.0)
        bola('oreja', 0.034, tuple(pega(cuello, (0.56, s * 0.3, hb + 0.52), -0.005)), (0.7, 0.5, 1.0), P, 2, raiz)
        pts = [tuple(pega(cuello, (oj.x - 0.028 + 0.056 * t, s * 0.3, oj.z - 0.014 * (1 - (2 * t - 1) ** 2)), 0.004)) for t in [i / 6 for i in range(7)]]
        linea('ojo', pts, 0.005, T, raiz)
        for k in (1, 3, 5):
            p = Vector(pts[k]); linea('pestana', [tuple(p), tuple(p + Vector((0.004 * (k - 3), s * 0.004, -0.014)))], 0.003, T, raiz)
        n0 = pega(cuello, (0.9, s * 0.035, hb + 0.39), 0.003); n1 = pega(cuello, (0.9, s * 0.048, hb + 0.37), 0.003)
        linea('nariz', [tuple(n0), tuple(n1)], 0.0045, T, raiz)
        bola('moflete', 0.02, tuple(pega(cuello, (0.74, s * 0.3, hb + 0.37), -0.004)), (1, 0.5, 0.8), material('rubor', '#e3a58a', 0.8), 1, raiz)
    boca = [tuple(pega(cuello, (0.9, -0.05 + 0.1 * t, hb + 0.33 - 0.008 * (1 - (2 * t - 1) ** 2)), 0.003)) for t in [i / 6 for i in range(7)]]
    linea('boca', boca, 0.0038, T, raiz)
    tops = [pega(cuerpo, (x, 0, 2), 0) for x in (-0.165, 0.145)]
    for (x, y, z, r) in [(0.575, 0, hb + 0.54, 0.05), (0.555, 0.035, hb + 0.52, 0.038), (0.555, -0.035, hb + 0.52, 0.038)]:
        bola('mechon', r, tuple(pega(cuello, (x, y, z + 0.4), -0.025)), (1, 1, 0.8), P2, 2, raiz)
    for t in tops:
        for (dx, dy, r) in [(0, 0, 0.062), (-0.04, 0.035, 0.046), (0.04, -0.035, 0.046), (0.035, 0.04, 0.04), (-0.035, -0.04, 0.04)]:
            bola('mechon', r, tuple(pega(cuerpo, t + Vector((dx, dy, 0.3)), -0.012)), (1, 1, 0.8), P2, 2, raiz)
    for i in range(6):
        t = i / 5
        p = pega(cuello, (0.4 + 0.14 * t, 0, hb - 0.2 + 0.25 * t), -0.02)
        bola('barba', 0.06 - 0.012 * t, tuple(p), (0.9, 1.25, 1.0), P2, 2, raiz)
    # patas
    for (x, sy) in [(0.24, -1), (0.24, 1), (-0.24, -1), (-0.24, 1)]:
        y = sy * 0.12
        if tumbado:
            n = [((x, y, hb - 0.05), 0.08), ((x + 0.06, y * 1.35, 0.06), 0.06), ((x + 0.2, y * 1.25, 0.05), 0.048), ((x + 0.27, y * 1.2, 0.04), 0.045)]
        else:
            n = [((x, y, hb - 0.02), 0.11), ((x + 0.01, y, hb - 0.24), 0.074), ((x + 0.005, y, hb - 0.29), 0.078), ((x, y, 0.08), 0.064), ((x + 0.015, y, 0.03), 0.082, 0.042)]
        esqueleto('pata', n, [(i, i + 1) for i in range(len(n) - 1)], P, 2, raiz)
    # cola con borla
    esqueleto('cola', [((-0.34, 0, hb + 0.05), 0.04), ((-0.41, 0, hb - 0.06), 0.028), ((-0.42, 0, hb - 0.16), 0.024)], [(0, 1), (1, 2)], P, 2, raiz)
    bola('borla_cola', 0.036, (-0.42, 0, hb - 0.19), (0.8, 0.8, 1.3), P2, 2, raiz)
    # manta entre las jorobas: banda que cae por los costados, más ancha abajo
    def fm(u, v):
        a = math.radians(-105 + 210 * u)
        xa = -0.055 - 0.11 * abs(math.sin(a)) ** 1.5; xb = 0.03 + 0.11 * abs(math.sin(a)) ** 1.5
        x = xa + (xb - xa) * v
        return Vector((x, 0.32 * math.sin(a), hb + 0.32 * math.cos(a)))
    manta_o = rejilla('manta', fm, 14, 5, M, padre=raiz)
    ajusta_a(manta_o, cuerpo, 0.012, 2, 0.022)
    # ribete dorado en el borde inferior y borlas
    for s in (-1, 1):
        a = math.radians(105) * s
        borde = []
        for i in range(9):
            v = i / 8
            xa = -0.055 - 0.11 * abs(math.sin(a)) ** 1.5; xb = 0.03 + 0.11 * abs(math.sin(a)) ** 1.5
            p = Vector((xa + (xb - xa) * v, 0.32 * math.sin(a), hb + 0.32 * math.cos(a)))
            # proyecta al cuerpo
            ok, loc, nor, idx = cuerpo.closest_point_on_mesh(p)
            borde.append(loc + nor * 0.04)
        linea('ribete', [tuple(b) for b in borde], 0.012, O, raiz)
        for b in borde[1::2]:
            esqueleto('cordon', [(tuple(b), 0.006), (tuple(b + Vector((0, s * 0.012, -0.045))), 0.006)], [(0, 1)], O, 1, raiz)
            bola('borla', 0.018, tuple(b + Vector((0, s * 0.014, -0.065))), (0.8, 0.8, 1.35), O, 2, raiz)
    cincha('cabezada', cuello, (0.73, 0, hb + 0.38), (0.25, 0, 1), (0, 1, 0), 0.11, 0.005, 0.0075, K, raiz)
    cincha('cabezada2', cuello, (0.585, 0, hb + 0.42), (-0.35, 0, 1), (0, 1, 0), 0.13, 0.005, 0.0065, K, raiz)
    cincha('collar', cuello, (0.54, 0, hb + 0.22), (0.35, 0, -1), (0, 1, 0), 0.14, 0.006, 0.012, K, raiz)
    campana = torno('campana', [(0.0, 0.0), (0.03, 0.002), (0.033, 0.012), (0.026, 0.035), (0.017, 0.055), (0.006, 0.062), (0.0, 0.064)], 16, mat=O, padre=raiz)
    suave(campana, 2); pc = pega(cuello, (0.74, 0, hb + 0.16), 0.0); campana.location = (pc.x + 0.01, 0, pc.z - 0.075)
    bola('badajo', 0.01, (pc.x + 0.01, 0, pc.z - 0.082), (1, 1, 1), O, 1, raiz)
    linea('cordel', [tuple(pc + Vector((0, 0, -0.01))), tuple(pc + Vector((0.01, 0, -0.012)))], 0.004, K, raiz)
    return raiz

if __name__ == '__main__':
    limpia(); c = camello()
    import maria
    m = maria.maria(); m.location = (-0.9, -0.2, 0); m.rotation_euler = (0, 0, -0.3)
    render('/tmp/claude-0/s/017467961328/scratchpad/bl/v1.png', (-0.15, 0, 0.5), 3.9, 0.22, -0.2, (1000, 700), 128)
    bpy.ops.export_scene.gltf(filepath='/tmp/claude-0/s/017467961328/scratchpad/bl/prueba.glb', export_format='GLB', export_apply=True)
    tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    print('TRIANGULOS', tri)
    render('/tmp/claude-0/s/017467961328/scratchpad/bl/v2.png', (0.3, 0, 0.6), 2.6, 0.12, 0.75, (700, 700), 128)
