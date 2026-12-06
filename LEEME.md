# Menudo · versión pública

Web estática: no necesita servidor, base de datos ni claves. Todo se guarda en el navegador de cada usuario
y los tickets se leen en su propio móvil con Tesseract.js (se descarga gratis de cdn.jsdelivr.net la primera vez).

## Publicarla gratis en GitHub Pages
1. Crea una cuenta en github.com (gratis) y un repositorio nuevo público llamado `menudo`.
2. Pulsa «Add file → Upload files» y sube TODOS los archivos de esta carpeta (index.html, sw.js, manifest.webmanifest y los iconos).
3. Ve a Settings → Pages → «Deploy from a branch», rama `main`, carpeta `/ (root)` y guarda.
4. En 1-2 minutos estará en `https://TU-USUARIO.github.io/menudo/`.

## Instalarla en el móvil
- iPhone (Safari): botón Compartir → «Añadir a pantalla de inicio».
- Android (Chrome): menú ⋮ → «Instalar aplicación».

## Publicar cambios
Sube el nuevo index.html y cambia en sw.js `menudo-v1` por `menudo-v2` (y así cada vez), para que los móviles cojan la versión nueva.

## Precios compartidos (opcional)
1. En https://supabase.com crea una organización (Name: Menudo, Plan: Free) y dentro un proyecto (nombre: menudo, región en Europa). Guarda la contraseña de la base de datos, aunque la app no la usa.
2. Menú izquierdo → SQL Editor → New query. Pega todo `supabase.sql` y pulsa Run ("Success. No rows returned").
3. Botón Connect (o Project Settings → API Keys / Data API): copia la Project URL (`https://xxxx.supabase.co`) y la clave publishable (`sb_publishable_...`) o la anon public (`eyJ...`).
4. Pégalas en `config.js` y súbelo. Nunca pongas ahí la clave secret ni la service_role.
Si `config.js` está vacío, la app funciona igual sin precios compartidos.

## Recetas de temporada
`temporada.json` se descarga cada vez que abres la app. Para las novedades del mes o del trimestre basta con reemplazar ese archivo: no hace falta tocar nada más.

## Aviso para todos los usuarios (mantenimiento, novedades)
Edita `aviso.json` en GitHub (lápiz → Commit changes): pon `"activo": true`, escribe el `texto` y, si quieres que aparezca el botón de copia, `"copia": true`. Cambia `"id"` cada vez que pongas un aviso nuevo. Se quita poniendo `"activo": false` o cuando pasa la fecha `"hasta"`.

## ¿Se borran los datos al actualizar?
No. Los datos viven en el navegador de cada persona, ligados a la dirección `menudomenu.github.io`. Subir archivos nuevos a GitHub cambia la app, no los datos. Solo se perderían si cambia la dirección (por ejemplo, al pasar a un dominio propio): para eso está «Guardar copia» y el aviso.
