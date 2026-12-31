import sys, math, random, bpy
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import *
from lib2 import *
from mathutils import Vector

def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def sobre(obj, c, theta, phi, off, alc=0.4):
    return radial(obj, c, theta, phi, off)

def cabeza_hombre(H, raiz, piel, pelo_m, barba=True, rnd=None):
    rnd = rnd or random.Random(3)
    H = Vector(H)
    pz = [esfera_raw('craneo', H, (0.088, 0.09, 0.102), 3),
          esfera_raw('moflete', H + Vector((0.04, -0.05, -0.03)), (0.04, 0.038, 0.036), 2),
          esfera_raw('moflete', H + Vector((-0.04, -0.05, -0.03)), (0.04, 0.038, 0.036), 2),
          esfera_raw('mandibula', H + Vector((0, -0.03, -0.055)), (0.062, 0.055, 0.046), 2),
          esfera_raw('nariz', H + Vector((0, -0.097, -0.014)), (0.02, 0.019, 0.019), 2),
          capsula_raw('puente', H + Vector((0, -0.085, 0.022)), H + Vector((0, -0.095, -0.006)), 0.012),
          esfera_raw('oreja', H + Vector((0.088, 0.006, -0.01)), (0.012, 0.021, 0.029), 2),
          esfera_raw('oreja', H + Vector((-0.088, 0.006, -0.01)), (0.012, 0.021, 0.029), 2),
          capsula_raw('cuello', H + Vector((0, 0.008, -0.13)), H + Vector((0, 0.008, -0.05)), 0.042)]
    cab = union('cabeza', pz, 0.0024, 16, 0, 1, piel, raiz)
    ruborizar(cab, [H + Vector((s * 0.05, -0.078, -0.028)) for s in (-1, 1)] + [H + Vector((0, -0.112, -0.014))], 0.03, 0.45)
    ojo = arcilla('ojo', '#1a120e', 0.18, 0.0, 0.0, 0.0, brillo=1.0)
    for s in (-1, 1):
        p = frente(cab, H.x + s * 0.033, H.z + 0.012, -0.004)
        bola('ojo', 0.0115, tuple(p), (1, 0.75, 1.15), ojo, 2, raiz)
        cj = [tuple(frente(cab, s * x, H.z + z, 0.003)) for (x, z) in ((0.017, 0.042), (0.033, 0.049), (0.05, 0.043))]
        hebra('ceja', cj, 0.0058, 0.0032, pelo_m, raiz)
    # pelo: casquete + mechones ondulados
    def lim(phi):
        a = abs(phi)
        return math.radians(44) + math.radians(40) * sm(0.2, 1.6, a) + math.radians(30) * sm(1.7, 3.1, a) + math.radians(5) * math.sin(5 * phi)
    def fc(u, v):
        phi = -math.pi + 2 * math.pi * u; th = lim(phi) * v
        return sobre(cab, H, max(th, 0.02), phi, 0.004 + 0.014 * math.cos(min(th, 1.5)) ** 2 + 0.003 * math.sin(7 * phi))
    casco = rejilla('casco', fc, 28, 8, pelo_m, cerrar_u=True, padre=raiz); suave(casco, 1, solid=0.016)
    n = 0
    for i in range(46):
        phi = -math.pi + 2 * math.pi * (i + rnd.random() * 0.5) / 46
        th0 = rnd.uniform(0.1, 0.45); th1 = lim(phi) + math.radians(rnd.uniform(4, 14))
        onda = rnd.uniform(0.1, 0.2) * (1 if i % 2 else -1)
        pts = []
        for k in range(7):
            t = k / 6; th = th0 + (th1 - th0) * t
            pts.append(tuple(sobre(casco, H, th, phi + onda * math.sin(t * 5.0), 0.003 + 0.006 * max(0, t - 0.7) / 0.3)))
        hebra('mechon', pts, rnd.uniform(0.011, 0.015), 0.004, pelo_m, raiz)
    for (phi, l) in ((-0.25, 0.9), (0.05, 1.0), (0.3, 0.85)):  # flequillo sobre la frente
        pts = [tuple(sobre(casco, H, math.radians(a), phi + 0.15 * math.sin(a / 20), 0.004)) for a in (8, 25, 40, 50 + 6 * l)]
        p = Vector(pts[-1]); pts.append(tuple(p + Vector((0.006 * (1 if phi > 0 else -1), -0.004, -0.008))))
        hebra('flequillo', pts, 0.013, 0.004, pelo_m, raiz)
    if barba:
        bp = [esfera_raw('b', H + Vector((0, -0.07, -0.088)), (0.048, 0.04, 0.042), 2),
              esfera_raw('b', H + Vector((0.052, -0.045, -0.064)), (0.036, 0.036, 0.04), 2),
              esfera_raw('b', H + Vector((-0.052, -0.045, -0.064)), (0.036, 0.036, 0.04), 2),
              esfera_raw('b', H + Vector((0.075, -0.012, -0.025)), (0.022, 0.03, 0.04), 2),
              esfera_raw('b', H + Vector((-0.075, -0.012, -0.025)), (0.022, 0.03, 0.04), 2)]
        bm_ = union('barba', bp, 0.0026, 12, 0, 1, pelo_m, raiz)
        for i in range(40):
            a = -1.35 + 2.7 * (i + rnd.random() * 0.6) / 40
            z0 = -0.04 + 0.02 * abs(a); z1 = -0.1 - 0.04 * math.cos(a)
            pts = []
            for k in range(5):
                t = k / 4; z = z0 + (z1 - z0) * t; aa = a * (1 - 0.25 * t) + 0.08 * math.sin(t * 4 + i)
                pts.append(tuple(rayo(bm_, H + Vector((math.sin(aa) * 0.4, -math.cos(aa) * 0.4, z)), (-math.sin(aa), math.cos(aa), 0), 0.001)))
            hebra('barba_m', pts, rnd.uniform(0.008, 0.0105), 0.003, pelo_m, raiz)
        for s in (-1, 1):  # bigote
            pts = [tuple(H + Vector((s * x, -0.108 + 0.25 * x * x, z))) for (x, z) in ((0.004, -0.036), (0.018, -0.042), (0.032, -0.05), (0.04, -0.062))]
            hebra('bigote', pts, 0.0105, 0.004, pelo_m, raiz)
        labio = arcilla('labio', '#b9605a', 0.5, 0.2)
        hebra('boca', [tuple(frente(bm_, x, H.z + z, 0.002)) for (x, z) in ((-0.017, -0.061), (0, -0.066), (0.017, -0.061))], 0.0038, 0.0038, labio, raiz)
    return cab

def jose(raiz_padre=None):
    rnd = random.Random(7)
    raiz = bpy.data.objects.new('jose', None); bpy.context.collection.objects.link(raiz)
    piel = arcilla('piel', '#eab08c', 0.55, 0.3, 0.7, 0.04, vcol=True)
    pelo_m = arcilla('pelo_jose', '#5c3824', 0.6, 0.08, 1.2, 0.1)
    tun = arcilla('tunica_jose', '#9a7656', 0.7, 0.12, 1.0, 0.06)
    capa = arcilla('capa_jose', '#5b3f2e', 0.72, 0.1, 1.0, 0.07)
    cuerda = arcilla('cuerda', '#cfae78', 0.66, 0.1, 0.6, 0.05)
    cuero = arcilla('cuero', '#7a4b30', 0.6, 0.08, 0.8, 0.06)
    H = Vector((0, 0, 0.855))
    # túnica con pliegues
    perfil = [(0.158, 0.05), (0.163, 0.075), (0.154, 0.2), (0.138, 0.33), (0.118, 0.45), (0.11, 0.485), (0.114, 0.53), (0.122, 0.6), (0.126, 0.648),
              (0.116, 0.69), (0.085, 0.715), (0.05, 0.735), (0.03, 0.74)]
    def pliegues(p, a, v):
        z = p.z
        k = 1 + 0.045 * math.sin(9 * a + 1.3 * math.sin(3 * a)) * sm(0.47, 0.08, z) + 0.02 * math.sin(14 * a) * sm(0.6, 0.5, z) * sm(0.66, 0.6, z)
        return Vector((p.x * 1.12 * k, p.y * 0.84 * k, z + 0.006 * math.sin(9 * a) * sm(0.1, 0.05, z)))
    t = torno('tunica', perfil, 64, mat=tun, padre=raiz, deform=pliegues); suave(t, 1)
    # cuello de la túnica (abertura en V con cordón)
    linea('escote', [(-0.03, -0.075, 0.72), (0, -0.095, 0.69), (0.03, -0.075, 0.72)], 0.004, cuerda, raiz)
    # capa abierta por delante
    def fc(u, v):
        z = 0.1 + v * 0.645
        hueco = math.radians(26 + 16 * (1 - v))
        a = hueco + (2 * math.pi - 2 * hueco) * u
        r = 0.0
        for i in range(len(perfil) - 1):
            if perfil[i][1] <= z <= perfil[i + 1][1]:
                tt = (z - perfil[i][1]) / (perfil[i + 1][1] - perfil[i][1]); r = perfil[i][0] * (1 - tt) + perfil[i + 1][0] * tt
        if z > 0.69: r = 0.116 - (z - 0.69) * 1.15
        r += 0.012 + 0.028 * (1 - v) ** 2
        k = 1 + 0.06 * math.sin(7 * a + 0.7) * (1 - v) ** 1.5
        rx = r * 1.12 * k; ry = r * 0.86 * k
        if z < 0.5: ry *= 1 + 0.12 * (0.5 - z)
        return Vector((rx * math.sin(a), -ry * math.cos(a), z))
    cp = rejilla('capa', fc, 40, 18, capa, padre=raiz); suave(cp, 1, solid=0.016)
    # solapas: borde grueso enrollado en la abertura
    for s in (-1, 1):
        pts = []
        for i in range(9):
            v = i / 8; z = 0.1 + v * 0.62; hueco = math.radians(26 + 16 * (1 - v)) * s
            p = fc(0 if s > 0 else 1, v); pts.append(tuple(p + Vector((0, -0.004, 0))))
        hebra('solapa', pts, 0.012, 0.011, capa, raiz)
    # mangas de la capa y manos
    for s in (-1, 1):
        esqueleto('manga', [((s * 0.125, 0.0, 0.675), 0.06), ((s * 0.178, 0.0, 0.53), 0.054), ((s * 0.185, -0.03, 0.405), 0.06), ((s * 0.186, -0.035, 0.385), 0.066)],
                  [(0, 1), (1, 2), (2, 3)], capa, 2, raiz)
        pu = torno('puno', [(0.04, -0.012), (0.05, -0.008), (0.053, 0.0), (0.05, 0.01), (0.044, 0.014)], 20, mat=capa, padre=raiz)
        for v in pu.data.vertices: v.co = Vector((v.co.x * 1.0 + s * 0.187, v.co.y * 0.92 - 0.036, v.co.z + 0.384))
        suave(pu, 1)
        mano('mano', (s * 0.188, -0.042, 0.372), (s * 0.08, -0.18, -1), s, piel, raiz, 0.35, 1.35)
    # cordón trenzado en la cintura con nudo y borlas
    def cint(a, z=0.485, extra=0.0):
        r = 0.11 + 0.007 + extra; return Vector((r * 1.12 * math.sin(a), -r * 0.84 * math.cos(a), z))
    for fase in (0, math.pi):
        pts = []
        for i in range(161):
            a = 2 * math.pi * i / 160; c = cint(a); n = Vector((math.sin(a), -math.cos(a), 0))
            tw = 40 * a + fase
            pts.append(tuple(c + n * 0.0055 * math.cos(tw) + Vector((0, 0, 0.0055 * math.sin(tw)))))
        linea('cordon', pts, 0.0055, cuerda, raiz, res=2)
    nudo = cint(-0.35, 0.483, 0.01); bola('nudo', 0.013, tuple(nudo), (1, 0.8, 1.1), cuerda, 2, raiz)
    for (dx, l) in ((-0.008, 0.16), (0.01, 0.13)):
        p0 = nudo + Vector((dx, -0.004, -0.008))
        pts = [tuple(p0 + Vector((0.004 * math.sin(k), -0.006 * k / 4, -l * k / 4))) for k in range(5)]
        for fase in (0, math.pi):
            tw = [tuple(Vector(pp) + Vector((0.003 * math.cos(9 * j + fase), 0.003 * math.sin(9 * j + fase), 0))) for j, pp in enumerate(pts)]
            linea('cabo', tw, 0.0042, cuerda, raiz, res=3)
        fin = Vector(pts[-1])
        bola('atadura', 0.0075, tuple(fin + Vector((0, 0, 0.004))), (1, 1, 0.8), cuerda, 1, raiz)
        for j in range(7):
            a = 2 * math.pi * j / 7
            hebra('fleco', [tuple(fin + Vector((0.003 * math.cos(a), 0.003 * math.sin(a), 0))), tuple(fin + Vector((0.008 * math.cos(a), 0.008 * math.sin(a), -0.028)))], 0.0028, 0.0018, cuerda, raiz)
    # pies con sandalias
    for s in (-1, 1):
        x = s * 0.055
        esqueleto('pie', [((x, 0.0, 0.03), 0.028, 0.024), ((x + s * 0.004, -0.06, 0.026), 0.03, 0.022), ((x + s * 0.006, -0.105, 0.02), 0.027, 0.018)], [(0, 1), (1, 2)], piel, 2, raiz)
        for k in range(5):
            bola('dedo_pie', 0.0075 - 0.0008 * k, (x + s * (0.02 - 0.009 * k), -0.122 + 0.002 * k * k * 0.4, 0.01), (1, 1.2, 0.85), piel, 1, raiz)
        suela = esfera_raw('suela', (x + s * 0.004, -0.055, 0.005), (0.036, 0.08, 0.008), 2); suela.data.materials.append(cuero); suave(suela, 1); suela.parent = raiz
        for (y, z) in ((-0.035, 0.05), (-0.085, 0.04)):
            linea('tira', [(x - 0.035, y, 0.008), (x - 0.02, y - 0.003, z), (x + 0.02, y - 0.003, z), (x + 0.035, y, 0.008)], 0.0055, cuero, raiz)
    antes = set(bpy.data.objects)
    cabeza_hombre(H, raiz, piel, pelo_m, True, rnd)
    escala_grupo([o for o in bpy.data.objects if o not in antes], H + Vector((0, 0.0, -0.1)), 1.22)
    completa_color()
    return raiz

if __name__ == '__main__':
    limpia()
    jose()
    arena = arcilla('arena', '#e3c39b', 0.9, 0.0, 1.6, 0.08)
    suelo = rejilla('suelo', lambda u, v: Vector(((u - 0.5) * 6, (v - 0.5) * 6, 0.012 * math.sin(u * 23) * math.sin(v * 19))), 60, 60, arena)
    for i in range(14):
        rr = random.Random(i)
        bola('piedra', rr.uniform(0.02, 0.04), (rr.uniform(-0.8, 0.8), rr.uniform(-0.3, 1.0), 0.0), (1.3, 1.0, 0.55), arcilla('piedra', '#e9e1d4', 0.6, 0.1), 2)
    escena_luz()
    rapido = len(sys.argv) > 1
    if rapido:
        foto('/tmp/claude-0/s/017467961328/scratchpad/bl/j_cara.png', (0, 0, 0.84), 0.85, 0.05, -0.35, (520, 520), 24, 70)
        foto('/tmp/claude-0/s/017467961328/scratchpad/bl/j_cuerpo.png', (0, 0, 0.5), 2.4, 0.15, -0.4, (420, 560), 16, 70)
    else:
        foto('/tmp/claude-0/s/017467961328/scratchpad/bl/jose2.png', (0, 0, 0.6), 2.4, 0.18, -0.4, (800, 1000), 128, 70, 3.2, (0, -0.05, 0.8))
        foto('/tmp/claude-0/s/017467961328/scratchpad/bl/jose2c.png', (0, 0, 0.84), 0.9, 0.05, -0.3, (800, 800), 128, 70, 4.0)
