# Estilo "plastilina realista": materiales de arcilla con subsuperficie, uniones esculpidas por vóxeles y retopología en quads.
import bpy, bmesh, math, random
from mathutils import Vector, noise
from lib import *

def _lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

def arcilla(nombre, color, rough=0.62, sss=0.18, bump=1.0, var=0.07, vcol=False, brillo=0.0):
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N['Principled BSDF']
    col = _lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.45, 0.3)
    b.inputs['Subsurface Scale'].default_value = 0.02
    b.inputs['Sheen Weight'].default_value = 0.12
    b.inputs['Sheen Roughness'].default_value = 0.6
    if brillo:
        b.inputs['Coat Weight'].default_value = brillo; b.inputs['Coat Roughness'].default_value = 0.12
    tc = N.new('ShaderNodeTexCoord')
    # variación de color suave (manchas de amasado)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 14; nz.inputs['Detail'].default_value = 3
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = N.new('ShaderNodeMapRange'); ramp.inputs[1].default_value = 0.3; ramp.inputs[2].default_value = 0.7
    ramp.inputs[3].default_value = 1 - var; ramp.inputs[4].default_value = 1 + var * 0.6
    L.new(nz.outputs['Fac'], ramp.inputs[0])
    mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1
    mul.inputs[6].default_value = (*col, 1)
    cmb = N.new('ShaderNodeCombineColor')
    for i in range(3): L.new(ramp.outputs[0], cmb.inputs[i])
    L.new(cmb.outputs[0], mul.inputs[7])
    salida = mul.outputs[2]
    if vcol:
        vc = N.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs[0].default_value = 1
        L.new(salida, m2.inputs[6]); L.new(vc.outputs['Color'], m2.inputs[7]); salida = m2.outputs[2]
    L.new(salida, b.inputs['Base Color'])
    if bump:
        # grano fino + huellas suaves de dedos
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 260; n2.inputs['Detail'].default_value = 2
        L.new(tc.outputs['Object'], n2.inputs['Vector'])
        vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 38; vo.feature = 'SMOOTH_F1'
        L.new(tc.outputs['Object'], vo.inputs['Vector'])
        ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = 0.35
        L.new(vo.outputs['Distance'], ad.inputs[0]); L.new(n2.outputs['Fac'], ad.inputs[2])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.22 * bump; bp.inputs['Distance'].default_value = 0.0015
        L.new(ad.outputs[0], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def activa(o):
    for ob in bpy.context.selected_objects: ob.select_set(False)
    bpy.context.view_layer.objects.active = o; o.select_set(True)

def union(nombre, objs, voxel=0.004, suav=6, quads=0, sub=1, mat=None, padre=None):
    """une piezas solapadas como si fueran barro amasado: vóxeles + suavizado (+ retopología quadriflow)"""
    for ob in bpy.context.selected_objects: ob.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = nombre
    o.data.remesh_voxel_size = voxel; o.data.use_remesh_fix_poles = True
    bpy.ops.object.voxel_remesh()
    if quads:
        try: bpy.ops.object.quadriflow_remesh(target_faces=quads, use_preserve_sharp=False, use_mesh_symmetry=False, smooth_normals=True)
        except Exception as e: print('quadriflow', e)
    if suav:
        s = o.modifiers.new('sm', 'SMOOTH'); s.factor = 0.6; s.iterations = suav
    if sub:
        m = o.modifiers.new('sub', 'SUBSURF'); m.levels = sub
    aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.clear()
    if mat: o.data.materials.append(mat)
    if padre: o.parent = padre
    return o

def hebra(nombre, pts, r0, r1, mat=None, padre=None, res=5, perfil=6):
    """mechón de plastilina: tubo que adelgaza de r0 a r1 siguiendo pts"""
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1)
    n = len(pts)
    for i, (p, q) in enumerate(zip(sp.points, pts)):
        t = i / (n - 1); p.co = (*q, 1); p.radius = (r0 + (r1 - r0) * t ** 1.3) / r0
    sp.order_u = 3; sp.use_endpoint_u = True; sp.resolution_u = res
    cu.bevel_depth = r0; cu.bevel_resolution = max(1, perfil // 2 - 1); cu.use_fill_caps = True
    o = bpy.data.objects.new(nombre, cu); bpy.context.collection.objects.link(o)
    if mat: o.data.materials.append(mat)
    activa(o); bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    if padre: o.parent = padre
    for p in o.data.polygons: p.use_smooth = True
    return o

def esfera_raw(nombre, c, r, cuts=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        n = v.co.normalized(); v.co = Vector((n.x * r[0], n.y * r[1], n.z * r[2])) + Vector(c)
    return objeto(nombre, bm)

def capsula_raw(nombre, a, b, r):
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(a), tuple(b)], [(0, 1)], [])
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    sk = o.modifiers.new('skin', 'SKIN')
    for i, rr in enumerate((r, r)): me.skin_vertices[0].data[i].radius = (rr, rr)
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = 2
    aplica(o); return o

def cadena_raw(nombre, nodos):
    me = bpy.data.meshes.new(nombre); me.from_pydata([n[0] for n in nodos], [(i, i + 1) for i in range(len(nodos) - 1)], [])
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    o.modifiers.new('skin', 'SKIN')
    for i, n in enumerate(nodos): me.skin_vertices[0].data[i].radius = (n[1], n[2] if len(n) > 2 else n[1])
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = 2
    aplica(o); return o

def mano(nombre, muneca, dir_dedos, lado, mat, padre=None, cierre=0.3, esc=1.0):
    """mano de plastilina: palma + cuatro dedos de salchicha + pulgar, unidos"""
    d = Vector(dir_dedos).normalized(); s = lado
    lat = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
    u = d.cross(lat).normalized(); w = d.cross(u).normalized()  # u: ancho de la palma, w: normal de la palma
    k = esc; c = Vector(muneca) + d * 0.022 * k
    piezas = [esfera_raw('palma', c, (0.024 * k, 0.024 * k, 0.024 * k), 2)]
    # aplasta la palma en w
    for v in piezas[0].data.vertices:
        p = Vector(v.co) - c; v.co = c + p - w * (p.dot(w)) * 0.45
    for i in range(4):
        off = (i - 1.5) * 0.0105 * k
        b0 = c + d * 0.016 * k + u * off
        lgt = (0.026 - 0.004 * abs(i - 1.3)) * k
        p1 = b0 + d * lgt * 0.55 - w * lgt * cierre * 0.4
        p2 = p1 + (d * (1 - cierre) - w * cierre).normalized() * lgt * 0.5
        piezas.append(cadena_raw('dedo', [(tuple(b0), 0.0068 * k), (tuple(p1), 0.0064 * k), (tuple(p2), 0.0058 * k)]))
    t0 = c - u * 0.018 * k * s * 0 - u * 0.02 * k
    t1 = t0 + (d * 0.6 - u * 0.5 - w * 0.4).normalized() * 0.022 * k
    piezas.append(cadena_raw('pulgar', [(tuple(c - u * 0.012 * k), 0.008 * k), (tuple(t0), 0.0075 * k), (tuple(t1), 0.0065 * k)]))
    piezas.append(cadena_raw('muneca', [(tuple(Vector(muneca) - d * 0.012 * k), 0.017 * k), (tuple(c), 0.019 * k)]))
    return union(nombre, piezas, 0.0022 * k, 4, 0, 1, mat, padre)

def ruborizar(o, centros, radio, fuerza=0.35, tono=(0.0, 0.42, 0.38)):
    def f(co):
        w = 0.0
        for cc in centros: w = max(w, math.exp(-((co - cc).length / radio) ** 2))
        w *= fuerza
        return (1 - w * tono[0], 1 - w * tono[1], 1 - w * tono[2])
    colorea(o, f)

def escena_luz(fondo='#f2c3b4', fondo2='#f7e3d3', sol=3.4, calidez='#ffe2c4', hdr=0.7):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    rp = nt.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].position = 0.45; rp.color_ramp.elements[0].color = (*_lin(fondo2), 1)
    rp.color_ramp.elements[1].position = 0.75; rp.color_ramp.elements[1].color = (*_lin(fondo), 1)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(tc.outputs['Window'], sep.inputs[0]) if False else None
    nt.links.new(sep.outputs['Z'], mr.inputs[0]); nt.links.new(mr.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = hdr
    s = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sc.collection.objects.link(s)
    s.data.energy = sol; s.data.angle = math.radians(9); s.data.color = _lin(calidez); s.rotation_euler = (math.radians(52), 0, math.radians(-38))
    f = bpy.data.objects.new('relleno', bpy.data.lights.new('relleno', 'AREA')); sc.collection.objects.link(f)
    f.data.energy = 60; f.data.size = 3; f.data.color = _lin('#dfe4ff'); f.location = (2.2, -1.6, 1.6)
    f.rotation_euler = (Vector((0, 0, 0.5)) - f.location).to_track_quat('-Z', 'Y').to_euler()
    r = bpy.data.objects.new('contra', bpy.data.lights.new('contra', 'AREA')); sc.collection.objects.link(r)
    r.data.energy = 45; r.data.size = 1.2; r.data.color = _lin('#ffd2a8'); r.location = (-0.6, 2.0, 1.8)
    r.rotation_euler = (Vector((0, 0, 0.6)) - r.location).to_track_quat('-Z', 'Y').to_euler()

def foto(ruta, objetivo, dist, alto, az, res=(900, 1100), muestras=160, lente=70, dof=0.0, foco=None):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras
    try: sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = lente
    t = Vector(objetivo)
    cam.location = t + Vector((math.sin(az) * dist, -math.cos(az) * dist, alto * dist))
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    if dof:
        cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = dof
        cam.data.dof.focus_distance = ((Vector(foco) if foco else t) - cam.location).length
    sc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)

def rayo(obj, origen, direccion, off=0.0):
    """punto donde un rayo toca obj (en coordenadas del objeto sin transformar)"""
    bpy.context.view_layer.update()
    ok, loc, nor, idx = obj.ray_cast(Vector(origen), Vector(direccion).normalized())
    if not ok: return pega(obj, origen, off)
    return loc + nor * off

def frente(obj, x, z, off=0.0, y0=-0.6):
    """punto de la cara visto desde delante (rayo hacia +Y)"""
    return rayo(obj, (x, y0, z), (0, 1, 0), off)

def radial(obj, c, theta, phi, off=0.0, alc=0.6):
    d = Vector((math.sin(theta) * math.sin(phi), -math.sin(theta) * math.cos(phi), math.cos(theta)))
    return rayo(obj, Vector(c) + d * alc, -d, off)

def completa_color():
    """las mallas con material de color por vértice y sin atributo reciben blanco"""
    for o in bpy.data.objects:
        if o.type == 'MESH' and 'Col' not in o.data.color_attributes:
            if any(m and m.node_tree and any(n.type == 'VERTEX_COLOR' for n in m.node_tree.nodes) for m in o.data.materials):
                colorea(o, lambda co: (1, 1, 1))

def escala_grupo(objs, pivote, k):
    P = Vector(pivote)
    for o in objs:
        if o.type == 'MESH':
            for v in o.data.vertices: v.co = P + (Vector(v.co) - P) * k
