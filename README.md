# ReseMin - Buscador de Códigos (prototipo)

Este proyecto es un prototipo sencillo para **subir un archivo Excel (.xlsx)** (tu "data maestra") y permitir que otros usuarios **busquen códigos** en una página pública. El administrador puede subir y reemplazar el archivo desde el panel `/admin.html`.

## Estructura
```
/resemin-buscador
  index.html     -> Buscador público
  admin.html     -> Panel para subir el Excel (reemplaza el anterior)
  style.css
  server.js      -> Servidor Node.js (Express)
  package.json
  /uploads       -> Carpeta donde se guarda `maestra.xlsx` (local)
```

## Credenciales (por defecto)
- Usuario: `admin`
- Contraseña: `resemin123`

> Puedes cambiar estos valores exportando las variables de entorno `ADMIN_USER` y `ADMIN_PASS`.

---

## Ejecución local (rápido)
1. Instala Node.js (v16+ recomendado).
2. Desde la carpeta del proyecto ejecuta:
```bash
npm install
npm start
```
3. Abre `http://localhost:3000` para ver el buscador y `http://localhost:3000/admin.html` para subir el archivo.

Cuando subas el archivo en el panel admin, el servidor lo guardará en `./uploads/maestra.xlsx` y el buscador leerá y mostrará los datos.

---

## Sobre despliegue en Vercel / persistencia de archivos
**IMPORTANTE:** Vercel usa funciones serverless y su sistema de archivos es *efímero* — los archivos subidos a la máquina NO persisten a largo plazo. **Por eso, si quieres que el archivo subido sea permanente, necesitas usar un almacenamiento externo** (ej. Supabase Storage, AWS S3, Google Cloud Storage).

Opciones recomendadas:

### A) (Recomendado si quieres persistencia) Vercel + Supabase Storage
1. Crea un proyecto en Supabase y crea un "Storage Bucket" llamado `maestra` (público o privado según prefieras).
2. En Vercel, configura las variables de entorno:
   - `SUPABASE_URL` (URL del proyecto Supabase)
   - `SUPABASE_KEY` (service_role o anon key según tu configuración — para subir desde el servidor se suele usar service_role)
   - `SUPABASE_BUCKET` (ej. `maestra`)
   - `ADMIN_USER`, `ADMIN_PASS`
3. **Nota:** El proyecto incluye soporte opcional para Supabase en `server.js` — si detecta `SUPABASE_URL` y `SUPABASE_KEY` subirá/descargará el archivo desde allí.
4. Conecta tu repo a Vercel y despliega como un "Project" (Framework: Other).

### B) (Más simple) Despliegue en Render / Railway / VPS (persistente)
Si usas Render, Railway o un VPS (DigitalOcean droplet), el servidor `server.js` puede guardar el archivo en la carpeta `uploads/` y se mantendrá en disco mientras el servicio permita almacenamiento persistente. Pasos generales:
1. Subir repo a GitHub.
2. Conectar el repo en Render / Railway y configurar start command `npm start`.
3. Configurar variables de entorno `ADMIN_USER` y `ADMIN_PASS`.

---

## Notas finales y mejoras posibles
- Actualmente la búsqueda es **case-insensitive** y busca coincidencias en cualquier columna.
- Mejoras que puedo añadir si quieres: autenticación real (JWT), subida restringida por sesión, historial de versiones, scanner de códigos con cámara, listado por almacén (0101/0102/0213), paginación, exportar resultados a Excel/CSV.

---
Si quieres que yo **prepare la versión ya integrada con Supabase** para que puedas desplegar directamente en Vercel con persistencia, dímelo y lo dejo listo (te pediré las variables o te doy instrucciones exactas para crear la cuenta de Supabase).

