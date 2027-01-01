# Genera todas las piezas de papel del belén en portalito/img/papel/ y sus medidas en js/papel.js
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mano, portal, pastor
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SAL = os.path.join(RAIZ, 'img', 'papel') + '/'
JS = os.path.join(RAIZ, 'js', 'papel.js')
os.makedirs(SAL, exist_ok=True)
solo = set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None
med = json.load(open(SAL + '_medidas.json')) if os.path.exists(SAL + '_medidas.json') else {}

def guarda(n, img):
    img.save(SAL + n + '.webp', 'WEBP', quality=90, method=6)
    med[n] = [img.width, img.height]
    print(n, img.size, os.path.getsize(SAL + n + '.webp') // 1024, 'KB', flush=True)

FIG = {'maria': (mano.maria, 560), 'jose': (mano.jose, 560), 'nino': (mano.nino, 420), 'buey': (mano.buey, 480), 'mula': (mano.mula, 480),
       'melchor': (mano.melchor, 560), 'gaspar': (mano.gaspar, 560), 'baltasar': (mano.baltasar, 560),
       'camello-melchor': (mano.camello_melchor, 560), 'camello-gaspar': (mano.camello_gaspar, 560), 'camello-baltasar': (mano.camello_baltasar, 460),
       'camello-baltasar-pie': (lambda a: mano.camello('baltasar', a), 560),
       'oveja': (mano.oveja, 420), 'oveja-tumbada': (mano.oveja_tumbada, 330), 'pastorcillo': (pastor.pastorcillo, 520), 'pastorcilla': (pastor.pastorcilla, 500)}
for n, (f, alto) in FIG.items():
    if solo and n not in solo: continue
    t = time.time(); guarda(n, f(alto).imagen(11))
if solo and 'estrella' in solo and 'portal' not in solo:
    De, c = portal.estrella(); img = De.imagen(12, recorta=False, pad=16); guarda('estrella', img)
    med['_estrella'] = [round((c[0] * 760 + 16) / img.width, 4), round((c[1] * 420 + 16) / img.height, 4)]
if not solo or 'portal' in solo:
    PAD = 14
    guarda('portal-frente', portal.fachada().imagen(8, recorta=False, pad=PAD))
    Dg, luces = portal.guirnalda(); guarda('portal-guirnalda', Dg.imagen(0, pad=PAD))
    W, H = med['portal-frente']
    med['_luces'] = [[round((x * 1000 + PAD) / W, 4), round((y * portal.ALTO_FACHADA + PAD) / H, 4)] for x, y in luces]
    # la pared del fondo lleva su reborde blanco como las demás piezas, menos por abajo, que va apoyada en el suelo
    img = portal.fondo().imagen(9); guarda('portal-fondo', img.crop((0, 0, img.width, img.height - 15)))
    De, c = portal.estrella(); img = De.imagen(12, recorta=False, pad=16); guarda('estrella', img)
    med['_estrella'] = [round((c[0] * 760 + 16) / img.width, 4), round((c[1] * 420 + 16) / img.height, 4)]
json.dump(med, open(SAL + '_medidas.json', 'w'))
m = {k: v for k, v in med.items() if not k.startswith('_')}
with open(JS, 'w') as f:
    f.write("// Portalito · medidas de los recortables de papel (img/papel/*.webp), generado por modelos/papel/exporta.py\n")
    f.write("export const MEDIDAS = " + json.dumps(m, separators=(',', ':')) + ";\n")
    f.write("// bombillas de la guirnalda (fracción de la imagen, y desde arriba) y centro de la estrella\n")
    f.write("export const LUCES = " + json.dumps(med.get('_luces', []), separators=(',', ':')) + ";\n")
    f.write("export const CENTRO_ESTRELLA = " + json.dumps(med.get('_estrella', [0.29, 0.52])) + ";\n")
