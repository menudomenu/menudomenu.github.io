# Lleva una figura SDF a Blender (malla + color por vértice) y la renderiza en estudio blanco.
import sys, math, time, numpy as np, bpy
sys.path.insert(0, __import__('os').path.dirname(__file__))
from mathutils import Vector
from sdf import malla

def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def mat_figura(nombre='figura', rough=0.48, sss=0.12):
    m = bpy.data.materials.new(nombre)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.5, 0.35); b.inputs['Subsurface Scale'].default_value = 0.015
    b.inputs['Sheen Weight'].default_value = 0.08
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 300
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.05; bp.inputs['Distance'].default_value = 0.001
    nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def mat_brillo(nombre='brillo', color=(1.0, 0.62, 0.18), fuerza=2.2):
    m = bpy.data.materials.new(nombre)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Emission Color'].default_value = (*color, 1)
    b.inputs['Emission Strength'].default_value = fuerza
    return m

def a_blender(nombre, verts, caras, colores, etiquetas=None, brillo=None):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(verts.tolist(), [], caras.tolist())
    me.validate()
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c = lin(np.clip(colores, 0, 1))
    rgba = np.concatenate([c, np.ones((len(c), 1), np.float32)], axis=1).ravel()
    at.data.foreach_set('color', rgba)
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(mat_figura(nombre + '_mat'))
    if brillo is not None and etiquetas is not None:
        o.data.materials.append(mat_brillo())
        lab = etiquetas[caras]
        idx = np.where((lab == brillo).all(axis=1), 1, 0)
        me.polygons.foreach_set('material_index', idx.astype(np.int32))
    me.shade_smooth()
    return o

def construir(mod, h=0.0025):
    t = time.time()
    v, f, n, l = malla(mod.CONSTRUYE, mod.LIMITES[0], mod.LIMITES[1], h)
    col = mod.pintar(v, l, n)
    # suaviza los bordes de color (una pasada de media con los vecinos)
    acc = col.copy(); cnt = np.ones(len(v), np.float32)
    for a_, b_ in ((0, 1), (1, 2), (2, 0)):
        np.add.at(acc, f[:, a_], col[f[:, b_]]); np.add.at(cnt, f[:, a_], 1)
        np.add.at(acc, f[:, b_], col[f[:, a_]]); np.add.at(cnt, f[:, b_], 1)
    col = acc / cnt[:, None]
    print('malla', len(v), 'vértices', len(f), 'triángulos', round(time.time() - t, 1), 's')
    return v, f, l, col

def estudio(fondo=(0.97, 0.965, 0.955)):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('W'); sc.world = w
    w.node_tree.nodes['Background'].inputs[0].default_value = (*fondo, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.45
    def area(nom, pos, energia, tam, color=(1, 1, 1)):
        l = bpy.data.objects.new(nom, bpy.data.lights.new(nom, 'AREA')); sc.collection.objects.link(l)
        l.data.energy = energia; l.data.size = tam; l.data.color = color; l.location = pos
        l.rotation_euler = (Vector((0, 0, 0.5)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    area('clave', (-1.6, -2.2, 2.6), 120, 2.5, (1.0, 0.96, 0.9))
    area('relleno', (2.2, -1.8, 1.2), 45, 3.0, (0.92, 0.95, 1.0))
    area('contra', (0.6, 2.4, 2.2), 70, 1.5, (1.0, 0.93, 0.85))
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=12)
    me = bpy.data.meshes.new('suelo'); bm.to_mesh(me)
    so = bpy.data.objects.new('suelo', me); sc.collection.objects.link(so)
    m = bpy.data.materials.new('suelo'); m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*fondo, 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    so.data.materials.append(m)

def foto(ruta, objetivo, dist, alto, az, res=(700, 900), muestras=64, lente=60):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Punchy'
    except Exception: pass
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = lente
    t = Vector(objetivo)
    cam.location = t + Vector((math.sin(az) * dist, -math.cos(az) * dist, alto * dist))
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)

if __name__ == '__main__':
    import importlib
    nombre = sys.argv[1]; h = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0025
    mod = importlib.import_module(nombre)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    v, f, l, col = construir(mod, h)
    o = a_blender(nombre, v, f, col, l, getattr(mod, 'BRILLO', None))
    estudio()
    foto('/tmp/claude-0/s/017467961328/scratchpad/bl/' + nombre + '.png', getattr(mod, 'CENTRO', (0.02, 0, 0.5)), getattr(mod, 'DIST', 3.0), 0.1, -0.22,
         (560, 784), int(sys.argv[3]) if len(sys.argv) > 3 else 48, 50)
    from PIL import Image
    ref = getattr(mod, 'REF', None)
    if ref:
        r = Image.open(ref[0]).convert('RGB').crop(ref[1]); r = r.resize((int(r.width * 784 / r.height), 784))
        a = Image.open('/tmp/claude-0/s/017467961328/scratchpad/bl/' + nombre + '.png').convert('RGB')
        im = Image.new('RGB', (r.width + a.width, 784), 'white'); im.paste(r, (0, 0)); im.paste(a, (r.width, 0))
        im.save('/tmp/claude-0/s/017467961328/scratchpad/bl/cmp_' + nombre + '.png')
