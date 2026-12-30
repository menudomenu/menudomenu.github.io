# Utilidades de modelado para Portalito (Blender 4.0, sin interfaz).
# Todo se construye con quads: esqueletos + Skin + Subsurf, tornos con bmesh y rejillas ajustadas con Shrinkwrap.
import bpy, bmesh, math
from mathutils import Vector

def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def material(nombre, color, rough=0.72, metal=0.0, emit=None, fuerza=0.0):
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    c = color.lstrip('#'); rgb = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in rgb]
    b.inputs['Base Color'].default_value = (*lin, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        e = emit.lstrip('#'); er = [int(e[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        b.inputs['Emission Color'].default_value = (*er, 1); b.inputs['Emission Strength'].default_value = fuerza
    if nombre.startswith('piel'):
        nt = m.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1.0
        mx.inputs[6].default_value = b.inputs['Base Color'].default_value
        nt.links.new(at.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m

def objeto(nombre, bm, mat=None, padre=None):
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    if mat: o.data.materials.append(mat)
    if padre: o.parent = padre
    return o

def aplica(o):
    bpy.context.view_layer.objects.active = o
    for ob in bpy.context.selected_objects: ob.select_set(False)
    o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def suave(o, sub=2, solid=0.0, aplicar=True):
    if solid:
        s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = solid; s.offset = 0; s.use_even_offset = True
    if sub:
        m = o.modifiers.new('sub', 'SUBSURF'); m.levels = sub; m.render_levels = sub
    if aplicar: aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    return o

def esqueleto(nombre, nodos, aristas, mat=None, sub=2, padre=None):
    """nodos: lista de (pos, rx, ry). Devuelve malla de quads con Skin+Subsurf aplicados."""
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([n[0] for n in nodos], aristas, [])
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    sk = o.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True; sk.branch_smoothing = 0.6
    for i, n in enumerate(nodos):
        v = me.skin_vertices[0].data[i]; v.radius = (n[1], n[2] if len(n) > 2 else n[1])
    me.skin_vertices[0].data[0].use_root = True
    if mat: o.data.materials.append(mat)
    if padre: o.parent = padre
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = sub; m.render_levels = sub
    aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    return o

def bola(nombre, r, pos=(0, 0, 0), esc=(1, 1, 1), mat=None, sub=2, padre=None):
    """esfera de quads (cubo subdividido proyectado), sin polos; menos detalle cuanto más pequeña"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    rr = r * max(esc)
    if rr < 0.05: sub = min(sub, 1)
    cuts = 1 if rr < 0.075 else (2 if rr < 0.14 else 3)
    if cuts: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        v.co = v.co.normalized() * r
        v.co.x *= esc[0]; v.co.y *= esc[1]; v.co.z *= esc[2]
        v.co += Vector(pos)
    o = objeto(nombre, bm, mat, padre)
    return suave(o, sub)

def rejilla(nombre, fpos, nu, nv, mat=None, cerrar_u=False, padre=None):
    """superficie paramétrica de quads: fpos(u,v)->Vector, u,v en [0,1]"""
    bm = bmesh.new(); vs = []
    cu = nu if cerrar_u else nu + 1
    for j in range(nv + 1):
        fila = []
        for i in range(cu):
            fila.append(bm.verts.new(fpos(i / nu, j / nv)))
        vs.append(fila)
    for j in range(nv):
        for i in range(nu):
            i2 = (i + 1) % cu if cerrar_u else i + 1
            bm.faces.new((vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return objeto(nombre, bm, mat, padre)

def torno(nombre, perfil, nu=32, a0=0.0, a1=2 * math.pi, mat=None, padre=None, deform=None):
    """revolución de un perfil [(r,z)] alrededor de Z. Ángulo 0 = delante (-Y)."""
    cerr = abs(a1 - a0 - 2 * math.pi) < 1e-6
    def f(u, v):
        k = v * (len(perfil) - 1); i = min(int(k), len(perfil) - 2); t = k - i
        r = perfil[i][0] * (1 - t) + perfil[i + 1][0] * t; z = perfil[i][1] * (1 - t) + perfil[i + 1][1] * t
        a = a0 + (a1 - a0) * u
        p = Vector((r * math.sin(a), -r * math.cos(a), z))
        return deform(p, a, v) if deform else p
    return rejilla(nombre, f, nu, len(perfil) - 1, mat, cerrar_u=cerr, padre=padre)

def linea(nombre, puntos, grosor, mat=None, padre=None, res=4):
    """trazo fino (ojos cerrados, sonrisas, cejas, ribetes) como curva con bisel, convertida a malla"""
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(puntos) - 1)
    for p, q in zip(sp.points, puntos): p.co = (*q, 1)
    sp = cu.splines[0]; sp.type = 'NURBS'; sp.order_u = 3; sp.use_endpoint_u = True; sp.resolution_u = res
    cu.bevel_depth = grosor; cu.bevel_resolution = 1; cu.use_fill_caps = True
    o = bpy.data.objects.new(nombre, cu); bpy.context.collection.objects.link(o)
    if mat: o.data.materials.append(mat)
    bpy.context.view_layer.objects.active = o
    for ob in bpy.context.selected_objects: ob.select_set(False)
    o.select_set(True); bpy.ops.object.convert(target='MESH')
    o = bpy.context.object
    if padre: o.parent = padre
    for p in o.data.polygons: p.use_smooth = True
    return o

def sobre_esfera(c, r, ang_h, ang_v, sale=0.0):
    """punto sobre una esfera de centro c y radio r: ang_h (0 = delante -Y, + = hacia +X), ang_v (0 = ecuador, + arriba)"""
    ch = math.cos(ang_v)
    return Vector((c[0] + (r + sale) * ch * math.sin(ang_h), c[1] - (r + sale) * ch * math.cos(ang_h), c[2] + (r + sale) * math.sin(ang_v)))

def arco_cara(c, r, h0, h1, v0, vm, n=7, sale=0.004):
    """arco sobre la cara: de h0 a h1 (horizontal), altura v0 en extremos y vm en el centro"""
    pts = []
    for i in range(n):
        t = i / (n - 1); h = h0 + (h1 - h0) * t; v = v0 + (vm - v0) * (1 - (2 * t - 1) ** 2)
        pts.append(tuple(sobre_esfera(c, r, h, v, sale)))
    return pts

def colorea(o, fn):
    """atributo de color por vértice (rubor, sombreado pintado): fn(co)->(r,g,b)"""
    me = o.data
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices):
        at.data[i].color = (*fn(v.co), 1.0)
    return at

def ajusta_a(o, objetivo, sep=0.02, sub=2, solid=0.0):
    sw = o.modifiers.new('sw', 'SHRINKWRAP'); sw.target = objetivo; sw.wrap_method = 'NEAREST_SURFACEPOINT'; sw.offset = sep
    if solid:
        s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = solid; s.offset = 1
    if sub:
        m = o.modifiers.new('sub', 'SUBSURF'); m.levels = sub
    aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    return o

def render(ruta, objetivo=(0, 0, 0.5), dist=3.0, alto=0.6, az=-0.5, res=(700, 700), muestras=96, fondo=(0.96, 0.95, 0.93)):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras; sc.cycles.use_denoising = False; sc.cycles.pixel_filter_width = 2.2; sc.cycles.max_bounces = 4
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.film_transparent = False
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*fondo, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 60
    t = Vector(objetivo)
    cam.location = t + Vector((math.sin(az) * dist, -math.cos(az) * dist, alto * dist))
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sc.collection.objects.link(sol)
    sol.data.energy = 2.3; sol.data.angle = 0.35; sol.rotation_euler = (0.85, 0.15, -0.6)
    suelo = bpy.data.meshes.new('suelo'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=20); bm.to_mesh(suelo)
    so = bpy.data.objects.new('suelo', suelo); sc.collection.objects.link(so)
    so.data.materials.append(material('suelo', '#efe8dc', 0.95))
    sc.view_settings.view_transform = 'AgX' if 'AgX' in [x for x in ['AgX']] else 'Filmic'
    sc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
    for ob in (cam, sol, so): bpy.data.objects.remove(ob)

def masa(nombre, centro, radios, deform=None, mat=None, cuts=4, sub=2, padre=None):
    """volumen orgánico: esfera de quads -> subsurf -> deformación suave fn(co)->co en coordenadas de mundo"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        n = v.co.normalized(); v.co = Vector((n.x * radios[0], n.y * radios[1], n.z * radios[2])) + Vector(centro)
    o = objeto(nombre, bm, mat, padre)
    suave(o, sub)
    if deform:
        for v in o.data.vertices: v.co = deform(Vector(v.co))
    return o

def pega(obj, p, off=0.0):
    """punto de la superficie de obj más cercano a p, desplazado off por la normal"""
    ok, loc, nor, idx = obj.closest_point_on_mesh(Vector(p))
    return loc + nor * off

def cincha(nombre, obj, centro, eje_u, eje_v, R, off, gro, mat, padre=None, n=20):
    """correa cerrada alrededor de obj, en el plano (eje_u, eje_v) que pasa por centro"""
    c = Vector(centro); u = Vector(eje_u).normalized(); v = Vector(eje_v).normalized()
    pts = [tuple(pega(obj, c + R * (math.cos(2 * math.pi * i / n) * u + math.sin(2 * math.pi * i / n) * v), off)) for i in range(n + 1)]
    return linea(nombre, pts, gro, mat, padre)
