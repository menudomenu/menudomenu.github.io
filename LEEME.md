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
1. Crea un proyecto gratis en https://supabase.com (no pide tarjeta).
2. En SQL Editor pega el contenido de `supabase.sql` y pulsa Run.
3. En Project Settings → API copia la "Project URL" y la clave "anon public".
4. Pégalas en `config.js`. La clave anon es pública por diseño: solo permite añadir precios y leer medianas.
Si `config.js` está vacío, la app funciona igual sin precios compartidos.
