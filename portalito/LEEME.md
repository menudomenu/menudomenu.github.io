# Portalito · un portal de Belén lleno de regalos

Cada persona abre su **Portal de (nombre)**, comparte el enlace y su gente le deja regalos junto al pesebre:
una carta o poema (máx. 300 caracteres), un dibujo hecho en la propia app o una foto, guardados en un **cofre de papel**
que eligen ellos: la forma (cofre, baúl, joyero, sombrerera, corazón o arqueta), el color, el estampado y los herrajes.
Nadie puede ver lo que hay dentro hasta el **6 de enero** (00:00, hora de Madrid), y solo el dueño del portal.

Sorpresas que nadie sabe hasta que pasan:
- Los **Reyes Magos** viajan en camello por las dunas siguiendo la estrella: cada día están más cerca y van dejando huellas.
- **3 de enero**: aparece junto al pesebre un cofre de **oro** de Melchor. **4 de enero**: el **incienso** de Gaspar (echa humito).
  **5 de enero**: la **mirra** de Baltasar. Cada uno trae un dibujo y un texto para el dueño.
- Por la isla de cartulinas pasean unas ovejas, y sobre el portal brilla la estrella.
- **6 de enero**: los Reyes descansan con sus camellos junto al portal y ya se puede abrir todo: cada cofre abierto enseña su carta.

## Ponerlo en marcha (una sola vez)
1. Entra en Supabase → tu proyecto (puede ser el mismo de Menudo: aquí todo va en tablas `pt_...`) → **SQL Editor → New query**.
2. Pega todo `supabase.sql` y pulsa **Run**. Se puede volver a ejecutar sin miedo si algún día lo cambiamos.
3. `config.js` ya tiene la URL y la clave publishable de Menudo. Si usas otro proyecto, cámbialas ahí
   (nunca la clave secret ni la service_role).
4. Con la web publicada en GitHub Pages queda en `https://menudomenu.eu/portalito/`.

Si `config.js` no tiene URL o clave, la app funciona en **modo prueba**: todo se guarda solo en ese navegador.

## Probar sin esperar al 6 de enero
Añade `?demo=1` a la dirección para usar el modo prueba, y `&hoy=AAAA-MM-DD` para simular un día:
- `…/portalito/?demo=1&hoy=2027-01-04` → ya han pasado Melchor y Gaspar.
- `…/portalito/?demo=1&hoy=2027-01-06` → Día de Reyes: se pueden abrir los regalos.
(`hoy` solo funciona en modo prueba: en el modo real manda la hora del servidor, así nadie hace trampas cambiando el reloj del móvil).

## Seguridad y privacidad
- No hay registro. Quien crea un portal recibe un **código de acceso** tipo `ABCD-EFGH`, que se guarda en su navegador.
  Para entrar desde otro móvil: «¿Ya tienes un portal? Entra con tu código» → código del portal + código de acceso
  (da igual mayúsculas, minúsculas o el guion). En la base de datos solo se guarda su huella sha256.
- Las tablas no se pueden leer desde fuera: todo pasa por funciones `pt_*` que comprueban fecha, dueño y tamaños.
- Las imágenes se reducen en el móvil (máx. ~150 KB) y se guardan en la propia base de datos.
- Límites: 300 regalos por portal, 30 cada 10 minutos por portal, 40 portales nuevos por minuto en total.
- El dueño puede **retirar** un regalo que no le guste (tocándolo → «Retirar este regalo»).

## Ko-fi
`config.js` ya tiene `kofi: "menudomenu"`: abajo del todo sale «¿Te gusta Portalito? Invítame a un café»,
en la portada y en cada portal. Para otro usuario, cámbialo ahí; vacío (`""`) lo oculta.

## Archivos
- `index.html`, `css/estilo.css` → la página.
- `js/escena.js` → el mundo 3D, todo de papel: una isla de cartulinas apiladas (como una maqueta topográfica),
  el portal en dos planos (pared del fondo y fachada con tejado de paja), el nacimiento, las ovejas, los Reyes que viajan
  en camello y llegan el 6, las huellas… La luz viene de arriba a la izquierda, igual que en los dibujos.
- `img/papel/*.webp` + `js/papel.js` → los recortables: cada figura dibujada pieza a pieza como cartulinas superpuestas
  (cada capa hace su sombra sobre la de debajo) y recortada con reborde blanco. `cielo.webp` es el cielo de franjas de papel.
- `js/papel3d.js` → una carta de papel de pie (cara, canto de cartulina y dorso blanco, con la sombra de su silueta).
- `js/cofres.js` → los cofres, dibujados al momento con los colores que elige cada uno (cerrados y abiertos),
  y el oro, el incienso y la mirra de los Reyes.
- `modelos/papel/` → cómo se dibujaron los recortables (Python): `capas.py` es el motor de papel por capas,
  `mano.py` las figuras, `portal.py` el portal y la estrella, `cielo.py` el cielo y `exporta.py` lo genera todo en `img/papel/`.
  Las figuras se calcan de la hoja de referencia con los dibujos originales (no está en el repo: ver `referencia.py`).
- `js/reyes.js` → fechas de aparición, textos y dibujos de Melchor, Gaspar y Baltasar.
- `js/app.js` → pantallas y flujo; `js/api.js` → Supabase y modo prueba; `js/dibujo.js` → el lienzo.
- `vendor/three.js` → Three.js 0.187 (incluido para no depender de otras webs).
- `og.jpg` → la imagen que sale al compartir el enlace por WhatsApp.

La carpeta es autónoma: si algún día quieres darle su propio dominio, basta con copiarla a otro repositorio.
