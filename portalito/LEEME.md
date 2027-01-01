# Portalito · un portal de Belén lleno de regalos

Cada persona abre su **Portal de (nombre)**, comparte el enlace y su gente le deja regalos junto al pesebre:
- una **carta al buzón real** (hasta 600 caracteres), en un sobre con lacre y **firmada a mano**: la firma se dibuja
  con el dedo, escribirla no vale;
- o un **dibujo** hecho en la propia app o una **foto** (con una nota corta), guardados en un **cofre de papel**
  que eligen ellos: la forma (cofre, baúl, cofrecito, tesoro, arcón o arqueta), el color, el estampado y los herrajes.

Nadie puede ver lo que hay dentro hasta el **6 de enero** (00:00, hora de Madrid), y solo el dueño del portal.

Sorpresas que nadie sabe hasta que pasan:
- Los **Reyes Magos** viajan en camello por las dunas siguiendo la estrella: cada día están más cerca y van dejando huellas.
- **3 de enero**: aparece junto al pesebre un cofre de **oro** de Melchor. **4 de enero**: el **incienso** de Gaspar (echa humito).
  **5 de enero**: la **mirra** de Baltasar. Cada uno trae un dibujo y una carta para el dueño, que se leen el día 6.
  Las cartas se pueden leer en cinco estilos (se elige en la propia carta): un poco de todo, diario del viaje,
  cada Rey con su carácter, lo que ven en tu portal (cuentan los regalos que había la noche en que pasaron y de quién son,
  sin decir qué hay dentro) o como en el Evangelio.
- Por la isla de cartulinas pasean unas ovejas, un pastorcillo con su cordero y una pastorcilla con pan y huevos, y sobre el portal brilla la estrella.
- El cielo sigue la **hora de Madrid**: de día sale el sol, al atardecer se pone rosa y de noche hay luna y estrellas.
- Se puede acercar con la rueda o pellizcando: lo que tienes bajo el dedo se queda ahí, y al alejarte vuelve el encuadre de siempre.
- Cada figura se puede tocar: recibe un **empujoncito** de papel. Las personas no hablan: brillan (María, José y el Niño dan un
  resplandor cálido, los Reyes echan chispitas blancas, la estrella su lluvia de chispas). Los animales hacen su ruido
  (Muuu, Hiii-aaa, Beee, Grrrumf) y el corderito del pastorcillo bala.
- **6 de enero**: los Reyes descansan con sus camellos junto al portal y ya se puede abrir todo: cada cofre abierto enseña
  su regalo, y en el buzón se leen las cartas una a una, con su firma.
- En la portada, los Reyes siguen en el portal hasta el domingo siguiente a Reyes (el Bautismo del Señor). El lunes
  emprenden el viaje del año que viene. Dentro de cada portal se quedan con los regalos hasta que el portal se borra
  (90 días después, a primeros de abril).
- Un portal creado el mismo 6 de enero o después se abre el 6 de enero del año siguiente, y al crearlo se avisa.

## Ponerlo en marcha (una sola vez)
1. Entra en Supabase → tu proyecto (puede ser uno que ya uses para otra cosa: aquí todo va en tablas `pt_...`) → **SQL Editor → New query**.
2. Pega todo `supabase.sql` y pulsa **Run**. Se puede volver a ejecutar sin miedo si algún día lo cambiamos.
3. `config.js` ya tiene la URL y la clave publishable del proyecto que usa Portalito. Si usas otro proyecto, cámbialas ahí
   (nunca la clave secret ni la service_role).
4. La carpeta es una web estática: se puede publicar en GitHub Pages, Netlify o Cloudflare Pages, con o sin dominio propio.
   La dirección completa de `og.jpg` va en `og:image` de `index.html`, porque WhatsApp la necesita para la vista previa.
   Ahora es `https://dfcanon06.github.io/portalito/og.jpg`; cuando pongas el dominio propio, cámbiala (por ejemplo
   `https://portalito.es/og.jpg`).

### Publicarlo en un repositorio propio de GitHub
1. El contenido de esta carpeta va en la raíz del repositorio (con `index.html` arriba del todo). El repositorio tiene que
   ser **público**: GitHub Pages gratis no publica repositorios privados.
2. *Settings → Pages*: «Deploy from a branch», rama `main`, carpeta `/ (root)`. El archivo `.nojekyll` hace que GitHub
   sirva los archivos tal cual.
3. Con dominio propio (por ejemplo portalito.es): escríbelo en *Settings → Pages → Custom domain*. En la web donde
   compraste el dominio, añade cuatro registros `A` a `185.199.108.153`, `185.199.109.153`, `185.199.110.153` y
   `185.199.111.153`, y un `CNAME` de `www` a `tuusuario.github.io`. Cuando GitHub lo compruebe, marca *Enforce HTTPS*.
   Conviene también verificar el dominio en los ajustes de tu cuenta (*Settings → Pages → Add a domain*).
4. Ojo: en una cuenta cuya web principal ya usa un dominio, un repositorio nuevo sin dominio propio
   saldría en `ese-dominio/nombre-del-repositorio`.

### Que Supabase no se duerma
Los proyectos gratis de Supabase se ponen en pausa tras una semana casi sin uso, y Portalito solo se usa en Navidad.
La tarea `.github/workflows/despierta.yml` le hace una pregunta pequeñita cada tres días (busca un portal que no existe)
y, si el repositorio lleva más de 45 días sin cambios, apunta la fecha en `.github/latido.txt` para que GitHub no apague
la tarea. Funciona sola en cuanto el repositorio está en GitHub; se puede lanzar a mano en *Actions → Despertar Supabase*.
Si aun así se duerme: entra en supabase.com, abre el proyecto y pulsa **Restore** (tarda unos minutos y no se pierde nada).

Si `config.js` no tiene URL o clave, la app funciona en **modo prueba**: todo se guarda solo en ese navegador.

**Antes de lanzar:**
- Rellena en `config.js` `titular` (tu nombre y apellidos) y `contacto` (un email). Salen en `legal.html` (aviso legal y
  privacidad). Mientras estén vacíos, la página muestra «[RELLENAR: …]». `nif` es opcional: solo se muestra si lo pones.
- Vuelve a pegar `supabase.sql` en el SQL Editor. Trae `pt_borrar_portal`, para que el dueño borre su portal, y `pt_limpiar`,
  que borra los portales 90 días después de su Día de Reyes.

## Probar sin esperar al 6 de enero
Añade `?demo=1` a la dirección para usar el modo prueba, y `&hoy=AAAA-MM-DD` para simular un día:
- `…/portalito/?demo=1&hoy=2027-01-04` → ya han pasado Melchor y Gaspar.
- `…/portalito/?demo=1&hoy=2027-01-06` → Día de Reyes: se pueden abrir los regalos.
Con `simulador: true` en `config.js` (solo en modo prueba) sale un panel «Prueba · viajar en el tiempo» con días y horas.
(`hoy` solo funciona en modo prueba: en el modo real manda la hora del servidor, así nadie hace trampas cambiando el reloj del móvil).

## Seguridad y privacidad
- **Es sorpresa**: hasta el 6 de enero nadie ve qué hay dentro de cada carta o cofre, ni de quién es. Tampoco el dueño:
  la base de datos no devuelve los nombres hasta ese día.
- No hay registro. Quien crea un portal recibe un **código de acceso** tipo `ABCD-EFGH`, que se guarda en su navegador.
  Para entrar desde otro móvil: «¿Ya tienes un portal? Entra con tu código» → código del portal + código de acceso
  (da igual mayúsculas, minúsculas o el guion). En la base de datos solo se guarda su huella sha256.
- Las tablas no se pueden leer desde fuera: todo pasa por funciones `pt_*` que comprueban fecha, dueño y tamaños.
- Las imágenes se reducen en el móvil (dibujos ~150 KB como mucho, fotos ~110 KB, firmas ~15 KB) y se guardan en la propia base de datos.
- Las cartas sin firma dibujada, o con más de 600 caracteres, las rechaza también el servidor (no solo la app).
- Límites: 300 regalos por portal, 30 cada 10 minutos por portal, 40 portales nuevos por minuto en total.
- El dueño puede **retirar** un regalo o una carta que no le guste (tocándolo → «Retirar», y otra vez para confirmar),
  o **borrar su portal entero** (Invitar → «Borrar mi portal y todos sus regalos»).
- **Borrado automático**: 90 días después de su Día de Reyes, cada portal se borra con sus regalos. Se hace al crear portales
  nuevos y, si el proyecto tiene la extensión `pg_cron` activada, también cada noche.

## Lo legal (RGPD, LSSI) y la accesibilidad
- `legal.html` tiene el aviso legal, la privacidad, las condiciones de uso, las cookies, la accesibilidad y las licencias.
  Está enlazada en el pie de la portada y de cada portal, y desde la casilla al crear un portal.
- Al crear un portal hay una casilla, desmarcada, para aceptar las condiciones y la privacidad y decir que tienes 14 años o más
  (o que te ayuda un adulto). Al dejar un regalo se enlazan las condiciones y la privacidad.
- No hay cookies, ni analítica, ni nada de terceros al cargar la página: las fuentes (Fraunces e Inter, licencia OFL) están en
  `fuentes/` y three.js en `vendor/` (licencia MIT). Por eso no hace falta un aviso de cookies: el `localStorage` que usa la app
  es solo técnico y está explicado en `legal.html#cookies`.
- Con teclado: dentro de un portal, la tecla Tab abre una lista con el buzón, los cofres y los regalos de los Reyes.
- De día, el título pasa a tinta oscura para tener buen contraste sobre el cielo claro. Los textos que van sobre la arena
  llevan una etiqueta de papel detrás.
- Esto no es asesoría legal: conviene que lo revise alguien que sepa, sobre todo si Portalito empieza a crecer.

## ¿Y con mucha gente? (por ejemplo, 1000 personas)
- La web es estática (GitHub Pages): pesa unos 2 MB la primera vez (three.js va comprimido, ~220 KB) y luego sale de la caché.
- Cada visita a un portal pide solo los datos sin imágenes; las imágenes se bajan una vez, el 6 de enero, y solo el dueño.
- Lo que más ocupa son las imágenes en la base de datos: ~50–150 KB por regalo. Con el plan gratuito de Supabase (500 MB)
  caben unos 4000–6000 regalos con imagen; las cartas ocupan mucho menos (~15 KB).
  Si se queda corto: pasar a Supabase Pro, mover las imágenes a Supabase Storage o borrar cada febrero los portales del año anterior.

## Donativos (Ko-fi o Buy Me a Coffee)
`kofi` en `config.js` está vacío, así que no sale el botón. Para que salga «¿Te gusta Portalito? Invítame a un café»,
pon un usuario de Ko-fi (`"portalito"`) o el enlace entero (`"https://ko-fi.com/portalito"` o
`"https://buymeacoffee.com/portalito"`). La página legal nombra la plataforma que pongas.

## Archivos
- `index.html`, `css/estilo.css` → la página.
- `js/escena.js` → el mundo 3D, todo de papel: una isla de cartulinas apiladas (como una maqueta topográfica),
  el portal en dos planos (pared del fondo y fachada con tejado de paja), el nacimiento, las ovejas, los Reyes que viajan
  en camello y llegan el 6, las huellas… La luz viene de arriba a la izquierda, igual que en los dibujos.
- `img/papel/*.webp` + `js/papel.js` → los recortables: cada figura dibujada pieza a pieza como cartulinas superpuestas
  (cada capa hace su sombra sobre la de debajo) y recortada con reborde blanco. `cielo-dia/tarde/noche(.webp, -v.webp)` son los tres cielos (horizontal y vertical)
  que se funden según la hora, y `sol.webp` y `luna.webp` cruzan el cielo.
- `js/papel3d.js` → una carta de papel de pie (cara, canto de cartulina y dorso blanco, con la sombra de su silueta).
- `js/cofres.js` → los cofres, dibujados al momento con los colores que elige cada uno (cerrados y abiertos),
  el buzón real y los sobres de las cartas, y el oro, el incienso y la mirra de los Reyes.
- `modelos/papel/` → cómo se dibujaron los recortables (Python): `capas.py` es el motor de papel por capas,
  `mano.py` las figuras, `pastor.py` el pastorcillo y la pastorcilla, `portal.py` el portal y la estrella, `noche.py` los cielos, el sol y la luna y `exporta.py` lo genera todo en `img/papel/`.
  Las figuras se calcan de la hoja de referencia con los dibujos originales (no está en el repo: ver `referencia.py`).
- `js/reyes.js` → fechas de aparición, textos y dibujos de Melchor, Gaspar y Baltasar.
- `js/app.js` → pantallas y flujo; `js/api.js` → Supabase y modo prueba; `js/dibujo.js` → el lienzo y la firma.
- `vendor/three.js` → Three.js 0.187 (incluido para no depender de otras webs).
- `og.jpg` → la imagen que sale al compartir el enlace por WhatsApp.
- `legal.html`, `css/legal.css`, `js/legal.js` → la página legal; toma `titular`, `contacto` y `nif` de `config.js`.
- `fuentes/` → Fraunces e Inter servidas desde aquí (con sus licencias OFL).

La carpeta es autónoma: si algún día quieres darle su propio dominio, basta con copiarla a otro repositorio.
