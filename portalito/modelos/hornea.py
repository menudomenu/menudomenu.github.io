# Horneado de luz: une todas las piezas de una figura, despliega UV y hornea luz difusa (directa + indirecta) en una textura.
import sys, math, bpy
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lib import *
from lib2 import *
from mathutils import Vector

def unir_figura(raiz, nombre):
    hijos = [o for o in bpy.data.objects if o.parent == raiz and o.type == 'MESH']
    for ob in bpy.context.selected_objects: ob.select_set(False)
    for o in hijos: o.select_set(True)
    bpy.context.view_layer.objects.active = hijos[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = nombre; o.parent = None
    return o

def hornear(o, ruta, tam=1024, muestras=64, margen=0.004):
    activa(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margen, area_weight=0.6)
    bpy.ops.uv.pack_islands(margin=margen)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(o.name + '_luz', tam, tam)
    for m in o.data.materials:
        nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img
        for x in nt.nodes: x.select = False
        n.select = True; nt.nodes.active = n
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras
    sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = True
    sc.render.bake.margin = 6
    activa(o)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'})
    img.filepath_raw = ruta; img.file_format = 'PNG'; img.save()
    return img

def material_horneado(o, img, nombre):
    """sustituye los materiales por uno solo con la textura horneada (se exporta como baseColor)"""
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
    m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1.0
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0
    if 'Col' in o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes['Col'])

if __name__ == '__main__':
    limpia()
    import jose2
    j = jose2.jose()
    arena = arcilla('arena', '#e3c39b', 0.9, 0.0, 1.6, 0.08)
    rejilla('suelo', lambda u, v: Vector(((u - 0.5) * 6, (v - 0.5) * 6, 0.0)), 4, 4, arena)
    escena_luz()
    o = unir_figura(j, 'jose')
    print('TRIS', sum(len(p.vertices) - 2 for p in o.data.polygons))
    img = hornear(o, '/tmp/claude-0/s/017467961328/scratchpad/bl/jose_luz.png', 2048, 48)
    material_horneado(o, img, 'jose_horneado')
    for ob in list(bpy.data.objects):
        if ob != o: bpy.data.objects.remove(ob)
    bpy.ops.export_scene.gltf(filepath='/tmp/claude-0/s/017467961328/scratchpad/bl/jose.glb', export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88)
    print('OK')
