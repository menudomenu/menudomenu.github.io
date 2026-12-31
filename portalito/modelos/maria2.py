import sys, math, random, bpy, bmesh
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import *
from lib2 import *
from mathutils import Vector, Matrix

def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def cabeza_mujer(H, raiz, piel, pelo_m, velo_m, rnd):
    H = Vector(H)
    pz = [esfera_raw('craneo', H, (0.085, 0.087, 0.098), 3),
          esfera_raw('moflete', H + Vector((0.038, -0.048, -0.03)), (0.038, 0.036, 0.034), 2),
          esfera_raw('moflete', H + Vector((-0.038, -0.048, -0.03)), (0.038, 0.036, 0.034), 2),
          esfera_raw('mandibula', H + Vector((0, -0.032, -0.044)), (0.05, 0.047, 0.038), 2),
          esfera_raw('nariz', H + Vector((0, -0.092, -0.016)), (0.0135, 0.013, 0.012), 2),
          capsula_raw('puente', H + Vector((0, -0.084, 0.012)), H + Vector((0, -0.09, -0.01)), 0.008),
          capsula_raw('cuello', H + Vector((0, 0.008, -0.12)), H + Vector((0, 0.008, -0.05)), 0.036)]
    cab = union('cabeza', pz, 0.0024, 16, 0, 1, piel, raiz)
    ruborizar(cab, [H + Vector((s * 0.047, -0.074, -0.03)) for s in (-1, 1)], 0.028, 0.5)
    ojo = arcilla('ojo', '#1a120e', 0.18, 0.0, 0.0, 0.0, brillo=1.0)
    trazo = arcilla('trazo', '#3b2418', 0.5, 0.0, 0.0, 0.0)
    for s in (-1, 1):
        p = frente(cab, s * 0.031, H.z + 0.006, -0.0035)
        bola('ojo', 0.0105, tuple(p), (1, 0.75, 1.15), ojo, 2, raiz)
        for k in (0, 1):  # pestañas
            a = p + Vector((s * (0.007 + 0.004 * k), -0.006, 0.009 - 0.002 * k))
            hebra('pestana', [tuple(a), tuple(a + Vector((s * 0.006, -0.002, 0.004)))], 0.0018, 0.001, trazo, raiz)
        cj = [tuple(frente(cab, s * x, H.z + z, 0.002)) for (x, z) in ((0.017, 0.036), (0.031, 0.042), (0.046, 0.037))]
        hebra('ceja', cj, 0.0034, 0.0022, pelo_m, raiz)
    labio = arcilla('labio', '#c4635c', 0.5, 0.2)
    hebra('boca', [tuple(frente(cab, x, H.z + z, 0.0005)) for (x, z) in ((-0.014, -0.046), (-0.006, -0.051), (0.006, -0.051), (0.014, -0.046))], 0.0028, 0.0028, labio, raiz)
    # pelo con raya en medio, visible bajo el velo
    def lim(phi):
        return math.radians(40) + math.radians(55) * sm(0.15, 1.4, abs(phi))
    def fc(u, v):
        phi = -math.pi + 2 * math.pi * u; th = lim(phi) * v
        return radial(cab, H, max(th, 0.02), phi, 0.004)
    casco = rejilla('casco', fc, 28, 8, pelo_m, cerrar_u=True, padre=raiz); suave(casco, 1, solid=0.012)
    for s in (-1, 1):
        for i in range(9):
            ph0 = s * 0.06; ph1 = s * (0.55 + 0.12 * i)
            pts = []
            for k in range(7):
                t = k / 6; th = math.radians(6 + 5 * i * 0.3) + (math.radians(52 + 6 * i) - math.radians(6)) * t
                pts.append(tuple(radial(casco, H, th, ph0 + (ph1 - ph0) * (t ** 0.8), 0.002)))
            hebra('mechon', pts, 0.011, 0.005, pelo_m, raiz)
        # mechones que caen junto a las mejillas
        pts = [tuple(radial(casco, H, math.radians(a), s * (0.95 + 0.004 * a), 0.003)) for a in (60, 75, 90, 102)]
        p = Vector(pts[-1]); pts += [tuple(p + Vector((s * 0.004, -0.006, -0.03))), tuple(p + Vector((s * 0.0, -0.012, -0.06)))]
        hebra('lado', pts, 0.016, 0.007, pelo_m, raiz)
    # velo: capucha blanca que enmarca la cara y cae sobre los hombros
    filas = []
    for a in (0, 14, 28, 40, 52, 64, 78, 92, 106, 118):
        t = math.radians(a)
        g = math.radians(58) * sm(26, 48, a)
        filas.append((0.104 + 0.014 * sm(60, 118, a), t, g))
    nu = 30
    def fv(u, v, filas=filas):
        k = v * (len(filas) - 1); i = min(int(k), len(filas) - 2); t = k - i
        r = filas[i][0] * (1 - t) + filas[i + 1][0] * t; th = filas[i][1] * (1 - t) + filas[i + 1][1] * t; g = filas[i][2] * (1 - t) + filas[i + 1][2] * t
        a = g + (2 * math.pi - 2 * g) * u
        return H + Vector((r * math.sin(th) * math.sin(a), -r * math.sin(th) * math.cos(a) * 0.98, r * math.cos(th) * 1.02))
    bm = bmesh.new(); nv = 18; vs = []
    for j in range(nv + 1):
        vs.append([bm.verts.new(fv(i / nu, j / nv)) for i in range(nu + 1)])
    # caída hasta los hombros
    extra = [(-0.13, 0.115, 62), (-0.18, 0.13, 66), (-0.215, 0.15, 70)]
    for (dz, r, gdeg) in extra:
        g = math.radians(gdeg); fila = []
        for i in range(nu + 1):
            a = g + (2 * math.pi - 2 * g) * i / nu
            atras = 0.5 - 0.5 * math.cos(a)
            fila.append(bm.verts.new(H + Vector((r * math.sin(a) * 1.05, -r * math.cos(a) * (0.85 + 0.25 * atras), dz))))
        vs.append(fila)
    for j in range(len(vs) - 1):
        for i in range(nu):
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.002)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    velo = objeto('velo', bm, velo_m, raiz); suave(velo, 1, solid=0.012); suave(velo, 1)
    return cab

def maria(rnd=None):
    rnd = rnd or random.Random(11)
    raiz = bpy.data.objects.new('maria', None); bpy.context.collection.objects.link(raiz)
    piel = arcilla('piel', '#efbb98', 0.55, 0.3, 0.7, 0.04, vcol=True)
    pelo_m = arcilla('pelo_maria', '#6a4029', 0.6, 0.08, 1.2, 0.1)
    velo_m = arcilla('velo', '#f4eee4', 0.7, 0.15, 0.8, 0.04)
    vestido = arcilla('vestido_maria', '#efe1c8', 0.72, 0.15, 0.9, 0.05)
    azul = arcilla('manto_maria', '#7799cc', 0.7, 0.1, 1.0, 0.06)
    H = Vector((0, 0, 0.64))
    perfil = [(0.17, 0.0), (0.186, 0.03), (0.18, 0.1), (0.16, 0.18), (0.13, 0.26), (0.106, 0.32), (0.098, 0.36), (0.103, 0.42), (0.108, 0.47),
              (0.1, 0.51), (0.072, 0.535), (0.04, 0.552), (0.02, 0.556)]
    def rodillas(p, a, v):
        k = 1 + 0.03 * math.sin(8 * a + 0.5) * sm(0.3, 0.05, p.z)
        x, y = p.x * 1.08 * k, p.y * 0.86 * k
        if y < 0: y *= 1 + 0.6 * sm(0.3, 0.06, p.z)
        return Vector((x, y, p.z))
    t = torno('vestido', perfil, 56, mat=vestido, padre=raiz, deform=rodillas); suave(t, 1)
    # manto azul desde los hombros, abierto delante, recogido en el suelo por detrás
    def fm(u, v):
        z = 0.02 + v * 0.515
        hueco = math.radians(36 + 34 * (1 - v) ** 1.5)
        a = hueco + (2 * math.pi - 2 * hueco) * u
        r = 0.0
        for i in range(len(perfil) - 1):
            if perfil[i][1] <= z <= perfil[i + 1][1]:
                tt = (z - perfil[i][1]) / (perfil[i + 1][1] - perfil[i][1]); r = perfil[i][0] * (1 - tt) + perfil[i + 1][0] * tt
        if z > 0.51: r = 0.1 - (z - 0.51) * 1.3
        r += 0.016 + 0.05 * (1 - v) ** 2
        atras = 0.5 - 0.5 * math.cos(a)
        k = 1 + 0.06 * math.sin(8 * a + 0.9) * (1 - v) ** 1.4
        x = r * 1.1 * k * math.sin(a); y = -r * 0.9 * k * math.cos(a)
        if y < 0: y *= 1 + 0.45 * sm(0.3, 0.06, z)
        y += 0.07 * atras * (1 - v) ** 2
        return Vector((x, y, z))
    cp = rejilla('manto', fm, 44, 16, azul, padre=raiz); suave(cp, 1, solid=0.016)
    for s in (-1, 1):
        pts = [tuple(fm(0 if s > 0 else 1, i / 8)) for i in range(9)]
        hebra('orla', pts, 0.01, 0.009, azul, raiz)
    # brazos y manos juntas rezando
    for s in (-1, 1):
        esqueleto('manga', [((s * 0.095, 0.0, 0.5), 0.05), ((s * 0.13, -0.02, 0.41), 0.046), ((s * 0.06, -0.1, 0.42), 0.044), ((s * 0.035, -0.115, 0.43), 0.05)],
                  [(0, 1), (1, 2), (2, 3)], vestido, 2, raiz)
    rot = Matrix.Rotation(math.radians(-22), 4, 'X')
    C = Vector((0, -0.14, 0.47))
    pz = []
    for s in (-1, 1):
        palma = esfera_raw('palma', (0, 0, 0), (0.016, 0.012, 0.03), 2)
        for v in palma.data.vertices: v.co = C + rot @ (Vector(v.co) + Vector((s * 0.008, 0, 0)))
        pz.append(palma)
        pul = cadena_raw('pulgar', [(tuple(C + rot @ Vector((s * 0.012, -0.012, -0.012))), 0.0065), (tuple(C + rot @ Vector((s * 0.006, -0.016, 0.004))), 0.006)])
        pz.append(pul)
        pz.append(cadena_raw('muneca', [(tuple(Vector((s * 0.035, -0.112, 0.432))), 0.015), (tuple(C + rot @ Vector((s * 0.012, 0.004, -0.024))), 0.013)]))
    manos = union('manos', pz, 0.0018, 6, 0, 1, piel, raiz)
    surco = arcilla('surco', '#d99a7c', 0.6, 0.2, 0.0, 0.0)
    for dz in (-0.005, 0.006, 0.016):
        a = C + rot @ Vector((0, -0.0125, dz)); b = C + rot @ Vector((0, 0.0125, dz))
    antes = set(bpy.data.objects)
    cabeza_mujer(H, raiz, piel, pelo_m, velo_m, rnd)
    escala_grupo([o for o in bpy.data.objects if o not in antes], H + Vector((0, 0, -0.085)), 1.22)
    completa_color()
    return raiz

if __name__ == '__main__':
    limpia()
    import jose2
    m = maria()
    j = jose2.jose()
    for o in bpy.data.objects:
        if o.parent == j and o.type == 'MESH':
            for v in o.data.vertices:
                p = Vector(v.co); c, sn = math.cos(-0.45), math.sin(-0.45)
                v.co = Vector((p.x * c - p.y * sn + 0.36, p.x * sn + p.y * c + 0.1, p.z))
    for o in bpy.data.objects:
        if o.parent == m and o.type == 'MESH':
            for v in o.data.vertices:
                p = Vector(v.co); c, sn = math.cos(0.35), math.sin(0.35)
                v.co = Vector((p.x * c - p.y * sn - 0.2, p.x * sn + p.y * c, p.z))
    arena = arcilla('arena', '#e3c39b', 0.9, 0.0, 1.6, 0.08)
    rejilla('suelo', lambda u, v: Vector(((u - 0.5) * 6, (v - 0.5) * 6, 0.012 * math.sin(u * 23) * math.sin(v * 19))), 60, 60, arena)
    escena_luz()
    if len(sys.argv) > 1:
        foto('/tmp/claude-0/s/017467961328/scratchpad/bl/m_cara.png', (-0.2, 0, 0.67), 0.8, 0.05, -0.1, (520, 520), 24, 70)
        foto('/tmp/claude-0/s/017467961328/scratchpad/bl/m_par.png', (0.05, 0, 0.5), 2.6, 0.12, -0.15, (600, 520), 16, 70)
    else:
        foto('/tmp/claude-0/s/017467961328/scratchpad/bl/pareja.png', (0.05, 0, 0.52), 2.5, 0.12, -0.15, (1200, 1000), 96, 70, 3.5, (0.05, -0.05, 0.7))
